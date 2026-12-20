import type { ImageMetadata } from 'astro';
import mhsDashboard from '../assets/work/mhs-dashboard.webp';
import plnInfografis from '../assets/work/pln-infografis.webp';
import pkbmCalendar from '../assets/work/pkbm-calendar.webp';
import pkbmDashboard from '../assets/work/pkbm-dashboard.webp';
import lokerjaDashboard from '../assets/work/lokerja-dashboard.webp';
import lokerjaBoard from '../assets/work/lokerja-board.webp';
import lokerjaAnalytics from '../assets/work/lokerja-analytics.webp';
import sysnetsoftLogo from '../assets/logos/sysnetsoft.png';
import darodataLogo from '../assets/logos/darodata.png';
import ubmLogo from '../assets/logos/ubm.png';
import careerClientVisit from '../assets/career/2024-01-client-visit.jpg';
import careerWorkshop from '../assets/career/2026-01-client-workshop.jpg';
import careerOnSite from '../assets/career/2026-05-on-site.jpg';
import careerTeamDay from '../assets/career/2026-06-team-day.jpg';
import careerCoordination from '../assets/career/2026-06-coordination-meeting.jpg';
import careerOffice from '../assets/career/2026-11-office-session.jpg';

export const profile = {
  name: 'Christian Hendry',
  role: 'Software Engineer',
  focus: 'Full-Stack & DevOps',
  location: 'Jakarta, Indonesia',
  email: 'christianmega92@gmail.com',
  github: 'https://github.com/chrispatd',
  linkedin: 'https://www.linkedin.com/in/christianhendry/',
  cv: '/cv/Christian-Hendry-CV.pdf',
  mailSubject: 'Opportunity for you — [role] at [company]',
  mailBody: `Hi Christian,

I came across your portfolio and would like to talk about a role on our team.

Role: [title]
Company: [company]
Work setup: [remote / hybrid / on-site]

Would you be open to a short call this week?

Best regards,
[your name]
[your position]`,
  intro:
    'I build and run production web systems, from the database schema to the server it ships on. For three years I have kept a school platform for 200+ schools fast, secure, and online.',
};

export const metrics = [
  // count: animated from 0 on scroll; value is what shows without animation.
  { value: '200+', count: 200, suffix: '+', label: 'schools on the multi-tenant SaaS I maintain' },
  { value: '100 GB+', count: 100, suffix: ' GB+', label: 'of school files migrated to AWS S3' },
  { value: '20 s → instant', label: 'KPI calculation time on PLN’s dashboard' },
  { value: '3+ yrs', count: 3, suffix: '+ yrs', label: 'shipping production software, fully remote' },
];

export type Shot = { src: ImageMetadata; alt: string; caption?: string };

export type Project = {
  slug: string;
  name: string;
  kind: string;
  summary: string;
  period: string;
  role: string;
  stack: string[];
  context: string;
  work: { title: string; body: string }[];
  outcomes: string[];
  shots: Shot[];
  visual?: 'security';
  note?: string;
};

