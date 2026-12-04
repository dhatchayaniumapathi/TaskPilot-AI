const { getPool, query } = require("../config/db");
const { createSupabaseAnonClient, createSupabaseAdminClient } = require("../config/supabase");
const AppError = require("../utils/appError");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function parseOptionalGradYear(gradYear) {
  if (gradYear === undefined || gradYear === null || gradYear === "") {
    return null;
  }
  const parsed = Number.parseInt(gradYear, 10);
  if (!Number.isInteger(parsed) || parsed < 2000 || parsed > 2100) {
    throw new AppError(400, "Graduation year must be an integer between 2000 and 2100.");
  }
  return parsed;
}

function formatProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    authUserId: row.auth_user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || "",
    gradYear: row.grad_year,
    education: row.education || "",
    college: row.college || "",
    cgpa: row.cgpa || "",
    skills: Array.isArray(row.skills) ? row.skills : [],
    resume: row.resume_file_name
      ? {
          fileName: row.resume_file_name,
          fileSize: row.resume_file_size !== null ? Number(row.resume_file_size) : null,
          uploadedAt: row.resume_uploaded_at
        }
      : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function formatSubscription(row) {
  if (!row) return null;
  return {
    planId: row.plan_id,
    planName: row.plan_name,
    priceInr: row.price_inr,
    billingPeriod: row.billing_period,
    status: row.status,
    activatedAt: row.activated_at,
    updatedAt: row.updated_at
  };
}

async function getSubscriptionByProfileId(profileId, dbClient = null) {
  const executor = dbClient ? dbClient.query.bind(dbClient) : query;
  const result = await executor(
    `SELECT us.plan_id, us.status, us.activated_at, us.updated_at,
            sp.name AS plan_name, sp.price_inr, sp.billing_period
     FROM public.user_subscriptions us
     JOIN public.subscription_plans sp ON sp.id = us.plan_id
     WHERE us.profile_id = $1`,
    [profileId]
  );
  return result.rows[0] || null;
}

