const { query } = require("../config/db");
const AppError = require("../utils/appError");
const { requireNonEmptyString, requireEnum } = require("../utils/validators");

const WORK_MODES = ["Remote", "Hybrid", "On-site"];
const ROLE_TYPES = ["Internship", "Entry-Level"];

function formatJob(row) {
  const postedDate =
    row.posted_date instanceof Date
      ? row.posted_date.toISOString().split("T")[0]
      : String(row.posted_date);

  return {
    id: row.id,
    title: row.title,
    company: row.company,
    initials: row.initials,
    color: row.color,
    location: row.location,
    workMode: row.work_mode,
    roleType: row.role_type,
    stipend: row.stipend,
    duration: row.duration,
    eligibility: row.eligibility,
    minGradYear: row.min_grad_year,
    maxGradYear: row.max_grad_year,
    requiredSkills: Array.isArray(row.required_skills) ? row.required_skills : [],
    preferredSkills: Array.isArray(row.preferred_skills) ? row.preferred_skills : [],
    description: row.description,
    responsibilities: Array.isArray(row.responsibilities) ? row.responsibilities : [],
    qualifications: Array.isArray(row.qualifications) ? row.qualifications : [],
    postedDate,
    isDemo: row.is_demo,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function listJobs({ search, workMode, roleType } = {}) {
  const conditions = [];
  const params = [];

  if (workMode && workMode !== "ALL") {
    requireEnum(workMode, WORK_MODES, "workMode");
    params.push(workMode);
    conditions.push(`work_mode = $${params.length}`);
  }

  if (roleType && roleType !== "ALL") {
    requireEnum(roleType, ROLE_TYPES, "roleType");
    params.push(roleType);
    conditions.push(`role_type = $${params.length}`);
  }

  if (search && String(search).trim()) {
    params.push(`%${String(search).trim()}%`);
    const idx = params.length;
    conditions.push(
      `(title ILIKE $${idx} OR company ILIKE $${idx} OR location ILIKE $${idx} OR required_skills::text ILIKE $${idx} OR preferred_skills::text ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await query(
    `SELECT *
     FROM public.jobs
     ${whereClause}
     ORDER BY posted_date DESC, id ASC`,
    params
  );

  return result.rows.map(formatJob);
}

async function getJobById(jobId) {
  const id = requireNonEmptyString(jobId, "Job ID", 100);
  const result = await query("SELECT * FROM public.jobs WHERE id = $1", [id]);
  if (!result.rows[0]) {
    throw new AppError(404, "Job not found.");
  }
  return formatJob(result.rows[0]);
}

module.exports = {
  WORK_MODES,
  ROLE_TYPES,
  formatJob,
  listJobs,
  getJobById
};
