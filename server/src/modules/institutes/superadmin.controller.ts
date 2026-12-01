import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Response } from 'express';
import { prisma } from '../../prisma.js';
import { checkDatabaseHealth } from '../../config/db.js';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import {
  AVAILABLE_GEMINI_MODELS,
  getEffectiveAiConfig,
  saveAiSettings,
  testGeminiConnection,
} from '../ai/gemini.service.js';

interface InstituteSubscription {
  instituteId: string;
  plan: 'BASIC' | 'PRO' | 'ENTERPRISE';
  maxStudents: number;
  maxStaff: number;
  maxBranches: number;
  billingStatus: 'ACTIVE' | 'TRIAL' | 'PAST_DUE';
  renewalDate: string;
}

interface InstituteAiToggle {
  instituteId: string;
  evaluateAi: boolean;
  questionPaperAi: boolean;
  edugenAi: boolean;
}

interface PlatformBroadcast {
  id: string;
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  targetPlan: 'ALL' | 'BASIC' | 'PRO' | 'ENTERPRISE';
  createdAt: string;
}

interface GovernanceStore {
  subscriptions: Record<string, InstituteSubscription>;
  aiToggles: Record<string, InstituteAiToggle>;
  broadcasts: PlatformBroadcast[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const GOV_FILE = path.join(DATA_DIR, 'platform-governance.json');

function loadGovernanceStore(): GovernanceStore {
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

function saveGovernanceStore(store: GovernanceStore) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(GOV_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

export async function getPlatformGovernance(_req: AuthenticatedRequest, res: Response) {
  try {
    const store = loadGovernanceStore();
    const [institutes, totalStudents, totalStaff, totalBatches, totalBranches, dbHealth] = await Promise.all([
      prisma.institute.findMany({
        select: {
          id: true,
          name: true,
          code: true,
          status: true,
          createdAt: true,
          _count: { select: { students: true, staffProfiles: true, branches: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.student.count({ where: { status: 'ACTIVE' } }),
      prisma.staffProfile.count(),
      prisma.batch.count(),
      prisma.branch.count(),
      checkDatabaseHealth(),
    ]);

    const defaultRenewal = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

    const subscriptions = institutes.map((inst) => {
      const existing = store.subscriptions[inst.id];
      return {
        instituteId: inst.id,
        instituteName: inst.name,
        instituteCode: inst.code,
        instituteStatus: inst.status,
        currentStudents: inst._count.students,
        currentStaff: inst._count.staffProfiles,
        currentBranches: inst._count.branches,
        plan: existing?.plan || 'PRO',
        maxStudents: existing?.maxStudents ?? 500,
        maxStaff: existing?.maxStaff ?? 50,
        maxBranches: existing?.maxBranches ?? 5,
        billingStatus: existing?.billingStatus || 'ACTIVE',
        renewalDate: existing?.renewalDate || defaultRenewal,
      };
    });

    const aiToggles = institutes.map((inst) => {
      const existing = store.aiToggles[inst.id];
      return {
        instituteId: inst.id,
        instituteName: inst.name,
        instituteCode: inst.code,
        evaluateAi: existing?.evaluateAi ?? true,
        questionPaperAi: existing?.questionPaperAi ?? true,
        edugenAi: existing?.edugenAi ?? true,
      };
    });

    const aiCfg = getEffectiveAiConfig();

    const planBreakdown = {
      BASIC: subscriptions.filter((s) => s.plan === 'BASIC').length,
      PRO: subscriptions.filter((s) => s.plan === 'PRO').length,
      ENTERPRISE: subscriptions.filter((s) => s.plan === 'ENTERPRISE').length,
    };

    return res.json({
      success: true,
      data: {
        analytics: {
          totalInstitutes: institutes.length,
          activeInstitutes: institutes.filter((i) => i.status === 'ACTIVE').length,
          suspendedInstitutes: institutes.filter((i) => i.status !== 'ACTIVE').length,
          totalStudents,
          totalStaff,
          totalBatches,
          totalBranches,
          planBreakdown,
        },
        subscriptions,
        aiToggles,
        globalAi: {
          isConfigured: Boolean(aiCfg.apiKey),
          source: aiCfg.source,
          maskedKey: aiCfg.maskedKey,
          model: aiCfg.model,
          availableModels: AVAILABLE_GEMINI_MODELS,
        },
        broadcasts: store.broadcasts,
        health: {
          database: dbHealth,
          uptimeSeconds: Math.floor(process.uptime()),
          aiConfigured: Boolean(aiCfg.apiKey),
          timestamp: new Date().toISOString(),
        },
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to load platform governance' });
  }
}

export async function updateInstituteSubscription(req: AuthenticatedRequest, res: Response) {
  try {
    const { instituteId } = req.params;
    const b = req.body || {};
    const store = loadGovernanceStore();

    const next: InstituteSubscription = {
      instituteId,
      plan: ['BASIC', 'PRO', 'ENTERPRISE'].includes(b.plan) ? b.plan : 'PRO',
      maxStudents: Math.max(10, Number(b.maxStudents) || 500),
      maxStaff: Math.max(2, Number(b.maxStaff) || 50),
      maxBranches: Math.max(1, Number(b.maxBranches) || 5),
      billingStatus: ['ACTIVE', 'TRIAL', 'PAST_DUE'].includes(b.billingStatus) ? b.billingStatus : 'ACTIVE',
      renewalDate: b.renewalDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    };

    const old = store.subscriptions[instituteId] || null;
    store.subscriptions[instituteId] = next;
    saveGovernanceStore(store);

    await prisma.auditLog.create({
      data: {
        instituteId,
        userId: req.user?.userId || null,
        action: 'SUBSCRIPTION_PLAN_UPDATED',
        entityType: 'InstituteSubscription',
        entityId: instituteId,
        oldValues: old as any,
        newValues: next as any,
      },
    });

    return res.json({ success: true, data: next });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to update subscription' });
  }
}

export async function updateInstituteAiToggles(req: AuthenticatedRequest, res: Response) {
  try {
    const { instituteId } = req.params;
    const b = req.body || {};
    const store = loadGovernanceStore();

    const next: InstituteAiToggle = {
      instituteId,
      evaluateAi: b.evaluateAi !== undefined ? Boolean(b.evaluateAi) : true,
      questionPaperAi: b.questionPaperAi !== undefined ? Boolean(b.questionPaperAi) : true,
      edugenAi: b.edugenAi !== undefined ? Boolean(b.edugenAi) : true,
    };

    const old = store.aiToggles[instituteId] || null;
    store.aiToggles[instituteId] = next;
    saveGovernanceStore(store);

    await prisma.auditLog.create({
      data: {
        instituteId,
        userId: req.user?.userId || null,
        action: 'AI_MODULES_UPDATED',
        entityType: 'InstituteAiToggle',
        entityId: instituteId,
        oldValues: old as any,
        newValues: next as any,
      },
    });

    return res.json({ success: true, data: next });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to update AI toggles' });
  }
}

export async function updateGlobalAiConfig(req: AuthenticatedRequest, res: Response) {
  try {
    const saved = saveAiSettings({
      apiKey: req.body?.apiKey,
      model: req.body?.model,
    });
    await prisma.auditLog.create({
      data: {
        userId: req.user?.userId || null,
        action: 'PLATFORM_AI_CONFIG_UPDATED',
        entityType: 'SystemSetting',
        entityId: 'gemini',
        newValues: { model: saved.model, keyUpdated: Boolean(req.body?.apiKey) },
      },
    });
    return res.json({ success: true, message: 'Global AI configuration saved', model: saved.model });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to save global AI config' });
  }
}

export async function testGlobalAiConfig(req: AuthenticatedRequest, res: Response) {
  const result = await testGeminiConnection(req.body?.apiKey);
  return res.json(result);
}

export async function createPlatformBroadcast(req: AuthenticatedRequest, res: Response) {
  try {
    const title = String(req.body?.title || '').trim();
    const message = String(req.body?.message || '').trim();
    if (!title || !message) {
      return res.status(400).json({ success: false, error: 'Title and message are required' });
    }
    const store = loadGovernanceStore();
    const broadcast: PlatformBroadcast = {
      id: crypto.randomUUID(),
      title,
      message,
      severity: ['INFO', 'WARNING', 'CRITICAL'].includes(req.body?.severity) ? req.body.severity : 'INFO',
      targetPlan: ['ALL', 'BASIC', 'PRO', 'ENTERPRISE'].includes(req.body?.targetPlan) ? req.body.targetPlan : 'ALL',
      createdAt: new Date().toISOString(),
    };
    store.broadcasts.unshift(broadcast);
    saveGovernanceStore(store);

    await prisma.auditLog.create({
      data: {
        userId: req.user?.userId || null,
        action: 'PLATFORM_BROADCAST_CREATED',
        entityType: 'PlatformBroadcast',
        entityId: broadcast.id,
        newValues: { title, severity: broadcast.severity, targetPlan: broadcast.targetPlan },
      },
    });

    return res.status(201).json({ success: true, data: broadcast });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to create broadcast' });
  }
}

export async function deletePlatformBroadcast(req: AuthenticatedRequest, res: Response) {
  const store = loadGovernanceStore();
  store.broadcasts = store.broadcasts.filter((b) => b.id !== req.params.id);
  saveGovernanceStore(store);
  return res.json({ success: true, message: 'Broadcast deleted' });
}

export async function getPlatformAuditLogs(req: AuthenticatedRequest, res: Response) {
  try {
    const action = req.query.action ? String(req.query.action).trim() : '';
    const instituteId = req.query.instituteId ? String(req.query.instituteId).trim() : '';
    const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 100));

    const logs = await prisma.auditLog.findMany({
      where: {
        ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}),
        ...(instituteId ? { instituteId } : {}),
      },
      include: {
        user: { select: { fullName: true, email: true, role: true } },
        institute: { select: { name: true, code: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return res.json({ success: true, data: logs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to fetch audit logs' });
  }
}
