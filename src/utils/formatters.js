// Display formatting helpers and Tailwind badge color mappings.

export function formatScenarioType(type) {
  switch (type) {
    case 'application_outage':
      return 'Application Outage';
    case 'database_failure':
      return 'Database Failure';
    case 'cloud_region_disruption':
      return 'Cloud Region Disruption';
    case 'vendor_outage':
      return 'Vendor Outage';
    case 'deployment_failure':
      return 'Deployment Failure';
    default:
      return String(type || 'Unknown');
  }
}

export function formatComponentType(type) {
  switch (type) {
    case 'application':
      return 'Application';
    case 'api':
      return 'API';
    case 'database':
      return 'Database';
    case 'cloud_resource':
      return 'Cloud Resource';
    case 'infrastructure':
      return 'Infrastructure';
    case 'vendor_service':
      return 'Vendor Service';
    case 'business_function':
      return 'Business Function';
    default:
      return String(type || 'Unknown');
  }
}

export function formatFailureMode(mode) {
  return String(mode || '').replace(/_/g, ' ').toUpperCase();
}

export function formatRedundancy(r) {
  switch (r) {
    case 'active_active':
      return 'Active-Active';
    case 'active_passive':
      return 'Active-Passive';
    case 'none':
    default:
      return 'None (Single)';
  }
}

export function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function getImpactBadgeClasses(level) {
  const norm = String(level || '').toUpperCase();
  switch (norm) {
    case 'CRITICAL':
      return 'bg-red-500/15 text-red-400 border border-red-500/35';
    case 'HIGH':
      return 'bg-amber-500/15 text-amber-400 border border-amber-500/35';
    case 'MEDIUM':
      return 'bg-yellow-500/15 text-yellow-300 border border-yellow-500/35';
    case 'LOW':
      return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35';
    default:
      return 'bg-slate-500/15 text-slate-300 border border-slate-500/35';
  }
}

export function getHealthBadgeClasses(status) {
  const norm = String(status || '').toLowerCase();
  if (norm === 'healthy') {
    return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
  }
  if (norm === 'degraded' || norm === 'latency_elevated') {
    return 'bg-amber-500/15 text-amber-400 border border-amber-500/35';
  }
  if (norm === 'down' || norm === 'failed') {
    return 'bg-red-500/20 text-red-400 border border-red-500/40';
  }
  return 'bg-slate-500/15 text-slate-300 border border-slate-500/30';
}

export function getPriorityClasses(p) {
  switch (p) {
    case 'P1':
      return 'bg-red-500/15 text-red-300 border border-red-500/35';
    case 'P2':
      return 'bg-amber-500/15 text-amber-300 border border-amber-500/35';
    case 'P3':
    default:
      return 'bg-sky-500/15 text-sky-300 border border-sky-500/35';
  }
}

export function getWorkflowStatusClasses(status) {
  switch (status) {
    case 'SIMULATED':
      return 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
    case 'REVIEW_PENDING':
      return 'bg-amber-500/15 text-amber-300 border border-amber-500/35';
    case 'IN_PROGRESS':
      return 'bg-[#2388E8]/20 text-sky-300 border border-[#2388E8]/40';
    case 'NOT_STARTED':
    default:
      return 'bg-slate-700/40 text-slate-300 border border-slate-600/40';
  }
}

export function getDecisionClasses(decision) {
  switch (decision) {
    case 'ACCEPT':
      return 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35';
    case 'OVERRIDE':
      return 'bg-purple-500/15 text-purple-300 border border-purple-500/35';
    case 'NEEDS_FURTHER_REVIEW':
      return 'bg-amber-500/15 text-amber-300 border border-amber-500/35';
    case 'PENDING':
    default:
      return 'bg-slate-700/40 text-slate-400 border border-slate-600/40';
  }
}
