/**
 * TaskPilot - AI-Powered Job Application Assistant
 * Core Application Logic (Vanilla JavaScript + Express/Supabase Backend APIs)
 */

(function () {
  "use strict";

  const API = window.TaskPilotAPI;

  function createEmptyProfile() {
    return {
      id: null,
      authUserId: null,
      fullName: "",
      email: "",
      phone: "",
      gradYear: "",
      education: "",
      college: "",
      cgpa: "",
      skills: [],
      projects: [],
      resume: null
    };
  }

  // Application State
  const state = {
    currentView: "profile",
    lastWorkspaceView: "profile",
    isAuthenticated: false,
    authMode: "login",
    pendingAuthAlert: null,
    jobs: [],
    plans: [],
    catalogsLoaded: false,
    loading: {
      jobs: false,
      workspace: false
    },
    profile: createEmptyProfile(),
    savedJobIds: [],
    applications: [],
    subscription: {
      plan: "free",
      planName: "FREE",
      priceInr: 0,
      status: "active",
      updatedAt: null
    },
    filter: {
      search: "",
      workMode: "ALL",
      roleType: "ALL",
      savedOnly: false,
      highMatchOnly: false
    },
    trackerFilter: {
      status: "ALL",
      search: ""
    },
    selectedJobForResumeId: null,
    pendingPlanToActivate: null,
    aiMatchCache: {},
    aiMatchErrors: {},
    aiMatchLoadingJobId: null,
    activeDetailJobId: null
  };

  // ============================================================================
  // INITIALIZATION
  // ============================================================================
  document.addEventListener("DOMContentLoaded", async () => {
    API.setUnauthorizedHandler(handleSessionExpired);

    setupNavigation();
    setupAuth();
    setupProfileForm();
    setupSkillsTagInput();
    setupResumeUpload();
    setupJobMatching();
    setupResumeAssistant();
    setupTracker();
    setupSubscription();
    setupModalHandlers();

    // Capture requested hash before enforcing auth routing
    const initialHash = window.location.hash.replace("#", "").trim();
    const workspaceViews = ["profile", "jobs", "resume", "tracker", "subscription"];
    const hasToken = Boolean(API.getAccessToken());

    if (hasToken && workspaceViews.includes(initialHash)) {
      state.lastWorkspaceView = initialHash;
    } else if (!hasToken && initialHash === "subscription") {
      state.lastWorkspaceView = "subscription";
    }

    window.addEventListener("hashchange", handleHashChange);

    syncAuthUI();
    syncProfileUI();
    renderTracker();
    renderSubscriptionUI();

    if (hasToken) {
      await loadAuthenticatedWorkspace();
    } else {
      const authStartView = initialHash === "signup" ? "signup" : "login";
      navigateTo(authStartView, initialHash !== "login" && initialHash !== "signup");
    }
  });

  // ============================================================================
  // BACKEND HYDRATION & SESSION HELPERS
  // ============================================================================
  let publicCatalogsPromise = null;

  async function loadPublicCatalogs() {
    if (state.catalogsLoaded) {
      return;
    }
    if (publicCatalogsPromise) {
      return publicCatalogsPromise;
    }

    state.loading.jobs = true;
    renderJobs();

    publicCatalogsPromise = (async () => {
      try {
        const [jobsRes, plansRes] = await Promise.all([
          API.getJobs(),
          API.getSubscriptionPlans()
        ]);
        state.jobs = Array.isArray(jobsRes && jobsRes.jobs) ? jobsRes.jobs : [];
        state.plans = Array.isArray(plansRes && plansRes.plans) ? plansRes.plans : [];
        state.catalogsLoaded = true;
      } catch (err) {
        showToast(err.message || "Unable to load jobs catalog from server.", "error");
      } finally {
        state.loading.jobs = false;
        publicCatalogsPromise = null;
        renderJobs();
        populateResumeJobDropdown();
        renderResumeGenerator();
        renderSubscriptionUI();
      }
    })();

    return publicCatalogsPromise;
  }

  async function loadAuthenticatedWorkspace() {
    state.loading.workspace = true;
    try {
      const [profileRes, projectsRes, savedRes, appsRes, subRes] = await Promise.all([
        API.getProfile(),
        API.getProjects(),
        API.getSavedJobs(),
        API.getApplications(),
        API.getCurrentSubscription()
      ]);

      const prof = (profileRes && profileRes.profile) || createEmptyProfile();
      prof.gradYear = prof.gradYear ? String(prof.gradYear) : "";
      prof.projects = Array.isArray(projectsRes && projectsRes.projects)
        ? projectsRes.projects
        : [];

      state.isAuthenticated = true;
      state.profile = prof;
      clearAiMatchCache();
      state.savedJobIds = Array.isArray(savedRes && savedRes.savedJobs)
        ? savedRes.savedJobs.map((item) => item.jobId)
        : [];
      state.applications = Array.isArray(appsRes && appsRes.applications)
        ? appsRes.applications
        : [];

      if (subRes && subRes.subscription) {
        state.subscription = {
          plan: subRes.subscription.planId || "free",
          planName: subRes.subscription.planName || "FREE",
          priceInr: subRes.subscription.priceInr || 0,
          status: subRes.subscription.status || "active",
          updatedAt: subRes.subscription.updatedAt || null
        };
      }

      await loadPublicCatalogs();
    } catch (err) {
      if (err.status !== 401) {
        showToast(err.message || "Failed to load your workspace data.", "error");
      }
      resetAuthenticatedState();
    } finally {
      state.loading.workspace = false;
      syncAuthUI();
      syncProfileUI();
      renderJobs();
      populateResumeJobDropdown();
      renderResumeGenerator();
      renderTracker();
      renderSubscriptionUI();
      if (state.isAuthenticated) {
        const currentHash = window.location.hash.replace("#", "").trim();
        const isAuthView = state.currentView === "login" || state.currentView === "signup";
        const isAuthHash = currentHash === "login" || currentHash === "signup";
        const targetView = isAuthView
          ? state.lastWorkspaceView || "profile"
          : isAuthHash
          ? "profile"
          : state.lastWorkspaceView || "profile";
        navigateTo(targetView, isAuthView || isAuthHash);
      } else {
        state.lastWorkspaceView = "profile";
        navigateTo("login", true);
      }
    }
  }

  function resetAuthenticatedState() {
    state.isAuthenticated = false;
    state.profile = createEmptyProfile();
    clearAiMatchCache();
    state.savedJobIds = [];
    state.applications = [];
    state.subscription = {
      plan: "free",
      planName: "FREE",
      priceInr: 0,
      status: "active",
      updatedAt: null
    };
  }

  function handleSessionExpired() {
    if (!state.isAuthenticated) return;
    resetAuthenticatedState();
    syncAuthUI();
    syncProfileUI();
    renderJobs();
    populateResumeJobDropdown();
    renderResumeGenerator();
    renderTracker();
    renderSubscriptionUI();
    showToast("Your session has expired. Please log in again.", "info");
    openAuthModal("login");
  }

  function requireAuthenticatedAction(message = "Please sign in to save changes to your account.") {
    if (state.isAuthenticated) {
      return true;
    }
    showToast(message, "info");
    openAuthPage("login", message);
    return false;
  }

  // ============================================================================
  // AUTHENTICATION PAGES (LOGIN & SIGN UP) & SESSION CONTROLS
  // ============================================================================
  function setupAuth() {
    const openLoginBtn = document.getElementById("openLoginPageBtn");
    const openSignupBtn = document.getElementById("openSignupPageBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const tabsContainer = document.getElementById("authModeTabs");
    const switchLinkBtn = document.getElementById("authSwitchLinkBtn");
    const togglePwdBtn = document.getElementById("toggleAuthPasswordBtn");
    const authForm = document.getElementById("authForm");

    if (openLoginBtn) {
      openLoginBtn.addEventListener("click", () => openAuthPage("login"));
    }

    if (openSignupBtn) {
      openSignupBtn.addEventListener("click", () => openAuthPage("signup"));
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", handleLogout);
    }

    if (tabsContainer) {
      tabsContainer.addEventListener("click", (e) => {
        const tab = e.target.closest(".auth-tab");
        if (!tab) return;
        const mode = tab.getAttribute("data-auth-mode");
        if (mode) {
          state.pendingAuthAlert = null;
          clearAuthAlert();
          navigateTo(mode);
        }
      });
    }

    if (switchLinkBtn) {
      switchLinkBtn.addEventListener("click", () => {
        const nextMode = state.authMode === "login" ? "signup" : "login";
        state.pendingAuthAlert = null;
        clearAuthAlert();
        navigateTo(nextMode);
      });
    }

    if (togglePwdBtn) {
      togglePwdBtn.addEventListener("click", toggleAuthPasswordVisibility);
    }

    if (authForm) {
      authForm.addEventListener("submit", (e) => {
        e.preventDefault();
        handleAuthSubmit();
      });
    }
  }

  function toggleAuthPasswordVisibility() {
    const pwdInput = document.getElementById("authPasswordInput");
    const toggleBtn = document.getElementById("toggleAuthPasswordBtn");
    const iconOpen = document.getElementById("toggleAuthPasswordIconOpen");
    const iconClosed = document.getElementById("toggleAuthPasswordIconClosed");
    if (!pwdInput || !toggleBtn) return;

    const showing = pwdInput.type === "text";
    pwdInput.type = showing ? "password" : "text";
    toggleBtn.setAttribute("aria-pressed", String(!showing));
    toggleBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    if (iconOpen) iconOpen.style.display = showing ? "block" : "none";
    if (iconClosed) iconClosed.style.display = showing ? "none" : "block";
  }

  function resetAuthPasswordVisibility() {
    const pwdInput = document.getElementById("authPasswordInput");
    const toggleBtn = document.getElementById("toggleAuthPasswordBtn");
    const iconOpen = document.getElementById("toggleAuthPasswordIconOpen");
    const iconClosed = document.getElementById("toggleAuthPasswordIconClosed");
    if (pwdInput) pwdInput.type = "password";
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-pressed", "false");
      toggleBtn.setAttribute("aria-label", "Show password");
    }
    if (iconOpen) iconOpen.style.display = "block";
    if (iconClosed) iconClosed.style.display = "none";
  }

  function syncAuthUI() {
    const openLoginBtn = document.getElementById("openLoginPageBtn");
    const openSignupBtn = document.getElementById("openSignupPageBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const emailInput = document.getElementById("profileEmail");
    const emailHint = document.getElementById("profileEmailHint");

    if (openLoginBtn) {
      openLoginBtn.style.display = state.isAuthenticated ? "none" : "inline-flex";
    }
    if (openSignupBtn) {
      openSignupBtn.style.display = state.isAuthenticated ? "none" : "inline-flex";
    }
    if (logoutBtn) {
      logoutBtn.style.display = state.isAuthenticated ? "inline-flex" : "none";
    }
    if (emailInput) {
      emailInput.readOnly = state.isAuthenticated;
    }
    if (emailHint) {
      emailHint.textContent = state.isAuthenticated
        ? "Account email is managed via Supabase Auth."
        : "Sign in or create an account to sync your profile.";
    }
  }

  function setAuthMode(mode) {
    state.authMode = mode === "signup" ? "signup" : "login";
    const isSignup = state.authMode === "signup";

    document.querySelectorAll("#authModeTabs .auth-tab").forEach((tab) => {
      const isActive = tab.getAttribute("data-auth-mode") === state.authMode;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });

    const brandHeadline = document.getElementById("authBrandHeadline");
    const brandDesc = document.getElementById("authBrandDesc");
    const titleEl = document.getElementById("authPageTitle");
    const subtitleEl = document.getElementById("authPageSubtitle");
    const signupFields = document.getElementById("authSignupFields");
    const submitBtn = document.getElementById("authSubmitBtn");
    const passwordInput = document.getElementById("authPasswordInput");
    const passwordHint = document.getElementById("authPasswordHint");
    const switchPrompt = document.getElementById("authSwitchPrompt");
    const switchLink = document.getElementById("authSwitchLinkBtn");

    if (brandHeadline) {
      brandHeadline.textContent = isSignup
        ? "Launch your internship & placement search"
        : "Welcome back to your career workspace";
    }
    if (brandDesc) {
      brandDesc.textContent = isSignup
        ? "Create your student profile once to match jobs, securely store your PDF resume, and track every application."
        : "Access your synced student profile, real-time job match scores, secure PDF resume storage, and application tracker.";
    }
    if (titleEl) {
      titleEl.textContent = isSignup ? "Create your TaskPilot account" : "Sign in to your account";
    }
    if (subtitleEl) {
      subtitleEl.textContent = isSignup
        ? "Set up your student account in seconds. No payment details required."
        : "Enter your email and password to access your TaskPilot workspace.";
    }
    if (signupFields) {
      signupFields.style.display = isSignup ? "block" : "none";
    }
    if (submitBtn) {
      submitBtn.textContent = isSignup ? "Create Account" : "Log In";
    }
    if (passwordInput) {
      passwordInput.setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
    }
    if (passwordHint) {
      passwordHint.textContent = isSignup
        ? "Use at least 6 characters for your account password."
        : "Minimum 6 characters.";
    }
    if (switchPrompt) {
      switchPrompt.textContent = isSignup ? "Already have an account?" : "New to TaskPilot?";
    }
    if (switchLink) {
      switchLink.textContent = isSignup ? "Log in" : "Create an account";
    }

    resetAuthPasswordVisibility();
    if (state.pendingAuthAlert) {
      showAuthAlert(state.pendingAuthAlert.message, state.pendingAuthAlert.type);
    } else {
      clearAuthAlert();
    }
  }

  function showAuthAlert(message, type = "error") {
    const alertEl = document.getElementById("authFormAlert");
    if (!alertEl) return;
    alertEl.textContent = message;
    alertEl.className = `auth-alert ${type}`;
    alertEl.style.display = "block";
  }

  function clearAuthAlert() {
    const alertEl = document.getElementById("authFormAlert");
    if (!alertEl) return;
    alertEl.style.display = "none";
    alertEl.textContent = "";
  }

  function openAuthPage(mode = "login", infoMessage = "") {
    const targetMode = mode === "signup" ? "signup" : "login";
    state.pendingAuthAlert = infoMessage
      ? { message: infoMessage, type: "info" }
      : null;
    navigateTo(targetMode);
    const emailInput = document.getElementById("authEmailInput");
    const fullNameInput = document.getElementById("authFullNameInput");
    if (targetMode === "signup" && fullNameInput && !(emailInput && emailInput.value)) {
      fullNameInput.focus();
    } else if (emailInput) {
      emailInput.focus();
    }
  }

  window.openAuthModal = openAuthPage;

  async function handleAuthSubmit() {
    state.pendingAuthAlert = null;
    clearAuthAlert();

    const submitBtn = document.getElementById("authSubmitBtn");
    const emailInput = document.getElementById("authEmailInput");
    const passwordInput = document.getElementById("authPasswordInput");
    const fullNameInput = document.getElementById("authFullNameInput");
    const educationInput = document.getElementById("authEducationInput");
    const gradYearInput = document.getElementById("authGradYearInput");

    const email = (emailInput.value || "").trim().toLowerCase();
    const password = passwordInput.value || "";

    if (!email || !email.includes("@")) {
      showAuthAlert("Please enter a valid email address.", "error");
      emailInput.focus();
      return;
    }
    if (password.length < 6) {
      showAuthAlert("Password must be at least 6 characters long.", "error");
      passwordInput.focus();
      return;
    }

    if (state.authMode === "signup") {
      const fullName = (fullNameInput.value || "").trim();
      const education = (educationInput.value || "").trim();
      const gradYear = gradYearInput.value || "";

      if (!fullName) {
        showAuthAlert("Please enter your full name.", "error");
        fullNameInput.focus();
        return;
      }

      setButtonLoading(submitBtn, true, "Creating account...");
      try {
        const res = await API.signup({ fullName, email, password, education, gradYear });
        passwordInput.value = "";
        resetAuthPasswordVisibility();

        if (res && res.session && res.session.accessToken) {
          API.setAccessToken(res.session.accessToken);
          await loadAuthenticatedWorkspace();
          if (state.isAuthenticated) {
            showToast("Account created and signed in!", "success");
          }
        } else {
          emailInput.value = email;
          state.pendingAuthAlert = {
            message: "Account created! Please check your email to verify your account.",
            type: "info"
          };
          navigateTo("login", true);
          showToast("Account created. Verify your email to log in.", "success");
        }
      } catch (err) {
        showAuthAlert(err.message || "Signup failed.", "error");
      } finally {
        setButtonLoading(submitBtn, false);
      }
    } else {
      setButtonLoading(submitBtn, true, "Signing in...");
      try {
        const res = await API.login({ email, password });
        passwordInput.value = "";
        resetAuthPasswordVisibility();

        if (!res || !res.session || !res.session.accessToken) {
          throw new Error("Login succeeded without a session token.");
        }

        API.setAccessToken(res.session.accessToken);
        await loadAuthenticatedWorkspace();
        if (state.isAuthenticated) {
          showToast(`Welcome back, ${state.profile.fullName || email}!`, "success");
        }
      } catch (err) {
        showAuthAlert(err.message || "Invalid email or password.", "error");
      } finally {
        setButtonLoading(submitBtn, false);
      }
    }
  }

  function clearAuthFormInputs() {
    const ids = [
      "authFullNameInput",
      "authEducationInput",
      "authGradYearInput",
      "authEmailInput",
      "authPasswordInput"
    ];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
  }

  async function handleLogout() {
    const logoutBtn = document.getElementById("logoutBtn");
    setButtonLoading(logoutBtn, true, "Logging out...");
    try {
      if (API.getAccessToken()) {
        await API.logout().catch(() => {});
      }
    } finally {
      API.clearAccessToken();
      resetAuthenticatedState();
      state.lastWorkspaceView = "profile";
      clearAuthFormInputs();
      resetAuthPasswordVisibility();
      setButtonLoading(logoutBtn, false);
      syncAuthUI();
      syncProfileUI();
      renderJobs();
      populateResumeJobDropdown();
      renderResumeGenerator();
      renderTracker();
      renderSubscriptionUI();
      navigateTo("login", true);
      showToast("Logged out successfully.", "info");
    }
  }

  // ============================================================================
  // NAVIGATION ROUTER
  // ============================================================================
  function setupNavigation() {
    const navLinks = document.querySelectorAll(".sidebar-nav .nav-link");
    navLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        const viewId = link.getAttribute("data-view");
        if (viewId) {
          e.preventDefault();
          navigateTo(viewId);
        }
      });
    });

    // Mobile menu toggle
    const mobileBtn = document.getElementById("mobileMenuBtn");
    const sidebar = document.getElementById("sidebar");
    if (mobileBtn && sidebar) {
      mobileBtn.addEventListener("click", () => {
        sidebar.classList.toggle("mobile-open");
      });

      document.addEventListener("click", (e) => {
        if (
          sidebar.classList.contains("mobile-open") &&
          !sidebar.contains(e.target) &&
          !mobileBtn.contains(e.target)
        ) {
          sidebar.classList.remove("mobile-open");
        }
      });
    }
  }

  function handleHashChange() {
    const hash = window.location.hash.replace("#", "").trim();
    const validViews = ["profile", "jobs", "resume", "tracker", "subscription", "login", "signup"];
    if (!validViews.includes(hash)) {
      return;
    }
    if (hash === state.currentView) {
      if ((hash !== "login" && hash !== "signup") || state.authMode === hash) {
        return;
      }
    }
    navigateTo(hash, false);
  }

  window.navigateTo = function (viewId, updateHash = true) {
    const authPage = document.getElementById("authPage");
    const appShell = document.querySelector(".app-shell");
    const demoBanner = document.getElementById("demoBanner");

    if (!state.isAuthenticated && viewId !== "login" && viewId !== "signup") {
      if (viewId === "subscription") {
        state.lastWorkspaceView = "subscription";
      } else {
        state.lastWorkspaceView = "profile";
      }
      navigateTo("login", true);
      return;
    }

    if (viewId === "login" || viewId === "signup") {
      if (state.isAuthenticated) {
        navigateTo("profile", true);
        return;
      }

      state.currentView = viewId;
      if (appShell) appShell.classList.add("app-hidden");
      if (demoBanner) demoBanner.classList.add("app-hidden");
      if (authPage) authPage.classList.add("active");
      setAuthMode(viewId);

      if (updateHash) {
        window.location.hash = `#${viewId}`;
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    state.lastWorkspaceView = viewId;
    state.currentView = viewId;

    if (authPage) authPage.classList.remove("active");
    if (appShell) appShell.classList.remove("app-hidden");
    if (demoBanner) demoBanner.classList.remove("app-hidden");

    document.querySelectorAll(".sidebar-nav .nav-link").forEach((link) => {
      if (link.getAttribute("data-view") === viewId) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });

    document.querySelectorAll(".app-view").forEach((view) => {
      view.classList.remove("active");
    });
    const targetSection = document.getElementById(`view-${viewId}`);
    if (targetSection) {
      targetSection.classList.add("active");
    }

    const titles = {
      profile: "Student Profile",
      jobs: "Job Matching & Eligibility",
      resume: "AI Resume & Application Assistant",
      tracker: "Application Tracker",
      subscription: "Subscription Plans & Pricing"
    };
    const titleEl = document.getElementById("pageTitle");
    if (titleEl) {
      titleEl.textContent = titles[viewId] || "Dashboard";
    }

    const sidebar = document.getElementById("sidebar");
    if (sidebar) sidebar.classList.remove("mobile-open");

    if (updateHash) {
      window.location.hash = `#${viewId}`;
    }

    if (viewId === "jobs") {
      renderJobs();
    } else if (viewId === "resume") {
      populateResumeJobDropdown();
      renderResumeGenerator();
    } else if (viewId === "tracker") {
      renderTracker();
    } else if (viewId === "subscription") {
      renderSubscriptionUI();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ============================================================================
  // SECTION 1: STUDENT PROFILE
  // ============================================================================
  function setupProfileForm() {
    const saveBtn = document.getElementById("saveProfileBtn");
    const clearBtn = document.getElementById("clearProfileBtn");

    if (saveBtn) {
      saveBtn.addEventListener("click", saveProfileFromForm);
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", handleClearProfile);
    }

    const openAddProjectBtn = document.getElementById("openAddProjectModalBtn");
    if (openAddProjectBtn) {
      openAddProjectBtn.addEventListener("click", () => {
        if (!requireAuthenticatedAction("Please sign in to add a project.")) return;
        openProjectModal();
      });
    }

    const saveProjBtn = document.getElementById("saveProjectBtn");
    if (saveProjBtn) {
      saveProjBtn.addEventListener("click", handleSaveProject);
    }
  }

  async function handleClearProfile() {
    if (!requireAuthenticatedAction("Please sign in to manage your profile.")) return;
    if (!confirm("Clear your academic details, skills, and resume attachment?")) return;

    const fullName = state.profile.fullName || document.getElementById("profileName").value.trim() || "Student";
    const clearBtn = document.getElementById("clearProfileBtn");
    setButtonLoading(clearBtn, true, "Clearing...");
    try {
      const res = await API.updateProfile({
        fullName,
        phone: "",
        gradYear: null,
        education: "",
        college: "",
        cgpa: "",
        skills: []
      });
      let latestProfile = res.profile;
      if (state.profile.resume) {
        const delRes = await API.deleteResume();
        latestProfile = delRes.profile;
      }
      const existingProjects = state.profile.projects || [];
      state.profile = {
        ...latestProfile,
        gradYear: latestProfile.gradYear ? String(latestProfile.gradYear) : "",
        projects: existingProjects
      };
      clearAiMatchCache();
      syncProfileUI();
      renderJobs();
      renderResumeGenerator();
      showToast("Profile details cleared", "info");
    } catch (err) {
      showToast(err.message || "Failed to clear profile", "error");
    } finally {
      setButtonLoading(clearBtn, false);
    }
  }

  async function saveProfileFromForm() {
    if (!requireAuthenticatedAction("Please sign in to save your profile.")) return;

    const fullName = document.getElementById("profileName").value.trim();
    const phone = document.getElementById("profilePhone").value.trim();
    const gradYear = document.getElementById("profileGradYear").value;
    const education = document.getElementById("profileEducation").value.trim();
    const college = document.getElementById("profileCollege").value.trim();
    const cgpa = document.getElementById("profileCgpa").value.trim();

    if (!fullName) {
      showToast("Please enter your full name", "error");
      document.getElementById("profileName").focus();
      return;
    }
    if (!education) {
      showToast("Please enter your degree / major", "error");
      document.getElementById("profileEducation").focus();
      return;
    }
    if (!gradYear) {
      showToast("Please select your graduation year", "error");
      document.getElementById("profileGradYear").focus();
      return;
    }
    if (state.profile.skills.length === 0) {
      showToast("Please add at least one skill or technology", "error");
      document.getElementById("skillInput").focus();
      return;
    }

    const saveBtn = document.getElementById("saveProfileBtn");
    setButtonLoading(saveBtn, true, "Saving...");
    try {
      const res = await API.updateProfile({
        fullName,
        phone,
        gradYear: Number.parseInt(gradYear, 10),
        education,
        college,
        cgpa,
        skills: state.profile.skills
      });
      const existingProjects = state.profile.projects || [];
      state.profile = {
        ...res.profile,
        gradYear: res.profile.gradYear ? String(res.profile.gradYear) : "",
        projects: existingProjects
      };
      clearAiMatchCache();
      syncProfileUI();
      renderJobs();
      populateResumeJobDropdown();
      renderResumeGenerator();
      showToast("Profile details saved to your TaskPilot account!", "success");
    } catch (err) {
      showToast(err.message || "Failed to save profile", "error");
    } finally {
      setButtonLoading(saveBtn, false);
    }
  }

  function syncProfileUI() {
    const p = state.profile;
    document.getElementById("profileName").value = p.fullName || "";
    document.getElementById("profileEmail").value = p.email || "";
    document.getElementById("profilePhone").value = p.phone || "";
    document.getElementById("profileGradYear").value = p.gradYear ? String(p.gradYear) : "";
    document.getElementById("profileEducation").value = p.education || "";
    document.getElementById("profileCollege").value = p.college || "";
    document.getElementById("profileCgpa").value = p.cgpa || "";

    renderSkillsTags();
    renderProjectsList();
    renderResumeStatus();

    const sidebarName = document.getElementById("sidebarUserName");
    const sidebarSub = document.getElementById("sidebarUserSub");
    const sidebarAvatar = document.getElementById("sidebarAvatar");

    if (state.isAuthenticated && p.fullName) {
      sidebarName.textContent = p.fullName;
      sidebarSub.textContent = p.education
        ? `${p.education} (${p.gradYear || "Student"})`
        : p.email || "Authenticated Student";
      const initials = p.fullName
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
      sidebarAvatar.textContent = initials || "ST";
    } else if (state.isAuthenticated) {
      sidebarName.textContent = p.email || "Student User";
      sidebarSub.textContent = "Complete your profile";
      sidebarAvatar.textContent = "ST";
    } else {
      sidebarName.textContent = "Student User";
      sidebarSub.textContent = "Sign in to continue";
      sidebarAvatar.textContent = "ST";
    }

    computeProfileStrength();
  }

  function computeProfileStrength() {
    const p = state.profile || {};
    const hasText = (val) => typeof val === "string" && val.trim().length > 0;
    const skills = Array.isArray(p.skills)
      ? p.skills.filter((s) => typeof s === "string" && s.trim().length > 0)
      : [];
    const projects = Array.isArray(p.projects) ? p.projects : [];

    let score = 0;
    const tips = [];

    if (hasText(p.fullName)) score += 5;
    else tips.push("Add full name");

    if (hasText(p.email) && p.email.includes("@")) score += 5;
    else tips.push("Sign in with verified email");

    if (hasText(p.phone)) score += 5;
    else tips.push("Add phone number");

    if (hasText(p.education)) score += 10;
    else tips.push("Add degree / major");

    if (p.gradYear !== null && p.gradYear !== undefined && String(p.gradYear).trim() !== "") {
      score += 10;
    } else {
      tips.push("Select graduation year");
    }

    if (hasText(p.college)) score += 5;
    else tips.push("Add college / university");

    if (hasText(p.cgpa)) score += 5;
    else tips.push("Add CGPA / percentage");

    if (skills.length >= 3) {
      score += 25;
    } else if (skills.length > 0) {
      score += 12;
      tips.push("Add at least 3 skills");
    } else {
      tips.push("Add core technical skills");
    }

    if (projects.length >= 1) {
      score += 15;
    } else {
      tips.push("Add at least 1 student project");
    }

    if (p.resume && hasText(p.resume.fileName)) {
      score += 15;
    } else {
      tips.push("Upload PDF resume");
    }

    const scoreText = document.getElementById("profileScoreText");
    const scoreBar = document.getElementById("profileScoreBar");
    const tipsEl = document.getElementById("profileReadinessTips");

    if (scoreText) scoreText.textContent = `${score}%`;
    if (scoreBar) {
      scoreBar.style.width = `${score}%`;
      if (score >= 80) {
        scoreBar.style.background = "var(--teal-500)";
      } else if (score >= 50) {
        scoreBar.style.background = "#d97706";
      } else {
        scoreBar.style.background = "#e11d48";
      }
    }

    if (tipsEl) {
      if (score === 100) {
        tipsEl.textContent = "Your profile is fully complete and optimized for intelligent job matching!";
        tipsEl.style.color = "var(--teal-700)";
      } else if (score === 0) {
        tipsEl.textContent = "Complete your academic details, skills, projects, and resume to build your profile strength.";
        tipsEl.style.color = "var(--text-muted)";
      } else {
        tipsEl.textContent = `To boost matching accuracy: ${tips.join(", ")}.`;
        tipsEl.style.color = "var(--text-muted)";
      }
    }
  }

  // Skills Tag Input Manager
  function setupSkillsTagInput() {
    const input = document.getElementById("skillInput");
    if (!input) return;

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        const val = input.value.trim().replace(/^,+|,+$/g, "");
        if (val) {
          addSkill(val);
          input.value = "";
        }
      } else if (e.key === "Backspace" && !input.value) {
        if (state.profile.skills.length > 0) {
          removeSkill(state.profile.skills.length - 1);
        }
      }
    });

    window.addSkillFromQuickTag = function (skillName) {
      addSkill(skillName);
    };
  }

  function addSkill(skillName) {
    const clean = skillName.trim();
    if (!clean) return;

    const exists = state.profile.skills.some(
      (s) => s.toLowerCase() === clean.toLowerCase()
    );
    if (exists) {
      showToast(`'${clean}' is already in your skills list`, "info");
      return;
    }

    state.profile.skills.push(clean);
    renderSkillsTags();
    computeProfileStrength();
  }

  function removeSkill(index) {
    state.profile.skills.splice(index, 1);
    renderSkillsTags();
    computeProfileStrength();
  }

  function renderSkillsTags() {
    const container = document.getElementById("skillsContainer");
    const input = document.getElementById("skillInput");
    if (!container || !input) return;

    container.querySelectorAll(".skill-tag").forEach((t) => t.remove());

    state.profile.skills.forEach((skill, idx) => {
      const tag = document.createElement("span");
      tag.className = "skill-tag";
      tag.innerHTML = `
        <span>${escapeHTML(skill)}</span>
        <button type="button" class="skill-tag-remove" aria-label="Remove skill">&times;</button>
      `;
      tag.querySelector(".skill-tag-remove").addEventListener("click", () => {
        removeSkill(idx);
      });
      container.insertBefore(tag, input);
    });
  }

  // Projects Manager (Backend CRUD by UUID)
  function renderProjectsList() {
    const container = document.getElementById("projectsListContainer");
    if (!container) return;

    if (!state.profile.projects || state.profile.projects.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 24px 12px; background: var(--bg-page); border: 1px dashed var(--border-light); border-radius: var(--radius-md);">
          <p style="font-size: 0.82rem; color: var(--text-muted);">${
            state.isAuthenticated
              ? "No student projects added yet."
              : "Sign in to save and manage your student projects."
          }</p>
          <button type="button" class="btn btn-outline-teal btn-sm" style="margin-top: 8px;" onclick="openProjectModal()">
            + Add Your First Project
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = state.profile.projects
      .map(
        (proj) => `
        <div class="project-card">
          <div class="project-card-header">
            <div>
              <div class="project-card-title">${escapeHTML(proj.title)}</div>
              <span class="project-tech-badge">${escapeHTML(proj.tech)}</span>
            </div>
            <div style="display: flex; gap: 6px;">
              <button type="button" class="btn btn-outline btn-sm" onclick="editProject('${proj.id}')" title="Edit project">Edit</button>
              <button type="button" class="btn btn-danger-outline btn-sm" onclick="deleteProject('${proj.id}')" title="Delete project">Delete</button>
            </div>
          </div>
          <p class="project-card-desc">${escapeHTML(proj.description)}</p>
        </div>
      `
      )
      .join("");
  }

  window.openProjectModal = function (projectId = null) {
    if (!requireAuthenticatedAction("Please sign in to manage your projects.")) return;

    const modal = document.getElementById("projectModal");
    const titleEl = document.getElementById("projectModalTitle");
    const titleInput = document.getElementById("projectTitleInput");
    const techInput = document.getElementById("projectTechInput");
    const descInput = document.getElementById("projectDescInput");
    const editIdInput = document.getElementById("projectEditId");

    const proj = projectId
      ? state.profile.projects.find((item) => item.id === projectId)
      : null;

    if (proj) {
      titleEl.textContent = "Edit Student Project";
      titleInput.value = proj.title;
      techInput.value = proj.tech;
      descInput.value = proj.description;
      editIdInput.value = proj.id;
    } else {
      titleEl.textContent = "Add Student Project";
      titleInput.value = "";
      techInput.value = "";
      descInput.value = "";
      editIdInput.value = "";
    }

    modal.classList.add("open");
  };

  window.editProject = function (projectId) {
    openProjectModal(projectId);
  };

  window.deleteProject = async function (projectId) {
    if (!requireAuthenticatedAction("Please sign in to delete a project.")) return;
    if (!confirm("Delete this project from your profile?")) return;

    try {
      await API.deleteProject(projectId);
      state.profile.projects = state.profile.projects.filter((p) => p.id !== projectId);
      clearAiMatchCache();
      renderProjectsList();
      computeProfileStrength();
      renderResumeGenerator();
      showToast("Project removed", "info");
    } catch (err) {
      showToast(err.message || "Failed to delete project", "error");
    }
  };

  async function handleSaveProject() {
    if (!requireAuthenticatedAction("Please sign in to save projects.")) return;

    const titleInput = document.getElementById("projectTitleInput");
    const techInput = document.getElementById("projectTechInput");
    const descInput = document.getElementById("projectDescInput");
    const editIdInput = document.getElementById("projectEditId");
    const saveProjBtn = document.getElementById("saveProjectBtn");

    const title = titleInput.value.trim();
    const tech = techInput.value.trim();
    const desc = descInput.value.trim();

    if (!title || !tech || !desc) {
      showToast("Please fill in all project fields", "error");
      return;
    }

    const editId = editIdInput.value;
    setButtonLoading(saveProjBtn, true, "Saving...");
    try {
      if (editId) {
        const res = await API.updateProject(editId, { title, tech, description: desc });
        state.profile.projects = state.profile.projects.map((p) =>
          p.id === editId ? res.project : p
        );
        showToast("Project updated successfully", "success");
      } else {
        const res = await API.createProject({ title, tech, description: desc });
        state.profile.projects.unshift(res.project);
        showToast("New project added to profile", "success");
      }

      clearAiMatchCache();
      renderProjectsList();
      computeProfileStrength();
      renderResumeGenerator();
      closeModal("projectModal");
    } catch (err) {
      showToast(err.message || "Failed to save project", "error");
    } finally {
      setButtonLoading(saveProjBtn, false);
    }
  }

  // Resume PDF Storage (Supabase Storage)
  function setupResumeUpload() {
    const dropzone = document.getElementById("resumeDropzone");
    const fileInput = document.getElementById("resumeFileInput");
    const viewBtn = document.getElementById("viewResumeBtn");
    const downloadBtn = document.getElementById("downloadResumeBtn");
    const replaceBtn = document.getElementById("replaceResumeBtn");
    const removeBtn = document.getElementById("removeResumeBtn");

    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => {
        if (!requireAuthenticatedAction("Please sign in to upload your PDF resume.")) return;
        fileInput.click();
      });

      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });

      dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("dragover");
      });

      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (!requireAuthenticatedAction("Please sign in to upload your PDF resume.")) return;
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          processResumeFile(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
          processResumeFile(e.target.files[0]);
        }
        fileInput.value = "";
      });
    }

    if (viewBtn) {
      viewBtn.addEventListener("click", async () => {
        if (!requireAuthenticatedAction("Please sign in to view your resume.")) return;
        setButtonLoading(viewBtn, true, "Opening...");
        try {
          const blob = await API.fetchResumeBlob(false);
          const url = URL.createObjectURL(blob);
          window.open(url, "_blank", "noopener,noreferrer");
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch (err) {
          showToast(err.message || "Failed to open resume PDF", "error");
        } finally {
          setButtonLoading(viewBtn, false);
        }
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", async () => {
        if (!requireAuthenticatedAction("Please sign in to download your resume.")) return;
        setButtonLoading(downloadBtn, true, "Downloading...");
        try {
          const blob = await API.fetchResumeBlob(true);
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = (state.profile.resume && state.profile.resume.fileName) || "resume.pdf";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        } catch (err) {
          showToast(err.message || "Failed to download resume PDF", "error");
        } finally {
          setButtonLoading(downloadBtn, false);
        }
      });
    }

    if (replaceBtn && fileInput) {
      replaceBtn.addEventListener("click", () => {
        if (!requireAuthenticatedAction("Please sign in to replace your resume.")) return;
        fileInput.click();
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener("click", async () => {
        if (!requireAuthenticatedAction("Please sign in to remove your resume.")) return;
        setButtonLoading(removeBtn, true, "Removing...");
        try {
          const res = await API.deleteResume();
          const existingProjects = state.profile.projects || [];
          state.profile = {
            ...res.profile,
            gradYear: res.profile.gradYear ? String(res.profile.gradYear) : "",
            projects: existingProjects
          };
          renderResumeStatus();
          computeProfileStrength();
          showToast("Resume removed from your profile", "info");
        } catch (err) {
          showToast(err.message || "Failed to remove resume", "error");
        } finally {
          setButtonLoading(removeBtn, false);
        }
      });
    }
  }

  async function processResumeFile(file) {
    if (!requireAuthenticatedAction("Please sign in to upload your PDF resume.")) return;

    const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
    const isPdfMime = !file.type || file.type === "application/pdf";
    if (!isPdfExt || !isPdfMime) {
      showToast("Only PDF (.pdf) resume files are allowed", "error");
      return;
    }

    if (file.size <= 0) {
      showToast("Selected PDF file is empty", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("Resume file must be 5MB or smaller", "error");
      return;
    }

    const replaceBtn = document.getElementById("replaceResumeBtn");
    const browseBtn = document.getElementById("browseResumeBtn");
    setButtonLoading(replaceBtn, true, "Uploading...");
    setButtonLoading(browseBtn, true, "Uploading...");

    try {
      const res = await API.uploadResume(file);
      const existingProjects = state.profile.projects || [];
      state.profile = {
        ...res.profile,
        gradYear: res.profile.gradYear ? String(res.profile.gradYear) : "",
        projects: existingProjects
      };
      renderResumeStatus();
      computeProfileStrength();
      showToast(`Resume '${res.profile.resume.fileName}' uploaded successfully`, "success");
    } catch (err) {
      showToast(err.message || "Failed to upload resume PDF", "error");
    } finally {
      setButtonLoading(replaceBtn, false);
      setButtonLoading(browseBtn, false);
    }
  }

  function renderResumeStatus() {
    const dropzone = document.getElementById("resumeDropzone");
    const statusArea = document.getElementById("resumeStatusArea");
    const fileNameEl = document.getElementById("uploadedFileName");
    const fileMetaEl = document.getElementById("uploadedFileMeta");

    if (!dropzone || !statusArea) return;

    if (state.profile.resume) {
      dropzone.style.display = "none";
      statusArea.style.display = "block";
      fileNameEl.textContent = state.profile.resume.fileName;
      const sizeStr = formatFileSize(state.profile.resume.fileSize);
      const dateStr = state.profile.resume.uploadedAt
        ? `Uploaded on ${new Date(state.profile.resume.uploadedAt).toLocaleDateString()}`
        : "Uploaded";
      fileMetaEl.textContent = sizeStr ? `${sizeStr} • ${dateStr}` : dateStr;
    } else {
      dropzone.style.display = "block";
      statusArea.style.display = "none";
    }
  }

  // ============================================================================
  // SECTION 2: JOB MATCHING ENGINE
  // ============================================================================
  function setupJobMatching() {
    const searchInput = document.getElementById("jobSearchInput");
    const modeSelect = document.getElementById("filterWorkMode");
    const roleSelect = document.getElementById("filterRoleType");
    const savedCheck = document.getElementById("filterSavedOnly");
    const matchCheck = document.getElementById("filterHighMatchOnly");

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.filter.search = e.target.value.toLowerCase().trim();
        renderJobs();
      });
    }
    if (modeSelect) {
      modeSelect.addEventListener("change", (e) => {
        state.filter.workMode = e.target.value;
        renderJobs();
      });
    }
    if (roleSelect) {
      roleSelect.addEventListener("change", (e) => {
        state.filter.roleType = e.target.value;
        renderJobs();
      });
    }
    if (savedCheck) {
      savedCheck.addEventListener("change", (e) => {
        state.filter.savedOnly = e.target.checked;
        renderJobs();
      });
    }
    if (matchCheck) {
      matchCheck.addEventListener("change", (e) => {
        state.filter.highMatchOnly = e.target.checked;
        renderJobs();
      });
    }
  }

  /**
   * Evaluates job compatibility with the user's saved profile
   */
  function evaluateJobMatch(job) {
    const userSkills = (state.profile.skills || []).map((s) => s.toLowerCase().trim());
    const requiredSkills = job.requiredSkills || [];
    const preferredSkills = job.preferredSkills || [];

    const hasSkill = (skillName) => {
      const target = skillName.toLowerCase().trim();
      return userSkills.some((us) => {
        if (us === target) return true;
        if (target === "javascript" && us === "js") return true;
        if (target === "js" && us === "javascript") return true;
        if (target.includes(us) || us.includes(target)) return true;
        return false;
      });
    };

    const matchedRequired = requiredSkills.filter((s) => hasSkill(s));
    const missingRequired = requiredSkills.filter((s) => !hasSkill(s));
    const matchedPreferred = preferredSkills.filter((s) => hasSkill(s));

    let percentage = 0;
    if (userSkills.length === 0) {
      percentage = 20;
    } else {
      const reqRatio = requiredSkills.length > 0 ? matchedRequired.length / requiredSkills.length : 1;
      const prefRatio = preferredSkills.length > 0 ? matchedPreferred.length / preferredSkills.length : 1;
      percentage = Math.round(reqRatio * 75 + prefRatio * 25);
    }

    const userYear = parseInt(state.profile.gradYear, 10);
    let isYearEligible = true;
    let yearVerdict = "";

    if (userYear) {
      if (userYear >= job.minGradYear && userYear <= job.maxGradYear) {
        isYearEligible = true;
        yearVerdict = `Eligible: Your graduation year (${userYear}) aligns with the ${job.minGradYear}–${job.maxGradYear} requirement.`;
      } else {
        isYearEligible = false;
        yearVerdict = `Caution: Batch target is ${job.minGradYear}–${job.maxGradYear}. You entered ${userYear}.`;
        percentage = Math.max(15, percentage - 15);
      }
    } else {
      yearVerdict = "Add your graduation year in Student Profile to verify eligibility criteria.";
    }

    percentage = Math.min(96, Math.max(15, percentage));

    let suitabilityVerdict = "";
    let level = "low";

    if (percentage >= 70) {
      level = "high";
      suitabilityVerdict = `Strong Suitability: You match ${matchedRequired.length} of ${requiredSkills.length} required skills (${matchedRequired.join(", ")}). Your profile is well-aligned for this opportunity.`;
    } else if (percentage >= 45) {
      level = "medium";
      suitabilityVerdict = `Moderate Suitability: You meet ${matchedRequired.length} core skill(s), but would benefit from gaining proficiency in ${missingRequired.slice(0, 2).join(", ")}.`;
    } else {
      level = "low";
      suitabilityVerdict = `Skill Gap Identified: This role expects ${requiredSkills.join(", ")}. Focus on acquiring ${missingRequired.slice(0, 3).join(", ")} before applying.`;
    }

    return {
      percentage,
      level,
      matchedRequired,
      missingRequired,
      matchedPreferred,
      isYearEligible,
      yearVerdict,
      suitabilityVerdict
    };
  }

  function renderJobs() {
    const container = document.getElementById("jobsGridContainer");
    if (!container) return;

    if (state.loading.jobs) {
      container.innerHTML = `<div class="loading-state" style="grid-column: 1 / -1;">Loading job opportunities...</div>`;
      return;
    }

    const allJobs = state.jobs || [];
    const filtered = allJobs.filter((job) => {
      if (state.filter.search) {
        const q = state.filter.search;
        const matchesTitle = job.title.toLowerCase().includes(q);
        const matchesCompany = job.company.toLowerCase().includes(q);
        const matchesSkill = [...job.requiredSkills, ...(job.preferredSkills || [])].some((s) =>
          s.toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesCompany && !matchesSkill) return false;
      }

      if (state.filter.workMode !== "ALL" && job.workMode !== state.filter.workMode) {
        return false;
      }

      if (state.filter.roleType !== "ALL" && job.roleType !== state.filter.roleType) {
        return false;
      }

      if (state.filter.savedOnly && !state.savedJobIds.includes(job.id)) {
        return false;
      }

      if (state.filter.highMatchOnly) {
        const match = evaluateJobMatch(job);
        if (match.percentage < 60) return false;
      }

      return true;
    });

    const countBadge = document.getElementById("sidebarJobCount");
    if (countBadge) countBadge.textContent = allJobs.length;

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-icon">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </div>
          <h4>No jobs match your filters</h4>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Try clearing filters or search keywords to see all available opportunities.</p>
          <button type="button" class="btn btn-outline btn-sm" style="margin-top: 14px;" onclick="resetJobFilters()">Reset Filters</button>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((job) => {
        const match = evaluateJobMatch(job);
        const isSaved = state.savedJobIds.includes(job.id);
        const isAlreadyTracked = state.applications.some((a) => a.jobId === job.id);

        let matchClass = "match-low";
        let fillBg = "#e11d48";
        if (match.level === "high") {
          matchClass = "match-high";
          fillBg = "var(--teal-500)";
        } else if (match.level === "medium") {
          matchClass = "match-medium";
          fillBg = "#d97706";
        }

        return `
          <div class="job-card" id="card-${job.id}">
            <div class="job-card-header">
              <div class="company-logo" style="background-color: ${job.color || "#0f172a"};">
                ${escapeHTML(job.initials || "JB")}
              </div>
              <div class="job-title-group">
                <div class="job-role-title">${escapeHTML(job.title)}</div>
                <div class="job-company-name">${escapeHTML(job.company)} • ${escapeHTML(job.location)}</div>
              </div>
              <button type="button" class="save-job-btn ${isSaved ? "saved" : ""}" onclick="toggleSaveJob('${job.id}')" title="${isSaved ? "Remove from saved" : "Save this job"}">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
              </button>
            </div>

            <div class="job-tags-row">
              <span class="job-badge">${escapeHTML(job.roleType)}</span>
              <span class="job-badge">${escapeHTML(job.workMode)}</span>
              <span class="job-badge job-badge-stipend">${escapeHTML(job.stipend)}</span>
              <span class="job-badge job-badge-eligibility">Batch: ${job.minGradYear}–${job.maxGradYear}</span>
            </div>

            <!-- Match Score Assessment -->
            <div class="match-assessment-box">
              <div class="match-header-row">
                <span style="font-size: 0.78rem; font-weight: 600; color: var(--navy-800);">Profile Match</span>
                <span class="match-score-pill ${matchClass}">
                  <span>${match.percentage}% Fit</span>
                </span>
              </div>
              <div class="match-bar-track">
                <div class="match-bar-fill" style="width: ${match.percentage}%; background-color: ${fillBg};"></div>
              </div>
              <p class="match-reason-text">${escapeHTML(match.suitabilityVerdict)}</p>

              <!-- Skills Comparison Pills -->
              <div class="skills-pill-group">
                ${match.matchedRequired
                  .map((s) => `<span class="skill-match-tag skill-matched">✓ ${escapeHTML(s)}</span>`)
                  .join("")}
                ${match.missingRequired
                  .map((s) => `<span class="skill-match-tag skill-missing">+ Need ${escapeHTML(s)}</span>`)
                  .join("")}
              </div>
            </div>

            <div class="job-card-footer">
              <button type="button" class="btn btn-outline btn-sm" onclick="openJobDetailModal('${job.id}')">Details</button>
              <div style="display: flex; gap: 6px;">
                <button type="button" class="btn btn-outline-teal btn-sm" onclick="customizeResumeForJob('${job.id}')" title="Generate tailored summary & cover letter">
                  <span>Customize Resume</span>
                </button>
                <button type="button" class="btn ${isAlreadyTracked ? "btn-outline" : "btn-primary"} btn-sm" onclick="trackJobDirectly('${job.id}')" ${isAlreadyTracked ? "disabled" : ""}>
                  <span>${isAlreadyTracked ? "Tracked ✓" : "Track"}</span>
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  window.resetJobFilters = function () {
    state.filter = {
      search: "",
      workMode: "ALL",
      roleType: "ALL",
      savedOnly: false,
      highMatchOnly: false
    };
    document.getElementById("jobSearchInput").value = "";
    document.getElementById("filterWorkMode").value = "ALL";
    document.getElementById("filterRoleType").value = "ALL";
    document.getElementById("filterSavedOnly").checked = false;
    document.getElementById("filterHighMatchOnly").checked = false;
    renderJobs();
  };

  window.toggleSaveJob = async function (jobId) {
    if (!requireAuthenticatedAction("Please sign in to bookmark jobs.")) return;

    const isSaved = state.savedJobIds.includes(jobId);
    try {
      if (isSaved) {
        await API.unsaveJob(jobId);
        state.savedJobIds = state.savedJobIds.filter((id) => id !== jobId);
        showToast("Job removed from saved list", "info");
      } else {
        await API.saveJob(jobId);
        if (!state.savedJobIds.includes(jobId)) {
          state.savedJobIds.push(jobId);
        }
        showToast("Job saved to your bookmarks!", "success");
      }
      renderJobs();
    } catch (err) {
      showToast(err.message || "Failed to update saved job", "error");
    }
  };

  window.customizeResumeForJob = function (jobId) {
    state.selectedJobForResumeId = jobId;
    navigateTo("resume");
  };

  window.trackJobDirectly = async function (jobId) {
    if (!requireAuthenticatedAction("Please sign in to track applications.")) return;

    const job = (state.jobs || []).find((j) => j.id === jobId);
    if (!job) return;

    const existing = state.applications.find((a) => a.jobId === jobId);
    if (existing) {
      showToast(`Already tracking application for ${job.company}`, "info");
      return;
    }

    try {
      const res = await API.createApplication({
        jobId: job.id,
        company: job.company,
        role: job.title,
        location: job.location,
        workMode: job.workMode,
        appliedDate: new Date().toISOString().split("T")[0],
        status: "Applied",
        notes: `Applied for ${job.roleType} position via TaskPilot matching.`
      });

      state.applications.unshift(res.application);
      renderJobs();
      renderTracker();
      showToast(`Added '${job.title} at ${job.company}' to Application Tracker!`, "success");
    } catch (err) {
      showToast(err.message || "Failed to add application to tracker", "error");
    }
  };

  function getCurrentUserCacheKeyPart() {
    if (!state.isAuthenticated || !state.profile) return "unauthenticated";
    return state.profile.authUserId || state.profile.id || "authenticated";
  }

  function getAiMatchCacheKey(jobId) {
    return `${getCurrentUserCacheKeyPart()}:${jobId}`;
  }

  function clearAiMatchCache() {
    state.aiMatchCache = {};
    state.aiMatchErrors = {};
    state.aiMatchLoadingJobId = null;
  }

  function formatAiEligibilityLabel(status) {
    if (status === "eligible") return "Eligible";
    if (status === "ineligible") return "Not Eligible";
    return "Eligibility Unknown";
  }

  function renderAiMatchListItems(items, emptyText) {
    if (!Array.isArray(items) || items.length === 0) {
      return `<li>${escapeHTML(emptyText)}</li>`;
    }
    return items.map((item) => `<li>${escapeHTML(item)}</li>`).join("");
  }

  function renderAiMatchResultHTML(result) {
    const percentage = Math.max(0, Math.min(100, Math.round(Number(result.matchPercentage) || 0)));
    const levelClass = percentage >= 70 ? "match-high" : percentage >= 45 ? "match-medium" : "match-low";
    const isGemini = result.source === "gemini";
    const sourceBadgeClass = isGemini ? "source-gemini" : "source-fallback";
    const sourceLabel = isGemini
      ? `Gemini AI${result.model ? ` (${result.model})` : ""}`
      : "Fallback Rule Matcher";
    const eligStatus = ["eligible", "ineligible", "unknown"].includes(result.eligibilityStatus)
      ? result.eligibilityStatus
      : "unknown";

    const matchedTags = Array.isArray(result.matchedSkills) && result.matchedSkills.length > 0
      ? result.matchedSkills.map((s) => `<span class="skill-match-tag skill-matched">${escapeHTML(s)}</span>`).join("")
      : `<span class="ai-match-text">None matched yet</span>`;

    const missingTags = Array.isArray(result.missingSkills) && result.missingSkills.length > 0
      ? result.missingSkills.map((s) => `<span class="skill-match-tag skill-missing">${escapeHTML(s)}</span>`).join("")
      : `<span class="ai-match-text">No missing required skills identified</span>`;

    return `
      <div class="ai-match-card">
        <div class="ai-match-top">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-weight:800; color:var(--navy-900); font-size:0.88rem;">AI Match: ${percentage}%</span>
            <span class="match-score-pill ${levelClass}">${percentage}% MATCH</span>
          </div>
          <div class="ai-match-badges">
            <span class="ai-source-badge ${sourceBadgeClass}">${escapeHTML(sourceLabel)}</span>
            <span class="ai-eligibility-pill ${eligStatus}">${escapeHTML(formatAiEligibilityLabel(eligStatus))}</span>
          </div>
        </div>

        <div class="match-bar-track" style="margin:0;">
          <div class="match-bar-fill ${levelClass}" style="width:${percentage}%;"></div>
        </div>

        <div>
          <div class="ai-match-block-title">Eligibility Assessment</div>
          <div class="ai-match-text">${escapeHTML(result.eligibilityExplanation || "Eligibility details unavailable.")}</div>
        </div>

        <div>
          <div class="ai-match-block-title">Project Relevance</div>
          <div class="ai-match-text">${escapeHTML(result.projectRelevance || "No project relevance summary provided.")}</div>
        </div>

        <div class="ai-match-grid">
          <div>
            <div class="ai-match-block-title">Matched Skills</div>
            <div class="skills-pill-group">${matchedTags}</div>
          </div>
          <div>
            <div class="ai-match-block-title">Missing Skills</div>
            <div class="skills-pill-group">${missingTags}</div>
          </div>
        </div>

        <div class="ai-match-grid">
          <div>
            <div class="ai-match-block-title">Strengths</div>
            <ul class="ai-match-list">${renderAiMatchListItems(result.strengths, "No key strengths highlighted yet.")}</ul>
          </div>
          <div>
            <div class="ai-match-block-title">Improvement Suggestions</div>
            <ul class="ai-match-list">${renderAiMatchListItems(result.improvementSuggestions, "Add more skills or project details for tailored advice.")}</ul>
          </div>
        </div>
      </div>
    `;
  }

  function renderAiMatchSection(jobId) {
    const container = document.getElementById("detailModalAiMatchSection");
    const btn = document.getElementById("analyzeMatchAiBtn");
    if (!container || !btn) return;

    const cacheKey = getAiMatchCacheKey(jobId);
    const isLoading = state.aiMatchLoadingJobId === jobId;
    const anyLoading = Boolean(state.aiMatchLoadingJobId);
    const cachedResult = state.isAuthenticated ? state.aiMatchCache[cacheKey] : null;
    const errorMsg = state.isAuthenticated ? state.aiMatchErrors[cacheKey] : null;

    btn.disabled = anyLoading;
    if (isLoading) {
      btn.textContent = "Analyzing...";
    } else if (errorMsg) {
      btn.textContent = "Retry AI Analysis";
    } else {
      btn.textContent = "Analyze Match with AI";
    }

    if (isLoading) {
      container.innerHTML = `
        <div class="ai-match-loading" role="status" aria-live="polite">
          <span class="ai-spinner" aria-hidden="true"></span>
          <span>Analyzing your skills, projects, and eligibility against this role...</span>
        </div>
      `;
      return;
    }

    if (errorMsg) {
      container.innerHTML = `
        <div class="ai-match-error" role="alert">
          ${escapeHTML(errorMsg)}
        </div>
      `;
      return;
    }

    if (cachedResult) {
      container.innerHTML = renderAiMatchResultHTML(cachedResult);
      return;
    }

    container.innerHTML = `
      <div class="ai-match-text" style="margin-top:8px; color:var(--text-muted);">
        Click "Analyze Match with AI" to compare your saved skills, projects, and graduation year with this job's requirements.
      </div>
    `;
  }

  async function triggerAiJobMatch(jobId) {
    if (!state.isAuthenticated) {
      closeModal("jobDetailModal");
      requireAuthenticatedAction("Please sign in to run AI job match analysis.");
      return;
    }

    if (state.aiMatchLoadingJobId) {
      return;
    }

    const cacheKey = getAiMatchCacheKey(jobId);
    if (state.aiMatchCache[cacheKey]) {
      renderAiMatchSection(jobId);
      return;
    }

    state.aiMatchLoadingJobId = jobId;
    delete state.aiMatchErrors[cacheKey];
    const modal = document.getElementById("jobDetailModal");
    if (state.activeDetailJobId === jobId && modal && modal.classList.contains("open")) {
      renderAiMatchSection(jobId);
    }

    try {
      const res = await API.aiMatchJob(jobId);
      const matchData = res && res.match ? res.match : null;
      if (!matchData) {
        throw new Error("Invalid AI match response from server.");
      }
      if (state.isAuthenticated && getAiMatchCacheKey(jobId) === cacheKey) {
        state.aiMatchCache[cacheKey] = matchData;
      }
    } catch (err) {
      if (state.isAuthenticated && getAiMatchCacheKey(jobId) === cacheKey) {
        state.aiMatchErrors[cacheKey] =
          (err && err.message) || "Failed to analyze job match right now. Please try again.";
      }
    } finally {
      if (state.aiMatchLoadingJobId === jobId) {
        state.aiMatchLoadingJobId = null;
      }
      const activeModal = document.getElementById("jobDetailModal");
      if (state.activeDetailJobId === jobId && activeModal && activeModal.classList.contains("open")) {
        renderAiMatchSection(jobId);
      }
    }
  }

  // Job Detail Modal
  window.openJobDetailModal = function (jobId) {
    const job = (state.jobs || []).find((j) => j.id === jobId);
    if (!job) return;
    state.activeDetailJobId = job.id;

    const modal = document.getElementById("jobDetailModal");
    const logoEl = document.getElementById("detailModalLogo");
    const titleEl = document.getElementById("detailModalTitle");
    const companyEl = document.getElementById("detailModalCompany");
    const tagsEl = document.getElementById("detailModalTags");
    const descEl = document.getElementById("detailModalDesc");
    const respEl = document.getElementById("detailModalResponsibilities");
    const skillsEl = document.getElementById("detailModalSkills");
    const qualEl = document.getElementById("detailModalQualifications");
    const matchEl = document.getElementById("detailModalMatchAssessment");

    logoEl.textContent = job.initials || "JB";
    logoEl.style.backgroundColor = job.color || "#0f172a";
    titleEl.textContent = job.title;
    companyEl.textContent = `${job.company} • ${job.location} • Posted ${formatRelativePostedDate(job.postedDate)}`;

    tagsEl.innerHTML = `
      <span class="job-badge">${escapeHTML(job.roleType)}</span>
      <span class="job-badge">${escapeHTML(job.workMode)}</span>
      <span class="job-badge job-badge-stipend">${escapeHTML(job.stipend)}</span>
      <span class="job-badge">${escapeHTML(job.duration)}</span>
      <span class="job-badge job-badge-eligibility">Batch: ${job.minGradYear}–${job.maxGradYear}</span>
    `;

    descEl.textContent = job.description;

    respEl.innerHTML = (job.responsibilities || [])
      .map((r) => `<li>${escapeHTML(r)}</li>`)
      .join("");

    skillsEl.innerHTML = [
      ...job.requiredSkills.map((s) => `<span class="skill-match-tag skill-matched">${escapeHTML(s)} (Required)</span>`),
      ...(job.preferredSkills || []).map((s) => `<span class="skill-match-tag" style="background:#e2e8f0; color:#334155;">${escapeHTML(s)} (Preferred)</span>`)
    ].join("");

    qualEl.innerHTML = (job.qualifications || [])
      .map((q) => `<li>${escapeHTML(q)}</li>`)
      .join("");

    const match = evaluateJobMatch(job);
    matchEl.innerHTML = `
      <div class="match-header-row">
        <span style="font-weight: 700; color: var(--navy-900); font-size: 0.85rem;">Live Compatibility Check: ${match.percentage}% Match</span>
        <span class="match-score-pill ${match.level === "high" ? "match-high" : match.level === "medium" ? "match-medium" : "match-low"}">
          ${match.level.toUpperCase()} ALIGNMENT
        </span>
      </div>
      <p style="font-size: 0.78rem; color: var(--navy-800); margin-bottom: 6px;">${escapeHTML(match.suitabilityVerdict)}</p>
      <div style="font-size: 0.75rem; color: var(--text-muted);">${escapeHTML(match.yearVerdict)}</div>
      <div class="ai-match-divider">
        <div class="ai-match-toolbar">
          <span class="ai-match-toolbar-title">AI Career Match Analysis</span>
          <button type="button" class="btn btn-primary btn-sm" id="analyzeMatchAiBtn">Analyze Match with AI</button>
        </div>
        <div id="detailModalAiMatchSection"></div>
      </div>
    `;

    const analyzeAiBtn = document.getElementById("analyzeMatchAiBtn");
    if (analyzeAiBtn) {
      analyzeAiBtn.onclick = () => triggerAiJobMatch(job.id);
    }
    renderAiMatchSection(job.id);

    const customizeBtn = document.getElementById("detailModalCustomizeBtn");
    const trackBtn = document.getElementById("detailModalTrackBtn");

    customizeBtn.onclick = () => {
      closeModal("jobDetailModal");
      customizeResumeForJob(job.id);
    };

    trackBtn.onclick = () => {
      trackJobDirectly(job.id);
      closeModal("jobDetailModal");
    };

    modal.classList.add("open");
  };

  // ============================================================================
  // SECTION 3: AI RESUME ASSISTANT (Strict Anti-Hallucination)
  // ============================================================================
  function setupResumeAssistant() {
    const jobSelect = document.getElementById("resumeTargetJobSelect");
    const generateBtn = document.getElementById("generateResumeContentBtn");
    const copySummaryBtn = document.getElementById("copySummaryBtn");
    const copyCoverBtn = document.getElementById("copyCoverLetterBtn");
    const downloadBtn = document.getElementById("downloadPackageBtn");
    const trackBtn = document.getElementById("trackFromResumeBtn");

    if (jobSelect) {
      jobSelect.addEventListener("change", (e) => {
        state.selectedJobForResumeId = e.target.value;
        renderResumeJobSnapshot();
        renderResumeGenerator();
      });
    }

    if (generateBtn) {
      generateBtn.addEventListener("click", () => {
        renderResumeGenerator();
        showToast("Application materials synthesized from your profile data!", "success");
      });
    }

    if (copySummaryBtn) {
      copySummaryBtn.addEventListener("click", () => {
        const text = document.getElementById("generatedResumeSummary").value;
        copyToClipboard(text, "Resume Summary copied to clipboard!");
      });
    }

    if (copyCoverBtn) {
      copyCoverBtn.addEventListener("click", () => {
        const text = document.getElementById("generatedCoverLetter").value;
        copyToClipboard(text, "Cover Letter copied to clipboard!");
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", downloadApplicationPackage);
    }

    if (trackBtn) {
      trackBtn.addEventListener("click", () => {
        if (state.selectedJobForResumeId) {
          trackJobDirectly(state.selectedJobForResumeId);
        } else {
          showToast("Please select a target job first", "error");
        }
      });
    }
  }

  function populateResumeJobDropdown() {
    const select = document.getElementById("resumeTargetJobSelect");
    if (!select) return;

    const allJobs = state.jobs || [];
    if ((!state.selectedJobForResumeId || !allJobs.some((j) => j.id === state.selectedJobForResumeId)) && allJobs.length > 0) {
      state.selectedJobForResumeId = allJobs[0].id;
    }

    if (allJobs.length === 0) {
      select.innerHTML = `<option value="">Loading opportunities...</option>`;
      return;
    }

    select.innerHTML = allJobs
      .map((job) => {
        const match = evaluateJobMatch(job);
        return `<option value="${job.id}" ${job.id === state.selectedJobForResumeId ? "selected" : ""}>
          ${escapeHTML(job.title)} — ${escapeHTML(job.company)} (${match.percentage}% Match)
        </option>`;
      })
      .join("");

    renderResumeJobSnapshot();
  }

  function renderResumeJobSnapshot() {
    const allJobs = state.jobs || [];
    const job = allJobs.find((j) => j.id === state.selectedJobForResumeId);
    if (!job) return;

    const titleEl = document.getElementById("snapshotJobTitle");
    const compEl = document.getElementById("snapshotJobCompany");
    const pillEl = document.getElementById("snapshotJobMatchPill");

    const match = evaluateJobMatch(job);

    titleEl.textContent = job.title;
    compEl.textContent = `${job.company} • ${job.location} • ${job.stipend}`;
    pillEl.innerHTML = `
      <span class="skill-match-tag ${match.level === "high" ? "skill-matched" : "skill-missing"}">
        ${match.percentage}% Profile Match
      </span>
      <span style="color: var(--text-muted); margin-left: 6px;">Batch ${job.minGradYear}–${job.maxGradYear}</span>
    `;

    const matchedSkillsList = document.getElementById("resumeMatchedSkillsList");
    const referencedProjList = document.getElementById("resumeReferencedProjectsList");

    if (matchedSkillsList) {
      if (match.matchedRequired.length > 0 || match.matchedPreferred.length > 0) {
        matchedSkillsList.innerHTML = [
          ...match.matchedRequired.map((s) => `<span class="skill-match-tag skill-matched">✓ ${escapeHTML(s)}</span>`),
          ...match.matchedPreferred.map((s) => `<span class="skill-match-tag skill-matched">✓ ${escapeHTML(s)}</span>`)
        ].join("");
      } else {
        matchedSkillsList.innerHTML = `<span style="font-size:0.75rem; color:var(--text-muted);">No direct matching skills found in profile yet.</span>`;
      }
    }

    if (referencedProjList) {
      if (state.profile.projects && state.profile.projects.length > 0) {
        referencedProjList.innerHTML = state.profile.projects
          .map((p) => `• <strong>${escapeHTML(p.title)}</strong> (${escapeHTML(p.tech)})`)
          .join("<br>");
      } else {
        referencedProjList.innerHTML = `<em>Add projects in Student Profile to feature them in your cover letter.</em>`;
      }
    }
  }

  /**
   * Synthesize customized resume summary & cover letter
   * NEVER invents fake qualifications, experiences, or claims.
   */
  function renderResumeGenerator() {
    const allJobs = state.jobs || [];
    const job = allJobs.find((j) => j.id === state.selectedJobForResumeId);
    const p = state.profile;

    const summaryBox = document.getElementById("generatedResumeSummary");
    const letterBox = document.getElementById("generatedCoverLetter");
    if (!summaryBox || !letterBox) return;

    if (!job) return;

    const studentName = p.fullName || "Candidate";
    const education = p.education || "Undergraduate Student";
    const college = p.college ? ` at ${p.college}` : "";
    const gradYear = p.gradYear ? ` (Graduating Batch ${p.gradYear})` : "";
    const cgpaMention = p.cgpa ? ` with an academic standing of ${p.cgpa}` : "";

    const match = evaluateJobMatch(job);
    const verifiedSkills = p.skills || [];
    const matchingSkillsList = [...match.matchedRequired, ...match.matchedPreferred];
    const highlightedSkillsStr =
      matchingSkillsList.length > 0
        ? matchingSkillsList.join(", ")
        : verifiedSkills.slice(0, 4).join(", ") || "software fundamentals";

    const relevantProject =
      p.projects && p.projects.length > 0
        ? p.projects[0]
        : null;

    let generatedSummary = "";
    if (verifiedSkills.length === 0 && !p.education) {
      generatedSummary = `To generate a customized professional summary, please complete your Student Profile with your degree, graduation year, and verified skills.`;
    } else {
      generatedSummary =
        `${education}${college}${gradYear}${cgpaMention}, equipped with hands-on technical skills in ${highlightedSkillsStr}. ` +
        (relevantProject
          ? `Demonstrated project experience building ${relevantProject.title} utilizing ${relevantProject.tech}. `
          : "") +
        `Eager to contribute as a ${job.title} at ${job.company}, applying strong foundational problem-solving and modern development practices to create impact.`;
    }
    summaryBox.value = generatedSummary;

    let generatedLetter = "";
    if (verifiedSkills.length === 0 && !p.education) {
      generatedLetter = `Please complete your Student Profile details to synthesize an honest, customized cover letter for ${job.company}.`;
    } else {
      const today = new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
      });

      generatedLetter =
`${today}

Hiring Team
${job.company}
${job.location}

Subject: Application for ${job.title} (${job.roleType})

Dear Hiring Manager,

I am writing to express my strong interest in the ${job.title} role at ${job.company}. As a student pursuing ${education}${college}${gradYear}, I have followed ${job.company}'s work with admiration and welcome the opportunity to contribute my skills toward your product engineering goals.

My academic coursework and practical work have helped me build a verified technical foundation in ${highlightedSkillsStr}. I have focused on translating theoretical principles into usable software components and dependable code.
` +
(relevantProject
  ? `
During my work on "${relevantProject.title}", I utilized ${relevantProject.tech} to ${relevantProject.description.toLowerCase().startsWith("built") || relevantProject.description.toLowerCase().startsWith("designed") ? relevantProject.description : `build and maintain key features: ${relevantProject.description}`}. This experience taught me the importance of writing clean, testable code, collaborating through version control, and solving technical bottlenecks under project deadlines.
`
  : `
Through my coursework and hands-on coding exercises, I have developed a disciplined approach to learning, writing maintainable code, and utilizing version control with Git.
`) +
`
The requirements outlined for the ${job.title} role strongly align with my career focus. I am an enthusiastic learner who welcomes feedback, thrives in collaborative team environments, and is eager to take full ownership of assigned tasks during my tenure with ${job.company}.

Thank you for considering my application. I would welcome the opportunity to discuss how my academic background and project experience align with your team's needs.

Sincerely,

${studentName}
${p.email || "[Email Address]"}
${p.phone ? p.phone + "\n" : ""}${college ? college : ""}`;
    }

    letterBox.value = generatedLetter;
  }

  function downloadApplicationPackage() {
    const summary = document.getElementById("generatedResumeSummary").value;
    const letter = document.getElementById("generatedCoverLetter").value;
    const allJobs = state.jobs || [];
    const job = allJobs.find((j) => j.id === state.selectedJobForResumeId);
    const company = job ? job.company.replace(/\s+/g, "_") : "Company";

    const content = `================================================================================
TASKPILOT - APPLICATION MATERIALS FOR ${job ? job.title.toUpperCase() : "OPPORTUNITY"}
Company: ${job ? job.company : "N/A"}
Generated: ${new Date().toLocaleString()}
Notice: Sourced strictly from verified student profile data.
================================================================================

1. TAILORED RESUME PROFESSIONAL SUMMARY
--------------------------------------------------------------------------------
${summary}


2. CUSTOMIZED COVER LETTER
--------------------------------------------------------------------------------
${letter}

================================================================================
Generated via TaskPilot - AI Job Application Assistant for Students
================================================================================`;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `TaskPilot_Application_${company}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast("Application materials downloaded as text file", "success");
  }

  // ============================================================================
  // SECTION 4: APPLICATION TRACKER
  // ============================================================================
  function setupTracker() {
    const tabsContainer = document.getElementById("trackerStatusTabs");
    const searchInput = document.getElementById("trackerSearchInput");
    const openAddBtn = document.getElementById("openAddAppModalBtn");
    const saveAppBtn = document.getElementById("saveApplicationBtn");

    if (tabsContainer) {
      tabsContainer.addEventListener("click", (e) => {
        const tab = e.target.closest(".status-tab");
        if (!tab) return;
        tabsContainer.querySelectorAll(".status-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        state.trackerFilter.status = tab.getAttribute("data-filter");
        renderTracker();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.trackerFilter.search = e.target.value.toLowerCase().trim();
        renderTracker();
      });
    }

    if (openAddBtn) {
      openAddBtn.addEventListener("click", () => {
        openAddApplicationModal();
      });
    }

    if (saveAppBtn) {
      saveAppBtn.addEventListener("click", handleSaveApplication);
    }
  }

  function renderTracker() {
    const tbody = document.getElementById("trackerTableBody");
    const emptyState = document.getElementById("trackerEmptyState");
    const sidebarCount = document.getElementById("sidebarTrackerCount");
    if (!tbody || !emptyState) return;

    const apps = state.applications || [];

    const totalCount = apps.length;
    const shortlistedCount = apps.filter((a) => a.status === "Shortlisted").length;
    const pendingCount = apps.filter((a) => a.status === "Pending").length;
    const appliedCount = apps.filter((a) => a.status === "Applied").length;
    const rejectedCount = apps.filter((a) => a.status === "Rejected").length;

    document.getElementById("statTotalCount").textContent = totalCount;
    document.getElementById("statShortlistedCount").textContent = shortlistedCount;
    document.getElementById("statPendingCount").textContent = pendingCount;
    document.getElementById("statRejectedCount").textContent = rejectedCount;

    document.getElementById("tabCountAll").textContent = totalCount;
    document.getElementById("tabCountApplied").textContent = appliedCount;
    document.getElementById("tabCountPending").textContent = pendingCount;
    document.getElementById("tabCountShortlisted").textContent = shortlistedCount;
    document.getElementById("tabCountRejected").textContent = rejectedCount;

    if (sidebarCount) sidebarCount.textContent = totalCount;

    const filtered = apps.filter((app) => {
      if (state.trackerFilter.status !== "ALL" && app.status !== state.trackerFilter.status) {
        return false;
      }
      if (state.trackerFilter.search) {
        const q = state.trackerFilter.search;
        const matchComp = app.company.toLowerCase().includes(q);
        const matchRole = app.role.toLowerCase().includes(q);
        if (!matchComp && !matchRole) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = "";
      emptyState.style.display = "block";
      return;
    }

    emptyState.style.display = "none";

    tbody.innerHTML = filtered
      .map((app) => {
        const statusClass =
          app.status === "Shortlisted"
            ? "status-shortlisted"
            : app.status === "Pending"
            ? "status-pending"
            : app.status === "Rejected"
            ? "status-rejected"
            : "status-applied";

        return `
          <tr id="appRow-${app.id}">
            <td>
              <div style="font-weight: 700; color: var(--navy-900); font-size: 0.92rem;">${escapeHTML(app.role)}</div>
              <div style="font-size: 0.8rem; color: var(--navy-600);">${escapeHTML(app.company)}</div>
            </td>
            <td>
              <div style="font-size: 0.82rem; color: var(--navy-800);">${escapeHTML(app.location || "Remote")}</div>
              <span class="job-badge" style="font-size: 0.7rem; margin-top: 3px; display: inline-block;">${escapeHTML(app.workMode || "Flexible")}</span>
            </td>
            <td style="font-size: 0.82rem; color: var(--text-muted);">${escapeHTML(app.appliedDate || "Recently")}</td>
            <td>
              <select class="status-badge-select ${statusClass}" onchange="updateApplicationStatus('${app.id}', this.value)">
                <option value="Applied" ${app.status === "Applied" ? "selected" : ""}>Applied</option>
                <option value="Pending" ${app.status === "Pending" ? "selected" : ""}>Pending</option>
                <option value="Shortlisted" ${app.status === "Shortlisted" ? "selected" : ""}>Shortlisted</option>
                <option value="Rejected" ${app.status === "Rejected" ? "selected" : ""}>Rejected</option>
              </select>
            </td>
            <td style="max-width: 280px;">
              <div style="font-size: 0.8rem; color: var(--navy-700); line-height: 1.4; white-space: normal;">
                ${escapeHTML(app.notes || "No notes logged.")}
              </div>
            </td>
            <td style="text-align: right; white-space: nowrap;">
              <button type="button" class="btn btn-outline btn-sm" onclick="openEditApplicationModal('${app.id}')" title="Edit details">Edit</button>
              <button type="button" class="btn btn-danger-outline btn-sm" onclick="deleteApplication('${app.id}')" title="Delete application">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  window.updateApplicationStatus = async function (appId, newStatus) {
    if (!requireAuthenticatedAction("Please sign in to update application status.")) return;

    const app = state.applications.find((a) => a.id === appId);
    if (!app) return;
    const prevStatus = app.status;

    try {
      const res = await API.updateApplicationStatus(appId, newStatus);
      state.applications = state.applications.map((a) =>
        a.id === appId ? res.application : a
      );
      renderTracker();
      showToast(`Updated status for ${app.company} to '${newStatus}'`, "success");
    } catch (err) {
      app.status = prevStatus;
      renderTracker();
      showToast(err.message || "Failed to update application status", "error");
    }
  };

  window.deleteApplication = async function (appId) {
    if (!requireAuthenticatedAction("Please sign in to delete applications.")) return;

    const app = state.applications.find((a) => a.id === appId);
    const company = app ? app.company : "this company";

    if (!confirm(`Are you sure you want to remove your application record for ${company}?`)) return;

    try {
      await API.deleteApplication(appId);
      state.applications = state.applications.filter((a) => a.id !== appId);
      renderTracker();
      renderJobs();
      showToast("Application deleted from tracker", "info");
    } catch (err) {
      showToast(err.message || "Failed to delete application", "error");
    }
  };

  window.openAddApplicationModal = function () {
    if (!requireAuthenticatedAction("Please sign in to add an application.")) return;

    const modal = document.getElementById("applicationModal");
    const title = document.getElementById("appModalTitle");
    const editId = document.getElementById("appEditId");
    const compInput = document.getElementById("appCompanyInput");
    const roleInput = document.getElementById("appRoleInput");
    const locInput = document.getElementById("appLocationInput");
    const modeSelect = document.getElementById("appWorkModeSelect");
    const dateInput = document.getElementById("appDateInput");
    const statusSelect = document.getElementById("appStatusSelect");
    const notesInput = document.getElementById("appNotesInput");

    title.textContent = "Add Application to Tracker";
    editId.value = "";
    compInput.value = "";
    roleInput.value = "";
    locInput.value = "";
    modeSelect.value = "On-site";
    dateInput.value = new Date().toISOString().split("T")[0];
    statusSelect.value = "Applied";
    notesInput.value = "";

    modal.classList.add("open");
  };

  window.openEditApplicationModal = function (appId) {
    if (!requireAuthenticatedAction("Please sign in to edit applications.")) return;

    const app = state.applications.find((a) => a.id === appId);
    if (!app) return;

    const modal = document.getElementById("applicationModal");
    const title = document.getElementById("appModalTitle");
    const editId = document.getElementById("appEditId");
    const compInput = document.getElementById("appCompanyInput");
    const roleInput = document.getElementById("appRoleInput");
    const locInput = document.getElementById("appLocationInput");
    const modeSelect = document.getElementById("appWorkModeSelect");
    const dateInput = document.getElementById("appDateInput");
    const statusSelect = document.getElementById("appStatusSelect");
    const notesInput = document.getElementById("appNotesInput");

    title.textContent = "Edit Application Details";
    editId.value = app.id;
    compInput.value = app.company;
    roleInput.value = app.role;
    locInput.value = app.location || "";
    modeSelect.value = app.workMode || "On-site";
    dateInput.value = app.appliedDate || "";
    statusSelect.value = app.status || "Applied";
    notesInput.value = app.notes || "";

    modal.classList.add("open");
  };

  async function handleSaveApplication() {
    if (!requireAuthenticatedAction("Please sign in to save applications.")) return;

    const editId = document.getElementById("appEditId").value;
    const company = document.getElementById("appCompanyInput").value.trim();
    const role = document.getElementById("appRoleInput").value.trim();
    const location = document.getElementById("appLocationInput").value.trim();
    const workMode = document.getElementById("appWorkModeSelect").value;
    const appliedDate = document.getElementById("appDateInput").value;
    const status = document.getElementById("appStatusSelect").value;
    const notes = document.getElementById("appNotesInput").value.trim();

    if (!company || !role || !appliedDate) {
      showToast("Please provide company, role, and application date", "error");
      return;
    }

    const saveAppBtn = document.getElementById("saveApplicationBtn");
    setButtonLoading(saveAppBtn, true, "Saving...");
    try {
      if (editId) {
        const res = await API.updateApplication(editId, {
          company,
          role,
          location,
          workMode,
          appliedDate,
          status,
          notes
        });
        state.applications = state.applications.map((a) =>
          a.id === editId ? res.application : a
        );
        showToast("Application updated successfully", "success");
      } else {
        const res = await API.createApplication({
          company,
          role,
          location,
          workMode,
          appliedDate,
          status,
          notes
        });
        state.applications.unshift(res.application);
        showToast("New application added to tracker", "success");
      }

      renderTracker();
      closeModal("applicationModal");
    } catch (err) {
      showToast(err.message || "Failed to save application", "error");
    } finally {
      setButtonLoading(saveAppBtn, false);
    }
  }

  // ============================================================================
  // SECTION 5: SUBSCRIPTION & PRICING
  // ============================================================================
  function setupSubscription() {
    const confirmBtn = document.getElementById("confirmPlanActivationBtn");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", handleConfirmPlanActivation);
    }
  }

  function renderSubscriptionUI() {
    const currentPlan = state.subscription.plan || "free";

    // Update pricing card details if loaded from /api/subscriptions/plans
    (state.plans || []).forEach((plan) => {
      const card = document.getElementById(`planCard-${plan.id}`);
      if (!card) return;
      const titleEl = card.querySelector(".plan-title");
      const descEl = card.querySelector(".plan-desc");
      const priceEl = card.querySelector(".plan-price");
      const periodEl = card.querySelector(".plan-period");
      if (titleEl) titleEl.textContent = plan.name;
      if (descEl) descEl.textContent = plan.description;
      if (priceEl) priceEl.textContent = `₹${plan.priceInr}`;
      if (periodEl) periodEl.textContent = `/ ${plan.billingPeriod}`;
    });

    ["free", "pro", "premium"].forEach((planKey) => {
      const card = document.getElementById(`planCard-${planKey}`);
      const currentBadge = document.getElementById(`currentBadge-${planKey}`);
      const btn = document.getElementById(`btnPlan-${planKey}`);

      if (!card || !btn) return;

      if (planKey === currentPlan && state.isAuthenticated) {
        card.classList.add("current");
        if (currentBadge) currentBadge.style.display = "inline-flex";
        btn.textContent = "Currently Active Plan";
        btn.disabled = true;
        btn.className = "pricing-btn btn-outline";
      } else if (planKey === currentPlan && !state.isAuthenticated) {
        card.classList.remove("current");
        if (currentBadge) currentBadge.style.display = "none";
        btn.disabled = true;
        btn.textContent = "Sign In Required";
        btn.className = "pricing-btn btn-outline";
      } else {
        card.classList.remove("current");
        if (currentBadge) currentBadge.style.display = "none";
        btn.disabled = false;
        if (planKey === "pro") {
          btn.textContent = "Upgrade to Pro";
          btn.className = "pricing-btn btn-teal";
        } else if (planKey === "premium") {
          btn.textContent = "Get Premium";
          btn.className = "pricing-btn btn-primary";
        } else {
          btn.textContent = "Switch to Free";
          btn.className = "pricing-btn btn-outline";
        }
      }
    });

    const sidebarPlan = document.getElementById("sidebarCurrentPlan");
    if (sidebarPlan) {
      sidebarPlan.textContent = state.isAuthenticated
        ? `${currentPlan.toUpperCase()} PLAN`
        : "SIGN IN";
    }

    const topbarPill = document.getElementById("topbarPlanPill");
    if (topbarPill) {
      topbarPill.textContent = state.isAuthenticated
        ? `Plan: ${currentPlan.toUpperCase()}`
        : "Sign In Required";
    }
  }

  window.promptActivatePlan = function (targetPlan) {
    if (!requireAuthenticatedAction("Please sign in to view or manage your subscription plan.")) return;

    if (targetPlan === state.subscription.plan) {
      showToast(`You are already on the ${targetPlan.toUpperCase()} plan!`, "info");
      return;
    }

    state.pendingPlanToActivate = targetPlan;

    const modal = document.getElementById("planModal");
    const nameEl = document.getElementById("planModalPlanName");
    const priceEl = document.getElementById("planModalPrice");
    const noteEl = document.getElementById("planModalNote");

    const planObj = (state.plans || []).find((p) => p.id === targetPlan);
    const fallbackDetails = {
      free: { name: "Free", priceInr: 0 },
      pro: { name: "Pro", priceInr: 199 },
      premium: { name: "Premium", priceInr: 399 }
    };
    const info = planObj || fallbackDetails[targetPlan] || fallbackDetails.free;

    nameEl.textContent = `Activate ${info.name} Plan`;
    priceEl.textContent = `₹${info.priceInr} / month`;
    if (noteEl) {
      noteEl.textContent =
        info.priceInr > 0
          ? "Paid plans require verified payment. Submitting will validate payment authorization with the backend."
          : "Switch your account back to the Free tier immediately.";
    }

    modal.classList.add("open");
  };

  async function handleConfirmPlanActivation() {
    if (!requireAuthenticatedAction("Please sign in to manage your subscription.")) return;

    const target = state.pendingPlanToActivate;
    if (!target) return;

    const confirmBtn = document.getElementById("confirmPlanActivationBtn");
    setButtonLoading(confirmBtn, true, "Checking...");
    try {
      const res = await API.updateCurrentSubscription(target);
      state.subscription = {
        plan: res.subscription.planId,
        planName: res.subscription.planName,
        priceInr: res.subscription.priceInr,
        status: res.subscription.status,
        updatedAt: res.subscription.updatedAt
      };
      renderSubscriptionUI();
      closeModal("planModal");
      showToast(`Successfully switched to the ${target.toUpperCase()} Plan!`, "success");
    } catch (err) {
      closeModal("planModal");
      showToast(err.message || "Unable to change subscription plan.", "error");
    } finally {
      setButtonLoading(confirmBtn, false);
    }
  }

  // ============================================================================
  // MODALS & HELPERS
  // ============================================================================
  function setupModalHandlers() {
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          backdrop.classList.remove("open");
        }
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop.open").forEach((m) => {
          m.classList.remove("open");
        });
      }
    });
  }

  window.closeModal = function (modalId) {
    const m = document.getElementById(modalId);
    if (m) m.classList.remove("open");
  };

  function setButtonLoading(button, isLoading, loadingText) {
    if (!button) return;
    if (isLoading) {
      if (button.dataset.originalHtml === undefined) {
        button.dataset.originalHtml = button.innerHTML;
      }
      button.disabled = true;
      if (loadingText) {
        button.textContent = loadingText;
      }
    } else {
      button.disabled = false;
      if (button.dataset.originalHtml !== undefined) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
      }
    }
  }

  function formatFileSize(bytes) {
    if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) {
      return "";
    }
    const sizeKB = Math.max(1, Math.round(Number(bytes) / 1024));
    return sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
  }

  function formatRelativePostedDate(isoDate) {
    if (!isoDate) return "Recently";
    const parsed = new Date(`${isoDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return isoDate;

    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const diffDays = Math.round((todayUtc - parsed.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return "Just now";
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays === 7) return "1 week ago";
    return parsed.toLocaleDateString();
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    let iconSvg = "";
    if (type === "success") {
      iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14b8a6" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === "error") {
      iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else {
      iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `
      ${iconSvg}
      <span>${escapeHTML(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 250);
    }, 3500);
  }

  function copyToClipboard(text, successMsg = "Copied to clipboard!") {
    if (!text) {
      showToast("No content available to copy", "error");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(successMsg, "success"))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    try {
      document.execCommand("copy");
      showToast(successMsg, "success");
    } catch (err) {
      showToast("Unable to copy to clipboard", "error");
    }
    document.body.removeChild(area);
  }

  function escapeHTML(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
})();
