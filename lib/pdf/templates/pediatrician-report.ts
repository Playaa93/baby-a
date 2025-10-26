import { PDFGenerator } from '../pdf-generator';
import { ReportData } from '../report-builder';

export interface PediatricianReportOptions {
  includeLogo?: boolean;
  logoDataUrl?: string;
  includeCharts?: boolean;
  chartImages?: {
    growth?: string;
    feeding?: string;
    sleep?: string;
  };
  doctorName?: string;
  clinicName?: string;
}

export class PediatricianReport {
  private pdf: PDFGenerator;
  private data: ReportData;
  private options: PediatricianReportOptions;

  constructor(data: ReportData, options: PediatricianReportOptions = {}) {
    this.pdf = new PDFGenerator({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });
    this.data = data;
    this.options = options;
  }

  // Generate the complete report
  generate(): PDFGenerator {
    this.addReportHeader();
    this.addBabyInformation();
    this.addVisitInformation();
    this.addGrowthSection();
    this.addFeedingSection();
    this.addSleepSection();
    this.addDiaperSection();
    this.addMedicationSection();
    this.addMilestoneSection();
    this.addConcernsSection();
    this.addSignatureSection();

    return this.pdf;
  }

  // Add report header
  private addReportHeader() {
    const title = '👶 Rapport Pédiatre - Baby Amalia';
    const subtitle = `Généré le ${new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })}`;

    this.pdf.addHeader(title, subtitle, this.options.logoDataUrl);
  }

  // Add baby information section
  private addBabyInformation() {
    this.pdf.addSectionHeader('INFORMATIONS BÉBÉ', '👶');

    const babyInfo = this.data.sections.babyInfo;

    this.pdf.addKeyValuePairs([
      { key: 'Nom', value: babyInfo.name },
      { key: 'Date de naissance', value: babyInfo.dateOfBirth },
      { key: 'Âge', value: babyInfo.age },
      ...(babyInfo.gender ? [{ key: 'Sexe', value: babyInfo.gender }] : []),
      ...(babyInfo.currentWeight ? [{ key: 'Poids actuel', value: babyInfo.currentWeight }] : []),
      ...(babyInfo.weightPercentile ? [{ key: 'Percentile poids', value: babyInfo.weightPercentile }] : []),
      ...(babyInfo.currentHeight ? [{ key: 'Taille actuelle', value: babyInfo.currentHeight }] : []),
      ...(babyInfo.heightPercentile ? [{ key: 'Percentile taille', value: babyInfo.heightPercentile }] : []),
    ]);

    this.pdf.addSpacing(5);
  }

  // Add visit information
  private addVisitInformation() {
    if (!this.data.sections.visitInfo) return;

    this.pdf.addSectionHeader('INFORMATIONS VISITE', '🏥');

    const visitInfo = this.data.sections.visitInfo;

    this.pdf.addKeyValuePairs([
      { key: 'Date de visite', value: visitInfo.date },
      ...(visitInfo.reason ? [{ key: 'Motif', value: visitInfo.reason }] : []),
      ...(visitInfo.doctor ? [{ key: 'Médecin', value: visitInfo.doctor }] : []),
      ...(this.options.doctorName ? [{ key: 'Pédiatre', value: this.options.doctorName }] : []),
      ...(this.options.clinicName ? [{ key: 'Clinique', value: this.options.clinicName }] : []),
    ]);

    this.pdf.addSpacing(5);
  }

  // Add growth section
  private addGrowthSection() {
    if (!this.data.sections.growth) return;

    this.pdf.addSectionHeader('COURBE DE CROISSANCE', '📈');

    const growth = this.data.sections.growth;

    // Add chart if available
    if (this.options.includeCharts && this.options.chartImages?.growth) {
      this.pdf.addImage(
        this.options.chartImages.growth,
        160,
        100,
        'Évolution du poids et de la taille'
      );
    }

    // Add recent measurements table
    if (growth.entries.length > 0) {
      this.pdf.addText('Mesures récentes:', 11, true);
      this.pdf.addSpacing(3);

      const headers = ['Date', 'Poids (kg)', 'Taille (cm)', 'Périmètre crânien (cm)'];
      const rows = growth.entries.slice(-10).map(entry => [
        entry.date,
        entry.weight?.toString() || '-',
        entry.height?.toString() || '-',
        entry.headCircumference?.toString() || '-',
      ]);

      this.pdf.addTable(headers, rows);
    }

    this.pdf.addSpacing(5);
  }

