const { query } = require("../config/db");
const AppError = require("../utils/appError");
const { requireUuid, requireNonEmptyString } = require("../utils/validators");

function formatProject(row) {
  return {
    id: row.id,
    profileId: row.profile_id,
    title: row.title,
    tech: row.tech,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function listProjects(profileId) {
  const result = await query(
    `SELECT *
     FROM public.student_projects
     WHERE profile_id = $1
     ORDER BY created_at DESC`,
    [profileId]
  );
  return result.rows.map(formatProject);
}

async function createProject(profileId, payload) {
  const title = requireNonEmptyString(payload.title, "title", 200);
  const tech = requireNonEmptyString(payload.tech, "tech", 300);
  const description = requireNonEmptyString(payload.description, "description", 2000);

  const result = await query(
    `INSERT INTO public.student_projects (profile_id, title, tech, description)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [profileId, title, tech, description]
  );
  return formatProject(result.rows[0]);
}

async function updateProject(profileId, projectId, payload) {
  const id = requireUuid(projectId, "Project ID");
  const title = requireNonEmptyString(payload.title, "title", 200);
  const tech = requireNonEmptyString(payload.tech, "tech", 300);
  const description = requireNonEmptyString(payload.description, "description", 2000);

  const result = await query(
    `UPDATE public.student_projects
     SET title = $1,
         tech = $2,
         description = $3
     WHERE id = $4 AND profile_id = $5
     RETURNING *`,
    [title, tech, description, id, profileId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Project not found.");
  }
  return formatProject(result.rows[0]);
}

async function deleteProject(profileId, projectId) {
  const id = requireUuid(projectId, "Project ID");

  const result = await query(
    `DELETE FROM public.student_projects
     WHERE id = $1 AND profile_id = $2
     RETURNING id`,
    [id, profileId]
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Project not found.");
  }
  return { deleted: true, id };
}

module.exports = {
  formatProject,
  listProjects,
  createProject,
  updateProject,
  deleteProject
};
