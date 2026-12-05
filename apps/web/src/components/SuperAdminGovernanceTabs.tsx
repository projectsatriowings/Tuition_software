import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { apiFetch } from '../services/api';
import {
  CreditCard,
  Sparkles,
  ShieldAlert,
  Activity,
  Megaphone,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Search,
} from 'lucide-react';

export type SuperAdminSectionTab = 'institutes' | 'subscriptions' | 'ai' | 'audit' | 'health';

interface Props {
  activeSection: SuperAdminSectionTab;
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

export const SuperAdminGovernanceTabs: React.FC<Props> = ({ activeSection, onNotify }) => {
  const [gov, setGov] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditFilter, setAuditFilter] = useState('');
  const [loading, setLoading] = useState(false);

  // Global AI Form
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [modelInput, setModelInput] = useState('gemini-3.1-flash-lite');
  const [testResult, setTestResult] = useState<any>(null);

  // Broadcast Form
  const [bcTitle, setBcTitle] = useState('');
  const [bcMessage, setBcMessage] = useState('');
  const [bcSeverity, setBcSeverity] = useState<'INFO' | 'WARNING' | 'CRITICAL'>('INFO');
  const [bcPlan, setBcPlan] = useState<'ALL' | 'BASIC' | 'PRO' | 'ENTERPRISE'>('ALL');
  const [bcRole, setBcRole] = useState<'ALL' | 'ACADEMIC_ADMIN' | 'STAFF' | 'STUDENT' | 'PARENT'>('ALL');
  const [bcPublishing, setBcPublishing] = useState(false);

