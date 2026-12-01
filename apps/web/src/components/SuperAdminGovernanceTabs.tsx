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
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-600" /> Subscription Plans &amp; Tenant Quotas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Manage plan tiers, student/staff/branch caps, and billing status per institute</p>
          </div>
          <button onClick={loadGovernance} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {loading && subs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">Loading subscriptions...</div>
          ) : (
            subs.map((sub) => (
              <div key={sub.instituteId} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" /> Global Platform Gemini AI Configuration
          </h2>
          <div className="text-xs text-slate-600">
            Status: <strong className="text-slate-900">{gov?.globalAi?.isConfigured ? `Configured (${gov.globalAi.maskedKey} via ${gov.globalAi.source})` : 'Not Configured'}</strong>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Update Global Gemini API Key..."
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
            />
            <select value={modelInput} onChange={(e) => setModelInput(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs">
              {(gov?.globalAi?.availableModels || []).map((m: any) => (
                <option key={m.id} value={m.id}>{m.name}</option>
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
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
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

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">Per-Institute AI Module Entitlements</h3>
          <div className="divide-y divide-slate-100">
            {toggles.map((t) => (
              <div key={t.instituteId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-xs text-slate-900">{t.instituteName}</div>
                  <div className="text-[11px] text-slate-500 font-mono">{t.instituteCode}</div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  {([
                    { key: 'evaluateAi', label: 'Evaluate AI' },
                    { key: 'questionPaperAi', label: 'Question Paper AI' },
                    { key: 'edugenAi', label: 'Edugen AI' },
                  ] as const).map((mod) => (
                    <label key={mod.key} className="flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={t[mod.key]}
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
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-indigo-600" /> Platform Audit &amp; Security Logs
          </h2>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Filter by action (e.g. SUBSCRIPTION)..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              />
            </div>
            <button onClick={loadAuditLogs} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer">
              Search
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Entity</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Institute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-indigo-700">{log.action}</td>
                  <td className="py-2.5 px-3 text-slate-700">{log.entityType}</td>
                  <td className="py-2.5 px-3 text-slate-700">{log.user?.fullName || log.user?.email || 'System'}</td>
                  <td className="py-2.5 px-3 text-slate-500">{log.institute?.name || 'Platform'}</td>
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
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5"><Activity className="w-4 h-4 text-emerald-600" /> Database (Neon)</div>
          <div className="text-lg font-black text-emerald-700 mt-1">
            {gov?.health?.database?.connected ? `Healthy (${gov.health.database.latencyMs}ms)` : 'Degraded'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500">Server Uptime</div>
          <div className="text-lg font-black text-slate-900 mt-1">{gov?.health?.uptimeSeconds ?? 0}s</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500">Global AI Engine</div>
          <div className="text-lg font-black text-indigo-700 mt-1">
            {gov?.health?.aiConfigured ? 'Online (Gemini)' : 'Key Missing'}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-indigo-600" /> Broadcast Platform Announcement
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input value={bcTitle} onChange={(e) => setBcTitle(e.target.value)} placeholder="Announcement Title *" className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
          <select value={bcSeverity} onChange={(e) => setBcSeverity(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs">
            <option value="INFO">Info</option>
            <option value="WARNING">Warning / Maintenance</option>
            <option value="CRITICAL">Critical Alert</option>
          </select>
          <select value={bcPlan} onChange={(e) => setBcPlan(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs">
            <option value="ALL">All Plans</option>
            <option value="BASIC">Basic Only</option>
            <option value="PRO">Pro Only</option>
            <option value="ENTERPRISE">Enterprise Only</option>
          </select>
        </div>
        <textarea value={bcMessage} onChange={(e) => setBcMessage(e.target.value)} rows={2} placeholder="Write message to institute admins..." className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
        <button
          onClick={async () => {
            if (!bcTitle.trim() || !bcMessage.trim()) return;
            await apiFetch('/institutes/platform/broadcasts', {
              method: 'POST',
              body: JSON.stringify({ title: bcTitle, message: bcMessage, severity: bcSeverity, targetPlan: bcPlan }),
            });
            setBcTitle('');
            setBcMessage('');
            onNotify('success', 'Broadcast published!');
            loadGovernance();
          }}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
        >
          Publish Broadcast
        </button>

        <div className="divide-y divide-slate-100 pt-2">
          {(gov?.broadcasts || []).map((b: any) => (
            <div key={b.id} className="py-3 flex items-start justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-slate-900">{b.title} <span className="ml-1 px-2 py-0.5 rounded bg-slate-100 text-[10px]">{b.severity} • {b.targetPlan}</span></div>
                <div className="text-slate-600 mt-0.5">{b.message}</div>
              </div>
              <button
                onClick={async () => {
                  await apiFetch(`/institutes/platform/broadcasts/${b.id}`, { method: 'DELETE' });
                  loadGovernance();
                }}
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
