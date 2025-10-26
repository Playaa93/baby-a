'use client';

import { useMemo } from 'react';
import {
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
import { DataProcessor, DiaperData } from '@/lib/analytics/data-processor';

interface DiaperChartProps {
  data: DiaperData[];
  className?: string;
}

const COLORS = {
  wet: '#3b82f6',
  dirty: '#f59e0b',
  mixed: '#10b981',
  frequency: '#6366f1',
};

export function DiaperChart({ data, className }: DiaperChartProps) {
  const chartData = useMemo(() => {
    return DataProcessor.processDiaperData(data);
  }, [data]);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Diaper Analytics</CardTitle>
        <CardDescription>Track diaper changes and patterns</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="frequency" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="frequency">Frequency</TabsTrigger>
            <TabsTrigger value="type">Type</TabsTrigger>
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
                  name="Diapers"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground mt-2 text-center">
              Daily diaper changes over time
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
                  {chartData.typeDistribution.map((entry, index) => {
                    let color = COLORS.wet;
                    if (entry.category === 'dirty') color = COLORS.dirty;
                    if (entry.category === 'mixed') color = COLORS.mixed;
                    return <Cell key={`cell-${index}`} fill={color} />;
                  })}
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
              Distribution by diaper type
            </p>
          </TabsContent>
        </Tabs>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-muted-foreground">Wet Diapers</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {chartData.typeDistribution.find(d => d.category === 'wet')?.value || 0}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800">
            <p className="text-sm text-muted-foreground">Dirty Diapers</p>
            <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {chartData.typeDistribution.find(d => d.category === 'dirty')?.value || 0}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
            <p className="text-sm text-muted-foreground">Mixed Diapers</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {chartData.typeDistribution.find(d => d.category === 'mixed')?.value || 0}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
