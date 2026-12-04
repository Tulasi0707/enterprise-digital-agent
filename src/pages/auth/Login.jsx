import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/AuthContext.jsx';
import {
  getDemoCredentialsPreview,
  getRoleHomePath,
  ROLE_LABELS,
} from '../../services/authService.js';

export const Login = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, login, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotFeedback, setForgotFeedback] = useState(null);

  const demoAccounts = getDemoCredentialsPreview();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRoleHomePath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid enterprise email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    const res = login(trimmedEmail, password);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setSuccessMsg(`Authenticated as ${ROLE_LABELS[res.session.user.role]}. Redirecting...`);
    navigate(getRoleHomePath(res.session.user.role), { replace: true });
  };

  const handleQuickFill = (acct) => {
    setEmail(acct.email);
    setPassword(acct.password);
    setErrorMsg('');
    setSuccessMsg(`Demo credentials loaded for ${ROLE_LABELS[acct.role]}. Click Sign In to continue.`);
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    const res = resetPassword(forgotEmail);
    setForgotFeedback(res);
  };

  return (
    <div className="min-h-screen bg-[#071426] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle architectural background glow */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#2388E8]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-[#0B1D33] border border-slate-700/70 rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Left Brand & Demo Access Column */}
        <div className="lg:col-span-5 bg-gradient-to-b from-[#102943] to-[#0B1D33] p-7 border-b lg:border-b-0 lg:border-r border-slate-700/70 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#2388E8]/20 border border-[#2388E8]/40 flex items-center justify-center">
                <Activity className="w-5 h-5 text-[#38BDF8]" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-wider text-white uppercase">
                  Enterprise Digital Agent
                </div>
                <div className="text-xs text-[#38BDF8]">Predict. Simulate. Prevent Failures.</div>
              </div>
            </div>

            <p className="mt-5 text-xs text-slate-300 leading-relaxed">
              Role-based technology resilience control center for Wells Fargo Code&apos;IT&apos;On 2026 (UC06). Sign in to access role-tailored governance, failure simulation, or read-only executive monitoring.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#38BDF8]" /> Quick Demo Accounts
            </div>
            {demoAccounts.map((acct) => (
              <button
                key={acct.id}
                type="button"
                onClick={() => handleQuickFill(acct)}
                className="w-full text-left bg-[#071426]/80 hover:bg-[#163656] border border-slate-700/70 rounded-xl p-3 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{ROLE_LABELS[acct.role]}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#2388E8]/15 text-sky-300 border border-[#2388E8]/30">
                    Fill Credentials
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">{acct.email}</div>
              </button>
            ))}
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-400 bg-[#071426]/70 border border-slate-800 rounded-lg p-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Local demo authentication (browser storage). Designed for modular replacement by Spring Boot + JWT authorization.
            </span>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white">Sign In to Digital Twin</h2>
            <p className="text-xs text-slate-400 mt-1">
              Enter your credentials to verify your identity and load your role dashboard.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 flex items-center gap-2 bg-red-500/15 border border-red-500/40 text-red-300 text-xs rounded-lg px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs rounded-lg px-3.5 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@wellsfargo-demo.com"
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#2388E8]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotFeedback(null);
                    setShowForgotModal(true);
                  }}
                  className="text-xs text-[#38BDF8] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-[#071426] border border-slate-700 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#2388E8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-[#2388E8]/25"
            >
              Sign In
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Need a new demo account?</span>
            <Link to="/signup" className="text-[#38BDF8] font-semibold hover:underline">
              Create Demo Account →
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Forgot Password Demo Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B1D33] border border-slate-700 rounded-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <KeyRound className="w-4 h-4 text-[#38BDF8]" />
              Demo Password Recovery
            </div>
            <p className="text-xs text-slate-400">
              Enter your registered demo email to view local recovery instructions.
            </p>
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <input
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Enter demo email..."
                className="w-full bg-[#071426] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
              {forgotFeedback && (
                <div
                  className={`text-xs rounded-lg p-2.5 border ${
                    forgotFeedback.ok
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-red-500/15 border-red-500/35 text-red-300'
                  }`}
                >
                  {forgotFeedback.ok ? forgotFeedback.message : forgotFeedback.error}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#2388E8] text-xs font-semibold text-white"
                >
                  Recover Demo Access
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
