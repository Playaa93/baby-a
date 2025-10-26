import { subDays, isWithinInterval } from 'date-fns';
import { FeedingData, SleepData, DiaperData } from './data-processor';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  timestamp: Date;
  category: 'feeding' | 'sleep' | 'diaper' | 'health' | 'growth';
  actionRequired?: string;
}

export class AlertDetector {
  /**
   * Detect all alerts from tracking data
   */
  static detectAlerts(
    feedingData: FeedingData[],
    sleepData: SleepData[],
    diaperData: DiaperData[],
    healthData?: Array<{ type: string; value: number; timestamp: Date }>
  ): Alert[] {
    const alerts: Alert[] = [];

    // Get data from last 24 hours
    const last24h = this.getLast24Hours();

    // Feeding alerts
    alerts.push(...this.checkFeedingAlerts(feedingData, last24h));

    // Sleep alerts
    alerts.push(...this.checkSleepAlerts(sleepData, last24h));

    // Diaper alerts
    alerts.push(...this.checkDiaperAlerts(diaperData, last24h));

    // Health alerts
    if (healthData) {
      alerts.push(...this.checkHealthAlerts(healthData, last24h));
    }

    // Pattern alerts
    alerts.push(...this.checkPatternAlerts(feedingData, sleepData, diaperData));

    return alerts.sort((a, b) => {
      const severityOrder = { critical: 0, warning: 1, info: 2 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    });
  }

  /**
   * Check feeding-related alerts
   */
  private static checkFeedingAlerts(
    data: FeedingData[],
    last24h: { start: Date; end: Date }
  ): Alert[] {
    const alerts: Alert[] = [];
    const recentFeedings = data.filter(f =>
      isWithinInterval(f.timestamp, last24h)
    );

    // Low feeding frequency
    if (recentFeedings.length < 6) {
      alerts.push({
        id: `feeding-low-${Date.now()}`,
        severity: 'critical',
        title: 'Low Feeding Frequency',
        message: `Only ${recentFeedings.length} feedings in the last 24 hours. Newborns typically need 8-12 feedings per day.`,
        timestamp: new Date(),
        category: 'feeding',
        actionRequired: 'Contact pediatrician if baby shows signs of dehydration or weight loss.',
      });
    } else if (recentFeedings.length < 8) {
      alerts.push({
        id: `feeding-warning-${Date.now()}`,
        severity: 'warning',
        title: 'Below Average Feeding',
        message: `${recentFeedings.length} feedings in 24 hours. Consider offering more frequent feeds.`,
        timestamp: new Date(),
        category: 'feeding',
      });
    }

    // High feeding frequency (cluster feeding)
    if (recentFeedings.length > 14) {
      alerts.push({
        id: `feeding-cluster-${Date.now()}`,
        severity: 'info',
        title: 'Cluster Feeding Detected',
        message: `${recentFeedings.length} feedings in 24 hours. This is normal during growth spurts.`,
        timestamp: new Date(),
        category: 'feeding',
      });
    }

    // Check bottle volumes
    const bottles = recentFeedings.filter(f => f.type === 'bottle' && f.amount);
    if (bottles.length > 0) {
      const avgVolume = bottles.reduce((sum, f) => sum + (f.amount || 0), 0) / bottles.length;

      if (avgVolume < 60) {
        alerts.push({
          id: `feeding-volume-low-${Date.now()}`,
          severity: 'warning',
          title: 'Low Bottle Volume',
          message: `Average bottle volume is ${Math.round(avgVolume)}ml. Consider increasing if baby seems hungry.`,
          timestamp: new Date(),
          category: 'feeding',
        });
      }
    }

    // Check feeding gaps
    const sortedFeedings = [...recentFeedings].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );
    for (let i = 1; i < sortedFeedings.length; i++) {
      const gapHours =
        (sortedFeedings[i].timestamp.getTime() - sortedFeedings[i - 1].timestamp.getTime()) /
        (1000 * 60 * 60);

      if (gapHours > 5) {
        alerts.push({
          id: `feeding-gap-${Date.now()}-${i}`,
          severity: 'warning',
          title: 'Long Feeding Gap',
          message: `${gapHours.toFixed(1)} hour gap between feedings. Ensure baby is feeding regularly.`,
          timestamp: new Date(),
          category: 'feeding',
        });
      }
    }

    return alerts;
  }

