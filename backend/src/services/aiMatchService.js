const { GoogleGenAI, Type } = require("@google/genai");
const env = require("../config/env");

const DEFAULT_TIMEOUT_MS = 12000;
const MAX_SKILLS = 30;
const MAX_PROJECTS = 5;
const MAX_JOB_SKILLS = 20;
const VALID_ELIGIBILITY_STATUSES = ["eligible", "ineligible", "unknown"];

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    "matchPercentage",
    "matchedSkills",
    "missingSkills",
    "projectRelevance",
    "strengths",
    "improvementSuggestions",
    "eligibilityStatus",
    "eligibilityExplanation"
  ],
  properties: {
    matchPercentage: {
      type: Type.INTEGER,
      description: "Overall compatibility score from 0 to 100."
    },
    matchedSkills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Job skills verified in the student's skills or projects."
    },
    missingSkills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Required or preferred job skills not evident in the student's profile."
    },
    projectRelevance: {
      type: Type.STRING,
      description: "Concise assessment of how the student's projects relate to this role."
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Key strengths based strictly on the student's verified profile and projects."
    },
    improvementSuggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Actionable, specific steps to improve readiness for this role."
    },
    eligibilityStatus: {
      type: Type.STRING,
      enum: VALID_ELIGIBILITY_STATUSES,
      description: "Batch eligibility verdict: eligible, ineligible, or unknown."
    },
    eligibilityExplanation: {
      type: Type.STRING,
      description: "Short explanation comparing student education/graduation year with job eligibility."
    }
  }
};

