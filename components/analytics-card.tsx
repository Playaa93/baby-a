'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowUpIcon, ArrowDownIcon, MinusIcon, TrendingUpIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TrendDirection = 'up' | 'stable' | 'down';

export interface AnalyticsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: TrendDirection;
  trendLabel?: string;
  icon?: React.ReactNode;
  colorScheme?: 'default' | 'green' | 'yellow' | 'red' | 'blue' | 'purple';
  className?: string;
}

const colorSchemes = {
  default: {
    bg: 'bg-background',
    border: 'border-border',
    text: 'text-foreground',
    icon: 'text-muted-foreground',
  },
  green: {
    bg: 'bg-green-50 dark:bg-green-950/20',
    border: 'border-green-200 dark:border-green-800',
    text: 'text-green-900 dark:text-green-100',
    icon: 'text-green-600 dark:text-green-400',
  },
  yellow: {
    bg: 'bg-yellow-50 dark:bg-yellow-950/20',
    border: 'border-yellow-200 dark:border-yellow-800',
    text: 'text-yellow-900 dark:text-yellow-100',
    icon: 'text-yellow-600 dark:text-yellow-400',
  },
  red: {
    bg: 'bg-red-50 dark:bg-red-950/20',
    border: 'border-red-200 dark:border-red-800',
    text: 'text-red-900 dark:text-red-100',
    icon: 'text-red-600 dark:text-red-400',
  },
  blue: {
    bg: 'bg-blue-50 dark:bg-blue-950/20',
    border: 'border-blue-200 dark:border-blue-800',
    text: 'text-blue-900 dark:text-blue-100',
    icon: 'text-blue-600 dark:text-blue-400',
  },
  purple: {
    bg: 'bg-purple-50 dark:bg-purple-950/20',
    border: 'border-purple-200 dark:border-purple-800',
    text: 'text-purple-900 dark:text-purple-100',
    icon: 'text-purple-600 dark:text-purple-400',
  },
};

const trendIcons = {
  up: ArrowUpIcon,
  stable: MinusIcon,
  down: ArrowDownIcon,
};

const trendColors = {
  up: 'text-green-600 dark:text-green-400',
  stable: 'text-gray-600 dark:text-gray-400',
  down: 'text-red-600 dark:text-red-400',
};

export function AnalyticsCard({
  title,
  value,
  subtitle,
  trend,
  trendLabel,
  icon,
  colorScheme = 'default',
  className,
}: AnalyticsCardProps) {
  const colors = colorSchemes[colorScheme];
  const TrendIcon = trend ? trendIcons[trend] : null;

  return (
    <Card className={cn(colors.bg, colors.border, 'border-2', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon && <div className={colors.icon}>{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline justify-between">
          <div className="flex-1">
            <div className={cn('text-2xl font-bold', colors.text)}>{value}</div>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>
          {trend && TrendIcon && (
            <div className="flex items-center gap-1 ml-2">
              <TrendIcon className={cn('h-4 w-4', trendColors[trend])} />
              {trendLabel && (
                <span className={cn('text-xs font-medium', trendColors[trend])}>
                  {trendLabel}
                </span>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export interface StatisticsGridProps {
  statistics: {
    title: string;
    value: string | number;
    subtitle?: string;
    trend?: TrendDirection;
    trendLabel?: string;
    icon?: React.ReactNode;
    colorScheme?: AnalyticsCardProps['colorScheme'];
  }[];
  className?: string;
}

export function StatisticsGrid({ statistics, className }: StatisticsGridProps) {
  return (
    <div className={cn('grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', className)}>
      {statistics.map((stat, index) => (
        <AnalyticsCard key={index} {...stat} />
      ))}
    </div>
  );
}
