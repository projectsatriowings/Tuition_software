import { Router } from 'express';
import {
  listInstitutes,
  createInstitute,
  getInstituteById,
  updateInstitute,
  updateInstituteStatus,
  getDashboardSummary,
  updateAdminAccount,
  resetAdminPassword,
} from './institutes.controller.js';
import {
  getPlatformGovernance,
  updateInstituteSubscription,
  updateInstituteAiToggles,
  updateGlobalAiConfig,
  testGlobalAiConfig,
  createPlatformBroadcast,
  deletePlatformBroadcast,
  getActiveBroadcasts,
  getPlatformAuditLogs,
} from './superadmin.controller.js';
import { authenticateToken, requireRole, requireInstituteContext } from '../../middleware/auth.js';

const router = Router();

// Platform Governance & Super Admin Controls
router.get('/platform/governance', authenticateToken, requireRole('SUPER_ADMIN'), getPlatformGovernance);
router.put('/platform/subscriptions/:instituteId', authenticateToken, requireRole('SUPER_ADMIN'), updateInstituteSubscription);
router.put('/platform/ai-toggles/:instituteId', authenticateToken, requireRole('SUPER_ADMIN'), updateInstituteAiToggles);
router.put('/platform/ai-config', authenticateToken, requireRole('SUPER_ADMIN'), updateGlobalAiConfig);
router.post('/platform/ai-config/test', authenticateToken, requireRole('SUPER_ADMIN'), testGlobalAiConfig);
router.post('/platform/broadcasts', authenticateToken, requireRole('SUPER_ADMIN'), createPlatformBroadcast);
router.delete('/platform/broadcasts/:id', authenticateToken, requireRole('SUPER_ADMIN'), deletePlatformBroadcast);
router.get('/platform/active-broadcasts', authenticateToken, getActiveBroadcasts);
router.get('/platform/audit-logs', authenticateToken, requireRole('SUPER_ADMIN'), getPlatformAuditLogs);

// Dashboard summary (Super Admin gets platform metrics, Academic Admin gets institute-scoped metrics)
router.get('/dashboard/summary', authenticateToken, requireInstituteContext, getDashboardSummary);

// Institute CRUD
router.get('/', authenticateToken, requireRole('SUPER_ADMIN'), listInstitutes);
router.post('/', authenticateToken, requireRole('SUPER_ADMIN'), createInstitute);
router.get('/:id', authenticateToken, requireInstituteContext, getInstituteById);
router.patch('/:id', authenticateToken, requireRole('SUPER_ADMIN', 'ACADEMIC_ADMIN'), requireInstituteContext, updateInstitute);
router.patch('/:id/status', authenticateToken, requireRole('SUPER_ADMIN'), updateInstituteStatus);

// Academic Admin Account Management (SUPER_ADMIN only)
router.patch('/:id/admin-account', authenticateToken, requireRole('SUPER_ADMIN'), updateAdminAccount);
router.post('/:id/admin-account/reset-password', authenticateToken, requireRole('SUPER_ADMIN'), resetAdminPassword);

export default router;

