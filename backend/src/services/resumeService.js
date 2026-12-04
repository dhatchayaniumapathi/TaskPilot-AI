const crypto = require("crypto");
const path = require("path");
const { query } = require("../config/db");
const { createSupabaseAdminClient } = require("../config/supabase");
const { formatProfile } = require("./authService");
const AppError = require("../utils/appError");

const RESUME_BUCKET = "resumes";
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

function sanitizeResumeFilename(originalName) {
  const baseName = path.basename(String(originalName || "resume.pdf"));
  const cleaned = baseName
    .replace(/[^\w.\- ()]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);

  if (!cleaned || cleaned === "." || cleaned === "..") {
    return "resume.pdf";
  }
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

function validatePdfFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError(400, "A PDF resume file is required.");
  }

  if (!file.size || file.size <= 0) {
    throw new AppError(400, "Uploaded PDF file cannot be empty.");
  }

  if (file.size > MAX_RESUME_BYTES) {
    throw new AppError(400, "Resume file size must be 5 MB or smaller.");
  }

  const ext = path.extname(String(file.originalname || "")).toLowerCase();
  if (ext !== ".pdf") {
    throw new AppError(400, "Only .pdf resume files are allowed.");
  }

  if (file.mimetype !== "application/pdf") {
    throw new AppError(400, "Invalid file type. Only application/pdf files are allowed.");
  }

  const header = file.buffer.subarray(0, 5).toString("ascii");
  if (header !== "%PDF-") {
    throw new AppError(400, "Invalid PDF file content. File must be a valid PDF document.");
  }
}

function assertUserOwnedPath(storagePath, authUserId) {
  if (
    typeof storagePath !== "string" ||
    !storagePath.startsWith(`${authUserId}/`) ||
    storagePath.includes("..")
  ) {
    throw new AppError(403, "Access denied to the requested resume path.");
  }
}

async function uploadResume({ profileId, authUserId, file }) {
  validatePdfFile(file);

  const currentRes = await query(
    "SELECT resume_storage_path FROM public.student_profiles WHERE id = $1 AND auth_user_id = $2",
    [profileId, authUserId]
  );
  if (!currentRes.rows[0]) {
    throw new AppError(404, "Student profile not found.");
  }

  const oldStoragePath = currentRes.rows[0].resume_storage_path;
  const displayName = sanitizeResumeFilename(file.originalname);
  const newStoragePath = `${authUserId}/${crypto.randomUUID()}.pdf`;

  const admin = createSupabaseAdminClient();
  const { error: uploadError } = await admin.storage
    .from(RESUME_BUCKET)
    .upload(newStoragePath, file.buffer, {
      contentType: "application/pdf",
      upsert: false
    });

  if (uploadError) {
    throw new AppError(502, `Failed to store resume file: ${uploadError.message}`);
  }

  let updatedRow;
  try {
    const updateRes = await query(
      `UPDATE public.student_profiles
       SET resume_file_name = $1,
           resume_file_size = $2,
           resume_uploaded_at = NOW(),
           resume_storage_path = $3
       WHERE id = $4 AND auth_user_id = $5
       RETURNING *`,
      [displayName, file.size, newStoragePath, profileId, authUserId]
    );
    updatedRow = updateRes.rows[0];
    if (!updatedRow) {
      throw new AppError(404, "Student profile not found.");
    }
  } catch (err) {
    await admin.storage.from(RESUME_BUCKET).remove([newStoragePath]).catch(() => {});
    if (err instanceof AppError) throw err;
    throw new AppError(500, "Failed to update resume metadata in profile.");
  }

  if (oldStoragePath && oldStoragePath !== newStoragePath) {
    await admin.storage.from(RESUME_BUCKET).remove([oldStoragePath]).catch((cleanupErr) => {
      console.error("[resume] Failed to remove replaced resume object:", cleanupErr.message);
    });
  }

  return formatProfile(updatedRow);
}

async function downloadResumeFile({ profileId, authUserId }) {
  const res = await query(
    `SELECT resume_file_name, resume_file_size, resume_storage_path
     FROM public.student_profiles
     WHERE id = $1 AND auth_user_id = $2`,
    [profileId, authUserId]
  );

  const row = res.rows[0];
  if (!row || !row.resume_storage_path) {
    throw new AppError(404, "No resume uploaded for this profile.");
  }

  assertUserOwnedPath(row.resume_storage_path, authUserId);

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(RESUME_BUCKET)
    .download(row.resume_storage_path);

  if (error || !data) {
    throw new AppError(404, "Resume file not found in storage.");
  }

  const buffer = Buffer.from(await data.arrayBuffer());
  return {
    buffer,
    fileName: sanitizeResumeFilename(row.resume_file_name || "resume.pdf"),
    fileSize: row.resume_file_size !== null ? Number(row.resume_file_size) : buffer.length
  };
}

async function deleteResume({ profileId, authUserId }) {
  const res = await query(
    `SELECT resume_storage_path
     FROM public.student_profiles
     WHERE id = $1 AND auth_user_id = $2`,
    [profileId, authUserId]
  );

  const row = res.rows[0];
  if (!row || !row.resume_storage_path) {
    throw new AppError(404, "No resume uploaded for this profile.");
  }

  assertUserOwnedPath(row.resume_storage_path, authUserId);

  const updateRes = await query(
    `UPDATE public.student_profiles
     SET resume_file_name = NULL,
         resume_file_size = NULL,
         resume_uploaded_at = NULL,
         resume_storage_path = NULL
     WHERE id = $1 AND auth_user_id = $2
     RETURNING *`,
    [profileId, authUserId]
  );

  const admin = createSupabaseAdminClient();
  await admin.storage.from(RESUME_BUCKET).remove([row.resume_storage_path]).catch((err) => {
    console.error("[resume] Failed to remove deleted resume object:", err.message);
  });

  return formatProfile(updateRes.rows[0]);
}

module.exports = {
  RESUME_BUCKET,
  MAX_RESUME_BYTES,
  sanitizeResumeFilename,
  validatePdfFile,
  uploadResume,
  downloadResumeFile,
  deleteResume
};
