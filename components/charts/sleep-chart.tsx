'use client';

import { useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataProcessor, SleepData } from '@/lib/analytics/data-processor';

interface SleepChartProps {
  data: SleepData[];
  className?: string;
}

const COLORS = {
  nap: '#f59e0b',
  night: '#6366f1',
  duration: '#8b5cf6',
  quality: '#10b981',
};

export function SleepChart({ data, className }: SleepChartProps) {
  const chartData = useMemo(() => {
    return DataProcessor.processSleepData(data);
  }, [data]);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Sleep Analytics</CardTitle>
        <CardDescription>Monitor sleep patterns and quality</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="duration" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="duration">Duration</TabsTrigger>
            <TabsTrigger value="type">Type</TabsTrigger>
            <TabsTrigger value="quality">Quality</TabsTrigger>
            <TabsTrigger value="consistency">Consistency</TabsTrigger>
          </TabsList>

          <TabsContent value="duration" className="mt-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.dailyDuration}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Hours', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar
                  dataKey="value"
                  fill={COLORS.duration}
                  name="Sleep Hours"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Total sleep hours per day
            </p>
          </TabsContent>

          <TabsContent value="type" className="mt-4">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData.typeDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}h`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.typeDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.category === 'nap' ? COLORS.nap : COLORS.night}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Distribution of nap vs night sleep
            </p>
          </TabsContent>

          <TabsContent value="quality" className="mt-4">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData.qualityTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  label={{ value: '% Good', angle: -90, position: 'insideLeft' }}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={COLORS.quality}
                  name="Quality Score"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Sleep quality trends (percentage of good sleep)
            </p>
          </TabsContent>

          <TabsContent value="consistency" className="mt-4">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData.consistency}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Hour', angle: -90, position: 'insideLeft' }}
                  domain={[18, 24]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={COLORS.night}
                  name="Bedtime"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Bedtime consistency (night sleep start time)
            </p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
