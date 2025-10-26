import { PDFGenerator } from '../pdf-generator';
import { ReportData } from '../report-builder';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export interface MonthlyReportOptions {
  includeLogo?: boolean;
  logoDataUrl?: string;
  includeCharts?: boolean;
  chartImages?: {
    growth?: string;
    feeding?: string;
    sleep?: string;
    diapers?: string;
  };
  includePhotos?: boolean;
  photos?: Array<{
    dataUrl: string;
    caption?: string;
    date?: string;
  }>;
  includeMemories?: boolean;
  memories?: Array<{
    date: string;
    title: string;
    description: string;
  }>;
}

export class MonthlyReport {
  private pdf: PDFGenerator;
  private data: ReportData;
  private options: MonthlyReportOptions;

  constructor(data: ReportData, options: MonthlyReportOptions = {}) {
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
    this.addCoverPage();
    this.addTableOfContents();
    this.addMonthOverview();
    this.addGrowthSection();
    this.addFeedingSection();
    this.addSleepSection();
    this.addDiaperSection();
    this.addMilestoneSection();
    this.addMemoriesSection();
    this.addPhotoGallery();

    return this.pdf;
  }

  // Add cover page
  private addCoverPage() {
    const monthYear = format(this.data.dateRange.start, 'MMMM yyyy', { locale: fr });
    const title = `Rapport Mensuel`;
    const subtitle = monthYear.charAt(0).toUpperCase() + monthYear.slice(1);

    this.pdf.addHeader(title, subtitle, this.options.logoDataUrl);

    this.pdf.addSpacing(30);

    // Baby name in large font
    this.pdf.getDoc().setFontSize(24);
    this.pdf.getDoc().setFont('helvetica', 'bold');
    const nameWidth = this.pdf.getDoc().getTextWidth(this.data.baby.name);
    this.pdf.getDoc().text(
      this.data.baby.name,
      (this.pdf.getDoc().internal.pageSize.getWidth() - nameWidth) / 2,
      100
    );

    // Age
    this.pdf.getDoc().setFontSize(14);
    this.pdf.getDoc().setFont('helvetica', 'normal');
    const ageText = `Âge: ${this.data.sections.babyInfo.age}`;
    const ageWidth = this.pdf.getDoc().getTextWidth(ageText);
    this.pdf.getDoc().text(
      ageText,
      (this.pdf.getDoc().internal.pageSize.getWidth() - ageWidth) / 2,
      110
    );

    this.pdf.addPageBreak();
  }

  // Add table of contents
  private addTableOfContents() {
    this.pdf.addSectionHeader('TABLE DES MATIÈRES', '📋');
    this.pdf.addSpacing(5);

    const sections = [
      'Aperçu du Mois',
      'Croissance et Développement',
      'Alimentation',
      'Sommeil',
      'Couches',
      'Jalons de Développement',
      ...(this.options.includeMemories ? ['Souvenirs du Mois'] : []),
      ...(this.options.includePhotos ? ['Galerie Photos'] : []),
    ];

    sections.forEach((section, index) => {
      this.pdf.addText(`${index + 1}. ${section}`, 11);
    });

    this.pdf.addPageBreak();
  }

  // Add month overview
  private addMonthOverview() {
    this.pdf.addSectionHeader('APERÇU DU MOIS', '📅');

    const startDate = format(this.data.dateRange.start, 'dd MMMM yyyy', { locale: fr });
    const endDate = format(this.data.dateRange.end, 'dd MMMM yyyy', { locale: fr });

    this.pdf.addKeyValuePairs([
      { key: 'Période', value: `${startDate} - ${endDate}` },
      { key: 'Nom', value: this.data.sections.babyInfo.name },
      { key: 'Âge au début du mois', value: this.data.sections.babyInfo.age },
    ]);

    this.pdf.addSpacing(10);

    // Monthly highlights
    this.pdf.addText('Points Forts du Mois:', 12, true);
    this.pdf.addSpacing(5);

    const highlights = this.generateMonthlyHighlights();
    this.pdf.addBulletList(highlights);

    this.pdf.addSpacing(10);
  }

