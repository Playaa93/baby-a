'use client';

import { useMemo } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { DataProcessor, GrowthData } from '@/lib/analytics/data-processor';
import {
  calculateAgeInMonths,
  calculatePercentile,
  getPercentileCurves,
  assessGrowthStatus,
  Gender,
} from '@/lib/analytics/oms-growth-data';

interface GrowthChartProps {
  data: GrowthData[];
  birthdate: Date;
  gender: Gender;
  className?: string;
}

const COLORS = {
  weight: '#3b82f6',
  height: '#10b981',
  p5: '#e5e7eb',
  p25: '#d1d5db',
  p50: '#9ca3af',
  p75: '#d1d5db',
  p95: '#e5e7eb',
};

export function GrowthChart({ data, birthdate, gender, className }: GrowthChartProps) {
  const ageInMonths = useMemo(() => calculateAgeInMonths(birthdate), [birthdate]);

  const chartData = useMemo(() => {
    return DataProcessor.processGrowthData(data);
  }, [data]);

  const weightPercentiles = useMemo(() => {
    return getPercentileCurves(gender, 'weight', Math.ceil(ageInMonths) + 2);
  }, [gender, ageInMonths]);

  const heightPercentiles = useMemo(() => {
    return getPercentileCurves(gender, 'length', Math.ceil(ageInMonths) + 2);
  }, [gender, ageInMonths]);

  const currentStatus = useMemo(() => {
    const latest = data[data.length - 1];
    if (!latest) return null;
    return assessGrowthStatus(latest.weight, latest.height, gender, ageInMonths);
  }, [data, gender, ageInMonths]);

  const weightPercentile = useMemo(() => {
    const latest = data[data.length - 1];
    if (!latest) return null;
    return calculatePercentile(latest.weight, gender, ageInMonths, 'weight');
  }, [data, gender, ageInMonths]);

  const heightPercentile = useMemo(() => {
    const latest = data[data.length - 1];
    if (!latest) return null;
    return calculatePercentile(latest.height, gender, ageInMonths, 'length');
  }, [data, gender, ageInMonths]);

  // Combine baby data with percentile curves for weight
  const weightChartData = useMemo(() => {
    const combined = new Map();

    // Add percentile curves
    weightPercentiles.p5.forEach(p => combined.set(p.month, { month: p.month, p5: p.value }));
    weightPercentiles.p25.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p25: p.value });
    });
    weightPercentiles.p50.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p50: p.value });
    });
    weightPercentiles.p75.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p75: p.value });
    });
    weightPercentiles.p95.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p95: p.value });
    });

    // Add baby's actual data
    data.forEach(d => {
      const ageMonths = calculateAgeInMonths(birthdate);
      const existing = combined.get(ageMonths) || { month: ageMonths };
      combined.set(ageMonths, { ...existing, baby: d.weight });
    });

    return Array.from(combined.values()).sort((a, b) => a.month - b.month);
  }, [data, birthdate, weightPercentiles]);

  // Combine baby data with percentile curves for height
  const heightChartData = useMemo(() => {
    const combined = new Map();

    heightPercentiles.p5.forEach(p => combined.set(p.month, { month: p.month, p5: p.value }));
    heightPercentiles.p25.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p25: p.value });
    });
    heightPercentiles.p50.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p50: p.value });
    });
    heightPercentiles.p75.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p75: p.value });
    });
    heightPercentiles.p95.forEach(p => {
      const existing = combined.get(p.month) || { month: p.month };
      combined.set(p.month, { ...existing, p95: p.value });
    });

    data.forEach(d => {
      const ageMonths = calculateAgeInMonths(birthdate);
      const existing = combined.get(ageMonths) || { month: ageMonths };
      combined.set(ageMonths, { ...existing, baby: d.height });
    });

    return Array.from(combined.values()).sort((a, b) => a.month - b.month);
  }, [data, birthdate, heightPercentiles]);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Growth Analytics</CardTitle>
        <CardDescription>WHO growth standards with percentile curves</CardDescription>
      </CardHeader>
      <CardContent>
        {currentStatus && (
          <div className="mb-6 p-4 rounded-lg bg-muted">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">Growth Status</h3>
              {currentStatus.alert && (
                <Badge variant="destructive">Action Required</Badge>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div>
                <p className="text-sm text-muted-foreground">Weight Status</p>
                <p className="font-semibold">{currentStatus.weightStatus}</p>
                {weightPercentile && (
                  <p className="text-xs text-muted-foreground">{weightPercentile.category} percentile</p>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Height Status</p>
                <p className="font-semibold">{currentStatus.heightStatus}</p>
                {heightPercentile && (
                  <p className="text-xs text-muted-foreground">{heightPercentile.category} percentile</p>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Overall</p>
                <p className="font-semibold">{currentStatus.overall}</p>
              </div>
            </div>
          </div>
        )}

        <Tabs defaultValue="weight" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="weight">Weight</TabsTrigger>
            <TabsTrigger value="height">Height</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
          </TabsList>

          <TabsContent value="weight" className="mt-4">
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={weightChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Age (months)', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="p95" stackId="1" stroke="none" fill={COLORS.p95} name="95th" />
                <Area type="monotone" dataKey="p75" stackId="1" stroke="none" fill={COLORS.p75} name="75th" />
                <Area type="monotone" dataKey="p50" stackId="1" stroke="none" fill={COLORS.p50} name="50th" />
                <Area type="monotone" dataKey="p25" stackId="1" stroke="none" fill={COLORS.p25} name="25th" />
                <Area type="monotone" dataKey="p5" stackId="1" stroke="none" fill={COLORS.p5} name="5th" />
                <Line
                  type="monotone"
                  dataKey="baby"
                  stroke={COLORS.weight}
                  strokeWidth={3}
                  name="Baby"
                  dot={{ r: 5, fill: COLORS.weight }}
                  activeDot={{ r: 7 }}
                />
              </AreaChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Weight-for-age with WHO percentile curves
            </p>
          </TabsContent>

          <TabsContent value="height" className="mt-4">
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={heightChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Age (months)', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Length (cm)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="p95" stackId="1" stroke="none" fill={COLORS.p95} name="95th" />
                <Area type="monotone" dataKey="p75" stackId="1" stroke="none" fill={COLORS.p75} name="75th" />
                <Area type="monotone" dataKey="p50" stackId="1" stroke="none" fill={COLORS.p50} name="50th" />
                <Area type="monotone" dataKey="p25" stackId="1" stroke="none" fill={COLORS.p25} name="25th" />
                <Area type="monotone" dataKey="p5" stackId="1" stroke="none" fill={COLORS.p5} name="5th" />
                <Line
                  type="monotone"
                  dataKey="baby"
                  stroke={COLORS.height}
                  strokeWidth={3}
                  name="Baby"
                  dot={{ r: 5, fill: COLORS.height }}
                  activeDot={{ r: 7 }}
                />
              </AreaChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Length-for-age with WHO percentile curves
            </p>
          </TabsContent>

          <TabsContent value="trends" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-4">Weight Trend</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData.weightTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke={COLORS.weight}
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Height Trend</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData.heightTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke={COLORS.height}
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
