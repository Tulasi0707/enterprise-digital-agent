import React, { useMemo } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { computeTopologicalPositions } from '../../engine/graphBuilder.js';
import { ComponentTypeIcon, getComponentTypeAccent } from '../common/ComponentTypeIcon.jsx';
import { formatComponentType } from '../../utils/formatters.js';

const EnterpriseNodeCard = ({ data }) => {
  const { component, affected, isHighlighted, isDimmed, isTrigger, isSelected } = data;
  const accent = getComponentTypeAccent(component.component_type);

  const statusText = affected
    ? affected.simulatedStatus
    : component.health.baseline_status.toUpperCase();

  let ringClass = 'border-slate-700/80 bg-[#102943]';
  if (isTrigger) {
    ringClass = 'border-red-500 bg-[#2a121b] animate-pulse-critical ring-2 ring-red-500/60';
  } else if (affected) {
    if (affected.impactKind === 'direct') {
      ringClass = 'border-amber-500 bg-[#261f14] ring-2 ring-amber-500/40';
    } else {
      ringClass = 'border-yellow-500/80 bg-[#1d2418] ring-1 ring-yellow-500/30';
    }
  } else if (isSelected) {
    ringClass = 'border-[#2388E8] bg-[#133354] ring-2 ring-[#2388E8]/50';
  } else if (isHighlighted) {
    ringClass = 'border-sky-400 bg-[#133354]';
  }

  const critBadgeColor = {
    critical: 'bg-red-500/20 text-red-300 border-red-500/40',
    high: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    medium: 'bg-yellow-500/20 text-yellow-200 border-yellow-500/40',
    low: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  };

  const statusColor =
    statusText === 'DOWN' || statusText === 'FAILED'
      ? 'text-red-400'
      : statusText === 'DEGRADED' || statusText === 'LATENCY_ELEVATED'
        ? 'text-amber-400'
        : 'text-emerald-400';

  return (
    <div
      className={`w-[238px] rounded-xl border p-3 shadow-xl transition-all duration-200 ${ringClass} ${
        isDimmed ? 'opacity-25' : 'opacity-100'
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-[#38BDF8] !border-2 !border-[#071426]"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className={`p-1.5 rounded-lg border shrink-0 ${accent.bg} ${accent.text} ${accent.border}`}>
            <ComponentTypeIcon type={component.component_type} className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono text-slate-400 truncate">
              {component.component_id}
            </div>
            <div className="text-xs font-bold text-white truncate" title={component.component_name}>
              {component.component_name}
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 px-1.5 py-0.5 text-[9px] font-bold uppercase rounded border ${
            critBadgeColor[component.business_criticality] ?? critBadgeColor.medium
          }`}
        >
          {component.business_criticality}
        </span>
      </div>

      <div className="mt-2.5 pt-2 border-t border-slate-700/60 flex items-center justify-between text-[10px]">
        <span className="text-slate-400">{formatComponentType(component.component_type)}</span>
        <span className={`font-semibold flex items-center gap-1 ${statusColor}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          {statusText}
        </span>
      </div>

      {affected && (
        <div className="mt-1.5 flex items-center justify-between text-[10px] bg-black/30 rounded px-2 py-0.5">
          <span className="uppercase font-semibold text-slate-300">
            {affected.impactKind === 'trigger'
              ? 'ROOT TRIGGER'
              : affected.impactKind === 'direct'
                ? 'DIRECT IMPACT'
                : `INDIRECT (HOP ${affected.depth})`}
          </span>
          <span className="font-mono font-bold text-white">{affected.impactLevel}</span>
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-[#2388E8] !border-2 !border-[#071426]"
      />
    </div>
  );
};

const nodeTypes = {
  enterpriseNode: EnterpriseNodeCard,
};

const EDGE_LABELS = {
  runtime_call: 'Runtime call',
  data_flow: 'Data flow',
  infrastructure: 'Infrastructure',
  vendor_dependency: 'Vendor dependency',
};

export const EnterpriseGraphCanvas = ({
  components,
  dependencies,
  selectedNodeId,
  selectedEdgeIndex,
  searchQuery = '',
  typeFilter = 'all',
  criticalityFilter = 'all',
  affectedComponents = [],
  activePropagationStep,
  triggerComponentId,
  onSelectNode,
  onSelectEdge,
  heightClass = 'h-[620px]',
}) => {
  const positions = useMemo(() => computeTopologicalPositions(components), [components]);

  const visibleAffected = useMemo(() => {
    if (activePropagationStep === undefined) return affectedComponents;
    return affectedComponents.filter((a) => a.depth <= activePropagationStep);
  }, [affectedComponents, activePropagationStep]);

  const affectedMap = useMemo(
    () => new Map(visibleAffected.map((a) => [a.component.component_id, a])),
    [visibleAffected],
  );

  const matchingIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const set = new Set();
    for (const c of components) {
      const matchesQuery =
        !q ||
        c.component_id.toLowerCase().includes(q) ||
        c.component_name.toLowerCase().includes(q) ||
        c.owner_team.toLowerCase().includes(q);
      const matchesType = typeFilter === 'all' || c.component_type === typeFilter;
      const matchesCrit = criticalityFilter === 'all' || c.business_criticality === criticalityFilter;
      if (matchesQuery && matchesType && matchesCrit) {
        set.add(c.component_id);
      }
    }
    return set;
  }, [components, searchQuery, typeFilter, criticalityFilter]);

  const hasFilter = Boolean(searchQuery.trim()) || typeFilter !== 'all' || criticalityFilter !== 'all';

  const connectedToSelected = useMemo(() => {
    if (!selectedNodeId) return null;
    const set = new Set([selectedNodeId]);
    for (const d of dependencies) {
      if (d.from_component_id === selectedNodeId) set.add(d.to_component_id);
      if (d.to_component_id === selectedNodeId) set.add(d.from_component_id);
    }
    return set;
  }, [selectedNodeId, dependencies]);

  const nodes = useMemo(() => {
    return components.map((comp) => {
      const affected = affectedMap.get(comp.component_id);
      const isTrigger = triggerComponentId === comp.component_id || affected?.impactKind === 'trigger';
      const isMatch = matchingIds.has(comp.component_id);
      const isConnected = connectedToSelected ? connectedToSelected.has(comp.component_id) : true;
      const isDimmed = (hasFilter && !isMatch) || (Boolean(selectedNodeId) && !isConnected);

      return {
        id: comp.component_id,
        type: 'enterpriseNode',
        position: positions[comp.component_id] ?? { x: 100, y: 100 },
        data: {
          component: comp,
          affected,
          isHighlighted: hasFilter && isMatch,
          isDimmed,
          isTrigger,
          isSelected: selectedNodeId === comp.component_id,
        },
      };
    });
  }, [
    components,
    positions,
    affectedMap,
    triggerComponentId,
    matchingIds,
    hasFilter,
    connectedToSelected,
    selectedNodeId,
  ]);

  const edges = useMemo(() => {
    return dependencies.map((dep, idx) => {
      const fromAffected = affectedMap.get(dep.from_component_id);
      const toAffected = affectedMap.get(dep.to_component_id);
      const isPropagationEdge = Boolean(fromAffected && toAffected);
      const isHard = dep.strength === 'hard';
      const isEdgeSelected = selectedEdgeIndex === idx;

      let stroke = isHard ? '#38BDF8' : '#94A3B8';
      if (isPropagationEdge) {
        stroke = isHard ? '#EF4444' : '#F59E0B';
      } else if (isEdgeSelected) {
        stroke = '#2388E8';
      }

      const isDimmedBySelection =
        selectedNodeId &&
        dep.from_component_id !== selectedNodeId &&
        dep.to_component_id !== selectedNodeId;

      return {
        id: `edge-${idx}-${dep.from_component_id}-${dep.to_component_id}`,
        source: dep.from_component_id,
        target: dep.to_component_id,
        label: `${EDGE_LABELS[dep.dependency_type] ?? dep.dependency_type} (${dep.strength})`,
        animated: isPropagationEdge,
        style: {
          stroke,
          strokeWidth: isPropagationEdge || isEdgeSelected ? 2.5 : isHard ? 1.8 : 1.4,
          strokeDasharray: isHard ? undefined : '6 4',
          opacity: isDimmedBySelection ? 0.2 : 0.95,
        },
        labelStyle: {
          fill: isPropagationEdge ? '#FDE68A' : '#CBD5E1',
          fontSize: 10,
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: '#071426',
          fillOpacity: 0.85,
        },
        labelBgPadding: [4, 2],
        labelBgBorderRadius: 4,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
          width: 16,
          height: 16,
        },
      };
    });
  }, [dependencies, affectedMap, selectedEdgeIndex, selectedNodeId]);

  return (
    <div
      className={`w-full ${heightClass} rounded-xl border border-slate-700/70 bg-[#071426] overflow-hidden relative`}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        minZoom={0.35}
        maxZoom={1.7}
        onNodeClick={(_, node) => {
          const comp = components.find((c) => c.component_id === node.id);
          if (comp && onSelectNode) onSelectNode(comp);
        }}
        onEdgeClick={(_, edge) => {
          const idx = Number(edge.id.split('-')[1]);
          const dep = dependencies[idx];
          if (dep && onSelectEdge) onSelectEdge(dep, idx);
        }}
      >
        <Background color="#1e3a5f" gap={22} size={1} />
        <Controls />
        <MiniMap
          nodeColor={(n) => {
            const d = n.data;
            if (d?.isTrigger) return '#EF4444';
            if (d?.affected?.impactKind === 'direct') return '#F59E0B';
            if (d?.affected?.impactKind === 'indirect') return '#EAB308';
            return '#2388E8';
          }}
          maskColor="rgba(7, 20, 38, 0.72)"
        />
      </ReactFlow>

      <div className="absolute bottom-3 left-14 z-10 hidden sm:flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0B1D33]/90 border border-slate-700/70 text-[11px] text-slate-300 backdrop-blur">
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-[#38BDF8]" /> Hard dependency
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-slate-400" /> Soft dependency
        </span>
        {affectedComponents.length > 0 && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Trigger
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Direct
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" /> Indirect
            </span>
          </>
        )}
      </div>
    </div>
  );
};
