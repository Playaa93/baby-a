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
import { DataProcessor, FeedingData } from '@/lib/analytics/data-processor';

interface FeedingChartProps {
  data: FeedingData[];
  className?: string;
}

const COLORS = {
  bottle: '#3b82f6',
  breast: '#10b981',
  frequency: '#6366f1',
  volume: '#f59e0b',
};

export function FeedingChart({ data, className }: FeedingChartProps) {
  const chartData = useMemo(() => {
    return DataProcessor.processFeedingData(data);
  }, [data]);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Feeding Analytics</CardTitle>
        <CardDescription>Track feeding patterns and volumes</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="frequency" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="frequency">Frequency</TabsTrigger>
            <TabsTrigger value="type">Type</TabsTrigger>
            <TabsTrigger value="volume">Volume</TabsTrigger>
            <TabsTrigger value="time">Time</TabsTrigger>
          </TabsList>

          <TabsContent value="frequency" className="mt-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.dailyFrequency}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 12 }} />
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
                  fill={COLORS.frequency}
                  name="Feedings"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Daily feeding frequency over time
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
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.typeDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.category === 'bottle' ? COLORS.bottle : COLORS.breast}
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
              Distribution of bottle vs breastfeeding
            </p>
          </TabsContent>

          <TabsContent value="volume" className="mt-4">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData.volumeTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 12 }} label={{ value: 'ml', angle: -90, position: 'insideLeft' }} />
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
                  stroke={COLORS.volume}
                  name="Avg Volume"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Average bottle volume per day (ml)
            </p>
          </TabsContent>

          <TabsContent value="time" className="mt-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.timeDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Hour of Day', position: 'insideBottom', offset: -5 }}
                />
                <YAxis tick={{ fontSize: 12 }} />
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
                  fill={COLORS.breast}
                  name="Feedings"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Feeding frequency by time of day
            </p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