function truncateText(value, maxLength) {
  const str = String(value || "").replace(/\s+/g, " ").trim();
  if (str.length <= maxLength) {
    return str;
  }
  return `${str.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
}

function normalizeStringArray(items, maxItems, maxItemLength) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const result = [];

  for (const item of items) {
    if (typeof item !== "string") continue;
    const clean = truncateText(item, maxItemLength);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
    if (result.length >= maxItems) break;
  }
  return result;
}

function parseGradYear(value) {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100 ? parsed : null;
}

function buildSanitizedStudentPayload(student = {}) {
  const rawProjects = Array.isArray(student.projects) ? student.projects : [];
  return {
    education: truncateText(student.education || "", 150),
    gradYear: parseGradYear(student.gradYear),
    skills: normalizeStringArray(student.skills, MAX_SKILLS, 60),
    projects: rawProjects.slice(0, MAX_PROJECTS).map((proj) => ({
      title: truncateText(proj && proj.title ? proj.title : "", 120),
      tech: truncateText(proj && proj.tech ? proj.tech : "", 150),
      description: truncateText(proj && proj.description ? proj.description : "", 350)
    }))
  };
}

function buildSanitizedJobPayload(job = {}) {
  return {
    title: truncateText(job.title || "", 150),
    roleType: truncateText(job.roleType || "", 40),
    workMode: truncateText(job.workMode || "", 40),
    description: truncateText(job.description || "", 800),
    requiredSkills: normalizeStringArray(job.requiredSkills, MAX_JOB_SKILLS, 60),
    preferredSkills: normalizeStringArray(job.preferredSkills, MAX_JOB_SKILLS, 60),
    eligibility: truncateText(job.eligibility || "", 250),
    minGradYear: parseGradYear(job.minGradYear),
    maxGradYear: parseGradYear(job.maxGradYear)
  };
}

function hasSkillMatch(skillName, userSkillsLower) {
  const target = String(skillName || "").toLowerCase().trim();
  if (!target) return false;
  return userSkillsLower.some((us) => {
    if (us === target) return true;
    if (target === "javascript" && us === "js") return true;
    if (target === "js" && us === "javascript") return true;
    if (target.includes(us) || us.includes(target)) return true;
    return false;
  });
}

function evaluateEligibility(studentGradYear, job) {
  const minYear = job.minGradYear;
  const maxYear = job.maxGradYear;

  if (!studentGradYear) {
    return {
      eligibilityStatus: "unknown",
      eligibilityExplanation:
        minYear && maxYear
          ? `Add your graduation year to verify eligibility for the ${minYear}–${maxYear} target batch.`
          : "Add your graduation year and degree details to confirm eligibility."
    };
  }

  if (minYear && maxYear) {
    if (studentGradYear >= minYear && studentGradYear <= maxYear) {
      return {
        eligibilityStatus: "eligible",
        eligibilityExplanation: `Your graduation year (${studentGradYear}) aligns with the ${minYear}–${maxYear} requirement.`
      };
    }
    return {
      eligibilityStatus: "ineligible",
      eligibilityExplanation: `Target batch is ${minYear}–${maxYear}, while your profile lists ${studentGradYear}.`
    };
  }

  return {
    eligibilityStatus: "unknown",
    eligibilityExplanation: `Graduation year ${studentGradYear} noted; review specific degree criteria (${job.eligibility || "see listing"}).`
  };
}

function computeFallbackMatch(studentInput, jobInput) {
  const student = buildSanitizedStudentPayload(studentInput);
  const job = buildSanitizedJobPayload(jobInput);

  const userSkillsLower = student.skills.map((s) => s.toLowerCase());
  const requiredSkills = job.requiredSkills;
  const preferredSkills = job.preferredSkills;

  const matchedRequired = requiredSkills.filter((s) => hasSkillMatch(s, userSkillsLower));
  const missingRequired = requiredSkills.filter((s) => !hasSkillMatch(s, userSkillsLower));
  const matchedPreferred = preferredSkills.filter((s) => hasSkillMatch(s, userSkillsLower));
  const missingPreferred = preferredSkills.filter((s) => !hasSkillMatch(s, userSkillsLower));

  const matchedSkills = normalizeStringArray(
    [...matchedRequired, ...matchedPreferred],
    MAX_JOB_SKILLS,
    60
  );
  const missingSkills = normalizeStringArray(
    [...missingRequired, ...missingPreferred],
    MAX_JOB_SKILLS,
    60
  );

  let percentage = 20;
  if (userSkillsLower.length > 0) {
    const reqRatio = requiredSkills.length > 0 ? matchedRequired.length / requiredSkills.length : 1;
    const prefRatio = preferredSkills.length > 0 ? matchedPreferred.length / preferredSkills.length : 1;
    percentage = Math.round(reqRatio * 75 + prefRatio * 25);
  }

  const eligibility = evaluateEligibility(student.gradYear, job);
  if (eligibility.eligibilityStatus === "ineligible") {
    percentage = Math.max(15, percentage - 15);
  }
  percentage = Math.min(96, Math.max(15, percentage));

  // Assess project relevance using tech/description overlap with job skills
  const allJobSkillsLower = [...requiredSkills, ...preferredSkills].map((s) => s.toLowerCase());
  const relevantProjects = student.projects.filter((proj) => {
    const haystack = `${proj.title} ${proj.tech} ${proj.description}`.toLowerCase();
    return allJobSkillsLower.some((skill) => haystack.includes(skill));
  });

  let projectRelevance = "";
  if (student.projects.length === 0) {
    projectRelevance =
      "No student projects are listed yet. Adding 1–2 practical projects will strengthen your application fit.";
  } else if (relevantProjects.length > 0) {
    const titles = relevantProjects.slice(0, 2).map((p) => p.title).join(" and ");
    projectRelevance = `Your project work (${titles}) demonstrates hands-on overlap with this role's technical stack.`;
  } else {
    projectRelevance = `You have ${student.projects.length} project(s) listed, though none explicitly highlight the core stack requested for ${job.title}.`;
  }

  const strengths = [];
  if (matchedRequired.length > 0) {
    strengths.push(
      `Matches ${matchedRequired.length} of ${requiredSkills.length} required skills (${matchedRequired.join(", ")}).`
    );
  }
  if (matchedPreferred.length > 0) {
    strengths.push(`Includes preferred skills: ${matchedPreferred.join(", ")}.`);
  }
  if (relevantProjects.length > 0) {
    strengths.push(`Relevant practical work in ${relevantProjects[0].title}.`);
  }
  if (eligibility.eligibilityStatus === "eligible") {
    strengths.push(`Graduation batch (${student.gradYear}) meets target eligibility.`);
  }
  if (strengths.length === 0) {
    strengths.push(
      student.education
        ? `Academic background in ${student.education} provides a starting foundation.`
        : "Profile can be strengthened by adding core technical skills and projects."
    );
  }

  const improvementSuggestions = [];
  if (missingRequired.length > 0) {
    improvementSuggestions.push(
      `Prioritize building proficiency in required skills: ${missingRequired.slice(0, 3).join(", ")}.`
    );
  }
  if (student.projects.length === 0 || relevantProjects.length === 0) {
    const targetSkill = missingRequired[0] || requiredSkills[0] || "this role's stack";
    improvementSuggestions.push(
      `Build or document a focused project demonstrating ${targetSkill} in a real workflow.`
    );
  }
  if (missingPreferred.length > 0 && improvementSuggestions.length < 3) {
    improvementSuggestions.push(
      `Consider learning preferred tools such as ${missingPreferred.slice(0, 2).join(", ")} to stand out.`
    );
  }
  if (eligibility.eligibilityStatus === "unknown") {
    improvementSuggestions.push("Add your graduation year to confirm batch eligibility.");
  }
  if (improvementSuggestions.length === 0) {
    improvementSuggestions.push(
      "Tailor your resume summary and cover letter to highlight your matched skills and project outcomes."
    );
  }

  return {
    matchPercentage: percentage,
    matchedSkills,
    missingSkills,
    projectRelevance,
    strengths: strengths.slice(0, 5),
    improvementSuggestions: improvementSuggestions.slice(0, 5),
    eligibilityStatus: eligibility.eligibilityStatus,
    eligibilityExplanation: eligibility.eligibilityExplanation,
    source: "fallback",
    model: null
  };
}

