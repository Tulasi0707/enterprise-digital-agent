import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { EnterpriseProvider } from './hooks/useEnterpriseContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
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

export const App = () => {
  return (
    <BrowserRouter>
      <EnterpriseProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/scenarios" element={<ScenarioDashboard />} />
            <Route path="/graph" element={<DependencyGraph />} />
            <Route path="/walkthrough" element={<SimulationWalkthrough />} />
            <Route path="/components" element={<ComponentExplorer />} />
            <Route path="/impact" element={<ImpactAssessment />} />
            <Route path="/recovery" element={<RecoveryPlanning />} />
            <Route path="/resilience" element={<ResilienceInsights />} />
            <Route path="/what-if" element={<WhatIfComparison />} />
            <Route path="/audit" element={<AuditTrail />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </EnterpriseProvider>
    </BrowserRouter>
  );
};

export default App;
