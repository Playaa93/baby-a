/**
 * PDF Export System for Baby Amalia
 *
 * Professional PDF report generation for pediatrician appointments and monthly summaries.
 *
 * @example
 * ```tsx
 * import { PDFExportDialog } from '@/components/pdf-export-dialog';
 * import { usePDFExport } from '@/hooks/use-pdf-export';
 *
 * function MyPage() {
 *   const [open, setOpen] = useState(false);
 *
 *   return (
 *     <>
 *       <Button onClick={() => setOpen(true)}>Export PDF</Button>
 *       <PDFExportDialog open={open} onOpenChange={setOpen} baby={baby} entries={entries} />
 *     </>
 *   );
 * }
 * ```
 *
 * @see {@link file://./pdf-generator.ts} Core PDF generation
 * @see {@link file://./report-builder.ts} Data aggregation
 * @see {@link file://./chart-to-image.ts} Chart conversion
 * @see {@link file://./templates/pediatrician-report.ts} Medical report template
 * @see {@link file://./templates/monthly-report.ts} Monthly summary template
 */

// Core exports
export { PDFGenerator } from './pdf-generator';
export type { PDFConfig, PageMargins, PDFColors } from './pdf-generator';

export { ReportBuilder } from './report-builder';
export type {
  BabyInfo,
  TrackingEntry,
  ReportData,
  BabyInfoSection,
  VisitInfoSection,
  GrowthSection,
  FeedingSection,
  SleepSection,
  DiaperSection,
  MedicationSection,
  MilestoneSection,
  ConcernSection,
} from './report-builder';

export { ChartToImage } from './chart-to-image';
export type { ChartExportOptions } from './chart-to-image';

// Template exports
export { PediatricianReport } from './templates/pediatrician-report';
export type { PediatricianReportOptions } from './templates/pediatrician-report';

export { MonthlyReport } from './templates/monthly-report';
export type { MonthlyReportOptions } from './templates/monthly-report';