function buildPrompt(student, job) {
  return [
    "Evaluate how well this student matches the target job listing.",
    "Ground every finding strictly in the provided student profile, projects, and job requirements.",
    "Do not invent skills, projects, degrees, or experience that are not present in the input.",
    "Keep matchedSkills and missingSkills concise skill names aligned with the job requirements.",
    "Keep strengths and improvementSuggestions practical, specific, and concise (2 to 4 bullet items each).",
    "",
    "STUDENT PROFILE:",
    JSON.stringify(student),
    "",
    "JOB LISTING:",
    JSON.stringify(job)
  ].join("\n");
}

function parseStrictNonEmptyStringArray(arr, { minItems, maxItems, maxItemLength, fieldName }) {
  if (!Array.isArray(arr)) {
    throw new Error(`Invalid ${fieldName}: expected array`);
  }
  const cleaned = normalizeStringArray(arr, maxItems, maxItemLength);
  if (cleaned.length < minItems) {
    throw new Error(`Invalid ${fieldName}: expected at least ${minItems} item(s)`);
  }
  return cleaned;
}

function validateAiMatchResponse(parsed, student, job) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Invalid AI response: expected JSON object");
  }

  if (typeof parsed.matchPercentage !== "number" || !Number.isFinite(parsed.matchPercentage)) {
    throw new Error("Invalid matchPercentage");
  }
  const matchPercentage = Math.min(100, Math.max(0, Math.round(parsed.matchPercentage)));

  const matchedSkills = parseStrictNonEmptyStringArray(parsed.matchedSkills, {
    minItems: 0,
    maxItems: MAX_JOB_SKILLS,
    maxItemLength: 60,
    fieldName: "matchedSkills"
  });

  const missingSkills = parseStrictNonEmptyStringArray(parsed.missingSkills, {
    minItems: 0,
    maxItems: MAX_JOB_SKILLS,
    maxItemLength: 60,
    fieldName: "missingSkills"
  });

  if (typeof parsed.projectRelevance !== "string" || !parsed.projectRelevance.trim()) {
    throw new Error("Invalid projectRelevance");
  }
  const projectRelevance = truncateText(parsed.projectRelevance, 600);

  const strengths = parseStrictNonEmptyStringArray(parsed.strengths, {
    minItems: 1,
    maxItems: 6,
    maxItemLength: 240,
    fieldName: "strengths"
  });

  const improvementSuggestions = parseStrictNonEmptyStringArray(parsed.improvementSuggestions, {
    minItems: 1,
    maxItems: 6,
    maxItemLength: 240,
    fieldName: "improvementSuggestions"
  });

  if (
    typeof parsed.eligibilityStatus !== "string" ||
    !VALID_ELIGIBILITY_STATUSES.includes(parsed.eligibilityStatus)
  ) {
    throw new Error("Invalid eligibilityStatus");
  }

  if (typeof parsed.eligibilityExplanation !== "string" || !parsed.eligibilityExplanation.trim()) {
    throw new Error("Invalid eligibilityExplanation");
  }

  // Enforce deterministic graduation-year eligibility bounds if concrete bounds exist
  const deterministicEligibility = evaluateEligibility(student.gradYear, job);
  const eligibilityStatus =
    deterministicEligibility.eligibilityStatus !== "unknown"
      ? deterministicEligibility.eligibilityStatus
      : parsed.eligibilityStatus;

  const eligibilityExplanation =
    deterministicEligibility.eligibilityStatus !== "unknown" &&
    parsed.eligibilityStatus !== deterministicEligibility.eligibilityStatus
      ? deterministicEligibility.eligibilityExplanation
      : truncateText(parsed.eligibilityExplanation, 400);

  return {
    matchPercentage,
    matchedSkills,
    missingSkills,
    projectRelevance,
    strengths,
    improvementSuggestions,
    eligibilityStatus,
    eligibilityExplanation,
    source: "gemini",
    model: env.geminiModel
  };
}

