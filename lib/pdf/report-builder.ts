import { format, subDays, startOfDay, endOfDay, differenceInDays, differenceInMonths } from 'date-fns';
import { fr } from 'date-fns/locale';

export interface BabyInfo {
  name: string;
  dateOfBirth: Date;
  gender?: 'male' | 'female';
  currentWeight?: number;
  currentHeight?: number;
  weightPercentile?: number;
  heightPercentile?: number;
}

export interface TrackingEntry {
  id: string;
  type: 'feeding' | 'sleep' | 'diaper' | 'medication' | 'milestone' | 'growth';
  timestamp: Date;
  data: any;
}

export interface ReportData {
  baby: BabyInfo;
  visitDate: Date;
  dateRange: {
    start: Date;
    end: Date;
  };
  sections: {
    babyInfo: BabyInfoSection;
    visitInfo?: VisitInfoSection;
    growth?: GrowthSection;
    feeding?: FeedingSection;
    sleep?: SleepSection;
    diaper?: DiaperSection;
    medication?: MedicationSection;
    milestones?: MilestoneSection;
    concerns?: ConcernSection;
  };
}

export interface BabyInfoSection {
  name: string;
  dateOfBirth: string;
  age: string;
  gender?: string;
  currentWeight?: string;
  currentHeight?: string;
  weightPercentile?: string;
  heightPercentile?: string;
}

export interface VisitInfoSection {
  date: string;
  reason?: string;
  doctor?: string;
}

export interface GrowthSection {
  entries: Array<{
    date: string;
    weight?: number;
    height?: number;
    headCircumference?: number;
  }>;
  chartImageUrl?: string;
}

export interface FeedingSection {
  period: string;
  summary: {
    totalFeedings: number;
    averagePerDay: number;
    breastfeedingCount: number;
    bottleCount: number;
    solidCount: number;
    averageVolume?: number;
  };
  details: Array<{
    date: string;
    type: string;
    amount?: string;
    duration?: string;
    notes?: string;
  }>;
}

export interface SleepSection {
  period: string;
  summary: {
    totalSleeps: number;
    averageNightSleep: number;
    averageDaySleep: number;
    averageNaps: number;
    longestSleep: number;
  };
  details: Array<{
    date: string;
    startTime: string;
    endTime: string;
    duration: number;
    type: 'night' | 'nap';
    quality?: string;
  }>;
}

export interface DiaperSection {
  period: string;
  summary: {
    totalChanges: number;
    averagePerDay: number;
    wetCount: number;
    dirtyCount: number;
    bothCount: number;
  };
  details: Array<{
    date: string;
    time: string;
    type: string;
    notes?: string;
  }>;
}

export interface MedicationSection {
  current: Array<{
    name: string;
    dosage: string;
    frequency: string;
    startDate: string;
    endDate?: string;
  }>;
  recent: Array<{
    date: string;
    name: string;
    dosage: string;
    reason?: string;
  }>;
}

export interface MilestoneSection {
  achieved: Array<{
    date: string;
    milestone: string;
    ageAtAchievement: string;
    category: string;
  }>;
  upcoming: Array<{
    milestone: string;
    expectedAge: string;
    category: string;
  }>;
}

export interface ConcernSection {
  concerns: Array<{
    date: string;
    concern: string;
    severity?: 'low' | 'medium' | 'high';
  }>;
}

export class ReportBuilder {
  private baby: BabyInfo;
  private entries: TrackingEntry[];
  private dateRange: { start: Date; end: Date };

  constructor(baby: BabyInfo, entries: TrackingEntry[], dateRange?: { start: Date; end: Date }) {
    this.baby = baby;
    this.entries = entries;
    this.dateRange = dateRange || {
      start: subDays(new Date(), 30),
      end: new Date(),
    };
  }

