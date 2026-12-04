const { query } = require("../config/db");
const { formatJob } = require("./jobService");
const AppError = require("../utils/appError");
const { requireNonEmptyString } = require("../utils/validators");

async function listSavedJobs(profileId) {
  const result = await query(
    `SELECT sj.id AS saved_id, sj.saved_at, j.*
     FROM public.saved_jobs sj
     JOIN public.jobs j ON j.id = sj.job_id
     WHERE sj.profile_id = $1
     ORDER BY sj.saved_at DESC`,
    [profileId]
  );

  return result.rows.map((row) => ({
    id: row.saved_id,
    jobId: row.id,
    savedAt: row.saved_at,
    job: formatJob(row)
  }));
}

async function saveJob(profileId, jobIdInput) {
  const jobId = requireNonEmptyString(jobIdInput, "jobId", 100);

  const jobCheck = await query("SELECT id FROM public.jobs WHERE id = $1", [jobId]);
  if (!jobCheck.rows[0]) {
    throw new AppError(404, "Job not found.");
  }

  await query(
    `INSERT INTO public.saved_jobs (profile_id, job_id)
     VALUES ($1, $2)
     ON CONFLICT (profile_id, job_id) DO NOTHING`,
    [profileId, jobId]
  );

  const savedRes = await query(
    `SELECT sj.id AS saved_id, sj.saved_at, j.*
     FROM public.saved_jobs sj
     JOIN public.jobs j ON j.id = sj.job_id
     WHERE sj.profile_id = $1 AND sj.job_id = $2`,
    [profileId, jobId]
  );

  const row = savedRes.rows[0];
  return {
    id: row.saved_id,
    jobId: row.id,
    savedAt: row.saved_at,
    job: formatJob(row)
  };
}

async function unsaveJob(profileId, jobIdInput) {
  const jobId = requireNonEmptyString(jobIdInput, "jobId", 100);

  const result = await query(
    `DELETE FROM public.saved_jobs
     WHERE profile_id = $1 AND job_id = $2
     RETURNING id`,
    [profileId, jobId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Saved job not found.");
  }

  return { deleted: true, jobId };
}

module.exports = {
  listSavedJobs,
  saveJob,
  unsaveJob
};
