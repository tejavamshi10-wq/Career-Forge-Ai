import type { CareerWorkspaceState } from '../types/career';

export const DEMO_RAHUL_STATE: CareerWorkspaceState = {
  isDemo: true,
  lastUpdated: new Date().toISOString(),
  profile: {
    id: 'demo-rahul',
    name: 'Rahul',
    educationYear: 'B.Tech 1st Year',
    branch: 'Computer Science',
    careerGoal: 'Become internship-ready within 6 months',
    targetRole: 'Software Developer',
    currentSkills: ['C', 'Basic Python'],
    skillLevel: 'Beginner',
    interests: ['Backend Systems', 'Problem Solving', 'Developer Tools'],
    learningStyle: 'Hands-on building + daily 45-minute problem sprints',
    weeklyHours: 14,
    existingProjects: 'Small C console calculator from first-semester lab',
    githubExperience: 'Created account, never pushed a structured repository',
    biggestDifficulty:
      'Unsure what skills matter most for internships and how to turn Python basics into real projects',
  },
  analysis: {
    careerGoal: 'Software Developer',
    currentLevel: 'Beginner',
    readinessScore: 34,
    summaryVerdict:
      'You have foundational programming syntax in C and Python, which puts you ahead of zero-code beginners. Closing your Data Structures, Git workflow, and database-backed project gaps over the next 16 weeks will make your profile internship-competitive.',
    dimensions: [
      {
        label: 'Programming',
        score: 48,
        rationale: 'Solid C syntax and Python basics; needs modular OOP and API scripting.',
      },
      {
        label: 'Problem Solving',
        score: 26,
        rationale: 'Requires structured Arrays, Hashing, and Two-Pointer DSA practice.',
      },
      {
        label: 'Tools',
        score: 20,
        rationale: 'Git branching, pull requests, and terminal workflows are not yet practiced.',
      },
      {
        label: 'Projects',
        score: 22,
        rationale: 'Only classroom console snippets; lacks a deployed multi-module app.',
      },
      {
        label: 'Communication',
        score: 52,
        rationale: 'Clear articulation of goals; needs technical README storytelling.',
      },
      {
        label: 'Professional Profile',
        score: 36,
        rationale: 'Empty GitHub contribution graph and no portfolio proof artifacts yet.',
      },
    ],
    strongAreas: [
      'Procedural Logic & Loops (C)',
      'Basic Python Syntax & Scripting',
      '14 hrs/week Consistent Study Capacity',
    ],
    skillGaps: [
      {
        skill: 'Data Structures & Algorithms (Arrays, Maps, Recursion)',
        severity: 'Critical',
        reason:
          'Software Developer internship screenings evaluate algorithmic thinking and time complexity from day one.',
      },
      {
        skill: 'Git & GitHub Engineering Workflow',
        severity: 'Critical',
        reason:
          'Every technical recruiter checks commit history, branch discipline, and readable repository documentation.',
      },
      {
        skill: 'Relational Databases & SQL',
        severity: 'High',
        reason:
          'Real software products persist state; moving beyond in-memory C variables requires schema design and queries.',
      },
      {
        skill: 'REST APIs & Backend Architecture',
        severity: 'High',
        reason:
          'Connecting frontend interfaces to structured endpoints is core to modern Software Developer roles.',
      },
    ],
    topPriorities: [
      'Your next priority should be DSA fundamentals (Arrays & Hash Maps in Python) because your target Software Developer role requires stronger problem-solving ability.',
      'Build daily Git & GitHub muscle by committing every practice problem and project milestone rather than keeping code on your laptop.',
      'Ship one database-backed Python/FastAPI or Flask application with authentication and unit tests to replace classroom console scripts.',
    ],
    learnBuildProve: {
      skillGap: 'Data Structures, SQL & Structured Backend Logic',
      learningStep: 'Arrays + Hashing + SQL Basics + Git Workflow',
      projectStep: 'Smart Expense & Budget Analyzer (CLI → Web API)',
      proofStep: 'Structured GitHub Repo + Verified README + Portfolio Case Study',
    },
  },
  learningModules: [
    {
      id: 'mod-1',
      bucket: 'Now',
      skillName: 'Python Functions, OOP & Clean Modules',
      whyItMatters:
        'Bridges your basic Python syntax into structured, multi-file application code expected in internships.',
      currentLevel: 'Basic Syntax',
      targetLevel: 'Modular OOP',
      estimatedHours: 8,
      priority: 'High',
      resources: [
        'Official Python Tutorial: Classes & Modules (AI-suggested)',
        'Practice refactoring 1-file scripts into packages with type hints',
      ],
      practiceTask:
        'Refactor a 120-line expense calculator into separate models, storage, and CLI modules.',
      completed: true,
    },
    {
      id: 'mod-2',
      bucket: 'Now',
      skillName: 'DSA Fundamentals: Arrays, Strings & Hash Maps',
      whyItMatters:
        'Over 65% of entry-level internship coding rounds start with array traversal and frequency-map patterns.',
      currentLevel: 'Unpracticed',
      targetLevel: 'Pattern Fluency',
      estimatedHours: 16,
      priority: 'High',
      resources: [
        'Big-O Complexity Cheat Sheet & Python list/dict internals (AI-suggested)',
        'Two-Pointer & Sliding Window pattern drill set',
      ],
      practiceTask:
        'Solve 10 curated easy-to-medium array and hash map problems with written time complexity notes.',
      completed: false,
    },
    {
      id: 'mod-3',
      bucket: 'Now',
      skillName: 'Git & GitHub Version Control',
      whyItMatters:
        'Turns your daily learning into verifiable commit history and teaches collaborative branching.',
      currentLevel: 'Account Only',
      targetLevel: 'Daily Workflow',
      estimatedHours: 4,
      priority: 'High',
      resources: [
        'Pro Git Chapters 1–3: Init, Commit, Branch, Merge (AI-suggested)',
        'GitHub Markdown & .gitignore standards guide',
      ],
      practiceTask:
        'Create a branch, open a pull request on your own repo, resolve a merge, and write a clean README.',
      completed: false,
    },
    {
      id: 'mod-4',
      bucket: 'Next',
      skillName: 'Relational Databases & SQL Fundamentals',
      whyItMatters:
        'Enables your Software Developer projects to store users, expenses, and analytics reliably.',
      currentLevel: 'None',
      targetLevel: 'CRUD & Joins',
      estimatedHours: 10,
      priority: 'High',
      resources: [
        'SQLite / PostgreSQL schema normalization basics (AI-suggested)',
        'SELECT, JOIN, GROUP BY, and indexing exercises',
      ],
      practiceTask:
        'Design a 3-table schema (users, categories, transactions) and write 6 analytical aggregation queries.',
      completed: false,
    },
    {
      id: 'mod-5',
      bucket: 'Next',
      skillName: 'REST APIs with Python (Flask / FastAPI)',
      whyItMatters:
        'Core building block for full-stack and backend internship engineering teams.',
      currentLevel: 'None',
      targetLevel: 'Production Routes',
      estimatedHours: 14,
      priority: 'Medium',
      resources: [
        'HTTP methods, status codes, JSON validation & error handling (AI-suggested)',
        'FastAPI official first-steps documentation',
      ],
      practiceTask:
        'Build a 4-endpoint REST service with input validation and automated pytest endpoint tests.',
      completed: false,
    },
    {
      id: 'mod-6',
      bucket: 'Later',
      skillName: 'Searching, Sorting, Stacks & Recursion',
      whyItMatters:
        'Expands problem solving from linear scans to binary search, recursion trees, and stack parsing.',
      currentLevel: 'Beginner',
      targetLevel: 'Interview Ready',
      estimatedHours: 18,
      priority: 'Medium',
      resources: [
        'Binary Search boundary templates & call-stack tracing (AI-suggested)',
        'Recursion to iteration conversion drills',
      ],
      practiceTask:
        'Implement Binary Search, Merge Sort, and Valid Parentheses from scratch without built-in helpers.',
      completed: false,
    },
    {
      id: 'mod-7',
      bucket: 'Later',
      skillName: 'Automated Testing & Cloud Deployment',
      whyItMatters:
        'Separates toy student code from production-minded software developers with live demos.',
      currentLevel: 'None',
      targetLevel: 'CI & Live URL',
      estimatedHours: 8,
      priority: 'Low',
      resources: [
        'Pytest fixtures & unit test coverage fundamentals (AI-suggested)',
        'Environment variables and container/cloud deployment checklist',
      ],
      practiceTask:
        'Add 8 unit tests to your Expense Analyzer and deploy the live web API.',
      completed: false,
    },
  ],
  sevenDayPlan: [
    {
      day: 1,
      title: 'Day 1 — Arrays fundamentals & Python lists',
      focusSkill: 'DSA Fundamentals',
      task: 'Learn dynamic array memory vs C static arrays; implement reversal, max-subarray scan, and rotation in Python.',
      durationMinutes: 75,
      completed: true,
    },
    {
      day: 2,
      title: 'Day 2 — Array & Hash Map problems',
      focusSkill: 'DSA Fundamentals',
      task: 'Solve Two Sum, Contains Duplicate, and Group Anagrams; write O(n) space/time notes in comments.',
      durationMinutes: 90,
      completed: true,
    },
    {
      day: 3,
      title: 'Day 3 — Searching and sorting mechanics',
      focusSkill: 'DSA Fundamentals',
      task: 'Trace Binary Search and Merge Sort on paper, then code both cleanly and test edge cases (empty/1-element).',
      durationMinutes: 90,
      completed: false,
    },
    {
      day: 4,
      title: 'Day 4 — Git basics & repository structure',
      focusSkill: 'Git & GitHub',
      task: 'Initialize your Smart Expense Analyzer repo, create a .gitignore, commit Milestone 1, and push to GitHub.',
      durationMinutes: 60,
      completed: false,
    },
    {
      day: 5,
      title: 'Day 5 — SQL fundamentals & schema design',
      focusSkill: 'SQL & Databases',
      task: 'Create SQLite tables for transactions and budgets; write GROUP BY category spend queries.',
      durationMinutes: 75,
      completed: false,
    },
    {
      day: 6,
      title: 'Day 6 — Timed practice challenge',
      focusSkill: 'Problem Solving',
      task: 'Complete 3 unseen easy array/string problems in 60 minutes without looking at solutions first.',
      durationMinutes: 75,
      completed: false,
    },
    {
      day: 7,
      title: 'Day 7 — Mini project integration sprint',
      focusSkill: 'Build & Showcase',
      task: 'Connect your Python expense parser to SQLite storage and push Milestone 2 with updated README notes.',
      durationMinutes: 120,
      completed: false,
    },
  ],
  projects: [
    {
      id: 'proj-expense-analyzer',
      title: 'Smart Expense & Anomaly Analyzer',
      difficulty: 'Beginner',
      whySuitable:
        'Directly applies your C/Python fundamentals while forcing you to practice Arrays, Hash Maps, SQL persistence, and Git commits in a practical student finance tool.',
      skillsPracticed: ['Python OOP', 'Hash Maps & Aggregation', 'SQLite', 'Git Workflow', 'Unit Testing'],
      estimatedTime: '2–3 weeks (18 hrs)',
      techStack: ['Python 3', 'FastAPI', 'SQLite', 'Pytest', 'GitHub'],
      features: [
        'CSV bank/UPI transaction importer with duplicate detection via hashing',
        'Category auto-tagging rule engine and monthly spend breakdown',
        'Spike/anomaly detector flagging unusual expenses above rolling average',
        'REST endpoints for adding, filtering, and exporting budget summaries',
      ],
      overview:
        'A modular Python + SQLite backend service and CLI/web interface that ingests personal student expenses, categorizes transactions with hash-map lookups, detects spending spikes, and exposes clean JSON analytics endpoints.',
      problemStatement:
        'College students track daily spending across messy UPI/card exports without visibility into category drift or sudden budget leaks.',
      expectedGithubOutcome:
        'Clean multi-file Python repository with 12+ atomic commits, automated pytest suite, and recruiter-grade architecture README.',
      portfolioValue:
        'Proves you have graduated from single-file classroom scripts to structured, tested, database-backed software engineering.',
      githubUrl: 'https://github.com/rahul-dev/smart-expense-analyzer',
      liveDemoUrl: '',
      inShowcase: true,
      milestones: [
        {
          id: 'ms-1-1',
          title: 'Milestone 1 — Setup & Repository Architecture',
          phase: 'Setup',
          description:
            'Initialize Git repository, Python virtual environment, modular src/ folder layout, and sample CSV dataset.',
          deliverable: 'Repo pushed to GitHub with requirements.txt and initial README outline.',
          completed: true,
        },
        {
          id: 'ms-1-2',
          title: 'Milestone 2 — Core Categorization & Hashing Engine',
          phase: 'Core functionality',
          description:
            'Implement CSV parser, duplicate transaction hash check, and O(1) dictionary-based category rule matcher.',
          deliverable: 'Working CLI command that parses 100+ sample rows and prints category totals.',
          completed: false,
        },
        {
          id: 'ms-1-3',
          title: 'Milestone 3 — SQLite Persistence & REST API',
          phase: 'Database/API',
          description:
            'Create normalized SQLite tables and FastAPI routes for creating, filtering, and summarizing transactions.',
          deliverable: 'GET /summary and POST /transactions endpoints backed by persistent SQLite DB.',
          completed: false,
        },
        {
          id: 'ms-1-4',
          title: 'Milestone 4 — Automated Testing & Edge Cases',
          phase: 'Testing',
          description:
            'Write pytest unit tests covering malformed CSVs, zero-division in anomaly math, and API validation errors.',
          deliverable: 'Passing test suite with at least 8 deterministic test cases.',
          completed: false,
        },
        {
          id: 'ms-1-5',
          title: 'Milestone 5 — Deployment & Environment Config',
          phase: 'Deployment',
          description:
            'Configure environment variables, production start command, and deploy live interactive API docs.',
          deliverable: 'Live hosted Swagger/API URL verifiable by recruiters.',
          completed: false,
        },
        {
          id: 'ms-1-6',
          title: 'Milestone 6 — Documentation & Showcase Polish',
          phase: 'Documentation',
          description:
            'Write final GitHub README with architecture diagram, setup steps, and resume bullet summary.',
          deliverable: 'Completed README.md and portfolio case study ready for applications.',
          completed: false,
        },
      ],
    },
    {
      id: 'proj-campus-study-matcher',
      title: 'Campus Study Group & Peer Session API',
      difficulty: 'Intermediate',
      whySuitable:
        'Challenges your next-stage backend skills—authentication, relational joins, and concurrency-safe slot booking—critical for Software Developer internships.',
      skillsPracticed: ['JWT Authentication', 'PostgreSQL Joins', 'REST API Design', 'Input Validation'],
      estimatedTime: '3–4 weeks (26 hrs)',
      techStack: ['Python', 'FastAPI', 'PostgreSQL', 'SQLAlchemy', 'React'],
      features: [
        'Student authentication and course-tag profile matching',
        'Time-slot conflict detection when scheduling study rooms',
        'Topic waitlist & automated capacity caps',
        'Searchable session feed filtered by subject and skill level',
      ],
      overview:
        'A full-stack study-partner scheduling platform allowing students to create, discover, and join course-specific prep sessions with conflict-free time booking.',
      problemStatement:
        'First- and second-year CS students struggle to find peers studying the same DSA or coursework topics on matching schedules.',
      expectedGithubOutcome:
        'Full-stack repository demonstrating relational data modeling, authentication middleware, and API documentation.',
      portfolioValue:
        'Signals internship readiness by showing real user auth, multi-table SQL relations, and clean frontend-backend separation.',
      inShowcase: false,
      milestones: [
        {
          id: 'ms-2-1',
          title: 'Milestone 1 — Setup & Monorepo Structure',
          phase: 'Setup',
          description: 'Scaffold backend API + frontend client with shared types and linting.',
          deliverable: 'Clean starter repository with local dev script.',
          completed: false,
        },
        {
          id: 'ms-2-2',
          title: 'Milestone 2 — Session Matching Core Logic',
          phase: 'Core functionality',
          description: 'Build interval overlap detection and subject-tag ranking algorithm.',
          deliverable: 'Pure matching engine passing interval collision tests.',
          completed: false,
        },
        {
          id: 'ms-2-3',
          title: 'Milestone 3 — Auth & Relational Database',
          phase: 'Database/API',
          description: 'Implement hashed password auth, user-session join tables, and REST endpoints.',
          deliverable: 'Authenticated session creation and enrollment endpoints.',
          completed: false,
        },
        {
          id: 'ms-2-4',
          title: 'Milestone 4 — Integration Testing',
          phase: 'Testing',
          description: 'Verify booking race conditions, unauthorized route guards, and validation.',
          deliverable: 'Automated API integration test report.',
          completed: false,
        },
        {
          id: 'ms-2-5',
          title: 'Milestone 5 — Production Deployment',
          phase: 'Deployment',
          description: 'Deploy backend + database and connect hosted frontend.',
          deliverable: 'Accessible live web app URL.',
          completed: false,
        },
        {
          id: 'ms-2-6',
          title: 'Milestone 6 — Technical Case Study & README',
          phase: 'Documentation',
          description: 'Document schema ER diagram, API contract, and architectural trade-offs.',
          deliverable: 'Polished README and showcase entry.',
          completed: false,
        },
      ],
    },
    {
      id: 'proj-code-review-queue',
      title: 'Distributed Code Submission & Benchmark Runner',
      difficulty: 'Advanced',
      whySuitable:
        'Stretches you into systems thinking—sandboxing, job queues, and performance telemetry—setting you apart for competitive backend internships.',
      skillsPracticed: ['System Design', 'Task Queues', 'Docker Sandboxing', 'Performance Profiling'],
      estimatedTime: '4–5 weeks (36 hrs)',
      techStack: ['Python', 'Redis Queue', 'Docker', 'PostgreSQL', 'TypeScript'],
      features: [
        'Asynchronous job queue for executing Python/C code snippets safely',
        'Time and memory limit enforcement inside isolated containers',
        'Test-case diff engine with execution latency histograms',
        'Live submission status polling dashboard',
      ],
      overview:
        'A lightweight mini-judge engine that accepts C and Python solutions, runs them in resource-bounded worker queues, and scores correctness and runtime.',
      problemStatement:
        'Building real developer infrastructure requires understanding async queues, isolation, and non-blocking execution rather than simple CRUD.',
      expectedGithubOutcome:
        'Systems engineering flagship repo featuring worker architecture diagrams and benchmark results.',
      portfolioValue:
        'High-signal differentiator in technical interviews when discussing concurrency, sandboxing, and queuing.',
      inShowcase: false,
      milestones: [
        {
          id: 'ms-3-1',
          title: 'Milestone 1 — Setup & Worker Topology',
          phase: 'Setup',
          description: 'Define API service, Redis broker, and worker container compose config.',
          deliverable: 'Local multi-container dev environment booting cleanly.',
          completed: false,
        },
        {
          id: 'ms-3-2',
          title: 'Milestone 2 — Sandboxed Runner & Timeout Guard',
          phase: 'Core functionality',
          description: 'Execute C/Python test inputs in isolated subprocess/container with strict timeouts.',
          deliverable: 'Deterministic runner capturing stdout, stderr, and runtime ms.',
          completed: false,
        },
        {
          id: 'ms-3-3',
          title: 'Milestone 3 — Queue API & Submission Store',
          phase: 'Database/API',
          description: 'Enqueue jobs via REST API and persist execution verdicts in PostgreSQL.',
          deliverable: 'End-to-end async submit and status polling flow.',
          completed: false,
        },
        {
          id: 'ms-3-4',
          title: 'Milestone 4 — Load & Security Testing',
          phase: 'Testing',
          description: 'Test infinite loops, memory bombs, and concurrent submission bursts.',
          deliverable: 'Verified fault-isolation test log.',
          completed: false,
        },
        {
          id: 'ms-3-5',
          title: 'Milestone 5 — Cloud Deployment',
          phase: 'Deployment',
          description: 'Deploy API + worker pipeline with environment secret management.',
          deliverable: 'Live demo endpoint handling queued jobs.',
          completed: false,
        },
        {
          id: 'ms-3-6',
          title: 'Milestone 6 — Architecture Whitepaper README',
          phase: 'Documentation',
          description: 'Publish queue flow diagram, throughput observations, and lessons learned.',
          deliverable: 'Complete portfolio case study.',
          completed: false,
        },
      ],
    },
  ],
  weeklyActions: [
    {
      id: 'wa-1',
      title: 'Complete DSA Arrays & Hashing module in Learning Hub',
      category: 'Learn',
      impact: 'Closes your #1 Critical internship screening gap',
      completed: false,
    },
    {
      id: 'wa-2',
      title: 'Solve 5 Array & Hash Map problems with Big-O notes',
      category: 'Learn',
      impact: 'Builds pattern speed for coding assessments',
      completed: false,
    },
    {
      id: 'wa-3',
      title: 'Finish Milestone 2 (Core Categorization Engine) in Smart Expense Analyzer',
      category: 'Build',
      impact: 'Moves your flagship beginner project from 17% to 33%',
      completed: false,
    },
    {
      id: 'wa-4',
      title: 'Push structured Milestone 1 & 2 commits to GitHub with clean README',
      category: 'Prove',
      impact: 'Creates visible public engineering proof for recruiters',
      completed: false,
    },
  ],
  nextBestMove: {
    title: 'Complete Milestone 2 (Core Categorization Engine) in Smart Expense & Anomaly Analyzer',
    reason:
      'You already finished Python OOP refactoring and Milestone 1 Setup. Shipping the core hashing categorization engine immediately turns your Python learning into real project proof before starting any new topic.',
    targetView: 'projects',
    targetId: 'proj-expense-analyzer',
  },
  thisWeekGoal:
    'Master Array/Hash Map patterns in Python and ship the core categorization engine of Smart Expense Analyzer to GitHub.',
  todayAction:
    'Spend 45 minutes implementing the CSV parser & O(1) dictionary category matcher for Milestone 2, then push your commit.',
  forgeHistory: [
    {
      id: 'forge-init-1',
      role: 'assistant',
      content:
        'Hi Rahul — I am Forge, your personal CareerOS agent. You are currently at 34% Software Developer readiness with strong C/Python basics, and you have already completed Milestone 1 of Smart Expense & Anomaly Analyzer. Right now, your highest-impact move is completing Milestone 2 (Core Categorization Engine) while working through Day 3 of your 7-Day Plan. Ask me what to do today, which skill to learn next, or how to strengthen your internship profile.',
      timestamp: new Date().toISOString(),
    },
  ],
  projectChats: {},
};
