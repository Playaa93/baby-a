# PDF Export - Usage Examples

## Installation

First, install the required dependencies:

```bash
npm install jspdf jspdf-autotable html2canvas date-fns
```

## Quick Start

### 1. Using the Dialog Component

```tsx
import { PDFExportDialog } from '@/components/pdf-export-dialog';
import { BabyInfo, TrackingEntry } from '@/lib/pdf/report-builder';

function MyComponent() {
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  const baby: BabyInfo = {
    name: 'Amalia Dupont',
    dateOfBirth: new Date('2025-04-15'),
    gender: 'female',
    currentWeight: 7.2,
    currentHeight: 65,
    weightPercentile: 50,
    heightPercentile: 45,
  };

  const entries: TrackingEntry[] = [
    // Your tracking entries
  ];

  return (
    <>
      <Button onClick={() => setExportDialogOpen(true)}>
        Export PDF Report
      </Button>

      <PDFExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        baby={baby}
        entries={entries}
      />
    </>
  );
}
```

### 2. Using the Hook Directly

```tsx
import { usePDFExport } from '@/hooks/use-pdf-export';
import { BabyInfo, TrackingEntry } from '@/lib/pdf/report-builder';

function MyComponent() {
  const {
    isExporting,
    progress,
    error,
    currentStep,
    exportReport,
    downloadPDF,
  } = usePDFExport();

  const handleExport = async () => {
    const baby: BabyInfo = {
      name: 'Amalia Dupont',
      dateOfBirth: new Date('2025-04-15'),
      currentWeight: 7.2,
      currentHeight: 65,
    };

    const entries: TrackingEntry[] = [
      // Your tracking entries
    ];

    const result = await exportReport(baby, entries, {
      reportType: 'pediatrician',
      dateRange: {
        start: new Date('2025-09-26'),
        end: new Date('2025-10-26'),
      },
      includeGrowth: true,
      includeFeeding: true,
      includeSleep: true,
      includeCharts: true,
    });

    if (result.success && result.blob && result.filename) {
      downloadPDF(result.blob, result.filename);
    }
  };

  return (
    <div>
      <Button onClick={handleExport} disabled={isExporting}>
        {isExporting ? `Exporting... ${progress}%` : 'Export Report'}
      </Button>
      {currentStep && <p>{currentStep}</p>}
      {error && <p className="text-red-500">{error}</p>}
    </div>
  );
}
```

### 3. Programmatic PDF Generation

```tsx
import { PDFGenerator } from '@/lib/pdf/pdf-generator';
import { ReportBuilder } from '@/lib/pdf/report-builder';
import { PediatricianReport } from '@/lib/pdf/templates/pediatrician-report';

function generatePediatricianReport() {
  // Prepare data
  const baby = {
    name: 'Amalia Dupont',
    dateOfBirth: new Date('2025-04-15'),
    currentWeight: 7.2,
    currentHeight: 65,
  };

  const entries = [
    // Your tracking entries
  ];

  // Build report data
  const reportBuilder = new ReportBuilder(baby, entries);
  const reportData = reportBuilder.buildReport({
    includeGrowth: true,
    includeFeeding: true,
    includeSleep: true,
  });

  // Generate PDF
  const report = new PediatricianReport(reportData, {
    includeCharts: true,
    doctorName: 'Dr. Martin',
    clinicName: 'Clinique des Enfants',
  });

  const pdf = report.generate();

  // Save PDF
  report.save('rapport-pediatre.pdf');

  // Or get as blob
  const blob = report.getBlob();
}
```

### 4. Monthly Report with Photos

```tsx
import { MonthlyReport } from '@/lib/pdf/templates/monthly-report';
import { ReportBuilder } from '@/lib/pdf/report-builder';

async function generateMonthlyReport() {
  const baby = {
    name: 'Amalia Dupont',
    dateOfBirth: new Date('2025-04-15'),
  };

  const entries = [
    // Your tracking entries for the month
  ];

  const reportBuilder = new ReportBuilder(baby, entries, {
    start: new Date('2025-10-01'),
    end: new Date('2025-10-31'),
  });

  const reportData = reportBuilder.buildReport({
    includeGrowth: true,
    includeFeeding: true,
    includeSleep: true,
    includeMilestones: true,
  });

  const report = new MonthlyReport(reportData, {
    includePhotos: true,
    photos: [
      {
        dataUrl: 'data:image/png;base64,...',
        caption: 'Premier sourire',
        date: '15 octobre 2025',
      },
      {
        dataUrl: 'data:image/png;base64,...',
        caption: 'À la plage',
        date: '20 octobre 2025',
      },
    ],
    includeMemories: true,
    memories: [
      {
        date: '10 octobre 2025',
        title: 'Premier mot',
        description: 'Amalia a dit "Papa" pour la première fois!',
      },
    ],
  });

  report.save('rapport-mensuel-octobre.pdf');
}
```

