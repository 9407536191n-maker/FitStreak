import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { SmartAlert } from '../utils/analytics';

interface SmartAlertsProps {
  alerts: SmartAlert[];
  onQuickLog?: () => void;
}

export function SmartAlerts({ alerts, onQuickLog }: SmartAlertsProps) {
  if (alerts.length === 0) return null;

  return (
    <section aria-label="Smart activity alerts" className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {alerts.map((alert) => {
          const styleMap = {
            warning: {
              wrapper: 'bg-amber-50/70 border-amber-200 text-slate-900',
              iconWrap: 'text-amber-700',
              label: 'text-amber-800',
              Icon: AlertTriangle,
            },
            success: {
              wrapper: 'bg-emerald-50/70 border-emerald-200 text-slate-900',
              iconWrap: 'text-emerald-700',
              label: 'text-emerald-800',
              Icon: CheckCircle2,
            },
            info: {
              wrapper: 'bg-white border-slate-200 text-slate-900',
              iconWrap: 'text-slate-600',
              label: 'text-slate-600',
              Icon: Info,
            },
          }[alert.severity];

          const { Icon } = styleMap;

          return (
            <div
              key={alert.id}
              className={`rounded-xl border p-4 flex items-start gap-3 ${styleMap.wrapper}`}
            >
              <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${styleMap.iconWrap}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className={`text-xs font-semibold tracking-tight ${styleMap.label}`}>
                  {alert.title}
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900 leading-snug">
                  {alert.message}
                </p>
                {alert.detail && (
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{alert.detail}</p>
                )}
                {alert.severity === 'warning' && onQuickLog && (
                  <button
                    type="button"
                    onClick={onQuickLog}
                    className="mt-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
                  >
                    Log movement now
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
