/**
 * TaskPilot - Backend API Client
 * Uses sessionStorage strictly for the short-lived access token.
 * Never stores passwords or Supabase secrets in frontend code.
 */
(function (window) {
  "use strict";

  const SESSION_TOKEN_KEY = "taskpilot_access_token";
  let unauthorizedHandler = null;

  function getAccessToken() {
    try {
      return window.sessionStorage.getItem(SESSION_TOKEN_KEY) || "";
    } catch {
      return "";
    }
  }

  function setAccessToken(token) {
    try {
      if (token) {
        window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
      } else {
        window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function clearAccessToken() {
    setAccessToken("");
  }

  function setUnauthorizedHandler(fn) {
    unauthorizedHandler = typeof fn === "function" ? fn : null;
  }

  async function request(path, options = {}) {
    const { method = "GET", body = undefined, auth = true } = options;
    const headers = {
      Accept: "application/json"
    };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const token = getAccessToken();
    if (auth && token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await window.fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });

    const rawText = await response.text();
    let data = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { message: rawText };
      }
    }

    if (!response.ok) {
      if (response.status === 401 && token && path !== "/api/auth/login") {
        clearAccessToken();
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
      }
      const message =
        (data && (data.error || data.message)) ||
        `Request failed with status ${response.status}`;
      const err = new Error(message);
      err.status = response.status;
      if (data && data.code) {
        err.code = data.code;
      }
      throw err;
    }

    return data;
  }

  window.TaskPilotAPI = {
    getAccessToken,
    setAccessToken,
    clearAccessToken,
    setUnauthorizedHandler,

    // Auth
    signup: (payload) => request("/api/auth/signup", { method: "POST", body: payload, auth: false }),
    login: (payload) => request("/api/auth/login", { method: "POST", body: payload, auth: false }),
    logout: () => request("/api/auth/logout", { method: "POST", body: {} }),
    getMe: () => request("/api/auth/me"),

    // Jobs (public catalog)
    getJobs: (params = {}) => {
      const qs = new URLSearchParams();
      if (params.search) qs.set("search", params.search);
      if (params.workMode && params.workMode !== "ALL") qs.set("workMode", params.workMode);
      if (params.roleType && params.roleType !== "ALL") qs.set("roleType", params.roleType);
      const queryStr = qs.toString();
      return request(`/api/jobs${queryStr ? `?${queryStr}` : ""}`, { auth: false });
    },
    getJob: (jobId) => request(`/api/jobs/${encodeURIComponent(jobId)}`, { auth: false }),
    aiMatchJob: (jobId) =>
      request(`/api/jobs/${encodeURIComponent(jobId)}/ai-match`, { method: "POST", body: {} }),

    // Profile & Resume
    getProfile: () => request("/api/profile"),
    updateProfile: (payload) => request("/api/profile", { method: "PUT", body: payload }),
    uploadResume: async (file) => {
      const formData = new window.FormData();
      formData.append("resume", file);
      const token = getAccessToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await window.fetch("/api/profile/resume", {
        method: "POST",
        headers,
        body: formData
      });
      const text = await response.text();
      let data = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text };
        }
      }
      if (!response.ok) {
        if (response.status === 401 && token) {
          clearAccessToken();
          if (unauthorizedHandler) unauthorizedHandler();
        }
        const err = new Error((data && (data.error || data.message)) || "Resume upload failed.");
        err.status = response.status;
        throw err;
      }
      return data;
    },
    fetchResumeBlob: async (download = false) => {
      const token = getAccessToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const qs = download ? "?download=1" : "";
      const response = await window.fetch(`/api/profile/resume/file${qs}`, {
        method: "GET",
        headers
      });
      if (!response.ok) {
        if (response.status === 401 && token) {
          clearAccessToken();
          if (unauthorizedHandler) unauthorizedHandler();
        }
        const text = await response.text();
        let message = "Unable to retrieve resume PDF.";
        try {
          const parsed = JSON.parse(text);
          if (parsed && (parsed.error || parsed.message)) {
            message = parsed.error || parsed.message;
          }
        } catch {}
        const err = new Error(message);
        err.status = response.status;
        throw err;
      }
      return response.blob();
    },
    deleteResume: () => request("/api/profile/resume", { method: "DELETE" }),

    // Projects
    getProjects: () => request("/api/projects"),
    createProject: (payload) => request("/api/projects", { method: "POST", body: payload }),
    updateProject: (id, payload) =>
      request(`/api/projects/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
    deleteProject: (id) =>
      request(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" }),

    // Saved Jobs
    getSavedJobs: () => request("/api/saved-jobs"),
    saveJob: (jobId) => request("/api/saved-jobs", { method: "POST", body: { jobId } }),
    unsaveJob: (jobId) =>
      request(`/api/saved-jobs/${encodeURIComponent(jobId)}`, { method: "DELETE" }),

    // Applications
    getApplications: (params = {}) => {
      const qs = new URLSearchParams();
      if (params.status && params.status !== "ALL") qs.set("status", params.status);
      if (params.search) qs.set("search", params.search);
      const queryStr = qs.toString();
      return request(`/api/applications${queryStr ? `?${queryStr}` : ""}`);
    },
    createApplication: (payload) => request("/api/applications", { method: "POST", body: payload }),
    updateApplication: (id, payload) =>
      request(`/api/applications/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
    updateApplicationStatus: (id, status) =>
      request(`/api/applications/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: { status }
      }),
    deleteApplication: (id) =>
      request(`/api/applications/${encodeURIComponent(id)}`, { method: "DELETE" }),

    // Subscriptions
    getSubscriptionPlans: () => request("/api/subscriptions/plans", { auth: false }),
    getCurrentSubscription: () => request("/api/subscriptions/current"),
    updateCurrentSubscription: (planId) =>
      request("/api/subscriptions/current", { method: "PUT", body: { planId } })
  };
})(window);
