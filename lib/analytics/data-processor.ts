import { format, subDays, startOfDay, endOfDay, isWithinInterval } from 'date-fns';

export type DateRange = 'today' | 'week' | 'month' | 'all';

export interface TrackingData {
  id: string;
  type: 'feeding' | 'sleep' | 'diaper' | 'health' | 'growth';
  timestamp: Date;
  data: any;
}

export interface FeedingData {
  type: 'bottle' | 'breast';
  amount?: number;
  duration?: number;
  timestamp: Date;
}

export interface SleepData {
  startTime: Date;
  endTime?: Date;
  duration?: number;
  quality: 'good' | 'fair' | 'poor';
  type: 'nap' | 'night';
}

export interface DiaperData {
  type: 'wet' | 'dirty' | 'mixed';
  timestamp: Date;
}

export interface GrowthData {
  weight: number;
  height: number;
  headCircumference?: number;
  timestamp: Date;
}

export interface StatisticsData {
  totalFeedings: number;
  avgFeedingsPerDay: number;
  totalBottles: number;
  totalBreastfeeding: number;
  avgBottleVolume: number;
  totalSleepHours: number;
  avgSleepPerDay: number;
  longestSleepStretch: number;
  totalDiapers: number;
  avgDiapersPerDay: number;
  wetDiapers: number;
  dirtyDiapers: number;
  currentWeight?: number;
  currentHeight?: number;
  weightGainPerWeek?: number;
  trend: {
    feeding: 'up' | 'stable' | 'down';
    sleep: 'up' | 'stable' | 'down';
    diapers: 'up' | 'stable' | 'down';
  };
}

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
  category?: string;
}

export class DataProcessor {
  /**
   * Get date range based on filter
   */
  static getDateRange(range: DateRange): { start: Date; end: Date } {
    const end = endOfDay(new Date());
    let start: Date;

    switch (range) {
      case 'today':
        start = startOfDay(new Date());
        break;
      case 'week':
        start = startOfDay(subDays(new Date(), 7));
        break;
      case 'month':
        start = startOfDay(subDays(new Date(), 30));
        break;
      case 'all':
      default:
        start = new Date(0); // Beginning of time
        break;
    }

    return { start, end };
  }

  /**
   * Filter data by date range
   */
  static filterByDateRange<T extends { timestamp: Date }>(
    data: T[],
    range: DateRange
  ): T[] {
    const { start, end } = this.getDateRange(range);
    return data.filter(item =>
      isWithinInterval(item.timestamp, { start, end })
    );
  }

  /**
   * Process feeding data for charts
   */
  static processFeedingData(data: FeedingData[]): {
    dailyFrequency: ChartDataPoint[];
    typeDistribution: ChartDataPoint[];
    volumeTrends: ChartDataPoint[];
    timeDistribution: ChartDataPoint[];
  } {
    // Group by day
    const dailyGroups = this.groupByDay(data);
    const dailyFrequency = Object.entries(dailyGroups).map(([date, items]) => ({
      date,
      value: items.length,
      label: `${items.length} feedings`,
    }));

    // Type distribution
    const bottles = data.filter(f => f.type === 'bottle').length;
    const breast = data.filter(f => f.type === 'breast').length;
    const typeDistribution = [
      { date: 'Bottle', value: bottles, label: `${bottles} bottles`, category: 'bottle' },
      { date: 'Breast', value: breast, label: `${breast} sessions`, category: 'breast' },
    ];

    // Volume trends (bottles only)
    const bottleData = data.filter(f => f.type === 'bottle' && f.amount);
    const volumeGroups = this.groupByDay(bottleData);
    const volumeTrends = Object.entries(volumeGroups).map(([date, items]) => {
      const total = items.reduce((sum, item) => sum + (item.amount || 0), 0);
      const avg = total / items.length;
      return { date, value: Math.round(avg), label: `${Math.round(avg)}ml avg` };
    });

    // Time of day distribution
    const hourGroups: { [hour: number]: number } = {};
    data.forEach(item => {
      const hour = item.timestamp.getHours();
      hourGroups[hour] = (hourGroups[hour] || 0) + 1;
    });
    const timeDistribution = Object.entries(hourGroups).map(([hour, count]) => ({
      date: `${hour}:00`,
      value: count,
      label: `${count} feedings`,
    }));

    return { dailyFrequency, typeDistribution, volumeTrends, timeDistribution };
  }

