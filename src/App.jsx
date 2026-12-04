import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/AuthContext.jsx';
import { EnterpriseProvider } from './hooks/useEnterpriseContext.jsx';
import { ProtectedRoute } from './components/auth/ProtectedRoute.jsx';
import { RoleBasedRoute } from './components/auth/RoleBasedRoute.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { getRoleHomePath, ROLES } from './services/authService.js';

import { Login } from './pages/auth/Login.jsx';
import { Signup } from './pages/auth/Signup.jsx';

import { AdminDashboard } from './pages/admin/AdminDashboard.jsx';
import { AdminUserManagement } from './pages/admin/AdminUserManagement.jsx';
import { AdminSystemManagement } from './pages/admin/AdminSystemManagement.jsx';
import { AdminActivityLogs } from './pages/admin/AdminActivityLogs.jsx';

import { Overview } from './pages/Overview.jsx';
import { ScenarioDashboard } from './pages/ScenarioDashboard.jsx';
import { DependencyGraph } from './pages/DependencyGraph.jsx';
import { SimulationWalkthrough } from './pages/SimulationWalkthrough.jsx';
import { ComponentExplorer } from './pages/ComponentExplorer.jsx';
import { ImpactAssessment } from './pages/ImpactAssessment.jsx';
import { RecoveryPlanning } from './pages/RecoveryPlanning.jsx';
import { ResilienceInsights } from './pages/ResilienceInsights.jsx';
import { WhatIfComparison } from './pages/WhatIfComparison.jsx';
import { AuditTrail } from './pages/AuditTrail.jsx';

import { ViewerDashboard } from './pages/viewer/ViewerDashboard.jsx';
import { ViewerReports } from './pages/viewer/ViewerReports.jsx';

const RoleRootRedirect = () => {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

export const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <EnterpriseProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/" element={<RoleRootRedirect />} />

            {/* Admin Protected Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <RoleBasedRoute allowedRoles={[ROLES.ADMIN]}>
                    <AppShell />
                  </RoleBasedRoute>
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<AdminUserManagement />} />
              <Route path="systems" element={<AdminSystemManagement />} />
              <Route path="overview" element={<Overview readOnly />} />
              <Route path="activity" element={<AdminActivityLogs />} />
            </Route>

            {/* Operator Protected Routes */}
            <Route
              path="/operator"
              element={
                <ProtectedRoute>
                  <RoleBasedRoute allowedRoles={[ROLES.OPERATOR]}>
                    <AppShell />
                  </RoleBasedRoute>
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/operator/dashboard" replace />} />
              <Route path="dashboard" element={<Overview />} />
              <Route path="scenarios" element={<ScenarioDashboard />} />
              <Route path="dependency-graph" element={<DependencyGraph />} />
              <Route path="simulation" element={<SimulationWalkthrough />} />
              <Route path="components" element={<ComponentExplorer />} />
              <Route path="impact-assessment" element={<ImpactAssessment />} />
              <Route path="recovery-planning" element={<RecoveryPlanning />} />
              <Route path="resilience" element={<ResilienceInsights />} />
              <Route path="what-if" element={<WhatIfComparison />} />
              <Route path="audit-trail" element={<AuditTrail />} />
            </Route>

            {/* Viewer / Manager Protected Read-Only Routes */}
            <Route
              path="/viewer"
              element={
                <ProtectedRoute>
                  <RoleBasedRoute allowedRoles={[ROLES.VIEWER_MANAGER]}>
                    <AppShell />
                  </RoleBasedRoute>
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/viewer/dashboard" replace />} />
              <Route path="dashboard" element={<ViewerDashboard />} />
              <Route path="overview" element={<Overview readOnly />} />
              <Route path="dependency-graph" element={<DependencyGraph readOnly />} />
              <Route path="reports" element={<ViewerReports />} />
              <Route path="resilience-insights" element={<ResilienceInsights />} />
              <Route path="recovery-reports" element={<RecoveryPlanning readOnly />} />
              <Route path="audit-trail" element={<AuditTrail readOnly />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<RoleRootRedirect />} />
          </Routes>
        </EnterpriseProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