export const projects: Project[] = [
  {
    slug: 'my-home-school',
    name: 'My Home School',
    kind: 'Multi-tenant school SaaS',
    summary:
      'Report cards, admissions, attendance and a mobile API for 200+ schools. I moved its file storage to S3 and tightened its security and query performance.',
    period: '2023 – present',
    role: 'Software engineer (core maintainer)',
    stack: ['Laravel 12', 'PHP 8.3', 'MariaDB', 'AWS S3', 'Docker'],
    context:
      'A Laravel codebase that has run since 2019 and serves schools under several foundations, each as its own tenant, with 1,000+ active users. It had grown to store every upload on the web server’s local disk.',
    work: [
      {
        title: 'Storage migration to AWS S3',
        body: 'Moved 100+ GB of school files off local disk to S3 with a per-tenant storage preference, short-lived signed URLs for private files, and mobile-sized image variants.',
      },
      {
        title: 'Safe sync tooling',
        body: 'Wrote audit and sync scripts that scan every file with ClamAV, flag executable PHP, run in dry-run mode first, only write inside a school’s own prefix, never delete, and stop on conflicts.',
      },
      {
        title: 'Security hardening',
        body: 'Rewrote raw SQL in 11 report controllers to use parameter binding, and locked the public directory so only index.php can execute.',
      },
      {
        title: 'Query performance',
        body: 'Removed N+1 queries in the parent–student lookup with eager loading and in-memory grouping, and rebuilt mobile account sync to run in chunks with live progress.',
      },
    ],
    outcomes: [
      '100+ GB moved to S3 without deleting a source file',
      'Report endpoints protected from SQL injection',
      '1,400+ commits across reporting, attendance, admissions and the mobile API',
    ],
    shots: [{ src: mhsDashboard, alt: 'My Home School admin dashboard with student totals, attendance rate and charts', caption: 'School admin dashboard' }],
    note: 'Client project. The school’s name is blurred.',
  },
  {
    slug: 'pln-d-movement',
    name: 'PLN D-MOVEMENT',
    kind: 'Corporate KPI dashboard',
    summary:
      'Decision-support and KPI/KRI system for PLN. I cut the hierarchical KPI calculation from about 20 seconds to near real-time and built its forecasting and data-warehouse sync.',
    period: '2024 – present',
    role: 'Software engineer (application team)',
    stack: ['Laravel 10', 'PHP', 'PostgreSQL', 'Materialized views', 'Laravel Excel', 'Leaflet'],
    context:
      'PLN tracks a performance score (NKO) for every unit across Indonesia. Scores roll up through a hierarchy of units and weighted indicators, and the dashboard recalculated that whole tree on each request. Realization data also had to be copied in by hand from the corporate data warehouse.',
    work: [
      {
        title: 'Precomputed KPI results',
        body: 'Moved the hierarchical calculation into materialized views that refresh after data changes, so the dashboard reads finished numbers instead of recomputing the tree.',
      },
      {
        title: 'Chunk-based recalculation',
        body: 'Replaced long-running sync jobs with chunked recalculation and a kpi:recalculate-views command with validation, so a full period finishes without timeouts.',
      },
      {
        title: 'Data-warehouse sync',
        body: 'Background jobs that pull daily KRI realization from PLN’s data warehouse and map it to the right units and indicators, with no manual import.',
      },
      {
        title: 'Forecasting',
        body: 'Multi-year forecasting analysis and an RKM forecasting module that syncs KRI actions automatically, backed by dedicated data-mart tables.',
      },
      {
        title: 'Accuracy and security',
        body: 'Fixed NKO discrepancies in the stored procedure’s yearly filtering, added stricter upload rules and CVE mitigations, sanitized permission input, and upgraded PHP.',
      },
    ],
    outcomes: [
      'KPI page from ~20 s to near real-time',
      'Daily KRI data arrives from the warehouse automatically',
      'NKO numbers match the official calculation after the stored-procedure fix',
    ],
    shots: [{ src: plnInfografis, alt: 'PLN D-MOVEMENT infographic page with a map of Indonesia and a unit ranking table', caption: 'NKO infographic and unit ranking' }],
    note: 'Client project for PLN. Unit scores are blurred.',
  },
  {
    slug: 'security-hardening',
    name: 'Incident response & hardening',
    kind: 'Security audit',
    summary:
      'After an incident and a client report on a school platform hosted on Plesk, I scanned and cleaned the server, then closed the holes in the code and on the server.',
    period: '2025 – 2026',
    role: 'Investigation and fixes, code and server',
    stack: ['Plesk', 'Imunify360', 'ModSecurity', 'Fail2Ban', 'ClamAV', 'Laravel', 'PHP'],
    context:
      'A multi-tenant school platform on a Plesk server showed signs of compromise, and a client reported it at the same time. Schools upload files through many forms every day, so uploads were the most likely way in.',
    work: [
      {
        title: 'Scan and clean',
        body: 'Scanned the server with Imunify360, quarantined infected files, and ran every file copied to S3 through ClamAV and a dangerous-PHP check so nothing malicious moved to the new storage.',
      },
      {
        title: 'Close the upload path',
        body: 'Middleware that blocks dangerous extensions and file names on every upload, stricter allowed types per form, and .htaccess rules so asset and import folders cannot list files or run scripts. The public directory now only executes index.php.',
      },
      {
        title: 'Fix the code',
        body: 'Moved raw SQL in 11 report controllers to parameter binding, added security headers, reCAPTCHA v3, a honeypot and rate limiting on public admission forms, and logged failed logins.',
      },
      {
        title: 'Harden the server',
        body: 'Plesk firewall with Fail2Ban to block brute-force IPs, the ModSecurity web application firewall, and PHP hardening: dangerous functions disabled, open_basedir set, and error display off in production.',
      },
    ],
    outcomes: [
      'Infected files found and quarantined',
      'Uploaded files can no longer run as code',
      'Defence at three layers: application, web server, network',
    ],
    shots: [],
    visual: 'security',
    note: 'Client project. Details are generalised and no client data is shown.',
  },
  {
    slug: 'pkbm-bloom',
    name: 'PKBM Bloom',
    kind: 'School information system',
    summary:
      'Student records, admissions, attendance, exams and an academic calendar across four learning programs. Built almost entirely by me.',
    period: '2026',
    role: 'Lead developer (28 of 30 commits)',
    stack: ['Laravel 13', 'Livewire 4', 'PostgreSQL 17', 'Tailwind CSS', 'AWS S3', 'Docker'],
    context:
      'A non-formal education center running Baby Class, Learning Centre, PAUD and an equivalency program, each with its own report format, needed one system for staff and teachers.',
    work: [
      {
        title: 'Program-aware data model',
        body: 'Students, staff, classes, school years and semesters shared across programs, with role-scoped visibility so teachers only see the programs they teach.',
      },
      {
        title: 'Reports and exams',
        body: 'Weekly, monthly and semester reports per program, exam types and scores for the equivalency program, and an academic calendar filtered by program.',
      },
      {
        title: 'Storage and indexes',
        body: 'Moved student photos, staff files, logos and favicons from the public disk to S3, and added composite indexes for the per-student weekly and semester lookups.',
      },
    ],
    outcomes: ['One app for four programs', 'Deployed with Docker and a setup script'],
    shots: [
      { src: pkbmCalendar, alt: 'PKBM Bloom academic calendar for October with events tagged by program', caption: 'Academic calendar' },
      { src: pkbmDashboard, alt: 'PKBM Bloom dashboard with student totals per program and quick actions', caption: 'Dashboard' },
    ],
    note: 'Screenshots use demo data.',
  },
  {
    slug: 'lokerja',
    name: 'Lokerja',
    kind: 'Job application tracker',
    summary:
      'Tracks every job application in one place, with weekly targets, streaks and an activity heatmap. A Chrome extension saves vacancies from job boards.',
    period: '2026',
    role: 'Co-creator',
    stack: ['Laravel 13', 'Inertia 2', 'React 18', 'Tailwind CSS', 'PostgreSQL', 'Chrome Extension'],
    context:
      'Job hunting across LinkedIn, JobStreet, Glints and Kalibrr means retyping the same vacancy into a spreadsheet and losing track of follow-ups.',
    work: [
      {
        title: 'Pipeline and analytics',
        body: 'Kanban board per status, weekly target with streaks, a 12-month activity heatmap, an interview calendar and reminders.',
      },
      {
        title: 'Browser extension',
        body: 'A Chrome extension that reads the open vacancy and saves it through a token-authenticated API, so nothing is retyped.',
      },
      {
        title: 'CV tools',
        body: 'Career profile, CV parsing and resume preview and download.',
      },
    ],
    outcomes: ['120+ automated tests', 'Google sign-in and per-user extension tokens'],
    shots: [
      { src: lokerjaDashboard, alt: 'Lokerja dashboard with weekly target ring, eight-week bar chart and activity heatmap', caption: 'Dashboard' },
      { src: lokerjaBoard, alt: 'Lokerja kanban board of job applications grouped by status', caption: 'Application board' },
      { src: lokerjaAnalytics, alt: 'Lokerja analytics page with status totals and a calendar', caption: 'Analytics' },
    ],
    note: 'Screenshots use demo data.',
  },
];

