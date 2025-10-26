# PDF Export - Quick Reference

## 🚀 Installation (1 command)

```bash
npm install jspdf jspdf-autotable html2canvas date-fns
```

## 💡 Basic Usage (Copy & Paste)

### Option 1: Use the Dialog Component (Recommended)

```tsx
import { useState } from 'react';
import { PDFExportDialog } from '@/components/pdf-export-dialog';
import { Button } from '@/components/ui/button';

function MyPage() {
  const [open, setOpen] = useState(false);

  // Your data
  const baby = {
    name: 'Amalia Dupont',
    dateOfBirth: new Date('2025-04-15'),
    currentWeight: 7.2,
    currentHeight: 65,
  };

  const entries = []; // Your tracking entries

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        📄 Export PDF
      </Button>

      <PDFExportDialog
        open={open}
        onOpenChange={setOpen}
        baby={baby}
        entries={entries}
      />
    </>
  );
}
```

### Option 2: Use the Hook Directly

```tsx
import { usePDFExport } from '@/hooks/use-pdf-export';
import { Button } from '@/components/ui/button';

function QuickExport() {
  const { exportReport, downloadPDF, isExporting } = usePDFExport();

  const handleExport = async () => {
    const result = await exportReport(baby, entries, {
      reportType: 'pediatrician',
      includeGrowth: true,
      includeFeeding: true,
      includeSleep: true,
    });

    if (result.success && result.blob && result.filename) {
      downloadPDF(result.blob, result.filename);
    }
  };

  return (
    <Button onClick={handleExport} disabled={isExporting}>
      {isExporting ? 'Generating...' : 'Export Report'}
    </Button>
  );
}
```

## 📋 Common Scenarios

### Pediatrician Appointment Report

```tsx
const result = await exportReport(baby, entries, {
  reportType: 'pediatrician',
  dateRange: {
    start: subDays(new Date(), 30),
    end: new Date()
  },
  includeGrowth: true,
  includeFeeding: true,
  includeSleep: true,
  includeDiaper: true,
  includeMedication: true,
  includeMilestones: true,
  includeCharts: true,
  visitInfo: {
    reason: 'Visite de routine 6 mois',
    doctor: 'Dr. Martin'
  }
});
```

### Monthly Summary

```tsx
const result = await exportReport(baby, entries, {
  reportType: 'monthly',
  dateRange: {
    start: new Date('2025-10-01'),
    end: new Date('2025-10-31')
  },
  includeCharts: true,
  includePhotos: true,
  photos: [
    { dataUrl: photoBase64, caption: 'Premier sourire' }
  ]
});
```

### Last 7 Days Quick Report

```tsx
const result = await exportReport(baby, entries, {
  reportType: 'pediatrician',
  dateRange: {
    start: subDays(new Date(), 7),
    end: new Date()
  }
});
```

## 🎯 Export Actions

### Download PDF

```tsx
const { downloadPDF } = usePDFExport();
downloadPDF(blob, 'my-report.pdf');
```

### Share PDF (Mobile)

```tsx
const { sharePDF } = usePDFExport();
await sharePDF(blob, 'my-report.pdf');
```

### Email PDF

```tsx
const { emailPDF } = usePDFExport();
emailPDF(blob, 'my-report.pdf', 'doctor@example.com');
```

### Print PDF

```tsx
const { printPDF } = usePDFExport();
printPDF(blob);
```

## 🎨 Customization

### With Charts

```tsx
{
  includeCharts: true,
  chartElementIds: {
    growth: 'growth-chart',      // Element ID
    feeding: 'feeding-chart',
    sleep: 'sleep-chart',
  }
}
```

### With Photos

```tsx
{
  includePhotos: true,
  photos: [
    {
      dataUrl: 'data:image/png;base64,...',
      caption: 'Photo caption',
      date: '15 Oct 2025'
    }
  ]
}
```

### With Memories

```tsx
{
  memories: [
    {
      date: '10 Oct 2025',
      title: 'Premier mot',
      description: 'Bébé a dit "Papa"!'
    }
  ]
}
```

## 📊 Progress Tracking