  const loadGovernance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/institutes/platform/governance');
      if (res.success) {
        setGov(res.data);
        if (res.data?.globalAi?.model) setModelInput(res.data.globalAi.model);
      }
    } catch (err: any) {
      onNotify('error', err.message || 'Failed to load governance data');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const q = auditFilter ? `?action=${encodeURIComponent(auditFilter)}` : '';
      const res = await apiFetch(`/institutes/platform/audit-logs${q}`);
      if (res.success) setAuditLogs(res.data || []);
    } catch (err: any) {
      onNotify('error', err.message || 'Failed to load audit logs');
    }
  }, [auditFilter, onNotify]);

  useEffect(() => {
    if (activeSection !== 'institutes') {
      loadGovernance();
    }
    if (activeSection === 'audit') {
      loadAuditLogs();
    }
  }, [activeSection, loadGovernance, loadAuditLogs]);

  if (activeSection === 'institutes') return null;

  // TAB: SUBSCRIPTIONS & QUOTAS
  if (activeSection === 'subscriptions') {
    const subs: any[] = gov?.subscriptions || [];
    return (
      <div className="space-y-4">
        <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 text-white rounded-2xl p-5 flex items-center justify-between shadow-md shadow-indigo-950/15">
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-300" /> Subscription Plans &amp; Tenant Quotas
            </h2>
            <p className="text-xs text-indigo-200 mt-0.5">Manage plan tiers, student/staff/branch caps, and billing status per institute</p>
          </div>
          <button onClick={loadGovernance} className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {loading && subs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">Loading subscriptions...</div>
          ) : (
            subs.map((sub) => (
              <div key={sub.instituteId} className="bg-gradient-to-r from-white via-white to-indigo-50/50 border border-indigo-200/80 border-l-4 border-l-indigo-600 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{sub.instituteName}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[11px]">{sub.instituteCode}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Usage: <strong>{sub.currentStudents}/{sub.maxStudents}</strong> Students &bull; <strong>{sub.currentStaff}/{sub.maxStaff}</strong> Staff &bull; <strong>{sub.currentBranches}/{sub.maxBranches}</strong> Branches
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    defaultValue={sub.plan}
                    id={`plan-${sub.instituteId}`}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                  >
                    <option value="BASIC">BASIC</option>
                    <option value="PRO">PRO</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                  <select
                    defaultValue={sub.billingStatus}
                    id={`bill-${sub.instituteId}`}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="TRIAL">TRIAL</option>
                    <option value="PAST_DUE">PAST_DUE</option>
                  </select>
                  <input
                    type="number"
                    min={10}
                    defaultValue={sub.maxStudents}
                    id={`maxst-${sub.instituteId}`}
                    className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                    title="Max Students"
                  />
                  <input
                    type="number"
                    min={2}
                    defaultValue={sub.maxStaff}
                    id={`maxsf-${sub.instituteId}`}
                    className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                    title="Max Staff"
                  />
                  <input
                    type="number"
                    min={1}
                    defaultValue={sub.maxBranches}
                    id={`maxbr-${sub.instituteId}`}
                    className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                    title="Max Branches"
                  />
                  <button
                    onClick={async () => {
                      const plan = (document.getElementById(`plan-${sub.instituteId}`) as HTMLSelectElement).value;
                      const billingStatus = (document.getElementById(`bill-${sub.instituteId}`) as HTMLSelectElement).value;
                      const maxStudents = Number((document.getElementById(`maxst-${sub.instituteId}`) as HTMLInputElement).value);
                      const maxStaff = Number((document.getElementById(`maxsf-${sub.instituteId}`) as HTMLInputElement).value);
                      const maxBranches = Number((document.getElementById(`maxbr-${sub.instituteId}`) as HTMLInputElement).value);
                      await apiFetch(`/institutes/platform/subscriptions/${sub.instituteId}`, {
                        method: 'PUT',
                        body: JSON.stringify({ ...sub, plan, billingStatus, maxStudents, maxStaff, maxBranches }),
                      });
                      onNotify('success', `Updated subscription for ${sub.instituteName}`);
                      loadGovernance();
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // TAB: AI GOVERNANCE
  if (activeSection === 'ai') {
    const toggles: any[] = gov?.aiToggles || [];
    return (
      <div className="space-y-5">
        <div className="bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white rounded-2xl p-5 space-y-4 shadow-md shadow-indigo-950/15">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-300" /> Global Platform Gemini AI Configuration
          </h2>
          <div className="text-xs text-indigo-200">
            Status: <strong className="text-white">{gov?.globalAi?.isConfigured ? `Configured (${gov.globalAi.maskedKey} via ${gov.globalAi.source})` : 'Not Configured'}</strong>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Update Global Gemini API Key..."
              className="px-3.5 py-2.5 rounded-xl border border-white/20 bg-white/10 text-white placeholder:text-indigo-200/70 text-xs focus:outline-none focus:border-indigo-400"
            />
            <select value={modelInput} onChange={(e) => setModelInput(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-900 text-white text-xs focus:outline-none focus:border-indigo-400">
              {(gov?.globalAi?.availableModels || []).map((m: any) => (
                <option key={m.id} value={m.id} className="bg-slate-900 text-white">{m.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                const res = await apiFetch('/institutes/platform/ai-config/test', {
                  method: 'POST',
                  body: JSON.stringify({ apiKey: apiKeyInput || undefined }),
                });
                setTestResult(res);
              }}
              className="px-4 py-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer transition"
            >
              Test Gemini Connection
            </button>
            <button
              onClick={async () => {
                await apiFetch('/institutes/platform/ai-config', {
                  method: 'PUT',
                  body: JSON.stringify({ apiKey: apiKeyInput || undefined, model: modelInput }),
                });
                setApiKeyInput('');
                onNotify('success', 'Global AI configuration updated!');
                loadGovernance();
              }}
              className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold cursor-pointer shadow-sm transition"
            >
              Save Global AI Settings
            </button>
          </div>
          {testResult && (
            <div className={`p-3 rounded-xl text-xs font-semibold ${testResult.success ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
              {testResult.message} ({testResult.latencyMs}ms)
            </div>
          )}
        </div>

        <div className="bg-slate-50/90 border border-indigo-200/80 rounded-2xl overflow-hidden shadow-md shadow-indigo-950/5">
          <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 text-white flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Per-Institute AI Module Entitlements</h3>
            <span className="text-[11px] text-indigo-200 font-semibold">{toggles.length} Institutes</span>
          </div>
          <div className="divide-y divide-indigo-100">
            {toggles.map((t) => (
              <div key={t.instituteId} className="px-5 py-3.5 odd:bg-white even:bg-indigo-50/45 hover:bg-indigo-100/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
                <div>
                  <div className="font-extrabold text-sm text-slate-900">{t.instituteName}</div>
                  <div className="inline-block mt-0.5 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-800 font-mono font-bold">{t.instituteCode}</div>
                </div>
                <div className="flex flex-wrap gap-2.5 text-xs">
                  {([
                    { key: 'evaluateAi', label: 'Evaluate AI' },
                    { key: 'questionPaperAi', label: 'Question Paper AI' },
                    { key: 'edugenAi', label: 'Edugen AI' },
                  ] as const).map((mod) => (
                    <label
                      key={mod.key}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-bold cursor-pointer transition ${
                        t[mod.key]
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-900 shadow-xs'
                          : 'bg-slate-100 border-slate-300 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={t[mod.key]}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                        onChange={async (e) => {
                          await apiFetch(`/institutes/platform/ai-toggles/${t.instituteId}`, {
                            method: 'PUT',
                            body: JSON.stringify({ ...t, [mod.key]: e.target.checked }),
                          });
                          onNotify('success', `Updated ${mod.label} for ${t.instituteName}`);
                          loadGovernance();
                        }}
                      />
                      {mod.label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // TAB: AUDIT & SECURITY LOGS
  if (activeSection === 'audit') {
    return (
      <div className="bg-slate-50/90 border border-indigo-200/80 rounded-2xl overflow-hidden shadow-md shadow-indigo-950/5">
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-indigo-300" /> Platform Audit &amp; Security Logs
          </h2>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-indigo-200 absolute left-3 top-2.5" />
              <input
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Filter by action (e.g. SUBSCRIPTION)..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-white/20 bg-white/10 text-white placeholder:text-indigo-200/70 text-xs focus:outline-none focus:border-indigo-400"
              />
            </div>
            <button onClick={loadAuditLogs} className="px-3.5 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold cursor-pointer transition">
              Search
            </button>
          </div>
        </div>

        <div className="overflow-x-auto bg-white/85">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-indigo-100/80 border-b border-indigo-200 text-indigo-950 uppercase font-bold">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Institute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="odd:bg-white even:bg-indigo-50/45 hover:bg-indigo-100/50 transition-colors">
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-700 font-medium">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-extrabold text-indigo-800">{log.action}</td>
                  <td className="py-3 px-4 text-slate-800 font-semibold">{log.entityType}</td>
                  <td className="py-3 px-4 text-slate-800 font-medium">{log.user?.fullName || log.user?.email || 'System'}</td>
                  <td className="py-3 px-4 text-slate-700 font-semibold">{log.institute?.name || 'Platform'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // TAB: SYSTEM HEALTH & BROADCASTS
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-emerald-50 via-white to-emerald-100/60 border border-emerald-200 border-t-4 border-t-emerald-600 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5"><Activity className="w-4 h-4 text-emerald-600" /> Database (Neon)</div>
          <div className="text-lg font-black text-emerald-700 mt-1">
            {gov?.health?.database?.connected ? `Healthy (${gov.health.database.latencyMs}ms)` : 'Degraded'}
          </div>
        </div>
        <div className="bg-gradient-to-br from-slate-50 via-white to-indigo-50/70 border border-indigo-200 border-t-4 border-t-slate-700 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-700">Server Uptime</div>
          <div className="text-lg font-black text-slate-900 mt-1">{gov?.health?.uptimeSeconds ?? 0}s</div>
        </div>
        <div className="bg-gradient-to-br from-indigo-50 via-white to-violet-100/60 border border-indigo-200 border-t-4 border-t-indigo-600 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-bold text-indigo-900">Global AI Engine</div>
          <div className="text-lg font-black text-indigo-700 mt-1">
            {gov?.health?.aiConfigured ? 'Online (Gemini)' : 'Key Missing'}
          </div>
        </div>
      </div>

      <div className="bg-slate-50/90 border border-indigo-200/80 rounded-2xl overflow-hidden shadow-md shadow-indigo-950/5">
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-indigo-300" /> Broadcast Platform Announcement
            </h3>
            <p className="text-xs text-indigo-200 mt-0.5">
              Delivers live portal banners and in-app notifications to targeted institutes and roles.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-bold self-start sm:self-auto">
            {(gov?.broadcasts || []).length} Active
          </span>
        </div>

        <div className="p-6 space-y-5">

        <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-800 mb-1">Announcement Title *</label>
              <input
                value={bcTitle}
                onChange={(e) => setBcTitle(e.target.value)}
                placeholder="e.g. Scheduled Maintenance or New Version"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">Severity</label>
              <select
                value={bcSeverity}
                onChange={(e) => setBcSeverity(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                <option value="INFO">Info (Blue)</option>
                <option value="WARNING">Warning / Maintenance (Amber)</option>
                <option value="CRITICAL">Critical Alert (Red)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">Target Plan</label>
              <select
                value={bcPlan}
                onChange={(e) => setBcPlan(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Plans</option>
                <option value="BASIC">Basic Only</option>
                <option value="PRO">Pro Only</option>
                <option value="ENTERPRISE">Enterprise Only</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-start">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">Target Audience</label>
              <select
                value={bcRole}
                onChange={(e) => setBcRole(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Portal Users</option>
                <option value="ACADEMIC_ADMIN">Institute Admins Only</option>
                <option value="STAFF">Staff &amp; Faculty</option>
                <option value="STUDENT">Students</option>
                <option value="PARENT">Parents</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-800 mb-1">Broadcast Message *</label>
              <textarea
                value={bcMessage}
                onChange={(e) => setBcMessage(e.target.value)}
                rows={2}
                placeholder="Write announcement details for recipients..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              disabled={bcPublishing}
              onClick={async () => {
                if (!bcTitle.trim() || !bcMessage.trim()) {
                  onNotify('error', 'Please enter both an announcement title and message.');
                  return;
                }
                setBcPublishing(true);
                try {
                  const res = await apiFetch('/institutes/platform/broadcasts', {
                    method: 'POST',
                    body: JSON.stringify({
                      title: bcTitle.trim(),
                      message: bcMessage.trim(),
                      severity: bcSeverity,
                      targetPlan: bcPlan,
                      targetRole: bcRole,
                    }),
                  });
                  if (res.success) {
                    setBcTitle('');
                    setBcMessage('');
                    const count = res.data?.deliveredCount ?? 0;
                    onNotify('success', `Broadcast published and delivered to ${count} user(s)!`);
                    loadGovernance();
                  } else {
                    onNotify('error', res.error || 'Failed to publish broadcast');
                  }
                } catch (err: any) {
                  onNotify('error', err.message || 'Failed to publish broadcast');
                } finally {
                  setBcPublishing(false);
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer transition"
            >
              <Megaphone className="w-3.5 h-3.5" />
              {bcPublishing ? 'Publishing...' : 'Publish Broadcast'}
            </button>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          {(gov?.broadcasts || []).length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No active broadcasts published yet.
            </div>
          ) : (
            (gov?.broadcasts || []).map((b: any) => {
              const sevStyle =
                b.severity === 'CRITICAL'
                  ? 'border-l-4 border-l-rose-500 bg-rose-50/40 border-rose-200'
                  : b.severity === 'WARNING'
                    ? 'border-l-4 border-l-amber-500 bg-amber-50/40 border-amber-200'
                    : 'border-l-4 border-l-indigo-500 bg-indigo-50/30 border-indigo-200';
              const badgeStyle =
                b.severity === 'CRITICAL'
                  ? 'bg-rose-100 text-rose-800 border-rose-200'
                  : b.severity === 'WARNING'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-indigo-100 text-indigo-800 border-indigo-200';
              return (
                <div key={b.id} className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-xs ${sevStyle}`}>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{b.title}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${badgeStyle}`}>
                        {b.severity}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 text-[10px] font-semibold">
                        Plan: {b.targetPlan}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 text-[10px] font-semibold">
                        Audience: {b.targetRole || 'ALL'}
                      </span>
                      {typeof b.deliveredCount === 'number' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
                          Delivered: {b.deliveredCount} user(s)
                        </span>
                      )}
                    </div>
                    <p className="text-slate-700 leading-relaxed">{b.message}</p>
                    {b.createdAt && (
                      <div className="text-[11px] text-slate-500">
                        Published {new Date(b.createdAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={async () => {
                      await apiFetch(`/institutes/platform/broadcasts/${b.id}`, { method: 'DELETE' });
                      onNotify('success', 'Broadcast removed');
                      loadGovernance();
                    }}
                    title="Delete broadcast"
                    className="p-2 text-rose-600 hover:bg-rose-100 rounded-lg cursor-pointer shrink-0 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
