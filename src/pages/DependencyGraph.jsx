import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Info, RotateCcw, Search } from 'lucide-react';
import { useEnterprise } from '../hooks/useEnterpriseContext.jsx';
import { EnterpriseGraphCanvas } from '../components/graph/EnterpriseGraphCanvas.jsx';
import { ComponentDetailPanel } from '../components/graph/ComponentDetailPanel.jsx';

export const DependencyGraph = ({ readOnly = false }) => {
  const navigate = useNavigate();
  const {
    scenarios,
    selectedScenarioId,
    selectScenario,
    activeBundle,
    activeSimulation,
    runScenarioSimulation,
  } = useEnterprise();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [criticalityFilter, setCriticalityFilter] = useState('all');
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);

  const components = activeBundle?.components ?? [];
  const dependencies = activeBundle?.dependencies ?? [];

  const handleSelectById = (id) => {
    const found = components.find((c) => c.component_id === id) ?? null;
    setSelectedComponent(found);
    setSelectedEdge(null);
  };

  const handleSimulateNode = async (componentId) => {
    if (readOnly) return;
    await runScenarioSimulation({
      scenarioId: selectedScenarioId,
      triggerComponentId: componentId,
    });
    navigate('/operator/simulation');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#102943] border border-slate-700/60 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            Enterprise Dependency Graph ({selectedScenarioId})
          </h2>
          <p className="text-xs text-slate-400">
            Exact directional topology (<code className="text-sky-400">from_component_id → to_component_id</code>). Click any node or edge to inspect dependencies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedScenarioId}
            onChange={(e) => {
              setSelectedComponent(null);
              setSelectedEdge(null);
              selectScenario(e.target.value);
            }}
            className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-[#2388E8]"
          >
            {scenarios.map((s) => (
              <option key={s.scenario_id} value={s.scenario_id}>
                {s.scenario_id} ({s.business_domain})
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search node..."
              className="bg-[#071426] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#2388E8] w-44"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#2388E8]"
            >
              <option value="all">All Types</option>
              <option value="application">Application</option>
              <option value="api">API</option>
              <option value="database">Database</option>
              <option value="cloud_resource">Cloud Resource</option>
              <option value="infrastructure">Infrastructure</option>
              <option value="vendor_service">Vendor Service</option>
              <option value="business_function">Business Function</option>
            </select>

            <select
              value={criticalityFilter}
              onChange={(e) => setCriticalityFilter(e.target.value)}
              className="bg-[#071426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#2388E8]"
            >
              <option value="all">All Criticality</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {(selectedComponent || selectedEdge || searchQuery || typeFilter !== 'all' || criticalityFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedComponent(null);
                setSelectedEdge(null);
                setSearchQuery('');
                setTypeFilter('all');
                setCriticalityFilter('all');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-600"
            >
              <RotateCcw className="w-3 h-3" /> Clear Selection
            </button>
          )}
        </div>
      </div>

      {selectedEdge && (
        <div className="bg-[#0B1D33] border border-[#2388E8]/50 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[#38BDF8]" />
            <span className="font-semibold text-white">Dependency Edge Selected:</span>
            <span className="font-mono text-sky-300">
              {selectedEdge.edge.from_component_id} → {selectedEdge.edge.to_component_id}
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-300">
            <span>
              Type: <strong className="text-white">{selectedEdge.edge.dependency_type}</strong>
            </span>
            <span>
              Strength:{' '}
              <strong
                className={selectedEdge.edge.strength === 'hard' ? 'text-red-400' : 'text-sky-400'}
              >
                {selectedEdge.edge.strength.toUpperCase()}
              </strong>
            </span>
            <span>
              SLO Sensitivity:{' '}
              <strong className="text-amber-300 uppercase">{selectedEdge.edge.slo_sensitivity}</strong>
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className={selectedComponent ? 'xl:col-span-8' : 'xl:col-span-12'}>
          <EnterpriseGraphCanvas
            components={components}
            dependencies={dependencies}
            selectedNodeId={selectedComponent?.component_id}
            selectedEdgeIndex={selectedEdge?.index}
            searchQuery={searchQuery}
            typeFilter={typeFilter}
            criticalityFilter={criticalityFilter}
            affectedComponents={
              activeSimulation && activeSimulation.scenarioId === selectedScenarioId
                ? activeSimulation.affectedComponents
                : []
            }
            triggerComponentId={
              activeSimulation && activeSimulation.scenarioId === selectedScenarioId
                ? activeSimulation.triggerComponentId
                : null
            }
            onSelectNode={(comp) => {
              setSelectedComponent(comp);
              setSelectedEdge(null);
            }}
            onSelectEdge={(edge, index) => {
              setSelectedEdge({ edge, index });
            }}
            heightClass="h-[660px]"
          />
        </div>

        {selectedComponent && (
          <div className="xl:col-span-4">
            <ComponentDetailPanel
              component={selectedComponent}
              dependencies={dependencies}
              allComponents={components}
              onClose={() => setSelectedComponent(null)}
              onSelectComponentId={handleSelectById}
              onSimulateComponent={readOnly ? undefined : handleSimulateNode}
            />
          </div>
        )}
      </div>
    </div>
  );
};
