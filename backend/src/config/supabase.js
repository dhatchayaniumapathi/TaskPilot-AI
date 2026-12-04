const { createClient } = require("@supabase/supabase-js");
const env = require("./env");

const AUTH_CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
};

function normalizeSupabaseBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return trimmed.replace(/\/+$/, "");
  }
}

function assertSupabaseAnonConfig() {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be configured in .env");
  }
}

function assertSupabaseAdminConfig() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in .env");
  }
}

function createSupabaseAnonClient() {
  assertSupabaseAnonConfig();
  return createClient(normalizeSupabaseBaseUrl(env.supabaseUrl), env.supabaseAnonKey, AUTH_CLIENT_OPTIONS);
}

function createSupabaseAdminClient() {
  assertSupabaseAdminConfig();
  return createClient(normalizeSupabaseBaseUrl(env.supabaseUrl), env.supabaseServiceRoleKey, AUTH_CLIENT_OPTIONS);
}

module.exports = {
  createSupabaseAnonClient,
  createSupabaseAdminClient
};