  // Build complete report
  buildReport(options: {
    includeGrowth?: boolean;
    includeFeeding?: boolean;
    includeSleep?: boolean;
    includeDiaper?: boolean;
    includeMedication?: boolean;
    includeMilestones?: boolean;
    includeConcerns?: boolean;
    visitInfo?: Partial<VisitInfoSection>;
  } = {}): ReportData {
    const filteredEntries = this.filterEntriesByDateRange(this.entries);

    return {
      baby: this.baby,
      visitDate: new Date(),
      dateRange: this.dateRange,
      sections: {
        babyInfo: this.buildBabyInfoSection(),
        visitInfo: options.visitInfo ? this.buildVisitInfoSection(options.visitInfo) : undefined,
        growth: options.includeGrowth ? this.buildGrowthSection(filteredEntries) : undefined,
        feeding: options.includeFeeding ? this.buildFeedingSection(filteredEntries) : undefined,
        sleep: options.includeSleep ? this.buildSleepSection(filteredEntries) : undefined,
        diaper: options.includeDiaper ? this.buildDiaperSection(filteredEntries) : undefined,
        medication: options.includeMedication ? this.buildMedicationSection(filteredEntries) : undefined,
        milestones: options.includeMilestones ? this.buildMilestoneSection(filteredEntries) : undefined,
        concerns: options.includeConcerns ? this.buildConcernSection(filteredEntries) : undefined,
      },
    };
  }

  // Filter entries by date range
  private filterEntriesByDateRange(entries: TrackingEntry[]): TrackingEntry[] {
    return entries.filter(entry => {
      const entryDate = new Date(entry.timestamp);
      return entryDate >= this.dateRange.start && entryDate <= this.dateRange.end;
    });
  }

  // Build baby info section
  private buildBabyInfoSection(): BabyInfoSection {
    const age = this.calculateAge(this.baby.dateOfBirth);

    return {
      name: this.baby.name,
      dateOfBirth: format(this.baby.dateOfBirth, 'dd/MM/yyyy', { locale: fr }),
      age,
      gender: this.baby.gender === 'male' ? 'Garçon' : this.baby.gender === 'female' ? 'Fille' : undefined,
      currentWeight: this.baby.currentWeight ? `${this.baby.currentWeight} kg` : undefined,
      currentHeight: this.baby.currentHeight ? `${this.baby.currentHeight} cm` : undefined,
      weightPercentile: this.baby.weightPercentile ? `${this.baby.weightPercentile}e percentile` : undefined,
      heightPercentile: this.baby.heightPercentile ? `${this.baby.heightPercentile}e percentile` : undefined,
    };
  }

  // Build visit info section
  private buildVisitInfoSection(visitInfo: Partial<VisitInfoSection>): VisitInfoSection {
    return {
      date: visitInfo.date || format(new Date(), 'dd/MM/yyyy', { locale: fr }),
      reason: visitInfo.reason,
      doctor: visitInfo.doctor,
    };
  }

  // Build growth section
  private buildGrowthSection(entries: TrackingEntry[]): GrowthSection {
    const growthEntries = entries
      .filter(e => e.type === 'growth')
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    return {
      entries: growthEntries.map(entry => ({
        date: format(new Date(entry.timestamp), 'dd/MM/yyyy', { locale: fr }),
        weight: entry.data.weight,
        height: entry.data.height,
        headCircumference: entry.data.headCircumference,
      })),
    };
  }

  // Build feeding section
  private buildFeedingSection(entries: TrackingEntry[]): FeedingSection {
    const feedingEntries = entries.filter(e => e.type === 'feeding');
    const days = differenceInDays(this.dateRange.end, this.dateRange.start) || 1;

    const breastfeedingCount = feedingEntries.filter(e => e.data.type === 'breastfeeding').length;
    const bottleCount = feedingEntries.filter(e => e.data.type === 'bottle').length;
    const solidCount = feedingEntries.filter(e => e.data.type === 'solid').length;

    const bottleVolumes = feedingEntries
      .filter(e => e.data.type === 'bottle' && e.data.amount)
      .map(e => parseFloat(e.data.amount));
    const averageVolume = bottleVolumes.length > 0
      ? bottleVolumes.reduce((a, b) => a + b, 0) / bottleVolumes.length
      : undefined;

    return {
      period: `${format(this.dateRange.start, 'dd/MM/yyyy', { locale: fr })} - ${format(this.dateRange.end, 'dd/MM/yyyy', { locale: fr })}`,
      summary: {
        totalFeedings: feedingEntries.length,
        averagePerDay: Math.round((feedingEntries.length / days) * 10) / 10,
        breastfeedingCount,
        bottleCount,
        solidCount,
        averageVolume: averageVolume ? Math.round(averageVolume) : undefined,
      },
      details: feedingEntries.slice(-20).map(entry => ({
        date: format(new Date(entry.timestamp), 'dd/MM/yyyy HH:mm', { locale: fr }),
        type: this.formatFeedingType(entry.data.type),
        amount: entry.data.amount ? `${entry.data.amount} ml` : undefined,
        duration: entry.data.duration ? `${entry.data.duration} min` : undefined,
        notes: entry.data.notes,
      })),
    };
  }