export const experience = [
  {
    company: 'PT Sysnetsoft',
    logo: sysnetsoftLogo,
    url: 'https://sysnetsoft.com/',
    role: 'Multidisciplinary IT Specialist',
    period: 'Jun 2023 – Present',
    place: 'Jakarta · Remote',
    points: [
      'Maintain My Home School, a multi-tenant school SaaS for 200+ schools and 1,000+ users.',
      'Led the 100+ GB file migration to AWS S3 with signed URLs and malware-scanned sync.',
      'Cut KPI calculation on PLN D-MOVEMENT from ~20 s to near real-time.',
      'Built PKBM Bloom almost single-handedly with Laravel 13 and Livewire 4.',
      'Handled a security incident: Imunify360 scan and cleanup, ModSecurity, Fail2Ban, PHP hardening, and upload and SQL injection fixes.',
      'Run servers and deployments (Docker, Nginx, Plesk) and tune web performance.',
    ],
  },
  {
    company: 'PT Daro Data Teknologi',
    logo: darodataLogo,
    url: 'https://darodata.id/',
    role: 'IT Intern',
    period: 'Aug 2023 – Apr 2024',
    place: 'Indonesia',
    points: ['Built a content management system in Java and supported internal users and systems.'],
  },
];

export const skills = [
  { group: 'Backend', items: ['PHP', 'Laravel', 'Livewire', 'REST APIs', 'Java', 'C# (basic)'] },
  { group: 'Frontend', items: ['TypeScript', 'React', 'Inertia.js', 'Vue.js', 'Tailwind CSS', 'Kotlin (Android)'] },
  { group: 'Data', items: ['PostgreSQL', 'MySQL / MariaDB', 'SQL Server', 'Redis', 'Indexing', 'Materialized views'] },
  { group: 'Cloud & DevOps', items: ['AWS S3', 'Docker', 'Nginx', 'Linux', 'Plesk', 'Git'] },
  { group: 'Security', items: ['Imunify360', 'ModSecurity', 'Fail2Ban', 'ClamAV', 'OWASP Top 10'] },
];

