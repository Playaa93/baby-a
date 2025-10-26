'use client';

import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Alert as AlertType, AlertSeverity } from '@/lib/analytics/alerts';

interface AlertBannerProps {
  alerts: AlertType[];
  onDismiss?: (alertId: string) => void;
  className?: string;
}

const severityConfig = {
  critical: {
    icon: AlertCircle,
    variant: 'destructive' as const,
    badgeVariant: 'destructive' as const,
    bgColor: 'bg-red-50 dark:bg-red-950/20',
    borderColor: 'border-red-200 dark:border-red-800',
  },
  warning: {
    icon: AlertTriangle,
    variant: 'default' as const,
    badgeVariant: 'outline' as const,
    bgColor: 'bg-yellow-50 dark:bg-yellow-950/20',
    borderColor: 'border-yellow-200 dark:border-yellow-800',
  },
  info: {
    icon: Info,
    variant: 'default' as const,
    badgeVariant: 'secondary' as const,
    bgColor: 'bg-blue-50 dark:bg-blue-950/20',
    borderColor: 'border-blue-200 dark:border-blue-800',
  },
};

function SingleAlert({
  alert,
  onDismiss,
}: {
  alert: AlertType;
  onDismiss?: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const config = severityConfig[alert.severity];
  const Icon = config.icon;

  return (
    <Alert
      variant={config.variant}
      className={cn(
        config.bgColor,
        config.borderColor,
        'border-2 relative',
        alert.actionRequired && 'pr-20'
      )}
    >
      <Icon className="h-4 w-4" />
      <div className="flex items-start justify-between flex-1">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <AlertTitle className="mb-0">{alert.title}</AlertTitle>
            <Badge variant={config.badgeVariant} className="text-xs">
              {alert.category}
            </Badge>
          </div>
          <AlertDescription>
            <p className="mb-2">{alert.message}</p>
            {alert.actionRequired && (
              <div>
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="h-3 w-3 mr-1" />
                      Hide action
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3 w-3 mr-1" />
                      Show action
                    </>
                  )}
                </Button>
                {expanded && (
                  <div className="mt-2 p-3 rounded-md bg-background/50 border text-sm">
                    <p className="font-semibold mb-1">Action Required:</p>
                    <p>{alert.actionRequired}</p>
                  </div>
                )}
              </div>
            )}
          </AlertDescription>
        </div>
        {onDismiss && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute top-2 right-2 h-6 w-6 p-0"
            onClick={() => onDismiss(alert.id)}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Dismiss</span>
          </Button>
        )}
      </div>
    </Alert>
  );
}

export function AlertBanner({ alerts, onDismiss, className }: AlertBannerProps) {
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());

  const visibleAlerts = alerts.filter(alert => !dismissedAlerts.has(alert.id));

  const handleDismiss = (alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]));
    onDismiss?.(alertId);
  };

  if (visibleAlerts.length === 0) {
    return null;
  }

  // Separate alerts by severity
  const criticalAlerts = visibleAlerts.filter(a => a.severity === 'critical');
  const warningAlerts = visibleAlerts.filter(a => a.severity === 'warning');
  const infoAlerts = visibleAlerts.filter(a => a.severity === 'info');

  return (
    <div className={cn('space-y-4', className)}>
      {criticalAlerts.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
            <h3 className="text-sm font-semibold">Critical Alerts</h3>
            <Badge variant="destructive">{criticalAlerts.length}</Badge>
          </div>
          {criticalAlerts.map(alert => (
            <SingleAlert key={alert.id} alert={alert} onDismiss={handleDismiss} />
          ))}
        </div>
      )}

      {warningAlerts.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
            <h3 className="text-sm font-semibold">Warnings</h3>
            <Badge variant="outline">{warningAlerts.length}</Badge>
          </div>
          {warningAlerts.map(alert => (
            <SingleAlert key={alert.id} alert={alert} onDismiss={handleDismiss} />
          ))}
        </div>
      )}

      {infoAlerts.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold">Information</h3>
            <Badge variant="secondary">{infoAlerts.length}</Badge>
          </div>
          {infoAlerts.map(alert => (
            <SingleAlert key={alert.id} alert={alert} onDismiss={handleDismiss} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AlertSummary({ alerts }: { alerts: AlertType[] }) {
  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const warningCount = alerts.filter(a => a.severity === 'warning').length;
  const infoCount = alerts.filter(a => a.severity === 'info').length;

  if (alerts.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Info className="h-4 w-4 text-green-600 dark:text-green-400" />
        <span>No alerts - Everything looks good!</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 text-sm">
      {criticalCount > 0 && (
        <div className="flex items-center gap-1">
          <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <span className="font-semibold">{criticalCount}</span>
          <span className="text-muted-foreground">critical</span>
        </div>
      )}
      {warningCount > 0 && (
        <div className="flex items-center gap-1">
          <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
          <span className="font-semibold">{warningCount}</span>
          <span className="text-muted-foreground">warnings</span>
        </div>
      )}
      {infoCount > 0 && (
        <div className="flex items-center gap-1">
          <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="font-semibold">{infoCount}</span>
          <span className="text-muted-foreground">info</span>
        </div>
      )}
    </div>
  );
}