  // Build sleep section
  private buildSleepSection(entries: TrackingEntry[]): SleepSection {
    const sleepEntries = entries.filter(e => e.type === 'sleep');
    const days = differenceInDays(this.dateRange.end, this.dateRange.start) || 1;

    const nightSleeps = sleepEntries.filter(e => e.data.type === 'night');
    const naps = sleepEntries.filter(e => e.data.type === 'nap');

    const averageNightSleep = nightSleeps.length > 0
      ? nightSleeps.reduce((sum, e) => sum + (e.data.duration || 0), 0) / nightSleeps.length
      : 0;

    const averageDaySleep = naps.length > 0
      ? naps.reduce((sum, e) => sum + (e.data.duration || 0), 0) / naps.length
      : 0;

    const longestSleep = sleepEntries.reduce((max, e) => Math.max(max, e.data.duration || 0), 0);

    return {
      period: `${format(this.dateRange.start, 'dd/MM/yyyy', { locale: fr })} - ${format(this.dateRange.end, 'dd/MM/yyyy', { locale: fr })}`,
      summary: {
        totalSleeps: sleepEntries.length,
        averageNightSleep: Math.round(averageNightSleep * 10) / 10,
        averageDaySleep: Math.round(averageDaySleep * 10) / 10,
        averageNaps: Math.round((naps.length / days) * 10) / 10,
        longestSleep: Math.round(longestSleep * 10) / 10,
      },
      details: sleepEntries.slice(-15).map(entry => ({
        date: format(new Date(entry.timestamp), 'dd/MM/yyyy', { locale: fr }),
        startTime: format(new Date(entry.data.startTime || entry.timestamp), 'HH:mm', { locale: fr }),
        endTime: entry.data.endTime ? format(new Date(entry.data.endTime), 'HH:mm', { locale: fr }) : 'En cours',
        duration: entry.data.duration || 0,
        type: entry.data.type || 'nap',
        quality: entry.data.quality,
      })),
    };
  }

  // Build diaper section
  private buildDiaperSection(entries: TrackingEntry[]): DiaperSection {
    const diaperEntries = entries.filter(e => e.type === 'diaper');
    const days = differenceInDays(this.dateRange.end, this.dateRange.start) || 1;

    const wetCount = diaperEntries.filter(e => e.data.type === 'wet').length;
    const dirtyCount = diaperEntries.filter(e => e.data.type === 'dirty').length;
    const bothCount = diaperEntries.filter(e => e.data.type === 'both').length;

    return {
      period: `${format(this.dateRange.start, 'dd/MM/yyyy', { locale: fr })} - ${format(this.dateRange.end, 'dd/MM/yyyy', { locale: fr })}`,
      summary: {
        totalChanges: diaperEntries.length,
        averagePerDay: Math.round((diaperEntries.length / days) * 10) / 10,
        wetCount,
        dirtyCount,
        bothCount,
      },
      details: diaperEntries.slice(-20).map(entry => ({
        date: format(new Date(entry.timestamp), 'dd/MM/yyyy', { locale: fr }),
        time: format(new Date(entry.timestamp), 'HH:mm', { locale: fr }),
        type: this.formatDiaperType(entry.data.type),
        notes: entry.data.notes,
      })),
    };
  }