  /**
   * Check sleep-related alerts
   */
  private static checkSleepAlerts(
    data: SleepData[],
    last24h: { start: Date; end: Date }
  ): Alert[] {
    const alerts: Alert[] = [];
    const recentSleep = data.filter(s =>
      isWithinInterval(s.timestamp, last24h)
    );

    // Calculate total sleep
    const totalSleepMinutes = recentSleep.reduce(
      (sum, s) => sum + (s.duration || 0),
      0
    );
    const totalSleepHours = totalSleepMinutes / 60;

    // Low total sleep
    if (totalSleepHours < 12) {
      alerts.push({
        id: `sleep-low-${Date.now()}`,
        severity: 'warning',
        title: 'Insufficient Sleep',
        message: `Only ${totalSleepHours.toFixed(1)} hours of sleep in 24 hours. Newborns typically need 14-17 hours.`,
        timestamp: new Date(),
        category: 'sleep',
        actionRequired: 'Monitor for signs of overtiredness and create calming bedtime routine.',
      });
    }

    // Check sleep quality
    const poorSleep = recentSleep.filter(s => s.quality === 'poor');
    if (poorSleep.length > recentSleep.length / 2) {
      alerts.push({
        id: `sleep-quality-${Date.now()}`,
        severity: 'info',
        title: 'Poor Sleep Quality',
        message: `${poorSleep.length} out of ${recentSleep.length} sleep sessions marked as poor quality.`,
        timestamp: new Date(),
        category: 'sleep',
      });
    }

    // Check for night sleep
    const nightSleep = recentSleep.filter(s => s.type === 'night');
    if (nightSleep.length === 0) {
      alerts.push({
        id: `sleep-no-night-${Date.now()}`,
        severity: 'warning',
        title: 'No Night Sleep Logged',
        message: 'No night sleep recorded in the last 24 hours.',
        timestamp: new Date(),
        category: 'sleep',
      });
    }

    // Longest sleep stretch
    const longestStretch = Math.max(...recentSleep.map(s => s.duration || 0), 0);
    if (longestStretch < 120) { // Less than 2 hours
      alerts.push({
        id: `sleep-fragmented-${Date.now()}`,
        severity: 'info',
        title: 'Fragmented Sleep',
        message: 'Longest sleep stretch is less than 2 hours. This may indicate discomfort or hunger.',
        timestamp: new Date(),
        category: 'sleep',
      });
    }

    return alerts;
  }

  /**
   * Check diaper-related alerts
   */
  private static checkDiaperAlerts(
    data: DiaperData[],
    last24h: { start: Date; end: Date }
  ): Alert[] {
    const alerts: Alert[] = [];
    const recentDiapers = data.filter(d =>
      isWithinInterval(d.timestamp, last24h)
    );

    // Low diaper count
    if (recentDiapers.length < 6) {
      alerts.push({
        id: `diaper-low-${Date.now()}`,
        severity: 'critical',
        title: 'Low Diaper Count',
        message: `Only ${recentDiapers.length} diapers in 24 hours. This may indicate dehydration.`,
        timestamp: new Date(),
        category: 'diaper',
        actionRequired: 'Contact pediatrician immediately. Check for signs of dehydration.',
      });
    }

    // Check wet diapers (dehydration indicator)
    const wetDiapers = recentDiapers.filter(
      d => d.type === 'wet' || d.type === 'mixed'
    );
    if (wetDiapers.length < 4) {
      alerts.push({
        id: `diaper-wet-low-${Date.now()}`,
        severity: 'critical',
        title: 'Few Wet Diapers',
        message: `Only ${wetDiapers.length} wet diapers in 24 hours. Dehydration risk.`,
        timestamp: new Date(),
        category: 'diaper',
        actionRequired: 'Increase feeding frequency and monitor urine output. Contact pediatrician.',
      });
    }

    // Check dirty diapers
    const dirtyDiapers = recentDiapers.filter(
      d => d.type === 'dirty' || d.type === 'mixed'
    );
    if (dirtyDiapers.length === 0 && recentDiapers.length > 0) {
      alerts.push({
        id: `diaper-dirty-none-${Date.now()}`,
        severity: 'warning',
        title: 'No Dirty Diapers',
        message: 'No bowel movements in the last 24 hours.',
        timestamp: new Date(),
        category: 'diaper',
        actionRequired: 'Monitor for constipation. Contact pediatrician if continues for 48+ hours.',
      });
    }

    // Too many dirty diapers (diarrhea)
    if (dirtyDiapers.length > 8) {
      alerts.push({
        id: `diaper-dirty-high-${Date.now()}`,
        severity: 'warning',
        title: 'Frequent Bowel Movements',
        message: `${dirtyDiapers.length} dirty diapers in 24 hours. May indicate diarrhea.`,
        timestamp: new Date(),
        category: 'diaper',
        actionRequired: 'Monitor for dehydration. Contact pediatrician if accompanied by fever or vomiting.',
      });
    }

    return alerts;
  }

