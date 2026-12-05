import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { LogOut, Building, ShieldCheck, Building2, ChevronDown, Menu, X } from 'lucide-react';
import { NotificationBell } from './NotificationBell';
import { apiFetch, getActiveBranchId, setActiveBranchId } from '../services/api';
import { getRoleTheme } from '../utils/roleTheme';

interface NavbarProps {
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileMenu, isMobileMenuOpen }) => {
  const { user, activeInstitute, logout } = useAuth();
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(() => getActiveBranchId() || 'all');

  const theme = getRoleTheme(user?.role);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--role-primary', theme.hexPrimary);
    root.style.setProperty('--role-hover', theme.hexHover);
    root.style.setProperty('--role-soft', theme.hexSoft);
    root.style.setProperty('--role-text', theme.hexText);
  }, [theme.hexPrimary, theme.hexHover, theme.hexSoft, theme.hexText]);

  useEffect(() => {
    if (!activeInstitute?.id || user?.role === 'STUDENT' || user?.role === 'PARENT') return;
    apiFetch('/branches')
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setBranches(res.data);
          // If only 1 branch exists and none selected yet, set to default branch
          if (res.data.length === 1 && (!selectedBranchId || selectedBranchId === 'all')) {
            setSelectedBranchId(res.data[0].id);
            setActiveBranchId(res.data[0].id);
          }
        }
      })
      .catch((err) => {
        console.warn('[Navbar fetch branches error]', err);
      });
  }, [activeInstitute?.id]);

  const handleBranchChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    setSelectedBranchId(newId);
    setActiveBranchId(newId === 'all' ? null : newId);
    // Dispatch custom event for components listening to branch context changes
    window.dispatchEvent(new CustomEvent('tuition_branch_changed', { detail: { branchId: newId } }));
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-gradient-to-r from-indigo-500 to-violet-500 text-white border border-white/20 shadow-sm shadow-indigo-950/50">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-200" />
            Super Admin
          </span>
        );
      case 'ACADEMIC_ADMIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-blue-500/20 text-blue-100 border border-blue-400/30">
            Academic Admin
          </span>
        );
      case 'STAFF':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-teal-500/20 text-teal-100 border border-teal-400/30">
            Staff
          </span>
        );
      case 'PARENT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-rose-500/20 text-rose-100 border border-rose-400/30">
            Parent
          </span>
        );
      case 'STUDENT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold bg-violet-500/20 text-violet-100 border border-violet-400/30">
            Student
          </span>
        );
      default:
        return null;
    }
  };

  const defaultBranch = branches.find((b) => b.isDefault) || branches[0];
  const userInitial = (user?.fullName?.trim()?.[0] || 'U').toUpperCase();

  return (
    <header className={`h-16 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 sticky top-0 z-40 px-3 sm:px-6 flex items-center justify-between text-white shadow-lg shadow-slate-950/20`}>
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-xl text-indigo-100 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 transition-colors focus:outline-none cursor-pointer"
            aria-label={isMobileMenuOpen ? 'Close navigation drawer' : 'Open navigation drawer'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        )}

        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 flex items-center justify-center font-black text-lg text-white shadow-lg shadow-indigo-500/30 ring-1 ring-white/25 shrink-0">
          T
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex flex-col leading-tight">
            <span className="font-extrabold text-base tracking-tight text-white">TuitionOS</span>
            <span className="hidden sm:block text-[10px] font-semibold tracking-wider uppercase text-indigo-300/90">
              {theme.portalTitle}
            </span>
          </div>

          {activeInstitute && (
            <span className="hidden sm:inline-flex items-center gap-1.5 ml-1 text-xs text-indigo-100 bg-white/10 px-2.5 py-1 rounded-lg border border-white/15 font-medium truncate max-w-[180px] md:max-w-[260px]">
              <Building className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">{activeInstitute.name}</span>
              <span className="text-cyan-300/90 font-mono shrink-0">({activeInstitute.code})</span>
            </span>
          )}

          {/* Branch Selector: Single branch mode displays clean badge; Multi-branch displays selector */}
          {branches.length > 1 ? (
            <div className="relative inline-flex items-center ml-1">
              <Building2 className="w-3.5 h-3.5 text-cyan-300 absolute left-2.5 pointer-events-none" />
              <select
                value={selectedBranchId}
                onChange={handleBranchChange}
                className="pl-8 pr-7 py-1 text-xs font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400 cursor-pointer appearance-none transition [&>option]:text-slate-900"
                title="Filter views by physical branch"
              >
                <option value="all">🏢 All Branches (Consolidated)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    📍 {b.name} ({b.code}){b.isDefault ? ' [HQ]' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-indigo-200 absolute right-2 pointer-events-none" />
            </div>
          ) : defaultBranch ? (
            <span
              className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-200 bg-white/10 px-2.5 py-1 rounded-lg border border-white/15 ml-1"
              title="Default physical campus"
            >
              <Building2 className="w-3 h-3 text-cyan-300" /> {defaultBranch.name}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {getRoleBadge(user?.role)}

        <NotificationBell />

        <div className="hidden md:flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-2.5 py-1 text-xs">
          <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 text-white font-bold text-[11px] flex items-center justify-center shadow-xs">
            {userInitial}
          </span>
          <span className="font-semibold text-white pr-1">{user?.fullName}</span>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-xs font-semibold text-rose-200 hover:text-white px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/25 transition-all cursor-pointer"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};
