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
              wrapper: 'bg-amber-950/30 border-amber-500/35 text-zinc-100',
              iconWrap: 'text-amber-400',
              label: 'text-amber-300',
              Icon: AlertTriangle,
            },
            success: {
              wrapper: 'bg-emerald-950/30 border-emerald-500/35 text-zinc-100',
              iconWrap: 'text-emerald-400',
              label: 'text-emerald-300',
              Icon: CheckCircle2,
            },
            info: {
              wrapper: 'bg-zinc-950 border-zinc-800 text-zinc-100',
              iconWrap: 'text-zinc-400',
              label: 'text-zinc-400',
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
                <p className="mt-1 text-sm font-medium text-white leading-snug">
                  {alert.message}
                </p>
                {alert.detail && (
                  <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{alert.detail}</p>
                )}
                {alert.severity === 'warning' && onQuickLog && (
                  <button
                    type="button"
                    onClick={onQuickLog}
                    className="mt-2 text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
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
