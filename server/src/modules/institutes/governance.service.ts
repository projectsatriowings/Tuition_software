import fs from 'fs';
import path from 'path';
import { Response, NextFunction } from 'express';
import { prisma } from '../../prisma.js';
import { AuthenticatedRequest } from '../../middleware/auth.js';

export type PlanTier = 'BASIC' | 'PRO' | 'ENTERPRISE';
export type BillingStatus = 'ACTIVE' | 'TRIAL' | 'PAST_DUE';
export type AiModuleKey = 'evaluateAi' | 'questionPaperAi' | 'edugenAi';

export interface InstituteSubscription {
  instituteId: string;
  plan: PlanTier;
  maxStudents: number;
  maxStaff: number;
  maxBranches: number;
  billingStatus: BillingStatus;
  renewalDate: string;
}

export interface InstituteAiToggle {
  instituteId: string;
  evaluateAi: boolean;
  questionPaperAi: boolean;
  edugenAi: boolean;
}

export type BroadcastAudience = 'ALL' | 'ACADEMIC_ADMIN' | 'STAFF' | 'STUDENT' | 'PARENT';

export interface PlatformBroadcast {
  id: string;
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  targetPlan: 'ALL' | PlanTier;
  targetRole?: BroadcastAudience;
  deliveredCount?: number;
  createdAt: string;
}

export interface GovernanceStore {
  subscriptions: Record<string, InstituteSubscription>;
  aiToggles: Record<string, InstituteAiToggle>;
  broadcasts: PlatformBroadcast[];
}

export const PLAN_DEFAULTS: Record<PlanTier, { maxStudents: number; maxStaff: number; maxBranches: number }> = {
  BASIC: { maxStudents: 150, maxStaff: 15, maxBranches: 1 },
  PRO: { maxStudents: 500, maxStaff: 50, maxBranches: 5 },
  ENTERPRISE: { maxStudents: 5000, maxStaff: 500, maxBranches: 50 },
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
const GOV_FILE = path.join(DATA_DIR, 'platform-governance.json');

export function loadGovernanceStore(): GovernanceStore {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    if (fs.existsSync(GOV_FILE)) {
      return JSON.parse(fs.readFileSync(GOV_FILE, 'utf-8')) as GovernanceStore;
    }
  } catch {
    // ignore corrupt file
  }
  return { subscriptions: {}, aiToggles: {}, broadcasts: [] };
}

