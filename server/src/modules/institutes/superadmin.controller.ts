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
import {
  PlatformBroadcast,
  BroadcastAudience,
  loadGovernanceStore,
  saveGovernanceStore,
  setInstituteSubscription,
  setInstituteAiToggles,
  getInstituteSubscription,
} from './governance.service.js';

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
    const { previous: old, next } = setInstituteSubscription(instituteId, {
      plan: b.plan,
      maxStudents: b.maxStudents,
      maxStaff: b.maxStaff,
      maxBranches: b.maxBranches,
      billingStatus: b.billingStatus,
      renewalDate: b.renewalDate,
    });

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
    const { previous: old, next } = setInstituteAiToggles(instituteId, {
      evaluateAi: b.evaluateAi,
      questionPaperAi: b.questionPaperAi,
      edugenAi: b.edugenAi,
    });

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
    const severity: 'INFO' | 'WARNING' | 'CRITICAL' = ['INFO', 'WARNING', 'CRITICAL'].includes(req.body?.severity)
      ? req.body.severity
      : 'INFO';
    const targetPlan: 'ALL' | 'BASIC' | 'PRO' | 'ENTERPRISE' = ['ALL', 'BASIC', 'PRO', 'ENTERPRISE'].includes(req.body?.targetPlan)
      ? req.body.targetPlan
      : 'ALL';
    const targetRole: BroadcastAudience = ['ALL', 'ACADEMIC_ADMIN', 'STAFF', 'STUDENT', 'PARENT'].includes(req.body?.targetRole)
      ? req.body.targetRole
      : 'ALL';

    const broadcastId = crypto.randomUUID();

    // Deliver in-app notifications to matching active users
    const memberships = await prisma.instituteMembership.findMany({
      where: {
        isActive: true,
        institute: { status: 'ACTIVE' },
        ...(targetRole !== 'ALL' ? { role: targetRole } : {}),
      },
      select: {
        instituteId: true,
        userId: true,
        role: true,
      },
    });

    const filteredRecipients = memberships.filter((m) => {
      if (targetPlan === 'ALL') return true;
      const sub = getInstituteSubscription(m.instituteId);
      return sub.plan === targetPlan;
    });

    if (filteredRecipients.length > 0) {
      await prisma.notification.createMany({
        data: filteredRecipients.map((m) => ({
          instituteId: m.instituteId,
          userId: m.userId,
          role: m.role,
          title: `[${severity}] ${title}`,
          message,
          type: 'GENERAL',
          entityType: 'PlatformBroadcast',
          entityId: broadcastId,
        })),
      });
    }

    const broadcast: PlatformBroadcast = {
      id: broadcastId,
      title,
      message,
      severity,
      targetPlan,
      targetRole,
      deliveredCount: filteredRecipients.length,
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
        newValues: {
          title,
          severity: broadcast.severity,
          targetPlan: broadcast.targetPlan,
          targetRole,
          deliveredCount: filteredRecipients.length,
        },
      },
    });

    return res.status(201).json({ success: true, data: broadcast });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to create broadcast' });
  }
}

export async function getActiveBroadcasts(req: AuthenticatedRequest, res: Response) {
  try {
    const store = loadGovernanceStore();
    const role = req.user?.role;
    const instituteId = req.instituteId;
    const plan = instituteId ? getInstituteSubscription(instituteId).plan : 'ALL';

    const active = (store.broadcasts || []).filter((b) => {
      if (role === 'SUPER_ADMIN') return true;
      const planMatch = b.targetPlan === 'ALL' || b.targetPlan === plan;
      const roleMatch = !b.targetRole || b.targetRole === 'ALL' || b.targetRole === role;
      return planMatch && roleMatch;
    });

    return res.json({ success: true, data: active.slice(0, 5) });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to fetch active broadcasts' });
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