  /**
   * Process sleep data for charts
   */
  static processSleepData(data: SleepData[]): {
    dailyDuration: ChartDataPoint[];
    typeDistribution: ChartDataPoint[];
    qualityTrends: ChartDataPoint[];
    consistency: ChartDataPoint[];
  } {
    // Group by day
    const dailyGroups = this.groupByDay(data);
    const dailyDuration = Object.entries(dailyGroups).map(([date, items]) => {
      const totalMinutes = items.reduce((sum, item) => sum + (item.duration || 0), 0);
      const hours = totalMinutes / 60;
      return { date, value: parseFloat(hours.toFixed(1)), label: `${hours.toFixed(1)}h` };
    });

    // Nap vs night sleep
    const napMinutes = data
      .filter(s => s.type === 'nap')
      .reduce((sum, s) => sum + (s.duration || 0), 0);
    const nightMinutes = data
      .filter(s => s.type === 'night')
      .reduce((sum, s) => sum + (s.duration || 0), 0);
    const typeDistribution = [
      { date: 'Naps', value: parseFloat((napMinutes / 60).toFixed(1)), label: `${(napMinutes / 60).toFixed(1)}h`, category: 'nap' },
      { date: 'Night', value: parseFloat((nightMinutes / 60).toFixed(1)), label: `${(nightMinutes / 60).toFixed(1)}h`, category: 'night' },
    ];

    // Quality trends
    const qualityGroups = this.groupByDay(data);
    const qualityTrends = Object.entries(qualityGroups).map(([date, items]) => {
      const goodCount = items.filter(s => s.quality === 'good').length;
      const score = (goodCount / items.length) * 100;
      return { date, value: Math.round(score), label: `${Math.round(score)}% good` };
    });

    // Bedtime consistency (night sleep only)
    const nightSleep = data.filter(s => s.type === 'night');
    const bedtimeGroups = this.groupByDay(nightSleep);
    const consistency = Object.entries(bedtimeGroups).map(([date, items]) => {
      if (items.length === 0) return { date, value: 0, label: 'N/A' };
      const avgBedtime = items.reduce((sum, s) => sum + s.startTime.getHours(), 0) / items.length;
      return { date, value: avgBedtime, label: `${Math.round(avgBedtime)}:00` };
    });

    return { dailyDuration, typeDistribution, qualityTrends, consistency };
  }

  /**
   * Process diaper data for charts
   */
  static processDiaperData(data: DiaperData[]): {
    dailyFrequency: ChartDataPoint[];
    typeDistribution: ChartDataPoint[];
  } {
    // Group by day
    const dailyGroups = this.groupByDay(data);
    const dailyFrequency = Object.entries(dailyGroups).map(([date, items]) => ({
      date,
      value: items.length,
      label: `${items.length} diapers`,
    }));

    // Type distribution
    const wet = data.filter(d => d.type === 'wet').length;
    const dirty = data.filter(d => d.type === 'dirty').length;
    const mixed = data.filter(d => d.type === 'mixed').length;
    const typeDistribution = [
      { date: 'Wet', value: wet, label: `${wet} wet`, category: 'wet' },
      { date: 'Dirty', value: dirty, label: `${dirty} dirty`, category: 'dirty' },
      { date: 'Mixed', value: mixed, label: `${mixed} mixed`, category: 'mixed' },
    ];

    return { dailyFrequency, typeDistribution };
  }

  /**
   * Process growth data for charts
   */
  static processGrowthData(data: GrowthData[]): {
    weightTrends: ChartDataPoint[];
    heightTrends: ChartDataPoint[];
  } {
    const sortedData = [...data].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    const weightTrends = sortedData.map(item => ({
      date: format(item.timestamp, 'MMM d'),
      value: item.weight,
      label: `${item.weight}kg`,
    }));

    const heightTrends = sortedData.map(item => ({
      date: format(item.timestamp, 'MMM d'),
      value: item.height,
      label: `${item.height}cm`,
    }));

    return { weightTrends, heightTrends };
  }

  /**
   * Calculate comprehensive statistics
   */
  static calculateStatistics(
    feedingData: FeedingData[],
    sleepData: SleepData[],
    diaperData: DiaperData[],
    growthData: GrowthData[],
    range: DateRange
  ): StatisticsData {
    const { start, end } = this.getDateRange(range);
    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

    // Feeding stats
    const totalFeedings = feedingData.length;
    const avgFeedingsPerDay = totalFeedings / days;
    const totalBottles = feedingData.filter(f => f.type === 'bottle').length;
    const totalBreastfeeding = feedingData.filter(f => f.type === 'breast').length;
    const bottleVolumes = feedingData.filter(f => f.type === 'bottle' && f.amount).map(f => f.amount!);
    const avgBottleVolume = bottleVolumes.length > 0
      ? bottleVolumes.reduce((sum, v) => sum + v, 0) / bottleVolumes.length
      : 0;

    // Sleep stats
    const totalSleepMinutes = sleepData.reduce((sum, s) => sum + (s.duration || 0), 0);
    const totalSleepHours = totalSleepMinutes / 60;
    const avgSleepPerDay = totalSleepHours / days;
    const longestSleepStretch = Math.max(...sleepData.map(s => s.duration || 0), 0) / 60;

    // Diaper stats
    const totalDiapers = diaperData.length;
    const avgDiapersPerDay = totalDiapers / days;
    const wetDiapers = diaperData.filter(d => d.type === 'wet' || d.type === 'mixed').length;
    const dirtyDiapers = diaperData.filter(d => d.type === 'dirty' || d.type === 'mixed').length;

    // Growth stats
    const sortedGrowth = [...growthData].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    const currentWeight = sortedGrowth[0]?.weight;
    const currentHeight = sortedGrowth[0]?.height;
    const weightGainPerWeek = this.calculateWeightGainPerWeek(growthData);

    // Trends (compare last 3 days vs previous 3 days)
    const trend = this.calculateTrends(feedingData, sleepData, diaperData);

    return {
      totalFeedings,
      avgFeedingsPerDay,
      totalBottles,
      totalBreastfeeding,
      avgBottleVolume,
      totalSleepHours,
      avgSleepPerDay,
      longestSleepStretch,
      totalDiapers,
      avgDiapersPerDay,
      wetDiapers,
      dirtyDiapers,
      currentWeight,
      currentHeight,
      weightGainPerWeek,
      trend,
    };
  }