```tsx
const { isExporting, progress, currentStep } = usePDFExport();

return (
  <>
    {isExporting && (
      <div>
        <Progress value={progress} />
        <p>{currentStep} ({progress}%)</p>
      </div>
    )}
  </>
);
```

## ⚠️ Error Handling

```tsx
const { error, reset } = usePDFExport();

if (error) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
      <Button onClick={reset}>Try Again</Button>
    </Alert>
  );
}
```

## 🔧 TypeScript Types

```typescript
import type {
  BabyInfo,
  TrackingEntry,
  ExportOptions,
  ReportType
} from '@/lib/pdf/report-builder';

const baby: BabyInfo = {
  name: string;
  dateOfBirth: Date;
  gender?: 'male' | 'female';
  currentWeight?: number;
  currentHeight?: number;
  weightPercentile?: number;
  heightPercentile?: number;
};

const entry: TrackingEntry = {
  id: string;
  type: 'feeding' | 'sleep' | 'diaper' | 'medication' | 'milestone' | 'growth';
  timestamp: Date;
  data: any;
};
```

## 📱 Date Ranges

```tsx
import { subDays, subMonths } from 'date-fns';

// Last 7 days
{ start: subDays(new Date(), 7), end: new Date() }

// Last 30 days
{ start: subDays(new Date(), 30), end: new Date() }

// Last 3 months
{ start: subMonths(new Date(), 3), end: new Date() }

// Custom range
{ start: new Date('2025-10-01'), end: new Date('2025-10-31') }
```

## 🌐 API Route (Server-side)

```tsx
// POST to /api/analytics/export
const response = await fetch('/api/analytics/export', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    reportType: 'pediatrician',
    baby: { /* BabyInfo with dates as strings */ },
    entries: [ /* TrackingEntry[] with dates as strings */ ],
    dateRange: {
      start: '2025-09-26',
      end: '2025-10-26'
    }
  })
});

const blob = await response.blob();
```

## 🎯 Common Patterns

### Add to Page Header

```tsx
<div className="flex justify-between items-center mb-6">
  <h1>Analytics</h1>
  <Button onClick={() => setExportOpen(true)}>
    📄 Export Report
  </Button>
</div>
```

### Add to Settings

```tsx
<Card>
  <CardHeader>
    <CardTitle>Export & Reports</CardTitle>
  </CardHeader>
  <CardContent>
    <Button>Generate Pediatrician Report</Button>
    <Button>Generate Monthly Summary</Button>
  </CardContent>
</Card>
```

### Add to Context Menu

```tsx
<DropdownMenu>
  <DropdownMenuTrigger>Options</DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem onClick={handleExport}>
      📄 Export PDF
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

## 🚀 Performance Tips

### Lazy Load

```tsx
import dynamic from 'next/dynamic';

const PDFExportDialog = dynamic(
  () => import('@/components/pdf-export-dialog').then(m => m.PDFExportDialog),
  { ssr: false }
);
```

### Limit Data

```tsx
const filteredEntries = entries.filter(e =>
  e.timestamp >= dateRange.start &&
  e.timestamp <= dateRange.end
);
```

### Optimize Charts

```tsx
await ChartToImage.convertChartToPNG('chart-id', {
  width: 600,
  height: 300,
  quality: 0.8
});
```

## 🐛 Troubleshooting

### PDF is blank
```tsx
// Check console for errors
console.log('Baby:', baby);
console.log('Entries:', entries);
```

### Charts not showing
```tsx
// Ensure elements have IDs
<div id="growth-chart">
  <LineChart {...props} />
</div>
```

### Memory issues
```tsx
// Use server-side for large datasets
if (entries.length > 1000) {
  // Use API route instead
  await fetch('/api/analytics/export', { ... });
}
```

## 📚 Full Documentation

- **Overview**: `pdf-export-README.md`
- **Examples**: `pdf-export-usage-examples.md`
- **Features**: `pdf-export-features.md`
- **Integration**: `pdf-export-integration-guide.md`
- **Summary**: `pdf-export-SUMMARY.md`

## ✅ Checklist

- [ ] Install dependencies
- [ ] Import component
- [ ] Add to your page
- [ ] Test with sample data
- [ ] Deploy to production

## 💬 Need More Help?

See the full documentation in the `docs/` folder!
