import { useState, useCallback } from 'react';
import { PDFGenerator } from '@/lib/pdf/pdf-generator';
import { ReportBuilder, BabyInfo, TrackingEntry } from '@/lib/pdf/report-builder';
import { PediatricianReport, PediatricianReportOptions } from '@/lib/pdf/templates/pediatrician-report';
import { MonthlyReport, MonthlyReportOptions } from '@/lib/pdf/templates/monthly-report';
import { ChartToImage } from '@/lib/pdf/chart-to-image';

export type ReportType = 'pediatrician' | 'monthly';

export interface ExportOptions {
  reportType: ReportType;
  dateRange?: {
    start: Date;
    end: Date;
  };
  includeGrowth?: boolean;
  includeFeeding?: boolean;
  includeSleep?: boolean;
  includeDiaper?: boolean;
  includeMedication?: boolean;
  includeMilestones?: boolean;
  includeConcerns?: boolean;
  includeCharts?: boolean;
  includePhotos?: boolean;
  chartElementIds?: {
    growth?: string;
    feeding?: string;
    sleep?: string;
    diapers?: string;
  };
  visitInfo?: {
    date?: string;
    reason?: string;
    doctor?: string;
  };
  photos?: Array<{
    dataUrl: string;
    caption?: string;
    date?: string;
  }>;
  memories?: Array<{
    date: string;
    title: string;
    description: string;
  }>;
  logoDataUrl?: string;
  doctorName?: string;
  clinicName?: string;
}

export interface PDFExportState {
  isExporting: boolean;
  progress: number;
  error: string | null;
  currentStep: string;
}

export interface PDFExportResult {
  success: boolean;
  blob?: Blob;
  filename?: string;
  error?: string;
}

