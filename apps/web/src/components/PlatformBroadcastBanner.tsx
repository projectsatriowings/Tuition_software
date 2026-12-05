import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/useAuth';
import { Megaphone, AlertTriangle, AlertCircle, X } from 'lucide-react';

interface BroadcastItem {
  id: string;
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  createdAt: string;
}

const DISMISSED_KEY = 'tuition_dismissed_broadcasts';

export const PlatformBroadcastBanner: React.FC = () => {
  const { user, activeInstitute } = useAuth();
  const [broadcasts, setBroadcasts] = useState<BroadcastItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!user || user.role === 'SUPER_ADMIN') return;
    let active = true;
    apiFetch('/institutes/platform/active-broadcasts')
      .then((res) => {
        if (active && res.success && Array.isArray(res.data)) {
          setBroadcasts(res.data);
        }
      })
      .catch(() => {
        // non-blocking banner
      });
    return () => {
      active = false;
    };
  }, [user, activeInstitute?.id]);

  if (!user || user.role === 'SUPER_ADMIN') return null;

  const visible = broadcasts.filter((b) => !dismissedIds.includes(b.id));
  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    const next = [...dismissedIds, id];
    setDismissedIds(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  return (
    <div className="space-y-2.5 mb-5">
      {visible.map((b) => {
        const isCritical = b.severity === 'CRITICAL';
        const isWarning = b.severity === 'WARNING';
        const containerClass = isCritical
          ? 'bg-rose-50 border-rose-300 text-rose-950'
          : isWarning
            ? 'bg-amber-50 border-amber-300 text-amber-950'
            : 'bg-sky-50 border-sky-200 text-sky-950';
        const Icon = isCritical ? AlertCircle : isWarning ? AlertTriangle : Megaphone;
        const iconColor = isCritical
          ? 'text-rose-600'
          : isWarning
            ? 'text-amber-600'
            : 'text-sky-600';

        return (
          <div
            key={b.id}
            className={`rounded-2xl border px-4 py-3 flex items-start justify-between gap-3 shadow-xs ${containerClass}`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
              <div className="text-xs min-w-0">
                <div className="font-extrabold flex flex-wrap items-center gap-2">
                  <span>{b.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/80 border border-current/15 text-[10px] font-bold uppercase">
                    {b.severity}
                  </span>
                </div>
                <p className="mt-0.5 opacity-90 leading-relaxed">{b.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismiss(b.id)}
              className="p-1 rounded-lg hover:bg-black/5 opacity-70 hover:opacity-100 shrink-0 transition"
              title="Dismiss announcement"
              aria-label="Dismiss announcement"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