### 5. Export with Charts

```tsx
import { ChartToImage } from '@/lib/pdf/chart-to-image';
import { usePDFExport } from '@/hooks/use-pdf-export';

function ComponentWithCharts() {
  const { exportReport, downloadPDF } = usePDFExport();

  const handleExportWithCharts = async () => {
    // Convert charts to images first
    const growthChartImage = await ChartToImage.convertChartToPNG(
      'growth-chart', // Element ID
      { width: 800, height: 400 }
    );

    const feedingChartImage = await ChartToImage.convertChartToPNG(
      'feeding-chart',
      { width: 800, height: 400 }
    );

    // Export report with chart images
    const result = await exportReport(baby, entries, {
      reportType: 'pediatrician',
      includeCharts: true,
      chartElementIds: {
        growth: 'growth-chart',
        feeding: 'feeding-chart',
        sleep: 'sleep-chart',
      },
    });

    if (result.success && result.blob && result.filename) {
      downloadPDF(result.blob, result.filename);
    }
  };

  return (
    <div>
      {/* Your charts with IDs */}
      <div id="growth-chart">
        {/* Recharts component */}
      </div>
      <div id="feeding-chart">
        {/* Recharts component */}
      </div>

      <Button onClick={handleExportWithCharts}>
        Export with Charts
      </Button>
    </div>
  );
}
```

### 6. Server-Side Export (API Route)

```tsx
// Client-side code
async function exportViaAPI() {
  const response = await fetch('/api/analytics/export', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      reportType: 'pediatrician',
      baby: {
        name: 'Amalia Dupont',
        dateOfBirth: '2025-04-15',
        currentWeight: 7.2,
        currentHeight: 65,
      },
      entries: [
        // Your tracking entries (dates as strings)
      ],
      dateRange: {
        start: '2025-09-26',
        end: '2025-10-26',
      },
      options: {
        includeGrowth: true,
        includeFeeding: true,
        includeSleep: true,
        doctorName: 'Dr. Martin',
      },
    }),
  });

  if (response.ok) {
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rapport-pediatre.pdf';
    link.click();
    URL.revokeObjectURL(url);
  }
}
```

### 7. Share PDF (Mobile Support)

```tsx
import { usePDFExport } from '@/hooks/use-pdf-export';

function ShareButton() {
  const { exportReport, sharePDF } = usePDFExport();

  const handleShare = async () => {
    const result = await exportReport(baby, entries, {
      reportType: 'monthly',
    });

    if (result.success && result.blob && result.filename) {
      // Will use Web Share API on mobile, falls back to download
      await sharePDF(result.blob, result.filename);
    }
  };

  return <Button onClick={handleShare}>Share Report</Button>;
}
```

### 8. Email PDF

```tsx
import { usePDFExport } from '@/hooks/use-pdf-export';

function EmailButton() {
  const { exportReport, emailPDF } = usePDFExport();

  const handleEmail = async () => {
    const result = await exportReport(baby, entries, {
      reportType: 'pediatrician',
    });

    if (result.success && result.blob && result.filename) {
      // Opens default email client with attachment
      emailPDF(result.blob, result.filename, 'doctor@example.com');
    }
  };

  return <Button onClick={handleEmail}>Email to Doctor</Button>;
}
```

### 9. Print PDF

```tsx
import { usePDFExport } from '@/hooks/use-pdf-export';

function PrintButton() {
  const { exportReport, printPDF } = usePDFExport();

  const handlePrint = async () => {
    const result = await exportReport(baby, entries, {
      reportType: 'pediatrician',
    });

    if (result.success && result.blob) {
      // Opens print dialog
      printPDF(result.blob);
    }
  };

  return <Button onClick={handlePrint}>Print Report</Button>;
}
```

## Report Templates

### Pediatrician Report Structure

```
┌─────────────────────────────────────┐
│ HEADER (with logo & baby info)     │
├─────────────────────────────────────┤
│ 1. BABY INFORMATION                 │
│    - Name, DOB, Age                 │
│    - Current measurements           │
│    - Percentiles                    │
├─────────────────────────────────────┤
│ 2. VISIT INFORMATION                │
│    - Date, Reason, Doctor           │
├─────────────────────────────────────┤
│ 3. GROWTH CHART                     │
│    - Visual chart (if enabled)      │
│    - Recent measurements table      │
├─────────────────────────────────────┤
│ 4. FEEDING SUMMARY                  │
│    - Statistics                     │
│    - Recent feedings table          │
├─────────────────────────────────────┤
│ 5. SLEEP SUMMARY                    │
│    - Statistics                     │
│    - Recent sleep sessions          │
├─────────────────────────────────────┤
│ 6. DIAPER SUMMARY                   │
│    - Change statistics              │
├─────────────────────────────────────┤
│ 7. MEDICATIONS                      │
│    - Current medications            │
│    - Recent history                 │
├─────────────────────────────────────┤
│ 8. MILESTONES                       │
│    - Achieved milestones            │
├─────────────────────────────────────┤
│ 9. PARENT CONCERNS                  │
│    - Listed concerns                │
├─────────────────────────────────────┤
│ SIGNATURE SECTION                   │
│    - Doctor signature line          │
│    - Date                           │
├─────────────────────────────────────┤
│ FOOTER (page numbers)               │
└─────────────────────────────────────┘
```

