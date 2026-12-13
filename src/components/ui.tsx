import { CheckCircle2, AlertTriangle, XCircle, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ReqStatus } from '@/engine/types';

export function StatusBadge({ status, size = 'md' }: { status: ReqStatus; size?: 'sm' | 'md' }) {
  const config = {
    confirmed: { icon: CheckCircle2, label: 'Confirmed', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    unclear: { icon: AlertTriangle, label: 'Unclear', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
    missing: { icon: XCircle, label: 'Missing', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },
  }[status];
  const Icon = config.icon;
  const sizing = size === 'sm' ? 'px-2 py-0.5 text-[11px] gap-1' : 'px-2.5 py-1 text-xs gap-1.5';
  return (
    <span className={`inline-flex items-center rounded-full font-medium ring-1 ${sizing} ${config.cls}`}>
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      {config.label}
    </span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <div className="relative h-10 w-10">
        <div className="absolute inset-0 rounded-full border-4 border-slate-200" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-navy-600" />
      </div>
      {label && <p className="text-sm text-slate-500">{label}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 px-6 text-center">
      <div className="rounded-full bg-slate-100 p-4">
        <Icon className="h-8 w-8 text-slate-400" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="max-w-md text-sm text-slate-500">{description}</p>
      {action}
    </div>
  );
}
