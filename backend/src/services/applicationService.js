const { query } = require("../config/db");
const AppError = require("../utils/appError");
const {
  requireUuid,
  requireNonEmptyString,
  optionalString,
  requireEnum,
  parseIsoDate
} = require("../utils/validators");

const APPLICATION_STATUSES = ["Applied", "Pending", "Shortlisted", "Rejected"];
const WORK_MODES = ["Remote", "Hybrid", "On-site"];

function formatApplication(row) {
  const appliedDate =
    row.applied_date instanceof Date
      ? row.applied_date.toISOString().split("T")[0]
      : String(row.applied_date);

  return {
    id: row.id,
    profileId: row.profile_id,
    jobId: row.job_id,
    company: row.company,
    role: row.role,
    location: row.location || "",
    workMode: row.work_mode,
    appliedDate,
    status: row.status,
    notes: row.notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function verifyJobExistsIfProvided(jobId) {
  if (jobId === undefined || jobId === null || jobId === "") {
    return null;
  }
  const cleanJobId = requireNonEmptyString(jobId, "jobId", 100);
  const res = await query("SELECT id FROM public.jobs WHERE id = $1", [cleanJobId]);
  if (!res.rows[0]) {
    throw new AppError(404, "Referenced job not found.");
  }
  return cleanJobId;
}

async function listApplications(profileId, { status, search } = {}) {
  const conditions = ["profile_id = $1"];
  const params = [profileId];

  if (status && status !== "ALL") {
    requireEnum(status, APPLICATION_STATUSES, "status");
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  if (search && String(search).trim()) {
    params.push(`%${String(search).trim()}%`);
    const idx = params.length;
    conditions.push(`(company ILIKE $${idx} OR role ILIKE $${idx})`);
  }

  const result = await query(
    `SELECT *
     FROM public.applications
     WHERE ${conditions.join(" AND ")}
     ORDER BY applied_date DESC, created_at DESC`,
    params
  );

  return result.rows.map(formatApplication);
}

async function createApplication(profileId, payload) {
  const company = requireNonEmptyString(payload.company, "company", 200);
  const role = requireNonEmptyString(payload.role, "role", 200);
  const location = optionalString(payload.location, "location", 200);
  const workMode =
    payload.workMode !== undefined && payload.workMode !== null && payload.workMode !== ""
      ? requireEnum(payload.workMode, WORK_MODES, "workMode")
      : "On-site";
  const appliedDate =
    payload.appliedDate !== undefined && payload.appliedDate !== null && payload.appliedDate !== ""
      ? parseIsoDate(payload.appliedDate, "appliedDate")
      : new Date().toISOString().split("T")[0];
  const status =
    payload.status !== undefined && payload.status !== null && payload.status !== ""
      ? requireEnum(payload.status, APPLICATION_STATUSES, "status")
      : "Applied";
  const notes = optionalString(payload.notes, "notes", 2000);
  const jobId = await verifyJobExistsIfProvided(payload.jobId);

  const result = await query(
    `INSERT INTO public.applications (
       profile_id, job_id, company, role, location, work_mode, applied_date, status, notes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [profileId, jobId, company, role, location, workMode, appliedDate, status, notes]
  );

  return formatApplication(result.rows[0]);
}

async function updateApplication(profileId, appId, payload) {
  const id = requireUuid(appId, "Application ID");
  const company = requireNonEmptyString(payload.company, "company", 200);
  const role = requireNonEmptyString(payload.role, "role", 200);
  const location = optionalString(payload.location, "location", 200);
  const workMode = requireEnum(payload.workMode || "On-site", WORK_MODES, "workMode");
  const appliedDate = parseIsoDate(
    payload.appliedDate || new Date().toISOString().split("T")[0],
    "appliedDate"
  );
  const status = requireEnum(payload.status || "Applied", APPLICATION_STATUSES, "status");
  const notes = optionalString(payload.notes, "notes", 2000);

  let result;
  if (payload.jobId !== undefined) {
    const jobId = await verifyJobExistsIfProvided(payload.jobId);
    result = await query(
      `UPDATE public.applications
       SET job_id = $1,
           company = $2,
           role = $3,
           location = $4,
           work_mode = $5,
           applied_date = $6,
           status = $7,
           notes = $8
       WHERE id = $9 AND profile_id = $10
       RETURNING *`,
      [jobId, company, role, location, workMode, appliedDate, status, notes, id, profileId]
    );
  } else {
    result = await query(
      `UPDATE public.applications
       SET company = $1,
           role = $2,
           location = $3,
           work_mode = $4,
           applied_date = $5,
           status = $6,
           notes = $7
       WHERE id = $8 AND profile_id = $9
       RETURNING *`,
      [company, role, location, workMode, appliedDate, status, notes, id, profileId]
    );
  }

  if (!result.rows[0]) {
    throw new AppError(404, "Application not found.");
  }
  return formatApplication(result.rows[0]);
}

async function updateApplicationStatus(profileId, appId, statusInput) {
  const id = requireUuid(appId, "Application ID");
  const status = requireEnum(statusInput, APPLICATION_STATUSES, "status");

  const result = await query(
    `UPDATE public.applications
     SET status = $1
     WHERE id = $2 AND profile_id = $3
     RETURNING *`,
    [status, id, profileId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Application not found.");
  }
  return formatApplication(result.rows[0]);
}

async function deleteApplication(profileId, appId) {
  const id = requireUuid(appId, "Application ID");

  const result = await query(
    `DELETE FROM public.applications
     WHERE id = $1 AND profile_id = $2
     RETURNING id`,
    [id, profileId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Application not found.");
  }
  return { deleted: true, id };
}

module.exports = {
  APPLICATION_STATUSES,
  WORK_MODES,
  formatApplication,
  listApplications,
  createApplication,
  updateApplication,
  updateApplicationStatus,
  deleteApplication
};