export const education = {
  school: 'Bunda Mulia University',
  logo: ubmLogo,
  url: 'https://www.ubm.ac.id/',
  degree: 'Bachelor of Information Technology, Information Systems',
  period: '2020 – 2024',
  gpa: '3.55 / 4.00',
  publication: {
    title: 'Auditing Learning Management System Using ITIL Service Strategy Domain at XYZ University',
    venue: 'Cogito Smart Journal',
    url: 'https://cogito.unklab.ac.id/index.php/cogito/article/view/531',
  },
};

// slug = file name of an optional scan in src/assets/certificates/ (e.g. aws-discovery-day.jpg).
// mark = a TechIcon name for the issuer badge; without one the issuer's initials are shown.
export const certifications = [
  { slug: 'aws-discovery-day', title: 'AWS Discovery Day', issuer: 'Trainocate', mark: 'AWS S3' },
  { slug: 'foundational-csharp', title: 'Foundational C#', issuer: 'Microsoft', mark: 'C# (basic)' },
  { slug: 'intro-data-analytics', title: 'Intro to Data Analytics', issuer: 'RevoU' },
  { slug: 'intro-product-management', title: 'Intro to Product Management', issuer: 'RevoU' },
];

export const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(profile.mailSubject)}&body=${encodeURIComponent(profile.mailBody)}`;

// On-the-job photos, oldest first. Dates come from the photos' EXIF; captions only state what is in the frame.
// Edit `title`/`note` freely (client names, places) — they are shown next to each photo.
export const career = [
  { src: careerClientVisit, date: 'Jan 2024', title: 'Office visit', note: 'With the team on the other side of the project.', alt: 'Christian standing with three people in an office with the national emblem on the wall' },
  { src: careerWorkshop, date: 'Jan 2026', title: 'Working session', note: 'Laptops open, one table, one slide.', alt: 'A long meeting table with laptops open, a projected slide and people working' },
  { src: careerOnSite, date: 'May 2026', title: 'On site with the dashboard', note: 'The dashboard running where its users work.', alt: 'A laptop showing a dashboard with charts in a meeting room while a presenter points at a screen' },
  { src: careerTeamDay, date: 'Jun 2026', title: 'Team day', note: 'Out of the office with the team.', alt: 'The team posing in front of a small stone chapel with hills behind' },
  { src: careerCoordination, date: 'Jun 2026', title: 'Rapat Koordinasi PT Sysnetsoft', note: 'Company coordination meeting.', alt: 'The Sysnetsoft team posing in front of a projected slide titled Rapat Koordinasi PT Sysnetsoft' },
  { src: careerOffice, date: 'Nov 2026', title: 'Working session at the office', note: 'Planning and pairing with the team.', alt: 'Colleagues working on laptops around a long table in an office, a whiteboard on the wall' },
];

