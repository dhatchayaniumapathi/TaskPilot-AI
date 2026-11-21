/**
 * TaskPilot - Sample Job Opportunities Data
 * Demonstration Data for College Students & Fresh Graduates (Internship MVP)
 */

const sampleJobs = [
  {
    id: "job-101",
    title: "Frontend Developer Intern",
    company: "Nexus Cloud Labs",
    initials: "NC",
    color: "#0d9488",
    location: "Bengaluru, Karnataka",
    workMode: "Remote",
    roleType: "Internship",
    stipend: "₹25,000 / month",
    duration: "6 Months (PPO potential)",
    eligibility: "B.Tech / BCA / B.Sc in CS or related (2024 - 2026 Batch)",
    minGradYear: 2024,
    maxGradYear: 2026,
    requiredSkills: ["JavaScript", "HTML/CSS", "React", "Git"],
    preferredSkills: ["Tailwind CSS", "REST APIs", "TypeScript"],
    description: "Build interactive client-side web components, integrate RESTful APIs, and assist in developing responsive dashboard interfaces.",
    responsibilities: [
      "Collaborate with senior frontend engineers to build modular UI components in HTML, CSS, and modern JavaScript.",
      "Translate Figma design wireframes into clean, accessible, and mobile-friendly web pages.",
      "Work with Git for code versioning, branch management, and pull request reviews.",
      "Optimize web pages for maximum performance, responsiveness, and cross-browser compatibility."
    ],
    qualifications: [
      "Pursuing or recently completed graduation in Computer Science, IT, or related fields.",
      "Demonstrated experience with HTML5, CSS3, JavaScript (ES6+), and basic React concepts.",
      "Hands-on academic or personal web development projects hosted on GitHub.",
      "Good communication skills and eagerness to learn modern frontend workflows."
    ],
    postedDate: "2 days ago",
    isDemo: true
  },
  {
    id: "job-102",
    title: "Junior Full Stack Engineer (Trainee)",
    company: "FinFlow Solutions",
    initials: "FF",
    color: "#1e3a8a",
    location: "Mumbai, Maharashtra",
    workMode: "Hybrid",
    roleType: "Entry-Level",
    stipend: "₹4.5 - 6.0 LPA",
    duration: "Full-Time",
    eligibility: "Any Engineering Graduate / MCA (2024 - 2025 Batch)",
    minGradYear: 2024,
    maxGradYear: 2025,
    requiredSkills: ["JavaScript", "Python", "SQL", "REST APIs", "Git"],
    preferredSkills: ["Node.js", "React", "Docker", "Database Design"],
    description: "Join our fintech product engineering squad to build reliable banking APIs, secure data pipelines, and responsive client dashboards.",
    responsibilities: [
      "Develop and maintain RESTful API endpoints using Node.js or Python backend frameworks.",
      "Write efficient relational database queries and design schemas in PostgreSQL or MySQL.",
      "Collaborate on frontend features using JavaScript and modern component architectures.",
      "Participate in agile daily standups, code reviews, and automated unit testing."
    ],
    qualifications: [
      "Graduating in 2024 or 2025 with strong fundamentals in Computer Science and Data Structures.",
      "Working knowledge of both frontend scripting (JS/HTML/CSS) and backend languages (Python/Node).",
      "Familiarity with SQL database queries and relational data structures.",
      "Curious mindset with strong debugging and analytical problem-solving skills."
    ],
    postedDate: "1 day ago",
    isDemo: true
  },
  {
    id: "job-103",
    title: "Data Analyst Intern",
    company: "InsightEdge Analytics",
    initials: "IE",
    color: "#0284c7",
    location: "Gurugram / NCR",
    workMode: "Hybrid",
    roleType: "Internship",
    stipend: "₹20,000 / month",
    duration: "4 Months",
    eligibility: "B.Tech / B.Sc / BCA / B.Com / Statistics (2024 - 2026 Batch)",
    minGradYear: 2024,
    maxGradYear: 2026,
    requiredSkills: ["Python", "SQL", "Excel", "Data Analysis"],
    preferredSkills: ["Power BI", "Pandas", "Data Visualization", "Statistics"],
    description: "Extract business insights from raw consumer data, build dynamic operational dashboards, and support marketing analytics.",
    responsibilities: [
      "Extract and clean multi-source business datasets using SQL and Python (Pandas/NumPy).",
      "Build insightful visual charts, pivot tables, and KPI scorecards in Excel and BI tools.",
      "Conduct exploratory data analysis to identify user behavior trends and retention drop-offs.",
      "Prepare clear summary reports and slide decks for department leads."
    ],
    qualifications: [
      "Solid knowledge of SQL (Joins, Aggregations, Subqueries) and intermediate Python.",
      "Proficiency with Microsoft Excel / Google Sheets (VLOOKUP, INDEX/MATCH, Pivot Tables).",
      "Strong numerical aptitude and attention to detail when auditing data discrepancies.",
      "Enthusiasm for data-backed storytelling and business metrics."
    ],
    postedDate: "3 days ago",
    isDemo: true
  },
  {
    id: "job-104",
    title: "Software Engineer - Intern (Backend & Systems)",
    company: "CloudScale Systems",
    initials: "CS",
    color: "#4f46e5",
    location: "Hyderabad, Telangana",
    workMode: "On-site",
    roleType: "Internship",
    stipend: "₹35,000 / month",
    duration: "6 Months",
    eligibility: "B.Tech in Computer Science / IT (2025 - 2026 Batch)",
    minGradYear: 2025,
    maxGradYear: 2026,
    requiredSkills: ["Python", "Java", "Data Structures", "SQL", "Git"],
    preferredSkills: ["Linux", "Docker", "REST APIs", "Microservices"],
    description: "Work on high-throughput microservices, distributed cache clusters, and scalable backend infrastructure supporting millions of users.",
    responsibilities: [
      "Implement resilient server-side components using Java or Python.",
      "Write unit tests and benchmark API response latencies under synthetic load.",
      "Collaborate with infrastructure architects to containerize microservices using Docker.",
      "Document API contracts and technical specifications for cross-functional teams."
    ],
    qualifications: [
      "Strong grasp of Object-Oriented Programming (OOP) and algorithmic Data Structures.",
      "Solid understanding of relational databases and indexing principles.",
      "Familiarity with Linux terminal commands and basic shell scripting.",
      "High academic standing or demonstrated competitive programming/hackathon achievements."
    ],
    postedDate: "Just now",
    isDemo: true
  },
  {
    id: "job-105",
    title: "UI/UX & Web Design Intern",
    company: "PixelCraft Studios",
    initials: "PC",
    color: "#db2777",
    location: "Pune, Maharashtra",
    workMode: "Remote",
    roleType: "Internship",
    stipend: "₹18,000 / month",
    duration: "3 - 6 Months",
    eligibility: "All undergraduate or graduate degree holders (2024 - 2026 Batch)",
    minGradYear: 2024,
    maxGradYear: 2026,
    requiredSkills: ["Figma", "HTML/CSS", "UI/UX Design", "Responsive Design"],
    preferredSkills: ["JavaScript", "Wireframing", "Prototyping", "Design Systems"],
    description: "Design intuitive user journeys, craft responsive web components, and conduct usability walkthroughs for global client products.",
    responsibilities: [
      "Create high-fidelity wireframes, interactive user flows, and prototypes in Figma.",
      "Collaborate with web developers to ensure CSS styling matches pixel-perfect design standards.",
      "Participate in user research interviews and compile customer feedback notes.",
      "Maintain and expand typography, color palettes, and component libraries within our design system."
    ],
    qualifications: [
      "A portfolio or Behance/Dribbble link showcasing digital UI or web design work.",
      "Good knowledge of Figma components, auto-layout, and prototyping tools.",
      "Foundational understanding of HTML5, CSS3, and responsive design constraints.",
      "Keen eye for typography, whitespace, accessibility, and visual hierarchy."
    ],
    postedDate: "4 days ago",
    isDemo: true
  },
  {
    id: "job-106",
    title: "Associate Machine Learning Engineer",
    company: "NeuroTech Labs",
    initials: "NT",
    color: "#7c3aed",
    location: "Bengaluru, Karnataka",
    workMode: "Hybrid",
    roleType: "Entry-Level",
    stipend: "₹6.0 - 8.5 LPA",
    duration: "Full-Time",
    eligibility: "B.Tech / M.Tech / MCA in CS, AI, Data Science (2024 - 2025 Batch)",
    minGradYear: 2024,
    maxGradYear: 2025,
    requiredSkills: ["Python", "Machine Learning", "SQL", "Git"],
    preferredSkills: ["PyTorch", "NLP", "Pandas", "Scikit-Learn"],
    description: "Build, evaluate, and deploy predictive ML models and NLP pipelines for healthcare and biomedical document processing.",
    responsibilities: [
      "Preprocess unstructured text and tabular biomedical datasets for training pipelines.",
      "Fine-tune transformer models and classical machine learning regressors/classifiers.",
      "Evaluate model performance metrics (F1-score, Precision, Recall, AUC-ROC).",
      "Deploy inferencing APIs wrapped in lightweight Python microframeworks."
    ],
    qualifications: [
      "Strong proficiency in Python along with NumPy, Pandas, and Scikit-Learn.",
      "Academic coursework or projects involving supervised machine learning and NLP.",
      "Solid mathematical understanding of linear algebra, calculus, and probability.",
      "Experience versioning code with Git and working in Linux/Jupyter environments."
    ],
    postedDate: "5 days ago",
    isDemo: true
  },
  {
    id: "job-107",
    title: "QA Automation & Test Trainee",
    company: "QualiTest Corp",
    initials: "QT",
    color: "#059669",
    location: "Chennai, Tamil Nadu",
    workMode: "On-site",
    roleType: "Entry-Level",
    stipend: "₹3.8 - 4.5 LPA",
    duration: "Full-Time",
    eligibility: "B.Tech / BCA / B.Sc Computer Science (2024 - 2025 Batch)",
    minGradYear: 2024,
    maxGradYear: 2025,
    requiredSkills: ["JavaScript", "Python", "Manual Testing", "Git"],
    preferredSkills: ["Selenium", "API Testing", "Postman", "Test Automation"],
    description: "Ensure software excellence by drafting comprehensive test suites, executing regression checks, and automating web verification tests.",
    responsibilities: [
      "Review functional product requirement documents and author detailed test cases.",
      "Execute manual sanity, regression, and cross-browser compatibility tests.",
      "Write automation test scripts using JavaScript or Python test harnesses.",
      "Log detailed bug reports with step-by-step reproduction instructions and error logs."
    ],
    qualifications: [
      "Strong analytical and critical thinking skills with attention to edge cases.",
      "Basic programming ability in JavaScript or Python.",
      "Familiarity with software development life cycle (SDLC) and bug reporting tools.",
      "Eagerness to grow into a full-stack Quality Engineering automation specialist."
    ],
    postedDate: "6 days ago",
    isDemo: true
  },
  {
    id: "job-108",
    title: "Product Operations & Growth Intern",
    company: "NextGen Commerce",
    initials: "NG",
    color: "#ea580c",
    location: "Bengaluru, Karnataka",
    workMode: "Remote",
    roleType: "Internship",
    stipend: "₹20,000 / month",
    duration: "6 Months",
    eligibility: "All Graduates & Post-Graduates (2024 - 2026 Batch)",
    minGradYear: 2024,
    maxGradYear: 2026,
    requiredSkills: ["Excel", "Communication", "Problem Solving", "Data Analysis"],
    preferredSkills: ["SQL", "Market Research", "Project Management"],
    description: "Support our merchant growth team by auditing onboarding metrics, coordinating feature pilots, and solving daily operational bottlenecks.",
    responsibilities: [
      "Analyze merchant support tickets and identify recurring product friction points.",
      "Coordinate with engineering and design to follow up on feature requests and bug fixes.",
      "Build operational trackers and weekly merchant KPI dashboards in Excel/Google Sheets.",
      "Assist in drafting user guides, FAQs, and product release notes."
    ],
    qualifications: [
      "Exceptional verbal and written communication skills in English.",
      "Comfort working with spreadsheets, basic data summaries, and workflow diagrams.",
      "High ownership mentality, problem-solving resourcefulness, and self-direction.",
      "Interest in technology startups and customer experience."
    ],
    postedDate: "1 week ago",
    isDemo: true
  }
];

// Provide helper to get sample jobs
function getSampleJobs() {
  return sampleJobs;
}
