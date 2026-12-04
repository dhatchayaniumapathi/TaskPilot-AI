-- ==============================================================================
-- TaskPilot AI - Seed Data (Subscription Plans + 26 Sample Demo Jobs)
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
-- 2. Seed Sample Demo Jobs (job-101 to job-126, all marked is_demo = TRUE)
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
  ),
  -- ----------------------------------------------------------------------------
  -- AI/ML Internships (job-109 to job-113)
  -- ----------------------------------------------------------------------------
  (
    'job-109',
    'Generative AI & LLM Intern',
    'PromptForge Labs (Demo)',
    'PF',
    '#6d28d9',
    'Bengaluru, Karnataka',
    'Remote',
    'Internship',
    '₹30,000 / month',
    '6 Months',
    'B.Tech / M.Tech / MCA in CS, AI or Data Science (2025 - 2027 Batch) • Apply by 2027-01-15',
    2025,
    2027,
    '["Python", "Machine Learning", "REST APIs", "Git"]'::jsonb,
    '["NLP", "PyTorch", "LangChain", "Vector Databases"]'::jsonb,
    'Build retrieval-augmented generation (RAG) workflows, evaluate prompt reliability, and integrate LLM APIs into student productivity tools.',
    '[
      "Develop structured prompting and RAG evaluation harnesses in Python.",
      "Benchmark response latency, grounding accuracy, and token cost across test datasets.",
      "Wrap model inference workflows into clean REST API endpoints.",
      "Document experiment findings and collaborate with backend engineers via Git."
    ]'::jsonb,
    '[
      "Hands-on Python programming and familiarity with transformer or LLM concepts.",
      "Academic or personal projects using ML/NLP libraries or RESTful APIs.",
      "Understanding of evaluation metrics and structured JSON output validation.",
      "Available for a 6-month remote internship with strong written communication."
    ]'::jsonb,
    CURRENT_DATE,
    TRUE
  ),
  (
    'job-110',
    'Computer Vision Research Intern',
    'OptiSight AI (Demo)',
    'OS',
    '#4338ca',
    'Hyderabad, Telangana',
    'Hybrid',
    'Internship',
    '₹28,000 / month',
    '4 Months',
    'B.Tech / M.Tech in CS, ECE or AI (2025 - 2027 Batch) • Apply by 2027-01-20',
    2025,
    2027,
    '["Python", "Machine Learning", "PyTorch", "Git"]'::jsonb,
    '["OpenCV", "Deep Learning", "Linux", "Docker"]'::jsonb,
    'Train and optimize lightweight object-detection and OCR pipelines for automated document verification.',
    '[
      "Curate, augment, and preprocess labeled image datasets using Python and OpenCV.",
      "Fine-tune CNN and vision transformer models in PyTorch.",
      "Measure precision, recall, and mAP across edge-case validation sets.",
      "Package inference scripts in reproducible Docker containers."
    ]'::jsonb,
    '[
      "Coursework or project experience in Computer Vision or Deep Learning.",
      "Proficiency in Python and PyTorch tensor workflows.",
      "Comfort working with Linux environments and Git branching.",
      "Analytical approach to diagnosing dataset imbalance and overfitting."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '1 day')::date,
    TRUE
  ),
  (
    'job-111',
    'NLP & Conversational AI Intern',
    'LexiMind Systems (Demo)',
    'LM',
    '#0f766e',
    'Pune, Maharashtra',
    'Remote',
    'Internship',
    '₹24,000 / month',
    '6 Months',
    'B.Tech / BCA / MCA / M.Sc in CS or AI (2025 - 2026 Batch) • Apply by 2027-01-25',
    2025,
    2026,
    '["Python", "NLP", "Machine Learning", "SQL"]'::jsonb,
    '["Scikit-Learn", "Hugging Face", "REST APIs", "Git"]'::jsonb,
    'Develop text-classification, entity-extraction, and semantic search pipelines for multilingual campus helpdesks.',
    '[
      "Clean and tokenize noisy user queries and knowledge-base articles.",
      "Train baseline Scikit-Learn classifiers and fine-tune pretrained NLP encoders.",
      "Store query telemetry and model evaluation logs in PostgreSQL.",
      "Collaborate with product mentors during weekly sprint reviews."
    ]'::jsonb,
    '[
      "Solid Python skills and experience with text preprocessing or NLP tasks.",
      "Understanding of precision/recall/F1 evaluation metrics.",
      "Basic SQL querying capability for dataset extraction.",
      "Strong interest in applied natural language understanding."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '2 days')::date,
    TRUE
  ),
  (
    'job-112',
    'Applied Machine Learning Intern',
    'PulseGrid Robotics (Demo)',
    'PG',
    '#1d4ed8',
    'Chennai, Tamil Nadu',
    'On-site',
    'Internship',
    '₹26,000 / month',
    '5 Months',
    'B.Tech in CS, AI/ML or Data Engineering (2025 - 2027 Batch) • Apply by 2027-01-31',
    2025,
    2027,
    '["Python", "Machine Learning", "Scikit-Learn", "Pandas"]'::jsonb,
    '["SQL", "Time Series", "Git", "Docker"]'::jsonb,
    'Build anomaly-detection and predictive-maintenance models on streaming IoT sensor telemetry.',
    '[
      "Engineer rolling window features from time-series telemetry using Pandas and NumPy.",
      "Compare tree-based and statistical anomaly-detection models in Scikit-Learn.",
      "Automate model training pipelines and track validation metrics.",
      "Present weekly diagnostic visualizations to hardware and backend teams."
    ]'::jsonb,
    '[
      "Strong grounding in supervised ML algorithms and feature engineering.",
      "Hands-on experience with Python, Pandas, and Scikit-Learn.",
      "Ability to work on-site in Chennai for collaborative lab testing.",
      "Clear documentation and debugging discipline."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '3 days')::date,
    TRUE
  ),
  (
    'job-113',
    'MLOps & Model Evaluation Intern',
    'TensorHarbor Cloud (Demo)',
    'TH',
    '#0369a1',
    'Bengaluru, Karnataka',
    'Hybrid',
    'Internship',
    '₹32,000 / month',
    '6 Months',
    'B.Tech / M.Tech in CS or IT (2025 - 2026 Batch) • Apply by 2027-02-05',
    2025,
    2026,
    '["Python", "Machine Learning", "Docker", "Git"]'::jsonb,
    '["Linux", "REST APIs", "CI/CD", "SQL"]'::jsonb,
    'Automate model packaging, regression benchmarking, and reproducible inference service deployments.',
    '[
      "Containerize Python ML inference services using Docker.",
      "Build automated evaluation checks for model latency and accuracy drift.",
      "Maintain reproducible training configs and experiment logs in Git.",
      "Monitor REST inference endpoints and troubleshoot memory bottlenecks."
    ]'::jsonb,
    '[
      "Good understanding of Python packaging, Linux CLI, and Docker basics.",
      "Prior academic or personal project deploying an ML model via an API.",
      "Familiarity with Git workflows and automated testing.",
      "Enthusiasm for scalable AI systems engineering."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '4 days')::date,
    TRUE
  ),
  -- ----------------------------------------------------------------------------
  -- Data Science Internships (job-114 to job-117)
  -- ----------------------------------------------------------------------------
  (
    'job-114',
    'Data Science Intern (Predictive Modeling)',
    'MetricWave Analytics (Demo)',
    'MW',
    '#0284c7',
    'Gurugram / NCR',
    'Hybrid',
    'Internship',
    '₹25,000 / month',
    '6 Months',
    'B.Tech / B.Sc / M.Sc / BCA in CS, Data Science or Statistics (2025 - 2027 Batch) • Apply by 2027-01-18',
    2025,
    2027,
    '["Python", "SQL", "Pandas", "Data Analysis"]'::jsonb,
    '["Scikit-Learn", "Statistics", "Data Visualization", "Git"]'::jsonb,
    'Develop churn-prediction and customer-segmentation models using relational event data and statistical testing.',
    '[
      "Write complex SQL aggregations and window functions to build modeling tables.",
      "Perform exploratory data analysis and hypothesis testing in Python.",
      "Train and calibrate logistic regression and gradient-boosted models.",
      "Communicate actionable findings with concise charts and executive summaries."
    ]'::jsonb,
    '[
      "Strong command of SQL joins, CTEs, and window functions.",
      "Proficiency in Python (Pandas, NumPy) and statistical fundamentals.",
      "Academic or portfolio projects demonstrating end-to-end data storytelling.",
      "Attention to data quality, leakage prevention, and reproducibility."
    ]'::jsonb,
    CURRENT_DATE,
    TRUE
  ),
  (
    'job-115',
    'Product Data Science Intern',
    'CartPulse Technologies (Demo)',
    'CP',
    '#0d9488',
    'Bengaluru, Karnataka',
    'Remote',
    'Internship',
    '₹22,000 / month',
    '4 Months',
    'All Engineering / Science / Analytics Undergraduates (2024 - 2027 Batch) • Apply by 2027-01-22',
    2024,
    2027,
    '["Python", "SQL", "Statistics", "Data Analysis"]'::jsonb,
    '["A/B Testing", "Pandas", "Excel", "Data Visualization"]'::jsonb,
    'Analyze user onboarding funnels, design A/B experiment readouts, and surface retention drivers for product teams.',
    '[
      "Track conversion cohorts and retention curves across product releases.",
      "Compute sample size estimates and significance tests for A/B experiments.",
      "Build automated Python notebooks and SQL views for weekly KPI reviews.",
      "Partner with product managers to define reliable event-tracking schemas."
    ]'::jsonb,
    '[
      "Understanding of probability, hypothesis testing, and confidence intervals.",
      "Hands-on experience with SQL and Python data analysis libraries.",
      "Ability to translate quantitative metrics into clear product recommendations.",
      "Self-motivated remote collaboration habits."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '1 day')::date,
    TRUE
  ),
  (
    'job-116',
    'Quantitative & Statistical Analytics Intern',
    'LedgerBeam Insights (Demo)',
    'LB',
    '#1e40af',
    'Mumbai, Maharashtra',
    'On-site',
    'Internship',
    '₹28,000 / month',
    '6 Months',
    'B.Tech / B.Sc / M.Sc in Statistics, Mathematics or CS (2025 - 2026 Batch) • Apply by 2027-01-28',
    2025,
    2026,
    '["Python", "SQL", "Statistics", "Excel"]'::jsonb,
    '["Pandas", "Time Series", "Scikit-Learn", "Data Visualization"]'::jsonb,
    'Model risk scoring patterns, forecast cashflow seasonality, and audit financial datasets for anomalies.',
    '[
      "Clean and reconcile multi-table transactional datasets in SQL and Pandas.",
      "Develop forecasting baselines and error-tracking dashboards.",
      "Perform correlation, regression, and outlier diagnostics on financial time series.",
      "Document model assumptions and validation backtests thoroughly."
    ]'::jsonb,
    '[
      "Strong mathematical foundation in linear algebra, probability, and statistics.",
      "Practical proficiency in Python, SQL, and spreadsheet modeling.",
      "High precision when auditing numerical discrepancies.",
      "Interest in quantitative finance or risk analytics."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '2 days')::date,
    TRUE
  ),
  (
    'job-117',
    'Business Intelligence & Data Science Intern',
    'AgriSense Telemetry (Demo)',
    'AS',
    '#047857',
    'Hyderabad, Telangana',
    'Hybrid',
    'Internship',
    '₹20,000 / month',
    '3 - 6 Months',
    'B.Tech / BCA / B.Sc / B.Com in Data or CS (2024 - 2027 Batch) • Apply by 2027-02-02',
    2024,
    2027,
    '["SQL", "Python", "Data Visualization", "Excel"]'::jsonb,
    '["Power BI", "Pandas", "Data Analysis", "Statistics"]'::jsonb,
    'Transform regional weather and supply-chain datasets into predictive yield dashboards and operational insights.',
    '[
      "Design clean SQL queries to aggregate daily regional supply metrics.",
      "Build interactive BI scorecards and trend visualizations.",
      "Automate recurring CSV/API data cleaning workflows in Python.",
      "Assist analysts in validating seasonal demand forecasts."
    ]'::jsonb,
    '[
      "Comfort writing SQL queries and using Excel pivot tables.",
      "Basic Python scripting with Pandas for data cleaning.",
      "Eye for clear chart design and metric accuracy.",
      "Collaborative attitude and curiosity about real-world datasets."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '3 days')::date,
    TRUE
  ),
  -- ----------------------------------------------------------------------------
  -- Full Stack Internships (job-118 to job-121)
  -- ----------------------------------------------------------------------------
  (
    'job-118',
    'Full Stack Web Developer Intern (React & Node.js)',
    'StackSprout Digital (Demo)',
    'SS',
    '#0d9488',
    'Bengaluru, Karnataka',
    'Remote',
    'Internship',
    '₹25,000 / month',
    '6 Months (PPO potential)',
    'B.Tech / BCA / MCA in CS or IT (2025 - 2027 Batch) • Apply by 2027-01-16',
    2025,
    2027,
    '["JavaScript", "React", "Node.js", "SQL", "Git"]'::jsonb,
    '["PostgreSQL", "Express", "REST APIs", "HTML/CSS"]'::jsonb,
    'Build end-to-end student workspace features spanning responsive React interfaces, Express REST APIs, and PostgreSQL schemas.',
    '[
      "Implement reusable frontend views and client-side state flows in React and JavaScript.",
      "Build authenticated Express REST APIs backed by PostgreSQL queries.",
      "Validate request payloads and handle loading/error states gracefully.",
      "Participate in Git pull-request reviews and integration testing."
    ]'::jsonb,
    '[
      "Hands-on full stack academic or personal projects using React and Node.js.",
      "Working knowledge of SQL relational tables and RESTful HTTP conventions.",
      "Familiarity with Git branching and clean code practices.",
      "Eagerness to ship features end-to-end in a fast feedback loop."
    ]'::jsonb,
    CURRENT_DATE,
    TRUE
  ),
  (
    'job-119',
    'MERN Stack Engineering Intern',
    'VeloceCampus Tech (Demo)',
    'VC',
    '#2563eb',
    'Pune, Maharashtra',
    'Hybrid',
    'Internship',
    '₹22,000 / month',
    '4 Months',
    'B.Tech / B.E. / MCA / B.Sc CS (2025 - 2027 Batch) • Apply by 2027-01-24',
    2025,
    2027,
    '["JavaScript", "React", "Node.js", "REST APIs", "Git"]'::jsonb,
    '["MongoDB", "Express", "HTML/CSS", "Tailwind CSS"]'::jsonb,
    'Develop campus event portals, interactive scheduling tools, and backend API microservices for university clubs.',
    '[
      "Create responsive UI screens using React and modern CSS.",
      "Design backend CRUD endpoints in Node.js and Express.",
      "Write client-side form validations and handle API error responses.",
      "Collaborate with UI designers and peer interns in agile sprints."
    ]'::jsonb,
    '[
      "Solid fundamentals in JavaScript (ES6+), HTML5, CSS3, and React.",
      "Experience building at least one full stack web project.",
      "Familiarity with REST APIs, JSON, and Git version control.",
      "Ability to work hybrid in Pune 2-3 days a week."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '1 day')::date,
    TRUE
  ),
  (
    'job-120',
    'Full Stack Python & React Intern',
    'CivicFlow Software (Demo)',
    'CF',
    '#4f46e5',
    'Noida / NCR',
    'Hybrid',
    'Internship',
    '₹24,000 / month',
    '6 Months',
    'B.Tech / MCA in CS or Software Engineering (2025 - 2026 Batch) • Apply by 2027-01-30',
    2025,
    2026,
    '["Python", "JavaScript", "React", "SQL", "Git"]'::jsonb,
    '["FastAPI", "PostgreSQL", "Docker", "REST APIs"]'::jsonb,
    'Build citizen-service portals using Python REST backends, PostgreSQL databases, and accessible React dashboards.',
    '[
      "Implement backend endpoints in Python (FastAPI/Flask) with Pydantic validation.",
      "Connect React frontend components to paginated backend search APIs.",
      "Optimize SQL queries and add unit tests for core business logic.",
      "Assist with staging deployments and bug triage."
    ]'::jsonb,
    '[
      "Proficiency in both Python and JavaScript/React.",
      "Understanding of relational SQL databases and API authentication.",
      "Portfolio or GitHub links demonstrating clean full stack code.",
      "Strong problem-solving and communication skills."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '2 days')::date,
    TRUE
  ),
  (
    'job-121',
    'Next.js & PostgreSQL Full Stack Intern',
    'HarborDock Labs (Demo)',
    'HD',
    '#0f172a',
    'Bengaluru, Karnataka',
    'Remote',
    'Internship',
    '₹26,000 / month',
    '5 Months',
    'All CS / IT Undergraduates & Graduates (2024 - 2027 Batch) • Apply by 2027-02-04',
    2024,
    2027,
    '["JavaScript", "TypeScript", "React", "SQL", "Git"]'::jsonb,
    '["Next.js", "PostgreSQL", "Tailwind CSS", "REST APIs"]'::jsonb,
    'Craft developer dashboard workflows, server routes, and clean relational data models with TypeScript and PostgreSQL.',
    '[
      "Build modular React/Next.js views with TypeScript type safety.",
      "Write parameterized PostgreSQL queries and server-side route handlers.",
      "Improve page load times, accessibility, and mobile responsiveness.",
      "Write concise technical documentation for new endpoints."
    ]'::jsonb,
    '[
      "Familiarity with React, JavaScript/TypeScript, and CSS.",
      "Basic experience with SQL databases such as PostgreSQL.",
      "GitHub projects showing clean component structure.",
      "Reliability in asynchronous remote team workflows."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '4 days')::date,
    TRUE
  ),
  -- ----------------------------------------------------------------------------
  -- Entry-Level Developer Jobs (job-122 to job-126)
  -- ----------------------------------------------------------------------------
  (
    'job-122',
    'Junior Backend Developer (Node.js & PostgreSQL)',
    'SwiftLedger Systems (Demo)',
    'SL',
    '#1e3a8a',
    'Bengaluru, Karnataka',
    'Hybrid',
    'Entry-Level',
    '₹5.5 - 7.5 LPA',
    'Full-Time',
    'B.Tech / B.E. / MCA Graduates (2024 - 2026 Batch) • Apply by 2027-01-21',
    2024,
    2026,
    '["JavaScript", "Node.js", "SQL", "REST APIs", "Git"]'::jsonb,
    '["PostgreSQL", "Express", "Docker", "Unit Testing"]'::jsonb,
    'Design and maintain secure REST APIs, relational PostgreSQL schemas, and transaction-safe backend workflows.',
    '[
      "Build modular Express/Node.js services with strict input validation and error handling.",
      "Write efficient PostgreSQL queries, migrations, and indexes.",
      "Enforce authentication, authorization, and data-isolation checks across endpoints.",
      "Write automated integration tests and participate in peer code reviews."
    ]'::jsonb,
    '[
      "0-1 year of experience or strong internship/project portfolio in Node.js.",
      "Solid understanding of SQL transactions, foreign keys, and indexing.",
      "Knowledge of HTTP status codes, JWT auth, and security best practices.",
      "Strong debugging and backend architecture curiosity."
    ]'::jsonb,
    CURRENT_DATE,
    TRUE
  ),
  (
    'job-123',
    'Graduate Software Engineer (Python & APIs)',
    'SkylineMesh Works (Demo)',
    'SM',
    '#3730a3',
    'Hyderabad, Telangana',
    'On-site',
    'Entry-Level',
    '₹6.0 - 8.0 LPA',
    'Full-Time',
    'B.Tech / M.Tech / MCA in CS or IT (2024 - 2026 Batch) • Apply by 2027-01-27',
    2024,
    2026,
    '["Python", "Data Structures", "SQL", "REST APIs", "Git"]'::jsonb,
    '["Docker", "Linux", "PostgreSQL", "CI/CD"]'::jsonb,
    'Join our core platform engineering team to build reliable API services, background workers, and internal developer tooling.',
    '[
      "Develop maintainable Python backend services and background job processors.",
      "Apply data structures and algorithmic thinking to optimize batch pipelines.",
      "Collaborate with QA and DevOps to write unit tests and CI checks.",
      "Investigate production logs and resolve customer-reported defects."
    ]'::jsonb,
    '[
      "Strong CS fundamentals in OOP, Data Structures, Algorithms, and DBMS.",
      "Hands-on coding proficiency in Python and SQL.",
      "Comfort with Linux commands, Git, and automated testing.",
      "Graduating in 2024, 2025, or 2026 and ready for full-time onboarding."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '1 day')::date,
    TRUE
  ),
  (
    'job-124',
    'Junior Frontend Developer (React & TypeScript)',
    'BrightCanvas Interactive (Demo)',
    'BC',
    '#0d9488',
    'Pune, Maharashtra',
    'Remote',
    'Entry-Level',
    '₹4.8 - 6.5 LPA',
    'Full-Time',
    'B.Tech / BCA / B.Sc / MCA Graduates (2024 - 2026 Batch) • Apply by 2027-02-01',
    2024,
    2026,
    '["JavaScript", "HTML/CSS", "React", "Git"]'::jsonb,
    '["TypeScript", "Responsive Design", "REST APIs", "Figma"]'::jsonb,
    'Build accessible, high-performance SaaS dashboards and interactive data tables using React, modern CSS, and REST APIs.',
    '[
      "Translate product specs and Figma mockups into responsive React components.",
      "Integrate frontend state cleanly with authenticated backend APIs.",
      "Ensure cross-browser consistency, keyboard accessibility, and fast rendering.",
      "Maintain clean component architecture and reusable CSS utilities."
    ]'::jsonb,
    '[
      "Strong command of semantic HTML5, CSS3 (Flexbox/Grid), and modern JavaScript.",
      "Practical React experience demonstrated through internships or deployed projects.",
      "Understanding of asynchronous API error/loading state handling.",
      "Clear communication and attention to visual polish."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '3 days')::date,
    TRUE
  ),
  (
    'job-125',
    'Associate Full Stack Developer',
    'Crestline Fintech (Demo)',
    'CL',
    '#0369a1',
    'Mumbai, Maharashtra',
    'Hybrid',
    'Entry-Level',
    '₹5.0 - 7.0 LPA',
    'Full-Time',
    'Any Engineering Graduate / MCA (2024 - 2026 Batch) • Apply by 2027-02-06',
    2024,
    2026,
    '["JavaScript", "React", "Node.js", "SQL", "Git"]'::jsonb,
    '["Python", "PostgreSQL", "REST APIs", "Docker"]'::jsonb,
    'Build internal operations portals, onboarding workflows, and auditable APIs for student financial-aid products.',
    '[
      "Deliver full stack features across frontend UI and Node.js/SQL backend APIs.",
      "Implement strict validation and role-based access controls.",
      "Optimize SQL queries for reporting dashboards and reconciliation tools.",
      "Collaborate closely with product and security reviewers before releases."
    ]'::jsonb,
    '[
      "Full stack project or internship background in JavaScript, React, Node.js, and SQL.",
      "Understanding of relational database constraints and API security.",
      "Ownership mindset and willingness to learn financial domain workflows.",
      "Available for hybrid work in Mumbai."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '5 days')::date,
    TRUE
  ),
  (
    'job-126',
    'Junior Cloud & API Developer',
    'StrataCore Platforms (Demo)',
    'SC',
    '#047857',
    'Chennai, Tamil Nadu',
    'On-site',
    'Entry-Level',
    '₹5.2 - 6.8 LPA',
    'Full-Time',
    'B.Tech / B.E. in CS, IT or ECE (2024 - 2026 Batch) • Apply by 2027-02-10',
    2024,
    2026,
    '["Python", "JavaScript", "SQL", "REST APIs", "Git"]'::jsonb,
    '["Docker", "Linux", "PostgreSQL", "Cloud Basics"]'::jsonb,
    'Develop scalable cloud-hosted APIs, health-check monitors, and containerized backend services for SaaS customers.',
    '[
      "Write clean REST API services in Python or Node.js with structured logging.",
      "Containerize services with Docker and configure environment-based settings.",
      "Maintain PostgreSQL schemas, backups, and connection-pool health checks.",
      "Support automated CI testing and staging environment verification."
    ]'::jsonb,
    '[
      "Proficiency in Python or JavaScript and relational SQL databases.",
      "Basic familiarity with Linux shell, Docker containers, and Git.",
      "Strong troubleshooting instincts and willingness to learn cloud deployment.",
      "2024 - 2026 graduate eligible for full-time on-site role in Chennai."
    ]'::jsonb,
    (CURRENT_DATE - INTERVAL '6 days')::date,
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