  // Build medication section
  private buildMedicationSection(entries: TrackingEntry[]): MedicationSection {
    const medicationEntries = entries.filter(e => e.type === 'medication');

    // Group by medication name to find current medications
    const medicationMap = new Map<string, TrackingEntry[]>();
    medicationEntries.forEach(entry => {
      const name = entry.data.name || entry.data.medication;
      if (!medicationMap.has(name)) {
        medicationMap.set(name, []);
      }
      medicationMap.get(name)!.push(entry);
    });

    const current: MedicationSection['current'] = [];
    medicationMap.forEach((entries, name) => {
      const latestEntry = entries.sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )[0];

      if (latestEntry.data.isCurrent !== false) {
        current.push({
          name,
          dosage: latestEntry.data.dosage || '',
          frequency: latestEntry.data.frequency || '',
          startDate: format(new Date(latestEntry.data.startDate || latestEntry.timestamp), 'dd/MM/yyyy', { locale: fr }),
          endDate: latestEntry.data.endDate ? format(new Date(latestEntry.data.endDate), 'dd/MM/yyyy', { locale: fr }) : undefined,
        });
      }
    });

    return {
      current,
      recent: medicationEntries.slice(-10).map(entry => ({
        date: format(new Date(entry.timestamp), 'dd/MM/yyyy HH:mm', { locale: fr }),
        name: entry.data.name || entry.data.medication,
        dosage: entry.data.dosage || '',
        reason: entry.data.reason || entry.data.notes,
      })),
    };
  }

  // Build milestone section
  private buildMilestoneSection(entries: TrackingEntry[]): MilestoneSection {
    const milestoneEntries = entries.filter(e => e.type === 'milestone');

    return {
      achieved: milestoneEntries.map(entry => ({
        date: format(new Date(entry.timestamp), 'dd/MM/yyyy', { locale: fr }),
        milestone: entry.data.milestone || entry.data.name,
        ageAtAchievement: this.calculateAge(this.baby.dateOfBirth, new Date(entry.timestamp)),
        category: entry.data.category || 'Général',
      })),
      upcoming: [], // This would need to come from a predefined milestone list
    };
  }

  // Build concern section
  private buildConcernSection(entries: TrackingEntry[]): ConcernSection {
    const concernEntries = entries.filter(e =>
      e.data.notes?.toLowerCase().includes('préoccup') ||
      e.data.concern ||
      e.data.severity
    );

    return {
      concerns: concernEntries.map(entry => ({
        date: format(new Date(entry.timestamp), 'dd/MM/yyyy', { locale: fr }),
        concern: entry.data.concern || entry.data.notes || '',
        severity: entry.data.severity,
      })),
    };
  }

  // Helper: Calculate age
  private calculateAge(birthDate: Date, atDate: Date = new Date()): string {
    const months = differenceInMonths(atDate, birthDate);
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const days = differenceInDays(atDate, new Date(atDate.getFullYear(), atDate.getMonth() - remainingMonths, birthDate.getDate()));

    if (years > 0) {
      return remainingMonths > 0
        ? `${years} an${years > 1 ? 's' : ''} ${remainingMonths} mois`
        : `${years} an${years > 1 ? 's' : ''}`;
    } else if (months > 0) {
      return days > 0
        ? `${months} mois ${days} jour${days > 1 ? 's' : ''}`
        : `${months} mois`;
    } else {
      return `${days} jour${days > 1 ? 's' : ''}`;
    }
  }

  // Helper: Format feeding type
  private formatFeedingType(type: string): string {
    const types: Record<string, string> = {
      breastfeeding: 'Allaitement',
      bottle: 'Biberon',
      solid: 'Solides',
      mixed: 'Mixte',
    };
    return types[type] || type;
  }

  // Helper: Format diaper type
  private formatDiaperType(type: string): string {
    const types: Record<string, string> = {
      wet: 'Mouillée',
      dirty: 'Selle',
      both: 'Mouillée + Selle',
      dry: 'Sèche',
    };
    return types[type] || type;
  }
}