  // Add growth section with charts
  private addGrowthSection() {
    if (!this.data.sections.growth) return;

    this.pdf.addSectionHeader('CROISSANCE ET DÉVELOPPEMENT', '📈');

    const growth = this.data.sections.growth;

    // Current measurements
    if (growth.entries.length > 0) {
      const latest = growth.entries[growth.entries.length - 1];
      const first = growth.entries[0];

      this.pdf.addText('Mesures du Mois:', 11, true);
      this.pdf.addSpacing(3);

      this.pdf.addKeyValuePairs([
        { key: 'Début du mois', value: `Poids: ${first.weight || '-'} kg, Taille: ${first.height || '-'} cm` },
        { key: 'Fin du mois', value: `Poids: ${latest.weight || '-'} kg, Taille: ${latest.height || '-'} cm` },
        ...(first.weight && latest.weight ? [{
          key: 'Gain de poids',
          value: `${(latest.weight - first.weight).toFixed(2)} kg`
        }] : []),
        ...(first.height && latest.height ? [{
          key: 'Croissance',
          value: `${(latest.height - first.height).toFixed(1)} cm`
        }] : []),
      ]);

      this.pdf.addSpacing(10);
    }

    // Growth chart
    if (this.options.includeCharts && this.options.chartImages?.growth) {
      this.pdf.addText('Courbe de Croissance:', 11, true);
      this.pdf.addSpacing(5);
      this.pdf.addImage(
        this.options.chartImages.growth,
        160,
        100,
        'Évolution du poids et de la taille sur le mois'
      );
    }

    this.pdf.addSpacing(5);
  }

  // Add feeding section with trends
  private addFeedingSection() {
    if (!this.data.sections.feeding) return;

    this.pdf.addSectionHeader('ALIMENTATION', '🍼');

    const feeding = this.data.sections.feeding;

    // Statistics
    this.pdf.addText('Statistiques du Mois:', 11, true);
    this.pdf.addSpacing(3);

    this.pdf.addBulletList([
      `Total de repas: ${feeding.summary.totalFeedings}`,
      `Moyenne par jour: ${feeding.summary.averagePerDay}`,
      `Allaitement: ${feeding.summary.breastfeedingCount} fois (${((feeding.summary.breastfeedingCount / feeding.summary.totalFeedings) * 100).toFixed(1)}%)`,
      `Biberon: ${feeding.summary.bottleCount} fois (${((feeding.summary.bottleCount / feeding.summary.totalFeedings) * 100).toFixed(1)}%)`,
      `Solides: ${feeding.summary.solidCount} fois (${((feeding.summary.solidCount / feeding.summary.totalFeedings) * 100).toFixed(1)}%)`,
      ...(feeding.summary.averageVolume ? [`Volume moyen (biberon): ${feeding.summary.averageVolume} ml`] : []),
    ]);

    this.pdf.addSpacing(10);

    // Feeding chart
    if (this.options.includeCharts && this.options.chartImages?.feeding) {
      this.pdf.addImage(
        this.options.chartImages.feeding,
        160,
        100,
        'Répartition des types d\'alimentation'
      );
    }

    this.pdf.addSpacing(5);
  }

  // Add sleep section with patterns
  private addSleepSection() {
    if (!this.data.sections.sleep) return;

    this.pdf.addSectionHeader('SOMMEIL', '😴');

    const sleep = this.data.sections.sleep;

    // Statistics
    this.pdf.addText('Statistiques du Mois:', 11, true);
    this.pdf.addSpacing(3);

    const totalSleepPerDay = sleep.summary.averageNightSleep + sleep.summary.averageDaySleep;

    this.pdf.addBulletList([
      `Sommeil total moyen: ${totalSleepPerDay.toFixed(1)} heures par jour`,
      `Sommeil nocturne moyen: ${sleep.summary.averageNightSleep} heures`,
      `Sommeil diurne moyen: ${sleep.summary.averageDaySleep} heures`,
      `Nombre moyen de siestes: ${sleep.summary.averageNaps} par jour`,
      `Plus longue période: ${sleep.summary.longestSleep} heures`,
    ]);

    this.pdf.addSpacing(10);

    // Sleep quality assessment
    this.pdf.addText('Qualité du Sommeil:', 11, true);
    this.pdf.addSpacing(3);

    const sleepQuality = this.assessSleepQuality(sleep.summary.averageNightSleep, sleep.summary.longestSleep);
    this.pdf.addText(sleepQuality, 10);

    this.pdf.addSpacing(10);

    // Sleep chart
    if (this.options.includeCharts && this.options.chartImages?.sleep) {
      this.pdf.addImage(
        this.options.chartImages.sleep,
        160,
        100,
        'Évolution du sommeil sur le mois'
      );
    }

    this.pdf.addSpacing(5);
  }

  // Add diaper section
  private addDiaperSection() {
    if (!this.data.sections.diaper) return;

    this.pdf.addSectionHeader('COUCHES', '🍑');

    const diaper = this.data.sections.diaper;

    this.pdf.addText('Statistiques du Mois:', 11, true);
    this.pdf.addSpacing(3);

    this.pdf.addBulletList([
      `Total de changes: ${diaper.summary.totalChanges}`,
      `Moyenne par jour: ${diaper.summary.averagePerDay}`,
      `Couches mouillées: ${diaper.summary.wetCount} (${((diaper.summary.wetCount / diaper.summary.totalChanges) * 100).toFixed(1)}%)`,
      `Selles: ${diaper.summary.dirtyCount} (${((diaper.summary.dirtyCount / diaper.summary.totalChanges) * 100).toFixed(1)}%)`,
      `Mixte: ${diaper.summary.bothCount} (${((diaper.summary.bothCount / diaper.summary.totalChanges) * 100).toFixed(1)}%)`,
    ]);

    this.pdf.addSpacing(5);
  }

