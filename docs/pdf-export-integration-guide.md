# PDF Export - Integration Guide

## Step 1: Install Dependencies

```bash
npm install jspdf jspdf-autotable html2canvas date-fns
```

Or if using yarn:

```bash
yarn add jspdf jspdf-autotable html2canvas date-fns
```

Add to your `package.json`:

```json
{
  "dependencies": {
    "jspdf": "^2.5.1",
    "jspdf-autotable": "^3.8.2",
    "html2canvas": "^1.4.1",
    "date-fns": "^3.0.0"
  },
  "devDependencies": {
    "@types/jspdf": "^2.0.0"
  }
}
```

## Step 2: File Structure

The PDF export system consists of these files:

```
baby-amalia/
├── lib/
│   └── pdf/
│       ├── pdf-generator.ts          # Core PDF generation
│       ├── report-builder.ts         # Data aggregation
│       ├── chart-to-image.ts         # Chart conversion
│       └── templates/
│           ├── pediatrician-report.ts # Medical report template
│           └── monthly-report.ts      # Monthly summary template
├── hooks/
│   └── use-pdf-export.ts             # React hook
├── components/
│   └── pdf-export-dialog.tsx         # UI component
├── app/
│   └── (dashboard)/
│       └── analytics/
│           └── export/
│               └── route.ts           # API endpoint
└── docs/
    ├── pdf-export-usage-examples.md
    ├── pdf-export-features.md
    └── pdf-export-integration-guide.md
```

## Step 3: Basic Integration

### Add Export Button to Analytics Page

```tsx
// app/(dashboard)/analytics/page.tsx

"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PDFExportDialog } from '@/components/pdf-export-dialog';
import { BabyInfo, TrackingEntry } from '@/lib/pdf/report-builder';

export default function AnalyticsPage() {
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  // Get baby info from your data source
  const baby: BabyInfo = {
    name: 'Amalia Dupont',
    dateOfBirth: new Date('2025-04-15'),
    gender: 'female',
    currentWeight: 7.2,
    currentHeight: 65,
    weightPercentile: 50,
    heightPercentile: 45,
  };

  // Get tracking entries from your data source
  const entries: TrackingEntry[] = [
    // Your tracking data
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Analytics</h1>

        <Button onClick={() => setExportDialogOpen(true)}>
          📄 Export PDF Report
        </Button>
      </div>

      {/* Your analytics content */}

      <PDFExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        baby={baby}
        entries={entries}
      />
    </div>
  );
}
```

## Step 4: Add Export to Settings/Profile

```tsx
// app/(dashboard)/settings/page.tsx

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function SettingsPage() {
  return (
    <div className="p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Export & Reports</CardTitle>
          <CardDescription>
            Generate PDF reports for medical appointments or personal records
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <p className="font-medium">Pediatrician Report</p>
              <p className="text-sm text-muted-foreground">
                Professional medical report for doctor appointments
              </p>
            </div>
            <Button variant="outline">Generate Report</Button>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <p className="font-medium">Monthly Summary</p>
              <p className="text-sm text-muted-foreground">
                Complete monthly overview with photos and milestones
              </p>
            </div>
            <Button variant="outline">Generate Summary</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

## Step 5: TypeScript Configuration

Ensure your `tsconfig.json` includes proper settings:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "preserve",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "allowJs": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

## Step 6: Environment Variables (Optional)

If using server-side export or cloud features:

```env
# .env.local

# PDF Export Settings
NEXT_PUBLIC_MAX_PDF_SIZE=5242880  # 5MB
NEXT_PUBLIC_ENABLE_SERVER_EXPORT=true

# Cloud Storage (Future)
# NEXT_PUBLIC_CLOUD_STORAGE_PROVIDER=s3
# NEXT_PUBLIC_CLOUD_BUCKET=baby-reports
```

## Step 7: Testing

Create a test file to verify PDF generation:

```tsx
// __tests__/pdf-export.test.tsx

import { renderHook, act } from '@testing-library/react';
import { usePDFExport } from '@/hooks/use-pdf-export';

describe('PDF Export', () => {
  it('should export pediatrician report', async () => {
    const { result } = renderHook(() => usePDFExport());

    const baby = {
      name: 'Test Baby',
      dateOfBirth: new Date('2025-01-01'),
      currentWeight: 7.0,
      currentHeight: 65,
    };

    const entries = [];

    await act(async () => {
      const exportResult = await result.current.exportReport(
        baby,
        entries,
        { reportType: 'pediatrician' }
      );

      expect(exportResult.success).toBe(true);
      expect(exportResult.blob).toBeDefined();
      expect(exportResult.filename).toContain('rapport-pediatre');
    });
  });
});
```

## Step 8: Common Integrations

### Integration with Supabase

```tsx
import { createClient } from '@/lib/supabase/client';

async function getBabyData(): Promise<BabyInfo> {
  const supabase = createClient();

  const { data: baby } = await supabase
    .from('babies')
    .select('*')
    .single();

  return {
    name: baby.name,
    dateOfBirth: new Date(baby.date_of_birth),
    gender: baby.gender,
    currentWeight: baby.current_weight,
    currentHeight: baby.current_height,
  };
}

async function getTrackingEntries(
  babyId: string,
  dateRange: { start: Date; end: Date }
): Promise<TrackingEntry[]> {
  const supabase = createClient();

  const { data: entries } = await supabase
    .from('tracking_entries')
    .select('*')
    .eq('baby_id', babyId)
    .gte('timestamp', dateRange.start.toISOString())
    .lte('timestamp', dateRange.end.toISOString())
    .order('timestamp', { ascending: true });

  return entries.map(entry => ({
    id: entry.id,
    type: entry.type,
    timestamp: new Date(entry.timestamp),
    data: entry.data,
  }));
}
```

### Integration with Local Storage

```tsx
function savePDFToLocalStorage(blob: Blob, filename: string) {
  const reader = new FileReader();

  reader.onload = () => {
    const base64 = reader.result as string;
    localStorage.setItem(`pdf_${filename}`, base64);
  };

  reader.readAsDataURL(blob);
}

