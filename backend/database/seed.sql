-- ==============================================================================
-- TaskPilot AI - Seed Data (Subscription Plans + 8 Sample Jobs)
-- Idempotent seed script using ON CONFLICT DO UPDATE.
-- Run after database/schema.sql has been applied.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Seed Subscription Plans (FREE, PRO, PREMIUM)
-- ------------------------------------------------------------------------------
INSERT INTO public.subscription_plans (
  id, name, price_inr, billing_period, description, features, is_popular, sort_order
)
VALUES
  (
    'free',
    'FREE',
    0,
    'month',
    'Essential tools for students getting started with their internship search.',
    '["Basic job matching", "Limited resume customisation (1 per day)", "Application tracking"]'::jsonb,
    FALSE,
    1
  ),
  (
    'pro',
    'PRO',
    199,
    'month',
    'Accelerate your applications with advanced matching and unlimited tailored summaries.',
    '["Advanced job matching", "Job-specific resume generation", "Customised cover letters", "Eligibility analysis", "Application insights"]'::jsonb,
    TRUE,
    2
  ),
  (
    'premium',
    'PREMIUM',
    399,
    'month',
    'End-to-end career assistance with customized mock interview prep and priority tools.',
    '["Everything in Pro", "Interview preparation", "Advanced career insights", "Priority application assistance"]'::jsonb,
    FALSE,
    3
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price_inr = EXCLUDED.price_inr,
  billing_period = EXCLUDED.billing_period,
  description = EXCLUDED.description,
  features = EXCLUDED.features,
  is_popular = EXCLUDED.is_popular,
  sort_order = EXCLUDED.sort_order;

-- ------------------------------------------------------------------------------
-- 2. Seed Existing 8 Sample Jobs (job-101 to job-108)
-- ------------------------------------------------------------------------------
INSERT INTO public.jobs (
  id, title, company, initials, color, location, work_mode, role_type,
  stipend, duration, eligibility, min_grad_year, max_grad_year,
  required_skills, preferred_skills, description, responsibilities,
  qualifications, posted_date, is_demo
)
VALUES
  (
    'job-101',
    'Frontend Developer Intern',
    'Nexus Cloud Labs',
    'NC',
    '#0d9488',
    'Bengaluru, Karnataka',
    'Remote',
    'Internship',
    '₹25,000 / month',
    '6 Months (PPO potential)',
    'B.Tech / BCA / B.Sc in CS or related (2024 - 2026 Batch)',
    2024,
    2026,
    '["JavaScript", "HTML/CSS", "React", "Git"]'::jsonb,
    '["Tailwind CSS", "REST APIs", "TypeScript"]'::jsonb,
    'Build interactive client-side web components, integrate RESTful APIs, and assist in developing responsive dashboard interfaces.',
    '[
      "Collaborate with senior frontend engineers to build modular UI components in HTML, CSS, and modern JavaScript.",
      "Translate Figma design wireframes into clean, accessible, and mobile-friendly web pages.",
      "Work with Git for code versioning, branch management, and pull request reviews.",
      "Optimize web pages for maximum performance, responsiveness, and cross-browser compatibility."
    ]'::jsonb,
    '[
      "Pursuing or recently completed graduation in Computer Science, IT, or related fields.",
      "Demonstrated experience with HTML5, CSS3, JavaScript (ES6+), and basic React concepts.",
      "Hands-on academic or personal web development projects hosted on GitHub.",
      "Good communication skills and eagerness to learn modern frontend workflows."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '2 days')::date,
    TRUE
  ),
  (
    'job-102',
    'Junior Full Stack Engineer (Trainee)',
    'FinFlow Solutions',
    'FF',
    '#1e3a8a',
    'Mumbai, Maharashtra',
    'Hybrid',
    'Entry-Level',
    '₹4.5 - 6.0 LPA',
    'Full-Time',
    'Any Engineering Graduate / MCA (2024 - 2025 Batch)',
    2024,
    2025,
    '["JavaScript", "Python", "SQL", "REST APIs", "Git"]'::jsonb,
    '["Node.js", "React", "Docker", "Database Design"]'::jsonb,
    'Join our fintech product engineering squad to build reliable banking APIs, secure data pipelines, and responsive client dashboards.',
    '[
      "Develop and maintain RESTful API endpoints using Node.js or Python backend frameworks.",
      "Write efficient relational database queries and design schemas in PostgreSQL or MySQL.",
      "Collaborate on frontend features using JavaScript and modern component architectures.",
      "Participate in agile daily standups, code reviews, and automated unit testing."
    ]'::jsonb,
    '[
      "Graduating in 2024 or 2025 with strong fundamentals in Computer Science and Data Structures.",
      "Working knowledge of both frontend scripting (JS/HTML/CSS) and backend languages (Python/Node).",
      "Familiarity with SQL database queries and relational data structures.",
      "Curious mindset with strong debugging and analytical problem-solving skills."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '1 day')::date,
    TRUE
  ),
  (
    'job-103',
    'Data Analyst Intern',
    'InsightEdge Analytics',
    'IE',
    '#0284c7',
    'Gurugram / NCR',
    'Hybrid',
    'Internship',
    '₹20,000 / month',
    '4 Months',
    'B.Tech / B.Sc / BCA / B.Com / Statistics (2024 - 2026 Batch)',
    2024,
    2026,
    '["Python", "SQL", "Excel", "Data Analysis"]'::jsonb,
    '["Power BI", "Pandas", "Data Visualization", "Statistics"]'::jsonb,
    'Extract business insights from raw consumer data, build dynamic operational dashboards, and support marketing analytics.',
    '[
      "Extract and clean multi-source business datasets using SQL and Python (Pandas/NumPy).",
      "Build insightful visual charts, pivot tables, and KPI scorecards in Excel and BI tools.",
      "Conduct exploratory data analysis to identify user behavior trends and retention drop-offs.",
      "Prepare clear summary reports and slide decks for department leads."
    ]'::jsonb,
    '[
      "Solid knowledge of SQL (Joins, Aggregations, Subqueries) and intermediate Python.",
      "Proficiency with Microsoft Excel / Google Sheets (VLOOKUP, INDEX/MATCH, Pivot Tables).",
      "Strong numerical aptitude and attention to detail when auditing data discrepancies.",
      "Enthusiasm for data-backed storytelling and business metrics."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '3 days')::date,
    TRUE
  ),
  (
    'job-104',
    'Software Engineer - Intern (Backend & Systems)',
    'CloudScale Systems',
    'CS',
    '#4f46e5',
    'Hyderabad, Telangana',
    'On-site',
    'Internship',
    '₹35,000 / month',
    '6 Months',
    'B.Tech in Computer Science / IT (2025 - 2026 Batch)',
    2025,
    2026,
    '["Python", "Java", "Data Structures", "SQL", "Git"]'::jsonb,
    '["Linux", "Docker", "REST APIs", "Microservices"]'::jsonb,
    'Work on high-throughput microservices, distributed cache clusters, and scalable backend infrastructure supporting millions of users.',
    '[
      "Implement resilient server-side components using Java or Python.",
      "Write unit tests and benchmark API response latencies under synthetic load.",
      "Collaborate with infrastructure architects to containerize microservices using Docker.",
      "Document API contracts and technical specifications for cross-functional teams."
    ]'::jsonb,
    '[
      "Strong grasp of Object-Oriented Programming (OOP) and algorithmic Data Structures.",
      "Solid understanding of relational databases and indexing principles.",
      "Familiarity with Linux terminal commands and basic shell scripting.",
      "High academic standing or demonstrated competitive programming/hackathon achievements."
    ]'::jsonb,
    CURRENT_DATE,
    TRUE
  ),
  (
    'job-105',
    'UI/UX & Web Design Intern',
    'PixelCraft Studios',
    'PC',
    '#db2777',
    'Pune, Maharashtra',
    'Remote',
    'Internship',
    '₹18,000 / month',
    '3 - 6 Months',
    'All undergraduate or graduate degree holders (2024 - 2026 Batch)',
    2024,
    2026,
    '["Figma", "HTML/CSS", "UI/UX Design", "Responsive Design"]'::jsonb,
    '["JavaScript", "Wireframing", "Prototyping", "Design Systems"]'::jsonb,
    'Design intuitive user journeys, craft responsive web components, and conduct usability walkthroughs for global client products.',
    '[
      "Create high-fidelity wireframes, interactive user flows, and prototypes in Figma.",
      "Collaborate with web developers to ensure CSS styling matches pixel-perfect design standards.",
      "Participate in user research interviews and compile customer feedback notes.",
      "Maintain and expand typography, color palettes, and component libraries within our design system."
    ]'::jsonb,
    '[
      "A portfolio or Behance/Dribbble link showcasing digital UI or web design work.",
      "Good knowledge of Figma components, auto-layout, and prototyping tools.",
      "Foundational understanding of HTML5, CSS3, and responsive design constraints.",
      "Keen eye for typography, whitespace, accessibility, and visual hierarchy."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '4 days')::date,
    TRUE
  ),
  (
    'job-106',
    'Associate Machine Learning Engineer',
    'NeuroTech Labs',
    'NT',
    '#7c3aed',
    'Bengaluru, Karnataka',
    'Hybrid',
    'Entry-Level',
    '₹6.0 - 8.5 LPA',
    'Full-Time',
    'B.Tech / M.Tech / MCA in CS, AI, Data Science (2024 - 2025 Batch)',
    2024,
    2025,
    '["Python", "Machine Learning", "SQL", "Git"]'::jsonb,
    '["PyTorch", "NLP", "Pandas", "Scikit-Learn"]'::jsonb,
    'Build, evaluate, and deploy predictive ML models and NLP pipelines for healthcare and biomedical document processing.',
    '[
      "Preprocess unstructured text and tabular biomedical datasets for training pipelines.",
      "Fine-tune transformer models and classical machine learning regressors/classifiers.",
      "Evaluate model performance metrics (F1-score, Precision, Recall, AUC-ROC).",
      "Deploy inferencing APIs wrapped in lightweight Python microframeworks."
    ]'::jsonb,
    '[
      "Strong proficiency in Python along with NumPy, Pandas, and Scikit-Learn.",
      "Academic coursework or projects involving supervised machine learning and NLP.",
      "Solid mathematical understanding of linear algebra, calculus, and probability.",
      "Experience versioning code with Git and working in Linux/Jupyter environments."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '5 days')::date,
    TRUE
  ),
  (
    'job-107',
    'QA Automation & Test Trainee',
    'QualiTest Corp',
    'QT',
    '#059669',
    'Chennai, Tamil Nadu',
    'On-site',
    'Entry-Level',
    '₹3.8 - 4.5 LPA',
    'Full-Time',
    'B.Tech / BCA / B.Sc Computer Science (2024 - 2025 Batch)',
    2024,
    2025,
    '["JavaScript", "Python", "Manual Testing", "Git"]'::jsonb,
    '["Selenium", "API Testing", "Postman", "Test Automation"]'::jsonb,
    'Ensure software excellence by drafting comprehensive test suites, executing regression checks, and automating web verification tests.',
    '[
      "Review functional product requirement documents and author detailed test cases.",
      "Execute manual sanity, regression, and cross-browser compatibility tests.",
      "Write automation test scripts using JavaScript or Python test harnesses.",
      "Log detailed bug reports with step-by-step reproduction instructions and error logs."
    ]'::jsonb,
    '[
      "Strong analytical and critical thinking skills with attention to edge cases.",
      "Basic programming ability in JavaScript or Python.",
      "Familiarity with software development life cycle (SDLC) and bug reporting tools.",
      "Eagerness to grow into a full-stack Quality Engineering automation specialist."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '6 days')::date,
    TRUE
  ),
  (
    'job-108',
    'Product Operations & Growth Intern',
    'NextGen Commerce',
    'NG',
    '#ea580c',
    'Bengaluru, Karnataka',
    'Remote',
    'Internship',
    '₹20,000 / month',
    '6 Months',
    'All Graduates & Post-Graduates (2024 - 2026 Batch)',
    2024,
    2026,
    '["Excel", "Communication", "Problem Solving", "Data Analysis"]'::jsonb,
    '["SQL", "Market Research", "Project Management"]'::jsonb,
    'Support our merchant growth team by auditing onboarding metrics, coordinating feature pilots, and solving daily operational bottlenecks.',
    '[
      "Analyze merchant support tickets and identify recurring product friction points.",
      "Coordinate with engineering and design to follow up on feature requests and bug fixes.",
      "Build operational trackers and weekly merchant KPI dashboards in Excel/Google Sheets.",
      "Assist in drafting user guides, FAQs, and product release notes."
    ]'::jsonb,
    '[
      "Exceptional verbal and written communication skills in English.",
      "Comfort working with spreadsheets, basic data summaries, and workflow diagrams.",
      "High ownership mentality, problem-solving resourcefulness, and self-direction.",
      "Interest in technology startups and customer experience."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '7 days')::date,
    TRUE
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  company = EXCLUDED.company,
  initials = EXCLUDED.initials,
  color = EXCLUDED.color,
  location = EXCLUDED.location,
  work_mode = EXCLUDED.work_mode,
  role_type = EXCLUDED.role_type,
  stipend = EXCLUDED.stipend,
  duration = EXCLUDED.duration,
  eligibility = EXCLUDED.eligibility,
  min_grad_year = EXCLUDED.min_grad_year,
  max_grad_year = EXCLUDED.max_grad_year,
  required_skills = EXCLUDED.required_skills,
  preferred_skills = EXCLUDED.preferred_skills,
  description = EXCLUDED.description,
  responsibilities = EXCLUDED.responsibilities,
  qualifications = EXCLUDED.qualifications,
  posted_date = EXCLUDED.posted_date,
  is_demo = EXCLUDED.is_demo;
