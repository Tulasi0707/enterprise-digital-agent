import React from 'react';
import {
  AppWindow,
  Briefcase,
  Cloud,
  Database,
  Globe,
  Server,
  Webhook,
} from 'lucide-react';

export const ComponentTypeIcon = ({ type, className = 'w-4 h-4' }) => {
  switch (type) {
    case 'application':
      return <AppWindow className={className} />;
    case 'api':
      return <Webhook className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'cloud_resource':
      return <Cloud className={className} />;
    case 'infrastructure':
      return <Server className={className} />;
    case 'vendor_service':
      return <Globe className={className} />;
    case 'business_function':
    default:
      return <Briefcase className={className} />;
  }
};

export function getComponentTypeAccent(type) {
  switch (type) {
    case 'application':
      return { bg: 'bg-sky-500/15', text: 'text-sky-400', border: 'border-sky-500/35' };
    case 'api':
      return { bg: 'bg-indigo-500/15', text: 'text-indigo-400', border: 'border-indigo-500/35' };
    case 'database':
      return { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/35' };
    case 'cloud_resource':
      return { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/35' };
    case 'infrastructure':
      return { bg: 'bg-violet-500/15', text: 'text-violet-400', border: 'border-violet-500/35' };
    case 'vendor_service':
      return { bg: 'bg-rose-500/15', text: 'text-rose-400', border: 'border-rose-500/35' };
    case 'business_function':
    default:
      return { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/35' };
  }
}
