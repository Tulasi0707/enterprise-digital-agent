import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/AuthContext.jsx';
import { getRoleHomePath, ROLE_LABELS } from '../../services/authService.js';

export const AccessDenied = ({ requiredRoles = [], attemptedPath = '' }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const homePath = user ? getRoleHomePath(user.role) : '/login';

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-[#0B1D33] border border-red-500/40 rounded-2xl p-7 text-center space-y-4 shadow-2xl">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/15 border border-red-500/35 text-red-400 flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-red-400">
            403 • Role Authorization Restricted
          </div>
          <h2 className="text-xl font-bold text-white mt-1">Access Denied</h2>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            Your current role (<strong className="text-white">{user ? ROLE_LABELS[user.role] : 'Guest'}</strong>) does not have permission to access{' '}
            <code className="text-amber-300">{attemptedPath || 'this route'}</code>.
          </p>
          {requiredRoles.length > 0 && (
            <p className="text-[11px] text-slate-400 mt-1.5">
              Required role(s): {requiredRoles.map((r) => ROLE_LABELS[r] ?? r).join(', ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(homePath, { replace: true })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2388E8] hover:bg-sky-500 text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to My Dashboard
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#102943] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" /> Switch Account
          </button>
        </div>
      </div>
    </div>
  );
};