  /**
   * Calculate weight gain per week
   */
  private static calculateWeightGainPerWeek(data: GrowthData[]): number | undefined {
    if (data.length < 2) return undefined;

    const sorted = [...data].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    const latest = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];

    const daysDiff = (latest.timestamp.getTime() - previous.timestamp.getTime()) / (1000 * 60 * 60 * 24);
    const weightDiff = latest.weight - previous.weight;
    const weeklyGain = (weightDiff / daysDiff) * 7;

    return parseFloat(weeklyGain.toFixed(3));
  }

  /**
   * Calculate trends
   */
  private static calculateTrends(
    feedingData: FeedingData[],
    sleepData: SleepData[],
    diaperData: DiaperData[]
  ): { feeding: 'up' | 'stable' | 'down'; sleep: 'up' | 'stable' | 'down'; diapers: 'up' | 'stable' | 'down' } {
    const now = new Date();
    const threeDaysAgo = subDays(now, 3);
    const sixDaysAgo = subDays(now, 6);

    const recentFeedings = feedingData.filter(f => f.timestamp >= threeDaysAgo).length;
    const previousFeedings = feedingData.filter(f => f.timestamp >= sixDaysAgo && f.timestamp < threeDaysAgo).length;

    const recentSleepMinutes = sleepData.filter(s => s.timestamp >= threeDaysAgo).reduce((sum, s) => sum + (s.duration || 0), 0);
    const previousSleepMinutes = sleepData.filter(s => s.timestamp >= sixDaysAgo && s.timestamp < threeDaysAgo).reduce((sum, s) => sum + (s.duration || 0), 0);

    const recentDiapers = diaperData.filter(d => d.timestamp >= threeDaysAgo).length;
    const previousDiapers = diaperData.filter(d => d.timestamp >= sixDaysAgo && d.timestamp < threeDaysAgo).length;

    const feedingTrend = this.determineTrend(recentFeedings, previousFeedings);
    const sleepTrend = this.determineTrend(recentSleepMinutes, previousSleepMinutes);
    const diapersTrend = this.determineTrend(recentDiapers, previousDiapers);

    return { feeding: feedingTrend, sleep: sleepTrend, diapers: diapersTrend };
  }

  /**
   * Determine trend direction
   */
  private static determineTrend(recent: number, previous: number): 'up' | 'stable' | 'down' {
    if (previous === 0) return 'stable';
    const change = ((recent - previous) / previous) * 100;
    if (change > 10) return 'up';
    if (change < -10) return 'down';
    return 'stable';
  }

  /**
   * Group data by day
   */
  private static groupByDay<T extends { timestamp: Date }>(data: T[]): { [date: string]: T[] } {
    const groups: { [date: string]: T[] } = {};

    data.forEach(item => {
      const dateKey = format(item.timestamp, 'MMM d');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(item);
    });

    return groups;
  }

  /**
   * Detect patterns in data
   */
  static detectPatterns(
    feedingData: FeedingData[],
    sleepData: SleepData[],
    diaperData: DiaperData[]
  ): string[] {
    const patterns: string[] = [];

    // Sleep regression detection
    const recentSleep = sleepData.slice(-7);
    const avgRecentSleep = recentSleep.reduce((sum, s) => sum + (s.duration || 0), 0) / recentSleep.length;
    if (avgRecentSleep < 600) { // Less than 10 hours average
      patterns.push('Possible sleep regression detected');
    }

    // Feeding cluster detection
    const last24h = feedingData.filter(f => {
      const hoursDiff = (new Date().getTime() - f.timestamp.getTime()) / (1000 * 60 * 60);
      return hoursDiff <= 24;
    });
    if (last24h.length > 12) {
      patterns.push('Cluster feeding pattern detected');
    }

    // Growth spurt detection (increased feeding + decreased sleep)
    if (last24h.length > 10 && avgRecentSleep < 660) {
      patterns.push('Possible growth spurt');
    }

    return patterns;
  }
}
