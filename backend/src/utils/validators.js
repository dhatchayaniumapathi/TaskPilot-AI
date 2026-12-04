const AppError = require("./appError");

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function requireUuid(value, label = "ID") {
  const str = String(value || "").trim();
  if (!UUID_REGEX.test(str)) {
    throw new AppError(400, `${label} must be a valid UUID.`);
  }
  return str;
}

function requireNonEmptyString(value, label, maxLength = 500) {
  if (typeof value !== "string") {
    throw new AppError(400, `${label} must be a string.`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new AppError(400, `${label} is required.`);
  }
  if (trimmed.length > maxLength) {
    throw new AppError(400, `${label} must be at most ${maxLength} characters.`);
  }
  return trimmed;
}

function optionalString(value, label, maxLength = 2000) {
  if (value === undefined || value === null) {
    return "";
  }
  if (typeof value !== "string") {
    throw new AppError(400, `${label} must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new AppError(400, `${label} must be at most ${maxLength} characters.`);
  }
  return trimmed;
}

function requireEnum(value, allowedValues, label) {
  if (typeof value !== "string" || !allowedValues.includes(value)) {
    throw new AppError(400, `${label} must be one of: ${allowedValues.join(", ")}.`);
  }
  return value;
}

function parseOptionalGradYear(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 2000 || parsed > 2100) {
    throw new AppError(400, "Graduation year must be an integer between 2000 and 2100.");
  }
  return parsed;
}

function parseIsoDate(value, label = "Date") {
  if (typeof value !== "string" || !ISO_DATE_REGEX.test(value.trim())) {
    throw new AppError(400, `${label} must be in YYYY-MM-DD format.`);
  }
  const str = value.trim();
  const [year, month, day] = str.split("-").map((part) => Number.parseInt(part, 10));
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    throw new AppError(400, `${label} is not a valid calendar date.`);
  }
  return str;
}

function normalizeSkills(skills) {
  if (skills === undefined || skills === null) {
    return [];
  }
  if (!Array.isArray(skills)) {
    throw new AppError(400, "Skills must be an array of strings.");
  }
  if (skills.length > 50) {
    throw new AppError(400, "At most 50 skills are allowed.");
  }

  const seen = new Set();
  const normalized = [];
  for (const item of skills) {
    if (typeof item !== "string") {
      throw new AppError(400, "Each skill must be a string.");
    }
    const clean = item.trim();
    if (!clean) continue;
    if (clean.length > 80) {
      throw new AppError(400, "Each skill must be at most 80 characters.");
    }
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(clean);
    }
  }
  return normalized;
}

module.exports = {
  requireUuid,
  requireNonEmptyString,
  optionalString,
  requireEnum,
  parseOptionalGradYear,
  parseIsoDate,
  normalizeSkills
};
