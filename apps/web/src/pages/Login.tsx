import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../services/api';
import { UserRole } from '../types';
import { ROLE_THEMES } from '../utils/roleTheme';
import { LoginMotionScene } from '../components/LoginMotionScene';
import {
  ShieldCheck,
  Building2,
  User,
  Users,
  Lock,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  X,
  ChevronRight,
  Eye,
  EyeOff,
  Sparkles,
  GraduationCap,
} from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('ACADEMIC_ADMIN');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const [pendingAuth, setPendingAuth] = useState<{
    token: string;
    user: any;
    memberships: Array<{ id: string; role: string; institute: { id: string; name: string; code: string } }>;
  } | null>(null);

  const theme = ROLE_THEMES[selectedRole];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          role: selectedRole,
        }),
      });

      if (res.success && res.data?.accessToken) {
        if (res.data.memberships && res.data.memberships.length > 1) {
          setPendingAuth({
            token: res.data.accessToken,
            user: res.data.user,
            memberships: res.data.memberships,
          });
        } else {
          login(res.data.accessToken, res.data.user, res.data.institute);
        }
      } else {
        setError(res.error || 'Authentication failed');
      }
    } catch (err: any) {
      setError(err.message || 'Login request failed');
    } finally {
      setLoading(false);
    }
  };

  const renderRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <ShieldCheck className="w-5 h-5" />;
      case 'ACADEMIC_ADMIN':
        return <Building2 className="w-5 h-5" />;
      case 'STAFF':
        return <Users className="w-5 h-5" />;
      case 'PARENT':
        return <User className="w-5 h-5" />;
      case 'STUDENT':
        return <GraduationCap className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-slate-950">
      {/* Left Dynamic Role Showcase Panel */}
      <div
        className={`hidden lg:flex lg:w-[47%] xl:w-[48%] relative overflow-hidden bg-gradient-to-br ${theme.darkBgGradient} p-12 xl:p-16 flex-col justify-between border-r border-white/10 transition-colors duration-700`}
      >
        {/* Animated Floating Ambient Orbs */}
        <motion.div
          animate={{ x: [0, 30, -15, 0], y: [0, -25, 15, 0], scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute -top-24 -left-24 w-96 h-96 rounded-full ${theme.orbPrimary} blur-3xl pointer-events-none transition-colors duration-700`}
        />
        <motion.div
          animate={{ x: [0, -25, 20, 0], y: [0, 20, -20, 0], scale: [1, 0.94, 1.06, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full ${theme.orbSecondary} blur-3xl pointer-events-none transition-colors duration-700`}
        />

        <div className="relative z-10 inline-flex items-center gap-3">
          <motion.div
            whileHover={{ rotate: 6, scale: 1.05 }}
            className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center font-black text-xl text-white shadow-lg border border-white/20"
          >
            T
          </motion.div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white block leading-none">
              TuitionOS
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-white/70 mt-0.5 block">
              Enterprise AI Edition
            </span>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center text-center my-auto py-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRole}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28 }}
              className="w-full flex flex-col items-center"
            >
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-white/95 mb-4 backdrop-blur-md shadow-sm">
                <Sparkles className="w-3.5 h-3.5" /> {theme.badgeText}
              </span>

              <h1 className="text-4xl xl:text-[42px] font-black tracking-tight text-white leading-tight">
                Welcome Back!
              </h1>
              <p className="text-sm text-white/80 mt-2.5 max-w-sm leading-relaxed mb-6">
                {theme.heroSubtitle}
              </p>

              <LoginMotionScene role={selectedRole} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-white/60 pt-8 border-t border-white/10">
          <span>TuitionOS Platform &bull; v2.0</span>
          <span className="font-mono text-[11px]">TLS 1.3 &bull; Encrypted</span>
        </div>
      </div>

      {/* Right Interactive Authentication Panel */}
      <div
        className={`flex-1 bg-slate-50 bg-gradient-to-br ${theme.pageBg} text-slate-900 flex flex-col justify-center items-center px-4 py-10 sm:px-8 lg:px-12 transition-colors duration-500`}
      >
        <div className="w-full max-w-[470px]">
          {/* Mobile Brand Header */}
          <div className="text-center mb-6 lg:hidden">
            <div className={`w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr ${theme.darkBgGradient} flex items-center justify-center font-black text-2xl text-white shadow-xl mb-3`}>
              T
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">TuitionOS</h1>
            <p className="text-xs text-slate-600 mt-1">{theme.portalTitle}</p>
          </div>

          {pendingAuth ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-3xl p-7 sm:p-8 shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${theme.accentBgSoft}`}>
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Select Your Institute</h2>
                  <p className="text-xs text-slate-500">Your account is registered across multiple institutes</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {pendingAuth.memberships.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      login(pendingAuth.token, pendingAuth.user, m.institute);
                      setPendingAuth(null);
                    }}
                    className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-all flex items-center justify-between group cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{m.institute.name}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        Code: {m.institute.code} &bull; Role: {m.role}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-all" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPendingAuth(null)}
                className="w-full mt-5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors text-center cursor-pointer"
              >
                Back to Login
              </button>
            </motion.div>
          ) : (
            <>
              {/* Animated Role Selector Pills */}
              <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl p-1.5 mb-5 grid grid-cols-3 sm:grid-cols-5 gap-1 text-center shadow-sm">
                {(
                  [
                    { role: 'ACADEMIC_ADMIN', label: 'Admin' },
                    { role: 'STAFF', label: 'Staff' },
                    { role: 'PARENT', label: 'Parent' },
                    { role: 'STUDENT', label: 'Student' },
                    { role: 'SUPER_ADMIN', label: 'Super Admin' },
                  ] as const
                ).map((item) => {
                  const isActive = selectedRole === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => {
                        setSelectedRole(item.role);
                        setError(null);
                      }}
                      className={`relative py-2 px-1.5 text-[11px] font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                        isActive ? 'text-white font-bold' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="loginRolePill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className={`absolute inset-0 rounded-xl ${theme.primaryBtn} shadow-md`}
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Login Card */}
              <motion.div
                key={`card-${selectedRole}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-7 sm:p-8 shadow-2xl shadow-slate-900/10"
              >
                <div className="mb-6 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${theme.accentBgSoft}`}>
                    {renderRoleIcon(selectedRole)}
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">{theme.portalTitle}</h2>
                    <p className="text-xs text-slate-500">Sign in to access your personalized workspace</p>
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                    {error.includes('registered as') && (
                      <div className="pl-6 pt-1">
                        {(['PARENT', 'STAFF', 'ACADEMIC_ADMIN', 'STUDENT', 'SUPER_ADMIN'] as UserRole[]).map(
                          (r) =>
                            error.includes(`registered as ${r}`) && (
                              <button
                                key={r}
                                type="button"
                                onClick={() => {
                                  setSelectedRole(r);
                                  setError(null);
                                }}
                                className={`px-2.5 py-1 rounded-lg font-medium text-[11px] transition shadow-sm inline-flex items-center gap-1.5 cursor-pointer ${ROLE_THEMES[r].primaryBtn}`}
                              >
                                Switch to {ROLE_THEMES[r].label} Tab & Sign In <ArrowRight className="w-3 h-3" />
                              </button>
                            )
                        )}
                      </div>
                    )}
                  </motion.div>
                )}

                <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {selectedRole === 'PARENT'
                        ? 'Mobile Phone Number / Email'
                        : selectedRole === 'STUDENT'
                          ? 'Email or Admission Number'
                          : 'Email Address / Username'}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        name="tuition_user_identifier"
                        id="tuition_user_identifier"
                        required
                        autoComplete="off"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={
                          selectedRole === 'PARENT'
                            ? 'Enter mobile number or email'
                            : selectedRole === 'STUDENT'
                              ? 'e.g., student@domain.com or A210003'
                              : 'Enter email address or username'
                        }
                        className={`w-full bg-slate-50/70 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${theme.focusRing}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="tuition_user_secret"
                        id="tuition_user_secret"
                        required
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className={`w-full bg-slate-50/70 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${theme.focusRing}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-700 transition-colors rounded-lg focus:outline-none cursor-pointer"
                        title={showPassword ? 'Hide password' : 'Show password'}
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setShowHelpModal(true)}
                      className={`text-xs ${theme.accentText} hover:opacity-80 transition-opacity flex items-center gap-1 font-semibold cursor-pointer`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" /> Need login or password?
                    </button>
                  </div>

                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.99 }}
                    type="submit"
                    disabled={loading}
                    className={`w-full mt-2 ${theme.primaryBtn} font-bold py-3 rounded-xl shadow-lg ${theme.primaryShadow} transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer`}
                  >
                    {loading ? (
                      <span className="animate-pulse">Authenticating...</span>
                    ) : (
                      <>
                        Sign In to {theme.label} <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </motion.button>
                </form>
              </motion.div>

              <div className="text-center mt-6 text-xs text-slate-500 font-medium">
                Enforced Server-Side RBAC &bull; Role-Adaptive Workspace
              </div>
            </>
          )}
        </div>
      </div>

      {/* Credential Guidance Modal */}
      <AnimatePresence>
        {showHelpModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-6 shadow-2xl text-slate-900"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${theme.accentBgSoft}`}>
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Need Login or Password?</h3>
                    <p className="text-xs text-slate-500">Official access guidance for your account role</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="text-slate-400 hover:text-slate-900 p-1 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="py-4 space-y-3 text-xs text-slate-600 leading-relaxed">
                <p><strong className="text-slate-900">Students & Parents:</strong> Use the email/admission number or mobile number and password provided by your institute admin.</p>
                <p><strong className="text-slate-900">Staff / Faculty:</strong> Use your registered faculty email and password from Staff Management.</p>
                <p><strong className="text-slate-900">Academic Admin / Super Admin:</strong> Use your platform administrator credentials.</p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setShowHelpModal(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold ${theme.primaryBtn} cursor-pointer`}
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
