import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Sidebar } from './Sidebar.jsx';
import { TopBar } from './TopBar.jsx';
import { useEnterprise } from '../../hooks/useEnterpriseContext.jsx';

export const AppShell = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { loading, error } = useEnterprise();

  return (
    <div className="min-h-screen bg-[#071426] text-slate-100 flex">
      <div className="hidden lg:block">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50" onClick={() => setMobileOpen(false)}>
            <Sidebar collapsed={false} onToggle={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[70px]' : 'lg:pl-64'
        }`}
      >
        <TopBar onMobileToggle={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {loading ? (
            <div className="h-[70vh] flex flex-col items-center justify-center gap-3 text-slate-300">
              <Loader2 className="w-8 h-8 animate-spin text-[#2388E8]" />
              <p className="text-sm font-medium">
                Loading Enterprise Digital Twin datasets (20 cases)...
              </p>
            </div>
          ) : error ? (
            <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-6 text-red-300 flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 shrink-0 text-red-400" />
              <div>
                <h2 className="font-semibold text-base text-red-200">Dataset Load Error</h2>
                <p className="text-sm mt-1">{error}</p>
              </div>
            </div>
          ) : (
            children ?? <Outlet />
          )}
        </main>
      </div>
    </div>
  );
};
