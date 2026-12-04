const { query } = require("../config/db");
const { formatProfile } = require("./authService");
const AppError = require("../utils/appError");
const {
  requireNonEmptyString,
  optionalString,
  parseOptionalGradYear,
  normalizeSkills
} = require("../utils/validators");

async function updateProfile(profileId, payload) {
  const fullName = requireNonEmptyString(payload.fullName, "fullName", 200);
  const phone = optionalString(payload.phone, "phone", 40);
  const gradYear = parseOptionalGradYear(payload.gradYear);
  const education = optionalString(payload.education, "education", 250);
  const college = optionalString(payload.college, "college", 250);
  const cgpa = optionalString(payload.cgpa, "cgpa", 40);
  const skills = normalizeSkills(payload.skills);

  const result = await query(
    `UPDATE public.student_profiles
     SET full_name = $1,
         phone = $2,
         grad_year = $3,
         education = $4,
         college = $5,
         cgpa = $6,
         skills = $7::jsonb
     WHERE id = $8
     RETURNING *`,
    [
      fullName,
      phone,
      gradYear,
      education,
      college,
      cgpa,
      JSON.stringify(skills),
      profileId
    ]
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Student profile not found.");
  }

  return formatProfile(result.rows[0]);
}

module.exports = {
  updateProfile
};
