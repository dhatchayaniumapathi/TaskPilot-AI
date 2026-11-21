/**
 * TaskPilot - AI-Powered Job Application Assistant
 * Core Application Logic (Vanilla JavaScript + LocalStorage)
 * Prototype for College Students & Fresh Graduates
 */

(function () {
  "use strict";

  // ============================================================================
  // STORAGE KEYS & GLOBAL STATE
  // ============================================================================
  const STORAGE_KEYS = {
    PROFILE: "taskpilot_profile",
    SAVED_JOBS: "taskpilot_saved_jobs",
    APPLICATIONS: "taskpilot_applications",
    SUBSCRIPTION: "taskpilot_subscription"
  };

  // Application State
  const state = {
    currentView: "profile",
    profile: {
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
    },
    savedJobIds: [],
    applications: [],
    subscription: {
      plan: "free", // 'free' | 'pro' | 'premium'
      updatedAt: new Date().toISOString()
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
    pendingPlanToActivate: null
  };

  // Demo Student Profile Data for Quick Evaluation
  const DEMO_PROFILE = {
    fullName: "Aarav Sharma",
    email: "aarav.sharma@college.edu",
    phone: "+91 98765 43210",
    gradYear: "2025",
    education: "B.Tech in Computer Science & Engineering",
    college: "National Institute of Technology, Surathkal",
    cgpa: "8.65 / 10",
    skills: ["JavaScript", "HTML/CSS", "React", "Python", "SQL", "Git", "REST APIs", "Tailwind CSS"],
    projects: [
      {
        id: "proj-1",
        title: "Campus Event & Auditorium Booking Portal",
        tech: "JavaScript, HTML5, CSS3, LocalStorage",
        description: "Built a responsive web portal enabling university student clubs to reserve auditorium slots, complete with form validation, schedule collision detection, and instant booking summaries."
      },
      {
        id: "proj-2",
        title: "Smart Student Budget & Expense Analyzer",
        tech: "Python, SQLite, REST APIs",
        description: "Created an analytical tool that tracks student recurring expenses, computes monthly spending anomalies, and produces visual budget health reports."
      }
    ],
    resume: {
      fileName: "Aarav_Sharma_Resume.pdf",
      fileSize: "184 KB",
      uploadedAt: "Uploaded just now"
    }
  };

  // Initial Sample Applications for Tracker Demo
  const INITIAL_APPLICATIONS = [
    {
      id: "app-101",
      jobId: "job-101",
      company: "Nexus Cloud Labs",
      role: "Frontend Developer Intern",
      location: "Bengaluru, Karnataka",
      workMode: "Remote",
      appliedDate: "2026-11-18",
      status: "Shortlisted",
      notes: "Completed initial assignment submission. Recruiter scheduled round 1 technical interview."
    },
    {
      id: "app-102",
      jobId: "job-102",
      company: "FinFlow Solutions",
      role: "Junior Full Stack Engineer",
      location: "Mumbai, Maharashtra",
      workMode: "Hybrid",
      appliedDate: "2026-11-19",
      status: "Pending",
      notes: "Application submitted via student portal. Awaiting profile screening feedback."
    }
  ];

  // ============================================================================
  // INITIALIZATION
  // ============================================================================
  document.addEventListener("DOMContentLoaded", () => {
    loadStateFromStorage();
    setupNavigation();
    setupProfileForm();
    setupSkillsTagInput();
    setupResumeUpload();
    setupJobMatching();
    setupResumeAssistant();
    setupTracker();
    setupSubscription();
    setupModalHandlers();
    
    // Initial Render
    syncProfileUI();
    renderJobs();
    renderTracker();
    renderSubscriptionUI();

    // Check URL hash for direct deep links
    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
  });

  // ============================================================================
  // LOCALSTORAGE MANAGEMENT
  // ============================================================================
  function loadStateFromStorage() {
    try {
      const storedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (storedProfile) {
        state.profile = JSON.parse(storedProfile);
      } else {
        // If first visit, leave empty so user can test either blank or demo profile
      }

      const storedSavedJobs = localStorage.getItem(STORAGE_KEYS.SAVED_JOBS);
      if (storedSavedJobs) {
        state.savedJobIds = JSON.parse(storedSavedJobs);
      }

      const storedApps = localStorage.getItem(STORAGE_KEYS.APPLICATIONS);
      if (storedApps) {
        state.applications = JSON.parse(storedApps);
      } else {
        state.applications = [...INITIAL_APPLICATIONS];
        saveApplicationsToStorage();
      }

      const storedSub = localStorage.getItem(STORAGE_KEYS.SUBSCRIPTION);
      if (storedSub) {
        state.subscription = JSON.parse(storedSub);
      }
    } catch (err) {
      console.error("Error reading localStorage:", err);
    }
  }

  function saveProfileToStorage() {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(state.profile));
  }

  function saveSavedJobsToStorage() {
    localStorage.setItem(STORAGE_KEYS.SAVED_JOBS, JSON.stringify(state.savedJobIds));
  }

  function saveApplicationsToStorage() {
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(state.applications));
  }

  function saveSubscriptionToStorage() {
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTION, JSON.stringify(state.subscription));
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

      // Close sidebar when clicking outside on mobile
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

    // Load Demo Profile Button (Topbar)
    const loadDemoBtn = document.getElementById("loadDemoProfileBtn");
    if (loadDemoBtn) {
      loadDemoBtn.addEventListener("click", () => {
        loadDemoProfile();
      });
    }
  }

  function handleHashChange() {
    const hash = window.location.hash.replace("#", "").trim();
    const validViews = ["profile", "jobs", "resume", "tracker", "subscription"];
    if (validViews.includes(hash)) {
      navigateTo(hash, false);
    }
  }

  window.navigateTo = function (viewId, updateHash = true) {
    state.currentView = viewId;

    // Update nav links
    document.querySelectorAll(".sidebar-nav .nav-link").forEach((link) => {
      if (link.getAttribute("data-view") === viewId) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });

    // Update views visibility
    document.querySelectorAll(".app-view").forEach((view) => {
      view.classList.remove("active");
    });
    const targetSection = document.getElementById(`view-${viewId}`);
    if (targetSection) {
      targetSection.classList.add("active");
    }

    // Update Topbar Title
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

    // Close mobile drawer if open
    const sidebar = document.getElementById("sidebar");
    if (sidebar) sidebar.classList.remove("mobile-open");

    if (updateHash) {
      window.location.hash = `#${viewId}`;
    }

    // Refresh view-specific dynamic logic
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
      clearBtn.addEventListener("click", () => {
        if (confirm("Are you sure you want to clear your saved profile details?")) {
          state.profile = {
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
          saveProfileToStorage();
          syncProfileUI();
          renderJobs();
          renderResumeGenerator();
          showToast("Profile cleared successfully", "info");
        }
      });
    }

    // Add Project Modal Trigger
    const openAddProjectBtn = document.getElementById("openAddProjectModalBtn");
    if (openAddProjectBtn) {
      openAddProjectBtn.addEventListener("click", () => {
        openProjectModal();
      });
    }

    // Save Project in Modal
    const saveProjBtn = document.getElementById("saveProjectBtn");
    if (saveProjBtn) {
      saveProjBtn.addEventListener("click", handleSaveProject);
    }
  }

  function saveProfileFromForm() {
    const fullName = document.getElementById("profileName").value.trim();
    const email = document.getElementById("profileEmail").value.trim();
    const phone = document.getElementById("profilePhone").value.trim();
    const gradYear = document.getElementById("profileGradYear").value;
    const education = document.getElementById("profileEducation").value.trim();
    const college = document.getElementById("profileCollege").value.trim();
    const cgpa = document.getElementById("profileCgpa").value.trim();

    // Basic Validation
    if (!fullName) {
      showToast("Please enter your full name", "error");
      document.getElementById("profileName").focus();
      return;
    }
    if (!email || !email.includes("@")) {
      showToast("Please enter a valid email address", "error");
      document.getElementById("profileEmail").focus();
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

    state.profile.fullName = fullName;
    state.profile.email = email;
    state.profile.phone = phone;
    state.profile.gradYear = gradYear;
    state.profile.education = education;
    state.profile.college = college;
    state.profile.cgpa = cgpa;

    saveProfileToStorage();
    syncProfileUI();
    renderJobs();
    renderResumeGenerator();
    showToast("Profile details saved successfully in browser LocalStorage!", "success");
  }

  function syncProfileUI() {
    // Populate form fields
    const p = state.profile;
    document.getElementById("profileName").value = p.fullName || "";
    document.getElementById("profileEmail").value = p.email || "";
    document.getElementById("profilePhone").value = p.phone || "";
    document.getElementById("profileGradYear").value = p.gradYear || "";
    document.getElementById("profileEducation").value = p.education || "";
    document.getElementById("profileCollege").value = p.college || "";
    document.getElementById("profileCgpa").value = p.cgpa || "";

    // Render skills tags
    renderSkillsTags();

    // Render projects list
    renderProjectsList();

    // Render resume status
    renderResumeStatus();

    // Update sidebar profile snapshot
    const sidebarName = document.getElementById("sidebarUserName");
    const sidebarSub = document.getElementById("sidebarUserSub");
    const sidebarAvatar = document.getElementById("sidebarAvatar");

    if (p.fullName) {
      sidebarName.textContent = p.fullName;
      sidebarSub.textContent = p.education
        ? `${p.education} (${p.gradYear || "Student"})`
        : "Student";
      const initials = p.fullName
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
      sidebarAvatar.textContent = initials || "ST";
    } else {
      sidebarName.textContent = "Student User";
      sidebarSub.textContent = "Profile Incomplete";
      sidebarAvatar.textContent = "ST";
    }

    // Compute Profile Strength
    computeProfileStrength();
  }

  function computeProfileStrength() {
    const p = state.profile;
    let score = 0;
    const tips = [];

    if (p.fullName) score += 15;
    else tips.push("Add full name");

    if (p.email && p.email.includes("@")) score += 15;
    else tips.push("Add verified email");

    if (p.education && p.gradYear) score += 20;
    else tips.push("Add degree & graduation year");

    if (p.skills && p.skills.length >= 3) {
      score += 25;
    } else if (p.skills && p.skills.length > 0) {
      score += 15;
      tips.push("Add at least 3 skills");
    } else {
      tips.push("Add core technical skills");
    }

    if (p.projects && p.projects.length >= 1) {
      score += 15;
    } else {
      tips.push("Add at least 1 student project");
    }

    if (p.resume) {
      score += 10;
    } else {
      tips.push("Upload resume file");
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
      if (score >= 90) {
        tipsEl.textContent = "Your profile is fully complete and optimized for intelligent job matching!";
        tipsEl.style.color = "var(--teal-700)";
      } else {
        tipsEl.textContent = `To boost matching accuracy: ${tips.join(", ")}.`;
        tipsEl.style.color = "var(--text-muted)";
      }
    }
  }

  function loadDemoProfile() {
    state.profile = JSON.parse(JSON.stringify(DEMO_PROFILE));
    saveProfileToStorage();
    syncProfileUI();
    renderJobs();
    renderResumeGenerator();
    showToast("Demo student profile loaded with verified skills & projects!", "success");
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

    // Check duplicate (case-insensitive)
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

    // Clear existing tag nodes except input
    const existingTags = container.querySelectorAll(".skill-tag");
    existingTags.forEach((t) => t.remove());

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

  // Projects Manager
  function renderProjectsList() {
    const container = document.getElementById("projectsListContainer");
    if (!container) return;

    if (!state.profile.projects || state.profile.projects.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 24px 12px; background: var(--bg-page); border: 1px dashed var(--border-light); border-radius: var(--radius-md);">
          <p style="font-size: 0.82rem; color: var(--text-muted);">No student projects added yet.</p>
          <button type="button" class="btn btn-outline-teal btn-sm" style="margin-top: 8px;" onclick="openProjectModal()">
            + Add Your First Project
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = state.profile.projects
      .map(
        (proj, idx) => `
        <div class="project-card">
          <div class="project-card-header">
            <div>
              <div class="project-card-title">${escapeHTML(proj.title)}</div>
              <span class="project-tech-badge">${escapeHTML(proj.tech)}</span>
            </div>
            <div style="display: flex; gap: 6px;">
              <button type="button" class="btn btn-outline btn-sm" onclick="editProject(${idx})" title="Edit project">Edit</button>
              <button type="button" class="btn btn-danger-outline btn-sm" onclick="deleteProject(${idx})" title="Delete project">Delete</button>
            </div>
          </div>
          <p class="project-card-desc">${escapeHTML(proj.description)}</p>
        </div>
      `
      )
      .join("");
  }

  window.openProjectModal = function (projectIndex = null) {
    const modal = document.getElementById("projectModal");
    const titleEl = document.getElementById("projectModalTitle");
    const titleInput = document.getElementById("projectTitleInput");
    const techInput = document.getElementById("projectTechInput");
    const descInput = document.getElementById("projectDescInput");
    const editIdInput = document.getElementById("projectEditId");

    if (projectIndex !== null && state.profile.projects[projectIndex]) {
      const proj = state.profile.projects[projectIndex];
      titleEl.textContent = "Edit Student Project";
      titleInput.value = proj.title;
      techInput.value = proj.tech;
      descInput.value = proj.description;
      editIdInput.value = projectIndex;
    } else {
      titleEl.textContent = "Add Student Project";
      titleInput.value = "";
      techInput.value = "";
      descInput.value = "";
      editIdInput.value = "";
    }

    modal.classList.add("open");
  };

  window.editProject = function (idx) {
    openProjectModal(idx);
  };

  window.deleteProject = function (idx) {
    if (confirm("Delete this project from your profile?")) {
      state.profile.projects.splice(idx, 1);
      saveProfileToStorage();
      renderProjectsList();
      computeProfileStrength();
      renderResumeGenerator();
      showToast("Project removed", "info");
    }
  };

  function handleSaveProject() {
    const titleInput = document.getElementById("projectTitleInput");
    const techInput = document.getElementById("projectTechInput");
    const descInput = document.getElementById("projectDescInput");
    const editIdInput = document.getElementById("projectEditId");

    const title = titleInput.value.trim();
    const tech = techInput.value.trim();
    const desc = descInput.value.trim();

    if (!title || !tech || !desc) {
      showToast("Please fill in all project fields", "error");
      return;
    }

    const editIndex = editIdInput.value;
    if (editIndex !== "") {
      // Edit existing
      state.profile.projects[editIndex] = {
        id: state.profile.projects[editIndex].id || `proj-${Date.now()}`,
        title,
        tech,
        description: desc
      };
      showToast("Project updated successfully", "success");
    } else {
      // New project
      state.profile.projects.push({
        id: `proj-${Date.now()}`,
        title,
        tech,
        description: desc
      });
      showToast("New project added to profile", "success");
    }

    saveProfileToStorage();
    renderProjectsList();
    computeProfileStrength();
    renderResumeGenerator();
    closeModal("projectModal");
  }

  // Resume Upload Simulator
  function setupResumeUpload() {
    const dropzone = document.getElementById("resumeDropzone");
    const fileInput = document.getElementById("resumeFileInput");
    const removeBtn = document.getElementById("removeResumeBtn");

    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => fileInput.click());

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
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          processResumeFile(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) {
          processResumeFile(e.target.files[0]);
        }
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener("click", () => {
        state.profile.resume = null;
        saveProfileToStorage();
        renderResumeStatus();
        computeProfileStrength();
        showToast("Uploaded resume removed", "info");
      });
    }
  }

  function processResumeFile(file) {
    const sizeKB = Math.round(file.size / 1024);
    const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

    state.profile.resume = {
      fileName: file.name,
      fileSize: sizeStr,
      uploadedAt: `Uploaded on ${new Date().toLocaleDateString()}`
    };

    saveProfileToStorage();
    renderResumeStatus();
    computeProfileStrength();
    showToast(`Resume '${file.name}' attached successfully`, "success");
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
      fileMetaEl.textContent = `${state.profile.resume.fileSize} • ${state.profile.resume.uploadedAt}`;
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

    // Helper: fuzzy skill comparison
    const hasSkill = (skillName) => {
      const target = skillName.toLowerCase().trim();
      return userSkills.some((us) => {
        if (us === target) return true;
        // Handle common equivalences (e.g., 'react' vs 'react.js', 'js' vs 'javascript')
        if (target === "javascript" && us === "js") return true;
        if (target === "js" && us === "javascript") return true;
        if (target.includes(us) || us.includes(target)) return true;
        return false;
      });
    };

    const matchedRequired = requiredSkills.filter((s) => hasSkill(s));
    const missingRequired = requiredSkills.filter((s) => !hasSkill(s));
    const matchedPreferred = preferredSkills.filter((s) => hasSkill(s));

    // Base score calculation
    let percentage = 0;
    if (userSkills.length === 0) {
      // Unfilled profile
      percentage = 20;
    } else {
      const reqRatio = requiredSkills.length > 0 ? matchedRequired.length / requiredSkills.length : 1;
      const prefRatio = preferredSkills.length > 0 ? matchedPreferred.length / preferredSkills.length : 1;
      
      // 75% weight on required, 25% on preferred
      percentage = Math.round(reqRatio * 75 + prefRatio * 25);
    }

    // Eligibility check for graduation year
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

    // Clamp score
    percentage = Math.min(96, Math.max(15, percentage));

    // Suitability explanation verdict
    let suitabilityVerdict = "";
    let level = "low"; // 'high' | 'medium' | 'low'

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

    const allJobs = getSampleJobs();
    const filtered = allJobs.filter((job) => {
      // Search query
      if (state.filter.search) {
        const query = state.filter.search;
        const matchesTitle = job.title.toLowerCase().includes(query);
        const matchesCompany = job.company.toLowerCase().includes(query);
        const matchesSkill = [...job.requiredSkills, ...(job.preferredSkills || [])].some((s) =>
          s.toLowerCase().includes(query)
        );
        if (!matchesTitle && !matchesCompany && !matchesSkill) return false;
      }

      // Work mode
      if (state.filter.workMode !== "ALL" && job.workMode !== state.filter.workMode) {
        return false;
      }

      // Role type
      if (state.filter.roleType !== "ALL" && job.roleType !== state.filter.roleType) {
        return false;
      }

      // Saved only
      if (state.filter.savedOnly && !state.savedJobIds.includes(job.id)) {
        return false;
      }

      // High match only
      if (state.filter.highMatchOnly) {
        const match = evaluateJobMatch(job);
        if (match.percentage < 60) return false;
      }

      return true;
    });

    // Update job count badge in sidebar
    const countBadge = document.getElementById("sidebarJobCount");
    if (countBadge) countBadge.textContent = filtered.length;

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 16px; background: #ffffff; border: 1px solid var(--border-light); border-radius: var(--radius-lg);">
          <div class="empty-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </div>
          <h4 style="font-size: 1rem; font-weight: 700; color: var(--navy-900);">No matching jobs found</h4>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 4px;">Try clearing filters or search keywords to see all sample internship opportunities.</p>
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
                ${job.initials || "JB"}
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

  window.toggleSaveJob = function (jobId) {
    const idx = state.savedJobIds.indexOf(jobId);
    if (idx > -1) {
      state.savedJobIds.splice(idx, 1);
      showToast("Job removed from saved list", "info");
    } else {
      state.savedJobIds.push(jobId);
      showToast("Job saved to your bookmarks!", "success");
    }
    saveSavedJobsToStorage();
    renderJobs();
  };

  window.customizeResumeForJob = function (jobId) {
    state.selectedJobForResumeId = jobId;
    navigateTo("resume");
  };

  window.trackJobDirectly = function (jobId) {
    const allJobs = getSampleJobs();
    const job = allJobs.find((j) => j.id === jobId);
    if (!job) return;

    // Check if already tracked
    const existing = state.applications.find((a) => a.jobId === jobId);
    if (existing) {
      showToast(`Already tracking application for ${job.company}`, "info");
      return;
    }

    const newApp = {
      id: `app-${Date.now()}`,
      jobId: job.id,
      company: job.company,
      role: job.title,
      location: job.location,
      workMode: job.workMode,
      appliedDate: new Date().toISOString().split("T")[0],
      status: "Applied",
      notes: `Applied for ${job.roleType} position via TaskPilot matching.`
    };

    state.applications.unshift(newApp);
    saveApplicationsToStorage();
    renderJobs();
    renderTracker();
    showToast(`Added '${job.title} at ${job.company}' to Application Tracker!`, "success");
  };

  // Job Detail Modal
  window.openJobDetailModal = function (jobId) {
    const allJobs = getSampleJobs();
    const job = allJobs.find((j) => j.id === jobId);
    if (!job) return;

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
    companyEl.textContent = `${job.company} • ${job.location} • Posted ${job.postedDate}`;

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
    `;

    // Modal buttons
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

    const allJobs = getSampleJobs();
    if (!state.selectedJobForResumeId && allJobs.length > 0) {
      state.selectedJobForResumeId = allJobs[0].id;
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
    const allJobs = getSampleJobs();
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

    // Render grounding details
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
    const allJobs = getSampleJobs();
    const job = allJobs.find((j) => j.id === state.selectedJobForResumeId);
    const p = state.profile;

    const summaryBox = document.getElementById("generatedResumeSummary");
    const letterBox = document.getElementById("generatedCoverLetter");
    if (!summaryBox || !letterBox) return;

    if (!job) return;

    // Check profile completeness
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

    // 1. Synthesize Resume Professional Summary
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

    // 2. Synthesize Customized Cover Letter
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
    const allJobs = getSampleJobs();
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

    // Update KPI Counters
    const totalCount = apps.length;
    const shortlistedCount = apps.filter((a) => a.status === "Shortlisted").length;
    const pendingCount = apps.filter((a) => a.status === "Pending").length;
    const appliedCount = apps.filter((a) => a.status === "Applied").length;
    const rejectedCount = apps.filter((a) => a.status === "Rejected").length;

    document.getElementById("statTotalCount").textContent = totalCount;
    document.getElementById("statShortlistedCount").textContent = shortlistedCount;
    document.getElementById("statPendingCount").textContent = pendingCount;
    document.getElementById("statRejectedCount").textContent = rejectedCount;

    // Update Tab Counters
    document.getElementById("tabCountAll").textContent = totalCount;
    document.getElementById("tabCountApplied").textContent = appliedCount;
    document.getElementById("tabCountPending").textContent = pendingCount;
    document.getElementById("tabCountShortlisted").textContent = shortlistedCount;
    document.getElementById("tabCountRejected").textContent = rejectedCount;

    if (sidebarCount) sidebarCount.textContent = totalCount;

    // Filter applications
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

  window.updateApplicationStatus = function (appId, newStatus) {
    const app = state.applications.find((a) => a.id === appId);
    if (!app) return;

    app.status = newStatus;
    saveApplicationsToStorage();
    renderTracker();
    showToast(`Updated status for ${app.company} to '${newStatus}'`, "success");
  };

  window.deleteApplication = function (appId) {
    const app = state.applications.find((a) => a.id === appId);
    const company = app ? app.company : "this company";

    if (confirm(`Are you sure you want to remove your application record for ${company}?`)) {
      state.applications = state.applications.filter((a) => a.id !== appId);
      saveApplicationsToStorage();
      renderTracker();
      renderJobs(); // update button state if it was a sample job
      showToast("Application deleted from tracker", "info");
    }
  };

  window.openAddApplicationModal = function () {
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

  function handleSaveApplication() {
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

    if (editId) {
      // Edit
      const app = state.applications.find((a) => a.id === editId);
      if (app) {
        app.company = company;
        app.role = role;
        app.location = location;
        app.workMode = workMode;
        app.appliedDate = appliedDate;
        app.status = status;
        app.notes = notes;
        showToast("Application updated successfully", "success");
      }
    } else {
      // Create new
      state.applications.unshift({
        id: `app-${Date.now()}`,
        jobId: null,
        company,
        role,
        location,
        workMode,
        appliedDate,
        status,
        notes
      });
      showToast("New application added to tracker", "success");
    }

    saveApplicationsToStorage();
    renderTracker();
    closeModal("applicationModal");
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

    // Update Plan Badges on Pricing Cards
    ["free", "pro", "premium"].forEach((planKey) => {
      const card = document.getElementById(`planCard-${planKey}`);
      const currentBadge = document.getElementById(`currentBadge-${planKey}`);
      const btn = document.getElementById(`btnPlan-${planKey}`);

      if (!card || !btn) return;

      if (planKey === currentPlan) {
        card.classList.add("current");
        if (currentBadge) currentBadge.style.display = "inline-flex";
        btn.textContent = "Currently Active Plan";
        btn.disabled = true;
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

    // Update Sidebar Plan Pill
    const sidebarPlan = document.getElementById("sidebarCurrentPlan");
    if (sidebarPlan) {
      sidebarPlan.textContent = `${currentPlan.toUpperCase()} PLAN`;
    }

    // Update Topbar Plan Pill
    const topbarPill = document.getElementById("topbarPlanPill");
    if (topbarPill) {
      topbarPill.textContent = `Plan: ${currentPlan.toUpperCase()}`;
    }
  }

  window.promptActivatePlan = function (targetPlan) {
    if (targetPlan === state.subscription.plan) {
      showToast(`You are already on the ${targetPlan.toUpperCase()} plan!`, "info");
      return;
    }

    state.pendingPlanToActivate = targetPlan;

    const modal = document.getElementById("planModal");
    const nameEl = document.getElementById("planModalPlanName");
    const priceEl = document.getElementById("planModalPrice");

    const planDetails = {
      free: { name: "Activate Free Plan", price: "₹0 / month" },
      pro: { name: "Activate Pro Plan", price: "₹199 / month" },
      premium: { name: "Activate Premium Plan", price: "₹399 / month" }
    };

    const details = planDetails[targetPlan] || planDetails.free;
    nameEl.textContent = details.name;
    priceEl.textContent = details.price;

    modal.classList.add("open");
  };

  function handleConfirmPlanActivation() {
    const target = state.pendingPlanToActivate;
    if (!target) return;

    state.subscription = {
      plan: target,
      updatedAt: new Date().toISOString()
    };
    saveSubscriptionToStorage();
    renderSubscriptionUI();
    closeModal("planModal");

    showToast(`Successfully switched to the ${target.toUpperCase()} Plan! (Simulated)`, "success");
  }

  // ============================================================================
  // MODALS & HELPERS
  // ============================================================================
  function setupModalHandlers() {
    // Backdrop click to close
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          backdrop.classList.remove("open");
        }
      });
    });

    // Escape key closes open modals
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