export function saveGovernanceStore(store: GovernanceStore) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(GOV_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

export function getInstituteSubscription(instituteId: string): InstituteSubscription {
  const store = loadGovernanceStore();
  const existing = store.subscriptions[instituteId];
  const defaultRenewal = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
  return {
    instituteId,
    plan: existing?.plan || 'PRO',
    maxStudents: existing?.maxStudents ?? PLAN_DEFAULTS.PRO.maxStudents,
    maxStaff: existing?.maxStaff ?? PLAN_DEFAULTS.PRO.maxStaff,
    maxBranches: existing?.maxBranches ?? PLAN_DEFAULTS.PRO.maxBranches,
    billingStatus: existing?.billingStatus || 'ACTIVE',
    renewalDate: existing?.renewalDate || defaultRenewal,
  };
}

export function setInstituteSubscription(
  instituteId: string,
  input: Partial<Omit<InstituteSubscription, 'instituteId'>>
): { previous: InstituteSubscription | null; next: InstituteSubscription } {
  const store = loadGovernanceStore();
  const previous = store.subscriptions[instituteId] || null;
  const plan: PlanTier = ['BASIC', 'PRO', 'ENTERPRISE'].includes(String(input.plan))
    ? (input.plan as PlanTier)
    : previous?.plan || 'PRO';
  const defaults = PLAN_DEFAULTS[plan];

  const next: InstituteSubscription = {
    instituteId,
    plan,
    maxStudents: Math.max(10, Number(input.maxStudents ?? previous?.maxStudents ?? defaults.maxStudents) || defaults.maxStudents),
    maxStaff: Math.max(2, Number(input.maxStaff ?? previous?.maxStaff ?? defaults.maxStaff) || defaults.maxStaff),
    maxBranches: Math.max(1, Number(input.maxBranches ?? previous?.maxBranches ?? defaults.maxBranches) || defaults.maxBranches),
    billingStatus: ['ACTIVE', 'TRIAL', 'PAST_DUE'].includes(String(input.billingStatus))
      ? (input.billingStatus as BillingStatus)
      : previous?.billingStatus || 'ACTIVE',
    renewalDate: input.renewalDate || previous?.renewalDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  };

  store.subscriptions[instituteId] = next;
  saveGovernanceStore(store);
  return { previous, next };
}

export function getInstituteAiToggles(instituteId: string): InstituteAiToggle {
  const store = loadGovernanceStore();
  const existing = store.aiToggles[instituteId];
  return {
    instituteId,
    evaluateAi: existing?.evaluateAi ?? true,
    questionPaperAi: existing?.questionPaperAi ?? true,
    edugenAi: existing?.edugenAi ?? true,
  };
}

export function setInstituteAiToggles(
  instituteId: string,
  input: Partial<Omit<InstituteAiToggle, 'instituteId'>>
): { previous: InstituteAiToggle | null; next: InstituteAiToggle } {
  const store = loadGovernanceStore();
  const previous = store.aiToggles[instituteId] || null;
  const next: InstituteAiToggle = {
    instituteId,
    evaluateAi: input.evaluateAi !== undefined ? Boolean(input.evaluateAi) : (previous?.evaluateAi ?? true),
    questionPaperAi: input.questionPaperAi !== undefined ? Boolean(input.questionPaperAi) : (previous?.questionPaperAi ?? true),
    edugenAi: input.edugenAi !== undefined ? Boolean(input.edugenAi) : (previous?.edugenAi ?? true),
  };

  store.aiToggles[instituteId] = next;
  saveGovernanceStore(store);
  return { previous, next };
}

/**
 * Express middleware that blocks access to an AI module if disabled for the institute.
 */
export function requireAiModule(moduleKey: AiModuleKey) {
  const labels: Record<AiModuleKey, string> = {
    evaluateAi: 'Evaluate AI',
    questionPaperAi: 'Question Paper AI',
    edugenAi: 'Edugen AI',
  };

  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (req.user?.role === 'SUPER_ADMIN') return next();
    const instituteId = req.instituteId;
    if (!instituteId) return next();

    const toggles = getInstituteAiToggles(instituteId);
    if (!toggles[moduleKey]) {
      return res.status(403).json({
        success: false,
        error: `${labels[moduleKey]} is not enabled for your institute. Contact your Platform Administrator to enable this AI module.`,
      });
    }
    return next();
  };
}

/**
 * Checks whether an institute has remaining quota for students, staff, or branches.
 */
export async function checkInstituteQuota(
  instituteId: string,
  resource: 'students' | 'staff' | 'branches'
): Promise<{ allowed: true } | { allowed: false; error: string }> {
  const sub = getInstituteSubscription(instituteId);

  if (sub.billingStatus === 'PAST_DUE') {
    return {
      allowed: false,
      error: `Institute subscription is PAST_DUE. Please clear billing before adding new ${resource}.`,
    };
  }

  if (resource === 'students') {
    const count = await prisma.student.count({ where: { instituteId } });
    if (count >= sub.maxStudents) {
      return {
        allowed: false,
        error: `Student quota reached (${count}/${sub.maxStudents} on ${sub.plan} plan). Upgrade your subscription plan to admit more students.`,
      };
    }
  } else if (resource === 'staff') {
    const count = await prisma.staffProfile.count({ where: { instituteId } });
    if (count >= sub.maxStaff) {
      return {
        allowed: false,
        error: `Staff quota reached (${count}/${sub.maxStaff} on ${sub.plan} plan). Upgrade your subscription plan to add more staff.`,
      };
    }
  } else if (resource === 'branches') {
    const count = await prisma.branch.count({ where: { instituteId } });
    if (count >= sub.maxBranches) {
      return {
        allowed: false,
        error: `Branch quota reached (${count}/${sub.maxBranches} on ${sub.plan} plan). Upgrade your subscription plan to add more branches.`,
      };
    }
  }

  return { allowed: true };
}
