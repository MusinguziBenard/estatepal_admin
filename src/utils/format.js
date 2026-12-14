import { format, formatDistanceToNow, parseISO } from 'date-fns';

export function formatUGX(amount) {
  if (amount == null || amount === '') return '—';
  const n = Number(amount);
  if (Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatDate(value) {
  if (!value) return '—';
  try {
    const d = typeof value === 'string' ? parseISO(value) : new Date(value);
    return format(d, 'dd MMM yyyy, HH:mm');
  } catch {
    return String(value);
  }
}

export function formatRelative(value) {
  if (!value) return '—';
  try {
    const d = typeof value === 'string' ? parseISO(value) : new Date(value);
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return String(value);
  }
}

export function statusColor(status) {
  const map = {
    DRAFT: 'bg-slate-100 text-slate-700',
    AWAITING_PAYMENT: 'bg-amber-100 text-amber-800',
    PROOF_SUBMITTED: 'bg-blue-100 text-blue-800',
    UNDER_REVIEW: 'bg-indigo-100 text-indigo-800',
    PUBLISHED: 'bg-emerald-100 text-emerald-800',
    EXPIRED: 'bg-slate-100 text-slate-500',
    SOLD: 'bg-purple-100 text-purple-800',
    LEASED: 'bg-purple-100 text-purple-800',
    REJECTED: 'bg-red-100 text-red-800',
    IN_DEAL: 'bg-cyan-100 text-cyan-800',
    PENDING_REAPPROVAL: 'bg-orange-100 text-orange-800',
    UNAVAILABLE: 'bg-slate-200 text-slate-600',
    FAILED: 'bg-red-100 text-red-800',
    PENDING: 'bg-amber-100 text-amber-800',
    VERIFIED: 'bg-emerald-100 text-emerald-800',
    UNLOCKED: 'bg-emerald-100 text-emerald-800',
    NONE: 'bg-slate-100 text-slate-600',
  };
  return map[status] || 'bg-slate-100 text-slate-700';
}

export function formatStatus(s) {
  if (!s) return '—';
  return s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