function getPDFFromLocalStorage(filename: string): Blob | null {
  const base64 = localStorage.getItem(`pdf_${filename}`);

  if (!base64) return null;

  const byteString = atob(base64.split(',')[1]);
  const mimeString = base64.split(',')[0].split(':')[1].split(';')[0];

  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);

  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }

  return new Blob([ab], { type: mimeString });
}
```

### Integration with Email Service

```tsx
// Using Resend or similar email service

import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

async function emailPDFReport(
  recipientEmail: string,
  pdfBlob: Blob,
  filename: string
) {
  // Convert blob to buffer
  const buffer = Buffer.from(await pdfBlob.arrayBuffer());

  await resend.emails.send({
    from: 'Baby Amalia <reports@baby-amalia.app>',
    to: recipientEmail,
    subject: 'Baby Amalia - Rapport de Suivi',
    html: `
      <h2>Rapport de Suivi</h2>
      <p>Veuillez trouver ci-joint le rapport de suivi de votre bébé.</p>
    `,
    attachments: [
      {
        filename,
        content: buffer,
      },
    ],
  });
}
```

## Step 9: Styling Customization

### Custom Color Theme

```tsx
// lib/pdf/pdf-generator.ts

// Modify the colors object in PDFGenerator constructor
this.colors = {
  primary: '#8B5CF6',    // Your brand color
  secondary: '#EC4899',  // Your secondary color
  accent: '#3B82F6',     // Your accent color
  text: '#1F2937',
  lightGray: '#F3F4F6',
  darkGray: '#6B7280',
};
```

### Custom Fonts

```tsx
// Add custom fonts to jsPDF

import { jsPDF } from 'jspdf';

// Add font file
const doc = new jsPDF();
doc.addFileToVFS('CustomFont.ttf', customFontBase64);
doc.addFont('CustomFont.ttf', 'CustomFont', 'normal');
doc.setFont('CustomFont');
```

## Step 10: Monitoring & Analytics

### Track Export Usage

```tsx
import { usePDFExport } from '@/hooks/use-pdf-export';
import { analytics } from '@/lib/analytics';

function AnalyticsWithTracking() {
  const { exportReport } = usePDFExport();

  const handleExport = async () => {
    // Track export start
    analytics.track('pdf_export_started', {
      reportType: 'pediatrician',
      timestamp: new Date(),
    });

    const result = await exportReport(baby, entries, options);

    // Track export completion
    if (result.success) {
      analytics.track('pdf_export_completed', {
        reportType: 'pediatrician',
        fileSize: result.blob?.size,
        timestamp: new Date(),
      });
    } else {
      analytics.track('pdf_export_failed', {
        error: result.error,
        timestamp: new Date(),
      });
    }
  };

  return <Button onClick={handleExport}>Export</Button>;
}
```

## Troubleshooting

### Common Issues

1. **jsPDF not found**
   ```bash
   npm install jspdf jspdf-autotable
   ```

2. **html2canvas errors**
   ```bash
   npm install html2canvas
   ```

3. **Date formatting issues**
   ```bash
   npm install date-fns
   ```

4. **TypeScript errors**
   ```bash
   npm install -D @types/jspdf
   ```

5. **Chart rendering fails**
   - Ensure chart elements have IDs
   - Wait for charts to fully render before export
   - Check browser console for errors

6. **PDF is blank**
   - Verify data is being passed correctly
   - Check for console errors
   - Ensure all required fields are present

7. **Large file size**
   - Reduce chart resolution
   - Compress images before adding
   - Limit photo count
   - Use lower quality setting

## Performance Optimization

### Lazy Load Dialog

```tsx
import dynamic from 'next/dynamic';

const PDFExportDialog = dynamic(
  () => import('@/components/pdf-export-dialog').then(
    mod => mod.PDFExportDialog
  ),
  { ssr: false }
);
```

### Debounce Export Requests

```tsx
import { debounce } from 'lodash';

const debouncedExport = debounce(async () => {
  await exportReport(baby, entries, options);
}, 1000);
```

### Use Web Workers (Advanced)

```tsx
// Create worker
const worker = new Worker('/pdf-worker.js');

// Send data to worker
worker.postMessage({ baby, entries, options });

// Receive PDF blob from worker
worker.onmessage = (e) => {
  const blob = e.data;
  downloadPDF(blob, 'report.pdf');
};
```

## Next Steps

1. ✅ Install dependencies
2. ✅ Integrate dialog component
3. ✅ Test with sample data
4. ✅ Customize colors/branding
5. ✅ Add to navigation menu
6. ✅ Test on mobile devices
7. ✅ Set up analytics tracking
8. ✅ Deploy to production

## Support & Resources

- **Documentation**: `/docs/pdf-export-*.md`
- **Examples**: `/docs/pdf-export-usage-examples.md`
- **TypeScript Types**: Check inline JSDoc comments
- **jsPDF Docs**: https://artskydj.github.io/jsPDF/docs/
- **html2canvas Docs**: https://html2canvas.hertzen.com/

## Contributing

To add new features or templates:

1. Create new template in `lib/pdf/templates/`
2. Extend `ReportBuilder` with new data aggregation
3. Add to `ExportOptions` type
4. Update dialog UI
5. Add tests
6. Update documentation

Happy exporting! 🎉