  // Add feeding section
  private addFeedingSection() {
    if (!this.data.sections.feeding) return;

    this.pdf.addSectionHeader('ALIMENTATION', '🍼');

    const feeding = this.data.sections.feeding;

    this.pdf.addText(`Période: ${feeding.period}`, 10, true);
    this.pdf.addSpacing(3);

    // Summary statistics
    this.pdf.addText('Résumé:', 11, true);
    this.pdf.addBulletList([
      `Total de repas: ${feeding.summary.totalFeedings}`,
      `Moyenne par jour: ${feeding.summary.averagePerDay}`,
      `Allaitement: ${feeding.summary.breastfeedingCount} fois`,
      `Biberon: ${feeding.summary.bottleCount} fois`,
      `Solides: ${feeding.summary.solidCount} fois`,
      ...(feeding.summary.averageVolume ? [`Volume moyen (biberon): ${feeding.summary.averageVolume} ml`] : []),
    ]);

    this.pdf.addSpacing(5);

    // Recent feedings table
    if (feeding.details.length > 0) {
      this.pdf.addText('Repas récents:', 11, true);
      this.pdf.addSpacing(3);

      const headers = ['Date/Heure', 'Type', 'Quantité', 'Durée'];
      const rows = feeding.details.map(detail => [
        detail.date,
        detail.type,
        detail.amount || '-',
        detail.duration || '-',
      ]);

      this.pdf.addTable(headers, rows);
    }

    this.pdf.addSpacing(5);
  }

  // Add sleep section
  private addSleepSection() {
    if (!this.data.sections.sleep) return;

    this.pdf.addSectionHeader('SOMMEIL', '😴');

    const sleep = this.data.sections.sleep;

    this.pdf.addText(`Période: ${sleep.period}`, 10, true);
    this.pdf.addSpacing(3);

    // Summary statistics
    this.pdf.addText('Résumé:', 11, true);
    this.pdf.addBulletList([
      `Total de périodes de sommeil: ${sleep.summary.totalSleeps}`,
      `Sommeil nocturne moyen: ${sleep.summary.averageNightSleep} heures`,
      `Sommeil diurne moyen: ${sleep.summary.averageDaySleep} heures`,
      `Nombre moyen de siestes: ${sleep.summary.averageNaps} par jour`,
      `Plus longue période de sommeil: ${sleep.summary.longestSleep} heures`,
    ]);

    this.pdf.addSpacing(5);

    // Recent sleep sessions
    if (sleep.details.length > 0) {
      this.pdf.addText('Sommeil récent:', 11, true);
      this.pdf.addSpacing(3);

      const headers = ['Date', 'Début', 'Fin', 'Durée (h)', 'Type'];
      const rows = sleep.details.map(detail => [
        detail.date,
        detail.startTime,
        detail.endTime,
        detail.duration.toFixed(1),
        detail.type === 'night' ? 'Nuit' : 'Sieste',
      ]);

      this.pdf.addTable(headers, rows);
    }

    this.pdf.addSpacing(5);
  }

  // Add diaper section
  private addDiaperSection() {
    if (!this.data.sections.diaper) return;

    this.pdf.addSectionHeader('COUCHES', '🍑');

    const diaper = this.data.sections.diaper;

    this.pdf.addText(`Période: ${diaper.period}`, 10, true);
    this.pdf.addSpacing(3);

    // Summary statistics
    this.pdf.addText('Résumé:', 11, true);
    this.pdf.addBulletList([
      `Total de changes: ${diaper.summary.totalChanges}`,
      `Moyenne par jour: ${diaper.summary.averagePerDay}`,
      `Couches mouillées: ${diaper.summary.wetCount}`,
      `Selles: ${diaper.summary.dirtyCount}`,
      `Mouillée + Selle: ${diaper.summary.bothCount}`,
    ]);

    this.pdf.addSpacing(5);
  }

