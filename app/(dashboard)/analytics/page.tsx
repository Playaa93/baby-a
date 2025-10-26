'use client';

export const dynamic = 'force-dynamic';

import { useState, useMemo } from 'react';
import { format, subDays } from 'date-fns';
import {
  Baby,
  Milk,
  Moon,
  Activity,
  TrendingUp,
  Calendar,
  Download,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { StatisticsGrid } from '@/components/analytics-card';
import { AlertBanner, AlertSummary } from '@/components/alert-banner';
import { FeedingChart } from '@/components/charts/feeding-chart';
import { SleepChart } from '@/components/charts/sleep-chart';
import { DiaperChart } from '@/components/charts/diaper-chart';
import { GrowthChart } from '@/components/charts/growth-chart';
import {
  DataProcessor,
  DateRange,
  FeedingData,
  SleepData,
  DiaperData,
  GrowthData,
} from '@/lib/analytics/data-processor';
import { AlertDetector } from '@/lib/analytics/alerts';

// SAMPLE DATA for demonstration
const SAMPLE_FEEDING_DATA: FeedingData[] = [
  { type: 'bottle', amount: 120, timestamp: new Date(), duration: 15 },
  { type: 'bottle', amount: 100, timestamp: subDays(new Date(), 0.25), duration: 12 },
  { type: 'breast', duration: 20, timestamp: subDays(new Date(), 0.5), },
  { type: 'bottle', amount: 110, timestamp: subDays(new Date(), 1), duration: 14 },
  { type: 'bottle', amount: 120, timestamp: subDays(new Date(), 1.3), duration: 15 },
  { type: 'breast', duration: 25, timestamp: subDays(new Date(), 1.6), },
  { type: 'bottle', amount: 100, timestamp: subDays(new Date(), 2), duration: 12 },
  { type: 'bottle', amount: 115, timestamp: subDays(new Date(), 2.4), duration: 13 },
];

const SAMPLE_SLEEP_DATA: SleepData[] = [
  { startTime: subDays(new Date(), 0.5), duration: 120, quality: 'good', type: 'nap' },
  { startTime: subDays(new Date(), 1), duration: 480, quality: 'good', type: 'night' },
  { startTime: subDays(new Date(), 1.3), duration: 90, quality: 'fair', type: 'nap' },
  { startTime: subDays(new Date(), 2), duration: 450, quality: 'fair', type: 'night' },
  { startTime: subDays(new Date(), 2.4), duration: 110, quality: 'good', type: 'nap' },
];

const SAMPLE_DIAPER_DATA: DiaperData[] = [
  { type: 'wet', timestamp: new Date() },
  { type: 'dirty', timestamp: subDays(new Date(), 0.2) },
  { type: 'mixed', timestamp: subDays(new Date(), 0.5) },
  { type: 'wet', timestamp: subDays(new Date(), 1) },
  { type: 'wet', timestamp: subDays(new Date(), 1.3) },
  { type: 'dirty', timestamp: subDays(new Date(), 1.6) },
  { type: 'wet', timestamp: subDays(new Date(), 2) },
  { type: 'mixed', timestamp: subDays(new Date(), 2.4) },
];

const SAMPLE_GROWTH_DATA: GrowthData[] = [
  { weight: 3.5, height: 50, timestamp: subDays(new Date(), 60) },
  { weight: 4.2, height: 53, timestamp: subDays(new Date(), 45) },
  { weight: 5.0, height: 56, timestamp: subDays(new Date(), 30) },
  { weight: 5.6, height: 58, timestamp: subDays(new Date(), 15) },
  { weight: 6.2, height: 60, timestamp: new Date() },
];

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>('week');

  // Filter data by date range
  const filteredFeeding = useMemo(
    () => DataProcessor.filterByDateRange(SAMPLE_FEEDING_DATA, dateRange),
    [dateRange]
  );
  const filteredSleep = useMemo(
    () => DataProcessor.filterByDateRange(
      SAMPLE_SLEEP_DATA.map(s => ({ ...s, timestamp: new Date(s.startTime) })),
      dateRange
    ),
    [dateRange]
  );
  const filteredDiapers = useMemo(
    () => DataProcessor.filterByDateRange(SAMPLE_DIAPER_DATA, dateRange),
    [dateRange]
  );

  // Calculate statistics
  const statistics = useMemo(
    () =>
      DataProcessor.calculateStatistics(
        filteredFeeding,
        filteredSleep,
        filteredDiapers,
        SAMPLE_GROWTH_DATA,
        dateRange
      ),
    [filteredFeeding, filteredSleep, filteredDiapers, dateRange]
  );

  // Detect alerts
  const alerts = useMemo(
    () =>
      AlertDetector.detectAlerts(
        SAMPLE_FEEDING_DATA,
        SAMPLE_SLEEP_DATA,
        SAMPLE_DIAPER_DATA
      ),
    []
  );

  // Prepare statistics cards
  const statsCards = [
    {
      title: 'Total Feedings',
      value: statistics.totalFeedings,
      subtitle: `${statistics.avgFeedingsPerDay.toFixed(1)} per day`,
      trend: statistics.trend.feeding,
      icon: <Milk className="h-4 w-4" />,
      colorScheme: 'blue' as const,
    },
    {
      title: 'Average Sleep',
      value: `${statistics.avgSleepPerDay.toFixed(1)}h`,
      subtitle: `Longest: ${statistics.longestSleepStretch.toFixed(1)}h`,
      trend: statistics.trend.sleep,
      icon: <Moon className="h-4 w-4" />,
      colorScheme: 'purple' as const,
    },
    {
      title: 'Diaper Changes',
      value: statistics.totalDiapers,
      subtitle: `${statistics.avgDiapersPerDay.toFixed(1)} per day`,
      trend: statistics.trend.diapers,
      icon: <Baby className="h-4 w-4" />,
      colorScheme: 'green' as const,
    },
    {
      title: 'Current Weight',
      value: statistics.currentWeight ? `${statistics.currentWeight}kg` : 'N/A',
      subtitle: statistics.weightGainPerWeek
        ? `+${(statistics.weightGainPerWeek * 1000).toFixed(0)}g/week`
        : undefined,
      icon: <TrendingUp className="h-4 w-4" />,
      colorScheme: 'default' as const,
    },
  ];

  const handleExportPDF = () => {
    // TODO: Implement PDF export functionality
    alert('PDF export feature coming soon!');
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Comprehensive insights into Baby Amalia's patterns and growth
          </p>
        </div>
        <Button onClick={handleExportPDF} variant="outline">
          <Download className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
      </div>

      {/* Date Range Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Date Range
          </CardTitle>
          <CardDescription>Select time period for analytics</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="today">Today</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="all">All Time</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      {/* Alerts */}
      {alerts.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Alerts
              </CardTitle>
              <AlertSummary alerts={alerts} />
            </div>
          </CardHeader>
          <CardContent>
            <AlertBanner alerts={alerts} />
          </CardContent>
        </Card>
      )}

      {/* Statistics Cards */}
      <StatisticsGrid statistics={statsCards} />

      {/* Additional Stats */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Bottle Feedings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statistics.totalBottles}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Avg {statistics.avgBottleVolume.toFixed(0)}ml
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Breastfeeding
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statistics.totalBreastfeeding}</div>
            <p className="text-xs text-muted-foreground mt-1">Sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Wet Diapers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statistics.wetDiapers}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {statistics.wetDiapers >= 4 ? 'Good hydration' : 'Monitor closely'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Sleep
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statistics.totalSleepHours.toFixed(1)}h
            </div>
            <p className="text-xs text-muted-foreground mt-1">In selected period</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="feeding" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="feeding">Feeding</TabsTrigger>
          <TabsTrigger value="sleep">Sleep</TabsTrigger>
          <TabsTrigger value="diapers">Diapers</TabsTrigger>
          <TabsTrigger value="growth">Growth</TabsTrigger>
        </TabsList>

        <TabsContent value="feeding" className="mt-6">
          <FeedingChart data={filteredFeeding} />
        </TabsContent>

        <TabsContent value="sleep" className="mt-6">
          <SleepChart data={filteredSleep} />
        </TabsContent>

        <TabsContent value="diapers" className="mt-6">
          <DiaperChart data={filteredDiapers} />
        </TabsContent>

        <TabsContent value="growth" className="mt-6">
          <GrowthChart
            data={SAMPLE_GROWTH_DATA}
            birthdate={subDays(new Date(), 90)} // 3 months old
            gender="girl"
          />
        </TabsContent>
      </Tabs>

      {/* Patterns Detected */}
      <Card>
        <CardHeader>
          <CardTitle>Pattern Analysis</CardTitle>
          <CardDescription>Automatically detected patterns in the data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {DataProcessor.detectPatterns(
              SAMPLE_FEEDING_DATA,
              SAMPLE_SLEEP_DATA,
              SAMPLE_DIAPER_DATA
            ).map((pattern, index) => (
              <div
                key={index}
                className="flex items-center gap-2 p-3 rounded-lg bg-muted"
              >
                <Activity className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{pattern}</span>
              </div>
            ))}
            {DataProcessor.detectPatterns(
              SAMPLE_FEEDING_DATA,
              SAMPLE_SLEEP_DATA,
              SAMPLE_DIAPER_DATA
            ).length === 0 && (
              <p className="text-sm text-muted-foreground">No patterns detected</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