### Monthly Report Structure

```
┌─────────────────────────────────────┐
│ COVER PAGE                          │
│    - Baby name (large)              │
│    - Month/Year                     │
│    - Age                            │
├─────────────────────────────────────┤
│ TABLE OF CONTENTS                   │
├─────────────────────────────────────┤
│ MONTH OVERVIEW                      │
│    - Period                         │
│    - Highlights                     │
├─────────────────────────────────────┤
│ GROWTH & DEVELOPMENT                │
│    - Monthly progress               │
│    - Chart (if enabled)             │
├─────────────────────────────────────┤
│ FEEDING SECTION                     │
│    - Statistics                     │
│    - Trends                         │
│    - Chart (if enabled)             │
├─────────────────────────────────────┤
│ SLEEP SECTION                       │
│    - Statistics                     │
│    - Quality assessment             │
│    - Chart (if enabled)             │
├─────────────────────────────────────┤
│ DIAPER SECTION                      │
│    - Statistics                     │
├─────────────────────────────────────┤
│ MILESTONES                          │
│    - Achievements this month        │
├─────────────────────────────────────┤
│ MEMORIES                            │
│    - Special moments                │
├─────────────────────────────────────┤
│ PHOTO GALLERY                       │
│    - Photos with captions           │
└─────────────────────────────────────┘
```

## Customization

### Custom PDF Styling

```tsx
import { PDFGenerator } from '@/lib/pdf/pdf-generator';

const pdf = new PDFGenerator({
  orientation: 'portrait',
  unit: 'mm',
  format: 'a4',
});

// Add custom header
pdf.addHeader('Custom Title', 'Custom Subtitle', logoDataUrl);

// Add custom section
pdf.addSectionHeader('My Custom Section', '🎨');

// Add custom content
pdf.addText('This is custom text', 12, true);
pdf.addBulletList(['Item 1', 'Item 2', 'Item 3']);

// Add custom table
pdf.addTable(
  ['Column 1', 'Column 2'],
  [['Row 1 Col 1', 'Row 1 Col 2']]
);

// Save
pdf.save('custom-report.pdf');
```

## Error Handling

```tsx
import { usePDFExport } from '@/hooks/use-pdf-export';

function SafeExport() {
  const { exportReport, error, reset } = usePDFExport();

  const handleExport = async () => {
    try {
      const result = await exportReport(baby, entries, options);

      if (!result.success) {
        console.error('Export failed:', result.error);
        // Show error to user
        toast.error(result.error);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      toast.error('Une erreur inattendue est survenue');
    } finally {
      // Reset state after some time
      setTimeout(reset, 3000);
    }
  };

  return (
    <>
      <Button onClick={handleExport}>Export</Button>
      {error && <Alert variant="destructive">{error}</Alert>}
    </>
  );
}
```

## Performance Tips

1. **Lazy load the dialog**: Use dynamic imports to reduce initial bundle size
   ```tsx
   const PDFExportDialog = dynamic(() =>
     import('@/components/pdf-export-dialog').then(mod => mod.PDFExportDialog)
   );
   ```

2. **Limit data**: Only include necessary entries for the date range
   ```tsx
   const filteredEntries = entries.filter(entry =>
     entry.timestamp >= dateRange.start &&
     entry.timestamp <= dateRange.end
   );
   ```

3. **Optimize charts**: Use lower resolution for charts if file size is a concern
   ```tsx
   const chartImage = await ChartToImage.convertChartToPNG('chart-id', {
     width: 600,  // Lower resolution
     height: 300,
     quality: 0.8,  // Lower quality
   });
   ```

4. **Use server-side for large reports**: Offload heavy processing to the server
   ```tsx
   if (entries.length > 1000) {
     // Use server-side API route
     await exportViaAPI();
   } else {
     // Use client-side generation
     await exportReport(baby, entries, options);
   }
   ```

## Dependencies

Add these to your `package.json`:

```json
{
  "dependencies": {
    "jspdf": "^2.5.1",
    "jspdf-autotable": "^3.8.2",
    "html2canvas": "^1.4.1",
    "date-fns": "^3.0.0"
  }
}
```