async function provisionStudentProfile({
  authUserId,
  email,
  fullName,
  education = "",
  gradYear = null
}) {
  const normalizedEmail = normalizeEmail(email);
  const cleanName = String(fullName || "").trim() || normalizedEmail.split("@")[0];
  const cleanEducation = String(education || "").trim();

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO public.student_profiles (
         auth_user_id, full_name, email, education, grad_year
       )
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (auth_user_id) DO NOTHING`,
      [authUserId, cleanName, normalizedEmail, cleanEducation, gradYear]
    );

    const profileRes = await client.query(
      "SELECT * FROM public.student_profiles WHERE auth_user_id = $1",
      [authUserId]
    );
    const profileRow = profileRes.rows[0];
    if (!profileRow) {
      throw new AppError(500, "Failed to load provisioned student profile.");
    }

    await client.query(
      `INSERT INTO public.user_subscriptions (profile_id, plan_id, status)
       VALUES ($1, 'free', 'active')
       ON CONFLICT (profile_id) DO NOTHING`,
      [profileRow.id]
    );

    const subRow = await getSubscriptionByProfileId(profileRow.id, client);

    await client.query("COMMIT");
    return {
      profile: profileRow,
      subscription: subRow
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    if (err && err.code === "23505") {
      throw new AppError(409, "A student profile with this email already exists.");
    }
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(500, "Database error while provisioning student profile.");
  } finally {
    client.release();
  }
}

async function syncProfileEmailIfChanged(profileRow, authEmail) {
  const normalizedAuthEmail = normalizeEmail(authEmail);
  if (!profileRow || !normalizedAuthEmail || profileRow.email === normalizedAuthEmail) {
    return profileRow;
  }

  try {
    const updated = await query(
      `UPDATE public.student_profiles
       SET email = $1
       WHERE id = $2
       RETURNING *`,
      [normalizedAuthEmail, profileRow.id]
    );
    return updated.rows[0] || profileRow;
  } catch (err) {
    if (err && err.code === "23505") {
      throw new AppError(409, "Unable to sync email because it is already in use by another profile.");
    }
    throw new AppError(500, "Failed to synchronize profile email.");
  }
}

async function resolveProfileForAuthUser(authUser) {
  const result = await query(
    "SELECT * FROM public.student_profiles WHERE auth_user_id = $1",
    [authUser.id]
  );

  let profileRow = result.rows[0] || null;
  if (!profileRow) {
    return null;
  }

  profileRow = await syncProfileEmailIfChanged(profileRow, authUser.email);
  const subRow = await getSubscriptionByProfileId(profileRow.id);
  return { profileRow, subRow };
}

function formatSession(session) {
  if (!session) return null;
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at,
    expiresIn: session.expires_in,
    tokenType: session.token_type
  };
}

async function signup({ fullName, email, password, education, gradYear }) {
  const cleanName = String(fullName || "").trim();
  const normalizedEmail = normalizeEmail(email);
  const rawPassword = typeof password === "string" ? password : "";

  if (!cleanName) {
    throw new AppError(400, "Full name is required.");
  }
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError(400, "A valid email address is required.");
  }
  if (rawPassword.length < 6) {
    throw new AppError(400, "Password must be at least 6 characters long.");
  }

  const parsedGradYear = parseOptionalGradYear(gradYear);
  const supabase = createSupabaseAnonClient();

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: rawPassword,
    options: {
      data: {
        full_name: cleanName
      }
    }
  });

  if (error) {
    const msg = (error.message || "").toLowerCase();
    if (msg.includes("already registered") || msg.includes("already exists")) {
      throw new AppError(409, "An account with this email already exists.");
    }
    throw new AppError(error.status || 400, error.message || "Signup failed.");
  }

  // When email confirmation is enabled, Supabase returns an obfuscated user with empty identities for existing emails
  if (!data || !data.user || (Array.isArray(data.user.identities) && data.user.identities.length === 0)) {
    throw new AppError(409, "An account with this email already exists.");
  }

  let provisioned;
  try {
    provisioned = await provisionStudentProfile({
      authUserId: data.user.id,
      email: data.user.email || normalizedEmail,
      fullName: cleanName,
      education,
      gradYear: parsedGradYear
    });
  } catch (err) {
    // Roll back newly created Supabase Auth user so no orphaned Auth account remains
    try {
      const admin = createSupabaseAdminClient();
      await admin.auth.admin.deleteUser(data.user.id);
    } catch (cleanupErr) {
      console.error("[auth] Failed to roll back Auth user after profile provisioning error:", cleanupErr.message);
    }
    throw err;
  }

  return {
    user: {
      id: data.user.id,
      email: normalizeEmail(data.user.email || normalizedEmail)
    },
    profile: formatProfile(provisioned.profile),
    subscription: formatSubscription(provisioned.subscription),
    session: formatSession(data.session),
    emailConfirmationRequired: !data.session
  };
}

async function login({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const rawPassword = typeof password === "string" ? password : "";

  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError(400, "A valid email address is required.");
  }
  if (!rawPassword) {
    throw new AppError(400, "Password is required.");
  }

  const supabase = createSupabaseAnonClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password: rawPassword
  });

  if (error || !data || !data.user || !data.session) {
    const msg = ((error && error.message) || "").toLowerCase();
    if (msg.includes("email not confirmed")) {
      throw new AppError(403, "Please confirm your email address before logging in.");
    }
    throw new AppError(401, "Invalid email or password.");
  }

  let resolved = await resolveProfileForAuthUser(data.user);
  if (!resolved) {
    const fallbackName =
      (data.user.user_metadata && data.user.user_metadata.full_name) ||
      normalizedEmail.split("@")[0];
    const provisioned = await provisionStudentProfile({
      authUserId: data.user.id,
      email: data.user.email || normalizedEmail,
      fullName: fallbackName
    });
    resolved = {
      profileRow: provisioned.profile,
      subRow: provisioned.subscription
    };
  }

  return {
    user: {
      id: data.user.id,
      email: normalizeEmail(data.user.email || normalizedEmail)
    },
    profile: formatProfile(resolved.profileRow),
    subscription: formatSubscription(resolved.subRow),
    session: formatSession(data.session)
  };
}

async function verifyAccessToken(accessToken) {
  if (!accessToken || typeof accessToken !== "string") {
    throw new AppError(401, "Missing authentication token.");
  }

  const supabase = createSupabaseAnonClient();
  const { data, error } = await supabase.auth.getUser(accessToken);

  if (error || !data || !data.user || !data.user.id) {
    throw new AppError(401, "Invalid or expired authentication token.");
  }

  return data.user;
}

async function logout(accessToken) {
  if (!accessToken) {
    throw new AppError(401, "Missing authentication token.");
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.signOut(accessToken, "global");

  if (error) {
    throw new AppError(502, "Failed to revoke Supabase Auth session.");
  }

  return {
    ok: true,
    message: "Logged out successfully."
  };
}

module.exports = {
  normalizeEmail,
  formatProfile,
  formatSubscription,
  resolveProfileForAuthUser,
  verifyAccessToken,
  signup,
  login,
  logout
};