  /**
   * Check health-related alerts
   */
  private static checkHealthAlerts(
    data: Array<{ type: string; value: number; timestamp: Date }>,
    last24h: { start: Date; end: Date }
  ): Alert[] {
    const alerts: Alert[] = [];
    const recentHealth = data.filter(h =>
      isWithinInterval(h.timestamp, last24h)
    );

    // Check temperature
    const temperatures = recentHealth.filter(h => h.type === 'temperature');
    const highTemps = temperatures.filter(t => t.value >= 38.0);

    if (highTemps.length > 0) {
      const maxTemp = Math.max(...highTemps.map(t => t.value));
      alerts.push({
        id: `health-fever-${Date.now()}`,
        severity: 'critical',
        title: 'Fever Detected',
        message: `Temperature of ${maxTemp.toFixed(1)}°C recorded. Fever threshold is 38.0°C.`,
        timestamp: new Date(),
        category: 'health',
        actionRequired: 'Contact pediatrician immediately for infants under 3 months.',
      });
    }

    // Check low temperature
    const lowTemps = temperatures.filter(t => t.value < 36.0);
    if (lowTemps.length > 0) {
      alerts.push({
        id: `health-hypothermia-${Date.now()}`,
        severity: 'critical',
        title: 'Low Temperature',
        message: 'Temperature below 36.0°C detected.',
        timestamp: new Date(),
        category: 'health',
        actionRequired: 'Warm baby and contact pediatrician.',
      });
    }

    return alerts;
  }

  /**
   * Check pattern-based alerts
   */
  private static checkPatternAlerts(
    feedingData: FeedingData[],
    sleepData: SleepData[],
    diaperData: DiaperData[]
  ): Alert[] {
    const alerts: Alert[] = [];
    const last7Days = this.getLast7Days();

    // Sleep regression pattern
    const recentSleep = sleepData.filter(s =>
      isWithinInterval(s.timestamp, last7Days)
    );
    const avgSleepMinutes =
      recentSleep.reduce((sum, s) => sum + (s.duration || 0), 0) / Math.max(1, recentSleep.length);
    const avgSleepHours = avgSleepMinutes / 60;

    if (avgSleepHours < 10 && recentSleep.length > 10) {
      alerts.push({
        id: `pattern-sleep-regression-${Date.now()}`,
        severity: 'info',
        title: 'Possible Sleep Regression',
        message: `Average sleep has been ${avgSleepHours.toFixed(1)} hours over the last 7 days.`,
        timestamp: new Date(),
        category: 'sleep',
      });
    }

    // Growth spurt pattern (increased feeding + decreased sleep)
    const recentFeedings = feedingData.filter(f =>
      isWithinInterval(f.timestamp, last7Days)
    );
    const avgFeedingsPerDay = recentFeedings.length / 7;

    if (avgFeedingsPerDay > 10 && avgSleepHours < 12) {
      alerts.push({
        id: `pattern-growth-spurt-${Date.now()}`,
        severity: 'info',
        title: 'Possible Growth Spurt',
        message: 'Increased feeding frequency and decreased sleep detected.',
        timestamp: new Date(),
        category: 'feeding',
      });
    }

    return alerts;
  }

  /**
   * Get last 24 hours interval
   */
  private static getLast24Hours(): { start: Date; end: Date } {
    const end = new Date();
    const start = subDays(end, 1);
    return { start, end };
  }

  /**
   * Get last 7 days interval
   */
  private static getLast7Days(): { start: Date; end: Date } {
    const end = new Date();
    const start = subDays(end, 7);
    return { start, end };
  }

  /**
   * Get alerts by severity
   */
  static filterBySeverity(alerts: Alert[], severity: AlertSeverity): Alert[] {
    return alerts.filter(a => a.severity === severity);
  }

  /**
   * Get alerts by category
   */
  static filterByCategory(
    alerts: Alert[],
    category: Alert['category']
  ): Alert[] {
    return alerts.filter(a => a.category === category);
  }

  /**
   * Check if there are any critical alerts
   */
  static hasCriticalAlerts(alerts: Alert[]): boolean {
    return alerts.some(a => a.severity === 'critical');
  }
}