function extractResponseText(response) {
  if (!response) return "";
  if (typeof response.text === "string") {
    return response.text;
  }
  const candidates = response.candidates;
  if (Array.isArray(candidates) && candidates[0] && candidates[0].content) {
    const parts = candidates[0].content.parts;
    if (Array.isArray(parts)) {
      return parts.map((p) => (p && typeof p.text === "string" ? p.text : "")).join("");
    }
  }
  return "";
}

async function analyzeJobMatch({
  student,
  job,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  clientFactory = null
} = {}) {
  const sanitizedStudent = buildSanitizedStudentPayload(student);
  const sanitizedJob = buildSanitizedJobPayload(job);

  if (!env.geminiApiKey && !clientFactory) {
    return computeFallbackMatch(sanitizedStudent, sanitizedJob);
  }

  const effectiveTimeoutMs =
    Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  let timerId = null;

  try {
    const ai = clientFactory
      ? clientFactory()
      : new GoogleGenAI({
          apiKey: env.geminiApiKey,
          httpOptions: { timeout: effectiveTimeoutMs }
        });

    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        controller.abort();
        reject(new Error("Gemini request timed out"));
      }, effectiveTimeoutMs);
    });

    const generatePromise = ai.models.generateContent({
      model: env.geminiModel,
      contents: buildPrompt(sanitizedStudent, sanitizedJob),
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        abortSignal: controller.signal
      }
    });

    const response = await Promise.race([generatePromise, timeoutPromise]);
    const rawText = extractResponseText(response).trim();
    if (!rawText) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = JSON.parse(rawText);
    return validateAiMatchResponse(parsed, sanitizedStudent, sanitizedJob);
  } catch (err) {
    const reason = err && err.name === "AbortError" ? "Request timeout" : "API or validation failure";
    console.warn(`[aiMatch] Falling back to rule-based matcher (${reason}).`);
    return computeFallbackMatch(sanitizedStudent, sanitizedJob);
  } finally {
    if (timerId) {
      clearTimeout(timerId);
    }
  }
}

module.exports = {
  DEFAULT_TIMEOUT_MS,
  VALID_ELIGIBILITY_STATUSES,
  buildSanitizedStudentPayload,
  buildSanitizedJobPayload,
  computeFallbackMatch,
  validateAiMatchResponse,
  analyzeJobMatch
};
