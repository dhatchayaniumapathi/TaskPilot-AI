const {
  normalizeEmail,
  verifyAccessToken,
  resolveProfileForAuthUser,
  formatProfile,
  formatSubscription
} = require("../services/authService");
const AppError = require("../utils/appError");

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(401, "Authorization Bearer token is required.");
    }

    const authUser = await verifyAccessToken(token);
    const resolved = await resolveProfileForAuthUser(authUser);

    if (!resolved || !resolved.profileRow) {
      throw new AppError(404, "Student profile not found for authenticated user.");
    }

    req.auth = {
      authUserId: authUser.id,
      email: normalizeEmail(authUser.email),
      accessToken: token
    };
    req.profile = formatProfile(resolved.profileRow);
    req.subscription = formatSubscription(resolved.subRow);

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  extractBearerToken,
  requireAuth
};
