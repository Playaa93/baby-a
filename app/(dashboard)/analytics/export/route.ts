import { NextRequest, NextResponse } from 'next/server';
import { PDFGenerator } from '@/lib/pdf/pdf-generator';
import { ReportBuilder, BabyInfo, TrackingEntry } from '@/lib/pdf/report-builder';
import { PediatricianReport, PediatricianReportOptions } from '@/lib/pdf/templates/pediatrician-report';
import { MonthlyReport, MonthlyReportOptions } from '@/lib/pdf/templates/monthly-report';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ExportRequestBody {
  reportType: 'pediatrician' | 'monthly';
  baby: BabyInfo;
  entries: TrackingEntry[];
  dateRange?: {
    start: string;
    end: string;
  };
  options?: {
    includeGrowth?: boolean;
    includeFeeding?: boolean;
    includeSleep?: boolean;
    includeDiaper?: boolean;
    includeMedication?: boolean;
    includeMilestones?: boolean;
    includeConcerns?: boolean;
    visitInfo?: {
      date?: string;
      reason?: string;
      doctor?: string;
    };
    doctorName?: string;
    clinicName?: string;
  };
}

/**
 * POST /api/analytics/export
 *
 * Server-side PDF generation endpoint
 * Use this as a fallback when client-side generation fails or for large reports
 */
export async function POST(request: NextRequest) {
  try {
    const body: ExportRequestBody = await request.json();

    const {
      reportType,
      baby,
      entries,
      dateRange,
      options = {},
    } = body;

    // Validate required fields
    if (!reportType || !baby || !entries) {
      return NextResponse.json(
        { error: 'Missing required fields: reportType, baby, entries' },
        { status: 400 }
      );
    }

    // Convert date strings to Date objects
    const parsedDateRange = dateRange
      ? {
          start: new Date(dateRange.start),
          end: new Date(dateRange.end),
        }
      : undefined;

    const parsedEntries: TrackingEntry[] = entries.map(entry => ({
      ...entry,
      timestamp: new Date(entry.timestamp),
    }));

    const parsedBaby: BabyInfo = {
      ...baby,
      dateOfBirth: new Date(baby.dateOfBirth),
    };

    // Build report data
    const reportBuilder = new ReportBuilder(
      parsedBaby,
      parsedEntries,
      parsedDateRange
    );

    const reportData = reportBuilder.buildReport({
      includeGrowth: options.includeGrowth ?? true,
      includeFeeding: options.includeFeeding ?? true,
      includeSleep: options.includeSleep ?? true,
      includeDiaper: options.includeDiaper ?? true,
      includeMedication: options.includeMedication ?? true,
      includeMilestones: options.includeMilestones ?? true,
      includeConcerns: options.includeConcerns ?? false,
      visitInfo: options.visitInfo,
    });

    // Generate PDF based on report type
    let pdf: PDFGenerator;
    let filename: string;

    if (reportType === 'pediatrician') {
      const pediatricianOptions: PediatricianReportOptions = {
        includeLogo: false,
        includeCharts: false, // Charts require client-side rendering
        doctorName: options.doctorName,
        clinicName: options.clinicName,
      };

      const report = new PediatricianReport(reportData, pediatricianOptions);
      pdf = report.generate();
      filename = `rapport-pediatre-${parsedBaby.name.toLowerCase().replace(/\s+/g, '-')}-${
        new Date().toISOString().split('T')[0]
      }.pdf`;
    } else {
      const monthlyOptions: MonthlyReportOptions = {
        includeLogo: false,
        includeCharts: false, // Charts require client-side rendering
        includePhotos: false, // Photos require client-side data
      };

      const report = new MonthlyReport(reportData, monthlyOptions);
      pdf = report.generate();
      const monthYear = new Date().toISOString().slice(0, 7);
      filename = `rapport-mensuel-${parsedBaby.name.toLowerCase().replace(/\s+/g, '-')}-${monthYear}.pdf`;
    }

    // Get PDF as buffer
    const arrayBuffer = await pdf.getBlob().arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);

    // Return PDF as response
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Error generating PDF:', error);

    return NextResponse.json(
      {
        error: 'Failed to generate PDF',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/analytics/export
 *
 * Health check endpoint
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'PDF export API is running',
    endpoints: {
      POST: {
        description: 'Generate PDF report',
        body: {
          reportType: "'pediatrician' | 'monthly'",
          baby: 'BabyInfo object',
          entries: 'TrackingEntry[]',
          dateRange: 'Optional { start: string, end: string }',
          options: 'Optional export options',
        },
      },
    },
  });
}