  // Add milestone section
  private addMilestoneSection() {
    if (!this.data.sections.milestones || this.data.sections.milestones.achieved.length === 0) return;

    this.pdf.addSectionHeader('JALONS DE DÉVELOPPEMENT', '🎯');

    const milestones = this.data.sections.milestones;

    this.pdf.addText('Jalons Atteints ce Mois:', 11, true);
    this.pdf.addSpacing(3);

    milestones.achieved.forEach(milestone => {
      this.pdf.addText(`✓ ${milestone.milestone}`, 10, true);
      this.pdf.addText(`  Date: ${milestone.date} (${milestone.ageAtAchievement})`, 9);
      this.pdf.addText(`  Catégorie: ${milestone.category}`, 9);
      this.pdf.addSpacing(5);
    });

    this.pdf.addSpacing(5);
  }

  // Add memories section
  private addMemoriesSection() {
    if (!this.options.includeMemories || !this.options.memories || this.options.memories.length === 0) return;

    this.pdf.addSectionHeader('SOUVENIRS DU MOIS', '💭');

    this.options.memories.forEach(memory => {
      this.pdf.addText(memory.title, 11, true);
      this.pdf.addText(`Date: ${memory.date}`, 9);
      this.pdf.addSpacing(3);
      this.pdf.addText(memory.description, 10);
      this.pdf.addSpacing(8);
      this.pdf.addHorizontalLine();
      this.pdf.addSpacing(5);
    });
  }

  // Add photo gallery
  private addPhotoGallery() {
    if (!this.options.includePhotos || !this.options.photos || this.options.photos.length === 0) return;

    this.pdf.addSectionHeader('GALERIE PHOTOS', '📸');
    this.pdf.addSpacing(5);

    this.options.photos.forEach((photo, index) => {
      // Add 2 photos per page
      if (index > 0 && index % 2 === 0) {
        this.pdf.addPageBreak();
      }

      const caption = photo.caption || `Photo ${index + 1}`;
      const fullCaption = photo.date ? `${caption} - ${photo.date}` : caption;

      this.pdf.addImage(photo.dataUrl, 150, 100, fullCaption);
      this.pdf.addSpacing(10);
    });
  }

  // Helper: Generate monthly highlights
  private generateMonthlyHighlights(): string[] {
    const highlights: string[] = [];

    // Growth highlight
    if (this.data.sections.growth && this.data.sections.growth.entries.length > 1) {
      const first = this.data.sections.growth.entries[0];
      const last = this.data.sections.growth.entries[this.data.sections.growth.entries.length - 1];

      if (first.weight && last.weight) {
        const weightGain = (last.weight - first.weight).toFixed(2);
        highlights.push(`Gain de poids: ${weightGain} kg`);
      }
    }

    // Milestone highlight
    if (this.data.sections.milestones && this.data.sections.milestones.achieved.length > 0) {
      highlights.push(`${this.data.sections.milestones.achieved.length} nouveau(x) jalon(s) atteint(s)`);
    }

    // Sleep highlight
    if (this.data.sections.sleep) {
      highlights.push(`Sommeil nocturne moyen: ${this.data.sections.sleep.summary.averageNightSleep} heures`);
    }

    // Feeding highlight
    if (this.data.sections.feeding) {
      highlights.push(`${this.data.sections.feeding.summary.totalFeedings} repas au total`);
    }

    return highlights;
  }

  // Helper: Assess sleep quality
  private assessSleepQuality(averageNightSleep: number, longestSleep: number): string {
    if (averageNightSleep >= 10 && longestSleep >= 8) {
      return '✓ Excellent - Bébé dort bien la nuit avec de longues périodes ininterrompues.';
    } else if (averageNightSleep >= 8 && longestSleep >= 6) {
      return '○ Bon - Sommeil nocturne satisfaisant avec quelques réveils.';
    } else if (averageNightSleep >= 6) {
      return '△ Moyen - Sommeil fragmenté, plusieurs réveils nocturnes.';
    } else {
      return '! À surveiller - Sommeil insuffisant, consulter le pédiatre si cela persiste.';
    }
  }

  // Save PDF
  save(filename?: string) {
    const monthYear = format(this.data.dateRange.start, 'yyyy-MM', { locale: fr });
    const defaultFilename = `rapport-mensuel-${this.data.baby.name.toLowerCase().replace(/\s+/g, '-')}-${monthYear}.pdf`;

    this.pdf.save(filename || defaultFilename);
  }

  // Get as blob
  getBlob(): Blob {
    return this.pdf.getBlob();
  }
}