  // Add medication section
  private addMedicationSection() {
    if (!this.data.sections.medication) return;

    this.pdf.addSectionHeader('MÉDICAMENTS', '💊');

    const medication = this.data.sections.medication;

    // Current medications
    if (medication.current.length > 0) {
      this.pdf.addText('Médicaments actuels:', 11, true);
      this.pdf.addSpacing(3);

      const headers = ['Médicament', 'Dosage', 'Fréquence', 'Début', 'Fin'];
      const rows = medication.current.map(med => [
        med.name,
        med.dosage,
        med.frequency,
        med.startDate,
        med.endDate || 'En cours',
      ]);

      this.pdf.addTable(headers, rows);
      this.pdf.addSpacing(5);
    }

    // Recent medication history
    if (medication.recent.length > 0) {
      this.pdf.addText('Historique récent:', 11, true);
      this.pdf.addSpacing(3);

      medication.recent.forEach(med => {
        this.pdf.addText(`${med.date} - ${med.name} (${med.dosage})`, 9);
        if (med.reason) {
          this.pdf.addText(`  Raison: ${med.reason}`, 9);
        }
      });
    }

    this.pdf.addSpacing(5);
  }

  // Add milestone section
  private addMilestoneSection() {
    if (!this.data.sections.milestones) return;

    this.pdf.addSectionHeader('JALONS DE DÉVELOPPEMENT', '🎯');

    const milestones = this.data.sections.milestones;

    // Achieved milestones
    if (milestones.achieved.length > 0) {
      this.pdf.addText('Jalons atteints:', 11, true);
      this.pdf.addSpacing(3);

      const headers = ['Date', 'Jalon', 'Âge', 'Catégorie'];
      const rows = milestones.achieved.map(milestone => [
        milestone.date,
        milestone.milestone,
        milestone.ageAtAchievement,
        milestone.category,
      ]);

      this.pdf.addTable(headers, rows);
      this.pdf.addSpacing(5);
    }

    // Upcoming milestones
    if (milestones.upcoming.length > 0) {
      this.pdf.addText('Jalons à venir:', 11, true);
      this.pdf.addSpacing(3);

      milestones.upcoming.forEach(milestone => {
        this.pdf.addText(`${milestone.milestone} (attendu: ${milestone.expectedAge})`, 9);
      });
    }

    this.pdf.addSpacing(5);
  }

  // Add concerns section
  private addConcernsSection() {
    if (!this.data.sections.concerns || this.data.sections.concerns.concerns.length === 0) return;

    this.pdf.addSectionHeader('PRÉOCCUPATIONS DES PARENTS', '⚠️');

    const concerns = this.data.sections.concerns.concerns;

    concerns.forEach(concern => {
      const severityEmoji = concern.severity === 'high' ? '🔴' : concern.severity === 'medium' ? '🟡' : '🟢';
      this.pdf.addText(`${severityEmoji} ${concern.date} - ${concern.concern}`, 10);
      this.pdf.addSpacing(3);
    });

    this.pdf.addSpacing(5);
  }

  // Add signature section
  private addSignatureSection() {
    this.pdf.addSpacing(10);
    this.pdf.addHorizontalLine();
    this.pdf.addSpacing(5);

    this.pdf.addText('Notes du pédiatre:', 11, true);
    this.pdf.addSpacing(15);

    // Signature lines
    const signatureY = this.pdf.getYPosition();
    this.pdf.addHorizontalLine();
    this.pdf.addText('Signature du pédiatre', 9);
    this.pdf.addSpacing(10);

    this.pdf.addText('Date: _____________________', 9);
  }

  // Save PDF
  save(filename?: string) {
    const defaultFilename = `rapport-pediatre-${this.data.baby.name.toLowerCase().replace(/\s+/g, '-')}-${
      new Date().toISOString().split('T')[0]
    }.pdf`;

    this.pdf.save(filename || defaultFilename);
  }

  // Get as blob
  getBlob(): Blob {
    return this.pdf.getBlob();
  }
}
