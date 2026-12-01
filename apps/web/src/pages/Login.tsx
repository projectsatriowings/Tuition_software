import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../services/api';
import { ROLE_THEMES } from '../utils/roleTheme';
import { LoginMotionScene } from '../components/LoginMotionScene';
import {
  Building2,
  User,
  Lock,
  ArrowRight,
  AlertCircle,
  ChevronRight,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [pendingAuth, setPendingAuth] = useState<{
    token: string;
    user: any;
    memberships: Array<{ id: string; role: string; institute: { id: string; name: string; code: string } }>;
  } | null>(null);

  const theme = ROLE_THEMES.ACADEMIC_ADMIN;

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

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-slate-950">
      {/* Left Animated Showcase Panel */}
      <div
        className={`hidden lg:flex lg:w-[47%] xl:w-[48%] relative overflow-hidden bg-gradient-to-br ${theme.darkBgGradient} p-12 xl:p-16 flex-col justify-between border-r border-white/10`}
      >
        <motion.div
          animate={{ x: [0, 30, -15, 0], y: [0, -25, 15, 0], scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute -top-24 -left-24 w-96 h-96 rounded-full ${theme.orbPrimary} blur-3xl pointer-events-none`}
        />
        <motion.div
          animate={{ x: [0, -25, 20, 0], y: [0, 20, -20, 0], scale: [1, 0.94, 1.06, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full ${theme.orbSecondary} blur-3xl pointer-events-none`}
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
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full flex flex-col items-center"
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-white/95 mb-4 backdrop-blur-md shadow-sm">
              <Sparkles className="w-3.5 h-3.5" /> Unified AI Learning &amp; Institute Platform
            </span>

            <h1 className="text-4xl xl:text-[42px] font-black tracking-tight text-white leading-tight">
              Welcome Back!
            </h1>
            <p className="text-sm text-white/80 mt-2.5 max-w-sm leading-relaxed mb-6">
              Sign in with your personal credentials to access your role-customized workspace.
            </p>

            <LoginMotionScene role="ACADEMIC_ADMIN" />
          </motion.div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-white/60 pt-8 border-t border-white/10">
          <span>TuitionOS Platform &bull; v2.0</span>
          <span className="font-mono text-[11px]">TLS 1.3 &bull; Encrypted</span>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div
        className={`flex-1 bg-slate-50 bg-gradient-to-br ${theme.pageBg} text-slate-900 flex flex-col justify-center items-center px-4 py-10 sm:px-8 lg:px-12`}
      >
        <div className="w-full max-w-[440px]">
          {/* Mobile Brand Header */}
          <div className="text-center mb-6 lg:hidden">
            <div className={`w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr ${theme.darkBgGradient} flex items-center justify-center font-black text-2xl text-white shadow-xl mb-3`}>
              T
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">TuitionOS</h1>
            <p className="text-xs text-slate-600 mt-1">Sign in to your workspace</p>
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
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-3xl p-7 sm:p-8 shadow-2xl shadow-slate-900/10"
              >
                <div className="mb-6 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${theme.accentBgSoft}`}>
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">Sign In to TuitionOS</h2>
                    <p className="text-xs text-slate-500">Enter your email, mobile number, or admission ID</p>
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{error}</span>
                  </motion.div>
                )}

                <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Email, Mobile Number, or Admission No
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
                        placeholder="e.g., user@institute.com or A210003"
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

                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.99 }}
                    type="submit"
                    disabled={loading}
                    className={`w-full mt-3 ${theme.primaryBtn} font-bold py-3 rounded-xl shadow-lg ${theme.primaryShadow} transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer`}
                  >
                    {loading ? (
                      <span className="animate-pulse">Authenticating...</span>
                    ) : (
                      <>
                        Sign In <ArrowRight className="w-4 h-4" />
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
    </div>
  );
};
