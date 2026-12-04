import React from 'react';
import {
  getDecisionClasses,
  getHealthBadgeClasses,
  getImpactBadgeClasses,
  getPriorityClasses,
  getWorkflowStatusClasses,
} from '../../utils/formatters.js';

export const ImpactBadge = ({ level, size = 'sm' }) => (
  <span
    className={`inline-flex items-center font-semibold uppercase tracking-wider rounded-md ${
      size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
    } ${getImpactBadgeClasses(level)}`}
  >
    {level}
  </span>
);

export const HealthBadge = ({ status }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider rounded-md ${getHealthBadgeClasses(
      status,
    )}`}
  >
    <span className="w-1.5 h-1.5 rounded-full bg-current" />
    {String(status).replace(/_/g, ' ')}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-bold rounded-md ${getPriorityClasses(
      priority,
    )}`}
  >
    {priority}
  </span>
);

export const WorkflowStatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-md ${getWorkflowStatusClasses(
      status,
    )}`}
  >
    {String(status).replace(/_/g, ' ')}
  </span>
);

export const DecisionBadge = ({ decision }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-md ${getDecisionClasses(
      decision,
    )}`}
  >
    {String(decision).replace(/_/g, ' ')}
  </span>
);
