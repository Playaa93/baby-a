# Install PDF Export Dependencies

## Required Dependencies

Run this command to install all required dependencies:

```bash
npm install jspdf jspdf-autotable html2canvas date-fns
```

Or with yarn:

```bash
yarn add jspdf jspdf-autotable html2canvas date-fns
```

Or with pnpm:

```bash
pnpm add jspdf jspdf-autotable html2canvas date-fns
```

## TypeScript Type Definitions

Install type definitions for better TypeScript support:

```bash
npm install --save-dev @types/jspdf
```

## Package.json Updates

Add these to your `package.json`:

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

## Dependency Details

### jsPDF (^2.5.1)
- **Purpose**: Core PDF generation library
- **Size**: ~150KB
- **License**: MIT
- **Features**: Text, images, shapes, multi-page support

### jspdf-autotable (^3.8.2)
- **Purpose**: Table generation plugin for jsPDF
- **Size**: ~50KB
- **License**: MIT
- **Features**: Auto-sized tables, pagination, styling

### html2canvas (^1.4.1)
- **Purpose**: Convert HTML/DOM to canvas/image
- **Size**: ~200KB
- **License**: MIT
- **Features**: Used for chart to image conversion

### date-fns (^3.0.0)
- **Purpose**: Date formatting and manipulation
- **Size**: ~100KB (tree-shakeable)
- **License**: MIT
- **Features**: Locale support, date calculations

## Total Bundle Impact

- **Development**: ~500KB
- **Production (minified + gzipped)**: ~150-200KB
- **Tree-shakeable**: Yes (date-fns)
- **Code splitting recommended**: Yes

## Verification

After installation, verify dependencies are installed:

```bash
npm list jspdf jspdf-autotable html2canvas date-fns
```

Expected output:
```
baby-amalia@1.0.0
├── jspdf@2.5.1
├── jspdf-autotable@3.8.2
├── html2canvas@1.4.1
└── date-fns@3.0.0
```

## Next Steps

1. ✅ Install dependencies (run command above)
2. ✅ Verify installation (npm list)
3. ✅ Import in your components
4. ✅ Test PDF generation
5. ✅ Deploy to production

## Import Examples

```typescript
// In your components
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { format, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';
```

## Optional: Code Splitting

To reduce initial bundle size, use dynamic imports:

```typescript
// Instead of direct import
import { PDFExportDialog } from '@/components/pdf-export-dialog';

// Use dynamic import
const PDFExportDialog = dynamic(
  () => import('@/components/pdf-export-dialog').then(m => m.PDFExportDialog),
  { ssr: false, loading: () => <LoadingSpinner /> }
);
```

## Troubleshooting

### Issue: Module not found
```
Error: Cannot find module 'jspdf'
```
**Solution**: Run `npm install` again

### Issue: TypeScript errors
```
Cannot find namespace 'jsPDF'
```
**Solution**: Install `@types/jspdf`

### Issue: Build errors
```
Module parse failed: Unexpected token
```
**Solution**: Update Next.js config for PDF libraries

Add to `next.config.js`:
```javascript
module.exports = {
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },
};
```

## Alternative Installation (if issues persist)

Try installing with exact versions:

```bash
npm install jspdf@2.5.1 jspdf-autotable@3.8.2 html2canvas@1.4.1 date-fns@3.0.0 --legacy-peer-deps
```

## Checking Bundle Size

After installation, check bundle impact:

```bash
npm run build
```

Look for these in build output:
- `jspdf`: ~50KB gzipped
- `jspdf-autotable`: ~15KB gzipped
- `html2canvas`: ~70KB gzipped
- `date-fns`: ~20KB gzipped (with tree shaking)

Total: ~150-200KB gzipped

## Ready to Use!

Once dependencies are installed, you can:

```typescript
import { PDFExportDialog } from '@/components/pdf-export-dialog';
import { usePDFExport } from '@/hooks/use-pdf-export';
```

See `pdf-export-usage-examples.md` for code examples.
