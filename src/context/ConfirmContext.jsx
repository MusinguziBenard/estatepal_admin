import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle, CheckCircle2, Info } from 'lucide-react';
import { Button } from '../components/ui';

/**
 * Designed replacement for window.confirm / alert.
 *   const { confirm, notice } = useConfirm();
 *   const ok = await confirm({ title, message, confirmLabel, destructive });
 *   await notice({ title, message });
 */

const ConfirmCtx = createContext(null);

export function useConfirm() {
  const ctx = useContext(ConfirmCtx);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
}

export function ConfirmProvider({ children }) {
  const [opts, setOpts] = useState(null);
  const resolver = useRef(null);

  const open = useCallback((o) => {
    return new Promise((resolve) => {
      if (resolver.current) resolver.current(false);
      resolver.current = resolve;
      setOpts(o);
    });
  }, []);

  const close = (value) => {
    const r = resolver.current;
    resolver.current = null;
    setOpts(null);
    r?.(value);
  };

  const api = {
    confirm: (o) => open({ ...o, single: false }),
    notice: async (o) => {
      await open({ ...o, single: true, confirmLabel: o.confirmLabel || 'OK' });
    },
  };

  const destructive = !!opts?.destructive;
  const tone = destructive
    ? { ring: 'border-red-200', iconBg: 'bg-red-50', iconColor: 'text-red-600', btn: 'danger' }
    : { ring: 'border-emerald-200', iconBg: 'bg-emerald-50', iconColor: 'text-emerald-700', btn: 'primary' };

  const Icon = destructive
    ? AlertTriangle
    : opts?.single
      ? CheckCircle2
      : HelpCircle;

  return (
    <ConfirmCtx.Provider value={api}>
      {children}
      {opts && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => close(false)}
          />
          <div
            className={`relative bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl border ${tone.ring} overflow-hidden`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
          >
            <div className="p-6 space-y-4">
              <div className="flex flex-col items-center text-center gap-3">
                <div
                  className={`w-14 h-14 rounded-full ${tone.iconBg} flex items-center justify-center`}
                >
                  <Icon className={`w-7 h-7 ${tone.iconColor}`} />
                </div>
                <h2 id="confirm-title" className="text-lg font-semibold text-slate-900">
                  {opts.title}
                </h2>
                {opts.message && (
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {opts.message}
                  </p>
                )}
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end pt-1">
                {!opts.single && (
                  <Button variant="secondary" onClick={() => close(false)} className="w-full sm:w-auto">
                    {opts.cancelLabel || 'Cancel'}
                  </Button>
                )}
                <Button
                  variant={tone.btn}
                  onClick={() => close(true)}
                  className="w-full sm:w-auto"
                >
                  {opts.confirmLabel || (opts.single ? 'OK' : 'Confirm')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}