export function usePDFExport() {
  const [state, setState] = useState<PDFExportState>({
    isExporting: false,
    progress: 0,
    error: null,
    currentStep: '',
  });

  // Update progress
  const updateProgress = useCallback((progress: number, step: string) => {
    setState(prev => ({
      ...prev,
      progress,
      currentStep: step,
    }));
  }, []);

  // Export report
  const exportReport = useCallback(
    async (
      baby: BabyInfo,
      entries: TrackingEntry[],
      options: ExportOptions
    ): Promise<PDFExportResult> => {
      setState({
        isExporting: true,
        progress: 0,
        error: null,
        currentStep: 'Initialisation...',
      });

      try {
        // Step 1: Build report data (20%)
        updateProgress(10, 'Construction des données du rapport...');

        const reportBuilder = new ReportBuilder(baby, entries, options.dateRange);

        const reportData = reportBuilder.buildReport({
          includeGrowth: options.includeGrowth,
          includeFeeding: options.includeFeeding,
          includeSleep: options.includeSleep,
          includeDiaper: options.includeDiaper,
          includeMedication: options.includeMedication,
          includeMilestones: options.includeMilestones,
          includeConcerns: options.includeConcerns,
          visitInfo: options.visitInfo,
        });

        updateProgress(20, 'Données du rapport prêtes');

        // Step 2: Generate chart images if needed (40%)
        let chartImages: any = {};

        if (options.includeCharts && options.chartElementIds) {
          updateProgress(30, 'Génération des graphiques...');

          const chartPromises: Promise<{ key: string; image: string }>[] = [];

          if (options.chartElementIds.growth) {
            chartPromises.push(
              ChartToImage.convertChartToPNG(options.chartElementIds.growth, {
                width: 800,
                height: 400,
              }).then(image => ({ key: 'growth', image }))
            );
          }

          if (options.chartElementIds.feeding) {
            chartPromises.push(
              ChartToImage.convertChartToPNG(options.chartElementIds.feeding, {
                width: 800,
                height: 400,
              }).then(image => ({ key: 'feeding', image }))
            );
          }

          if (options.chartElementIds.sleep) {
            chartPromises.push(
              ChartToImage.convertChartToPNG(options.chartElementIds.sleep, {
                width: 800,
                height: 400,
              }).then(image => ({ key: 'sleep', image }))
            );
          }

          if (options.chartElementIds.diapers) {
            chartPromises.push(
              ChartToImage.convertChartToPNG(options.chartElementIds.diapers, {
                width: 800,
                height: 400,
              }).then(image => ({ key: 'diapers', image }))
            );
          }

          const results = await Promise.all(chartPromises);
          results.forEach(({ key, image }) => {
            chartImages[key] = image;
          });

          updateProgress(50, 'Graphiques générés');
        }

        // Step 3: Generate PDF (80%)
        updateProgress(60, 'Génération du PDF...');

        let pdf: PDFGenerator;
        let filename: string;

        if (options.reportType === 'pediatrician') {
          const pediatricianOptions: PediatricianReportOptions = {
            includeLogo: !!options.logoDataUrl,
            logoDataUrl: options.logoDataUrl,
            includeCharts: options.includeCharts,
            chartImages,
            doctorName: options.doctorName,
            clinicName: options.clinicName,
          };

          const report = new PediatricianReport(reportData, pediatricianOptions);
          pdf = report.generate();
          filename = `rapport-pediatre-${baby.name.toLowerCase().replace(/\s+/g, '-')}-${
            new Date().toISOString().split('T')[0]
          }.pdf`;

          updateProgress(80, 'Rapport pédiatre généré');
        } else {
          const monthlyOptions: MonthlyReportOptions = {
            includeLogo: !!options.logoDataUrl,
            logoDataUrl: options.logoDataUrl,
            includeCharts: options.includeCharts,
            chartImages,
            includePhotos: options.includePhotos,
            photos: options.photos,
            includeMemories: !!options.memories && options.memories.length > 0,
            memories: options.memories,
          };

          const report = new MonthlyReport(reportData, monthlyOptions);
          pdf = report.generate();
          const monthYear = new Date().toISOString().slice(0, 7);
          filename = `rapport-mensuel-${baby.name.toLowerCase().replace(/\s+/g, '-')}-${monthYear}.pdf`;

          updateProgress(80, 'Rapport mensuel généré');
        }

        // Step 4: Create blob (100%)
        updateProgress(90, 'Finalisation...');

        const blob = pdf.getBlob();

        updateProgress(100, 'Terminé!');

        setState({
          isExporting: false,
          progress: 100,
          error: null,
          currentStep: 'Terminé',
        });

        return {
          success: true,
          blob,
          filename,
        };
      } catch (error) {
        console.error('Error exporting PDF:', error);

        const errorMessage = error instanceof Error ? error.message : 'Erreur lors de la génération du PDF';

        setState({
          isExporting: false,
          progress: 0,
          error: errorMessage,
          currentStep: '',
        });

        return {
          success: false,
          error: errorMessage,
        };
      }
    },
    [updateProgress]
  );

  // Download PDF
  const downloadPDF = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  // Share PDF (uses Web Share API if available)
  const sharePDF = useCallback(async (blob: Blob, filename: string) => {
    if (navigator.share && navigator.canShare) {
      const file = new File([blob], filename, { type: 'application/pdf' });

      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Rapport Baby Amalia',
            text: 'Voici le rapport de suivi de bébé',
          });
          return { success: true };
        } catch (error) {
          console.error('Error sharing PDF:', error);
          return { success: false, error: 'Erreur lors du partage' };
        }
      }
    }

    // Fallback: download
    downloadPDF(blob, filename);
    return { success: true };
  }, [downloadPDF]);

  // Email PDF (opens default email client)
  const emailPDF = useCallback((blob: Blob, filename: string, recipientEmail?: string) => {
    const dataUrl = URL.createObjectURL(blob);
    const subject = encodeURIComponent('Rapport Baby Amalia');
    const body = encodeURIComponent(
      `Bonjour,\n\nVeuillez trouver ci-joint le rapport de suivi de bébé.\n\nCordialement`
    );

    const mailtoLink = `mailto:${recipientEmail || ''}?subject=${subject}&body=${body}`;

    // Note: Attachments via mailto are not universally supported
    // Better to download and let user attach manually
    window.open(mailtoLink, '_blank');
    downloadPDF(blob, filename);
  }, [downloadPDF]);

  // Print PDF
  const printPDF = useCallback((blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = url;

    iframe.onload = () => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
        URL.revokeObjectURL(url);
      }, 1000);
    };

    document.body.appendChild(iframe);
  }, []);

  // Reset state
  const reset = useCallback(() => {
    setState({
      isExporting: false,
      progress: 0,
      error: null,
      currentStep: '',
    });
  }, []);

  return {
    ...state,
    exportReport,
    downloadPDF,
    sharePDF,
    emailPDF,
    printPDF,
    reset,
  };
}
