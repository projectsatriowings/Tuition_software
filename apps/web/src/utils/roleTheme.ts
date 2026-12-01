import { UserRole } from '../types';

export interface RoleThemeConfig {
  role: UserRole;
  label: string;
  portalTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  badgeText: string;
  // Sign-In & Hero dark gradient
  darkBgGradient: string;
  orbPrimary: string;
  orbSecondary: string;
  // Light canvas & surfaces
  pageBg: string;
  softSurface: string;
  border: string;
  // Brand accent classes
  primaryBtn: string;
  primaryShadow: string;
  accentText: string;
  accentBgSoft: string;
  focusRing: string;
  activeNavBg: string;
  sidebarBg: string;
  sidebarBorder: string;
  sidebarTextMuted: string;
  hexPrimary: string;
  hexHover: string;
  hexSoft: string;
  hexText: string;
  // Highlights shown on Login for this role
  highlights: { title: string; desc: string }[];
}

export const ROLE_THEMES: Record<UserRole, RoleThemeConfig> = {
  SUPER_ADMIN: {
    role: 'SUPER_ADMIN',
    label: 'Super Admin',
    portalTitle: 'Super Admin Command Center',
    heroTitle: 'Platform-Wide Governance & Multi-Tenant Control',
    heroSubtitle: 'Oversee every institute, branch, payroll run, and financial ledger from one executive console.',
    badgeText: 'Executive Platform Access',
    darkBgGradient: 'from-slate-950 via-indigo-950 to-slate-900',
    orbPrimary: 'bg-indigo-500/25',
    orbSecondary: 'bg-violet-500/20',
    pageBg: 'from-slate-50 via-indigo-50/40 to-slate-100',
    softSurface: 'bg-indigo-50/70',
    border: 'border-indigo-200/80',
    primaryBtn: 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white',
    primaryShadow: 'shadow-indigo-600/30',
    accentText: 'text-indigo-600',
    accentBgSoft: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    focusRing: 'focus:ring-indigo-500 focus:border-indigo-500',
    activeNavBg: 'bg-indigo-600 text-white shadow-md shadow-indigo-950/40',
    sidebarBg: 'bg-slate-950',
    sidebarBorder: 'border-slate-800',
    sidebarTextMuted: 'text-slate-400',
    hexPrimary: '#4F46E5',
    hexHover: '#4338CA',
    hexSoft: '#EEF2FF',
    hexText: '#4338CA',
    highlights: [
      { title: 'Multi-Tenant Isolation', desc: 'Switch seamlessly between institutes with strict cryptographic tenant boundaries.' },
      { title: 'Consolidated Payroll & Fees', desc: 'Audit cross-branch fee collections, refunds, and monthly staff payroll approvals.' },
      { title: 'AI Governance & Analytics', desc: 'Monitor AI evaluation usage, question paper synthesis, and platform health.' },
    ],
  },
  ACADEMIC_ADMIN: {
    role: 'ACADEMIC_ADMIN',
    label: 'Admin',
    portalTitle: 'Academic Admin Operations',
    heroTitle: 'Streamlined Institute & Academic Operations',
    heroSubtitle: 'Manage admissions, batches, staff attendance, fees, payroll, and AI academic tools effortlessly.',
    badgeText: 'Institute Administration',
    darkBgGradient: 'from-slate-900 via-blue-950 to-sky-900',
    orbPrimary: 'bg-blue-500/25',
    orbSecondary: 'bg-cyan-400/20',
    pageBg: 'from-slate-50 via-blue-50/40 to-sky-50/50',
    softSurface: 'bg-blue-50/70',
    border: 'border-blue-200/80',
    primaryBtn: 'bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 text-white',
    primaryShadow: 'shadow-blue-600/30',
    accentText: 'text-blue-600',
    accentBgSoft: 'bg-blue-50 text-blue-700 border-blue-200',
    focusRing: 'focus:ring-blue-500 focus:border-blue-500',
    activeNavBg: 'bg-blue-600 text-white shadow-md shadow-blue-950/40',
    sidebarBg: 'bg-slate-900',
    sidebarBorder: 'border-slate-800',
    sidebarTextMuted: 'text-slate-400',
    hexPrimary: '#2563EB',
    hexHover: '#1D4ED8',
    hexSoft: '#EFF6FF',
    hexText: '#1D4ED8',
    highlights: [
      { title: 'Admissions & Batch Lifecycle', desc: 'Onboard students, assign separate parent credentials, and schedule live batches.' },
      { title: 'Fee Structures & Payroll', desc: 'Automate monthly fee billing, receipts, discounts, and staff salary disbursements.' },
      { title: 'AI Exam & Grading Suite', desc: 'Empower faculty with Question Paper AI and MarkWise answer-sheet evaluation.' },
    ],
  },
  STAFF: {
    role: 'STAFF',
    label: 'Staff',
    portalTitle: 'Faculty & Teaching Workspace',
    heroTitle: 'Smart Classroom, Voice Attendance & AI Grading',
    heroSubtitle: 'Mark attendance by voice or tap, generate question papers, and evaluate answer sheets in seconds.',
    badgeText: 'Faculty & Teaching Portal',
    darkBgGradient: 'from-teal-950 via-emerald-950 to-slate-900',
    orbPrimary: 'bg-emerald-500/25',
    orbSecondary: 'bg-teal-400/20',
    pageBg: 'from-teal-50/40 via-emerald-50/30 to-slate-50',
    softSurface: 'bg-teal-50/70',
    border: 'border-teal-200/80',
    primaryBtn: 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white',
    primaryShadow: 'shadow-teal-600/30',
    accentText: 'text-teal-700',
    accentBgSoft: 'bg-teal-50 text-teal-800 border-teal-200',
    focusRing: 'focus:ring-teal-500 focus:border-teal-500',
    activeNavBg: 'bg-teal-600 text-white shadow-md shadow-teal-950/40',
    sidebarBg: 'bg-teal-950',
    sidebarBorder: 'border-teal-900',
    sidebarTextMuted: 'text-teal-300/80',
    hexPrimary: '#0D9488',
    hexHover: '#0F766E',
    hexSoft: '#F0FDFA',
    hexText: '#0F766E',
    highlights: [
      { title: 'Voice & Mobile Attendance', desc: 'Hands-free voice match, check-in/out duration tracking, and GPS staff attendance.' },
      { title: 'Evaluate AI (MarkWise)', desc: 'Digital red-pen grading with AI rubric scoring, voice remarks, and instant reports.' },
      { title: 'Question Paper Generator', desc: 'Ingest syllabus PDFs and synthesize balanced, print-ready exam papers & keys.' },
    ],
  },
  PARENT: {
    role: 'PARENT',
    label: 'Parent',
    portalTitle: 'Parent & Guardian Portal',
    heroTitle: 'Stay Connected to Your Child’s Progress',
    heroSubtitle: 'Track daily check-in/out attendance, fee receipts, test results, and message teachers directly.',
    badgeText: 'Verified Guardian Access',
    darkBgGradient: 'from-amber-950 via-orange-950 to-stone-900',
    orbPrimary: 'bg-amber-500/25',
    orbSecondary: 'bg-orange-400/20',
    pageBg: 'from-amber-50/50 via-orange-50/30 to-stone-50',
    softSurface: 'bg-amber-50/70',
    border: 'border-amber-200/80',
    primaryBtn: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white',
    primaryShadow: 'shadow-amber-600/30',
    accentText: 'text-amber-700',
    accentBgSoft: 'bg-amber-50 text-amber-800 border-amber-200',
    focusRing: 'focus:ring-amber-500 focus:border-amber-500',
    activeNavBg: 'bg-amber-600 text-white shadow-md shadow-amber-950/40',
    sidebarBg: 'bg-stone-900',
    sidebarBorder: 'border-stone-800',
    sidebarTextMuted: 'text-amber-200/80',
    hexPrimary: '#D97706',
    hexHover: '#B45309',
    hexSoft: '#FFFBEB',
    hexText: '#B45309',
    highlights: [
      { title: 'Real-Time Attendance Alerts', desc: 'Instant check-in, check-out, and class-duration visibility for complete peace of mind.' },
      { title: 'Transparent Fee Ledger', desc: 'View fee schedules, download payment receipts, and pay dues securely.' },
      { title: 'Direct Teacher Messaging', desc: 'Private, verified communication channels with your child’s faculty.' },
    ],
  },
  STUDENT: {
    role: 'STUDENT',
    label: 'Student',
    portalTitle: 'Student & Edugen AI Portal',
    heroTitle: 'Learn Faster with Your Personal AI Study Tutor',
    heroSubtitle: 'Chat with Edugen AI, flip 3D flashcards, take adaptive quizzes, and track your XP streak.',
    badgeText: 'Student Learning Space',
    darkBgGradient: 'from-purple-950 via-violet-950 to-indigo-950',
    orbPrimary: 'bg-fuchsia-500/25',
    orbSecondary: 'bg-cyan-400/20',
    pageBg: 'from-violet-50/60 via-fuchsia-50/30 to-cyan-50/40',
    softSurface: 'bg-violet-50/70',
    border: 'border-violet-200/80',
    primaryBtn: 'bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white',
    primaryShadow: 'shadow-violet-600/30',
    accentText: 'text-violet-700',
    accentBgSoft: 'bg-violet-50 text-violet-800 border-violet-200',
    focusRing: 'focus:ring-violet-500 focus:border-violet-500',
    activeNavBg: 'bg-violet-600 text-white shadow-md shadow-violet-950/40',
    sidebarBg: 'bg-violet-950',
    sidebarBorder: 'border-violet-900',
    sidebarTextMuted: 'text-violet-300/80',
    hexPrimary: '#7C3AED',
    hexHover: '#6D28D9',
    hexSoft: '#F5F3FF',
    hexText: '#6D28D9',
    highlights: [
      { title: 'Edugen AI Personal Tutor', desc: 'Ask doubts in English, Tamil, or Tanglish with step-by-step explanations.' },
      { title: '3D Flashcards & Smart Quizzes', desc: 'Build active recall with interactive decks, adaptive quizzes, and XP streaks.' },
      { title: 'Materials, Homework & Results', desc: 'Access class notes, submit assignments, and message teachers anytime.' },
    ],
  },
};

export function getRoleTheme(role?: string | null): RoleThemeConfig {
  if (role && role in ROLE_THEMES) {
    return ROLE_THEMES[role as UserRole];
  }
  return ROLE_THEMES.ACADEMIC_ADMIN;
}
