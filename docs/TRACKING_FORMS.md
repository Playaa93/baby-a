# Baby Amalia - Tracking Forms Documentation

## Overview

Comprehensive tracking forms system for Baby Amalia using shadcn/ui components, react-hook-form, Zod validation, and Yjs CRDT synchronization.

## Features

- **7 Tracking Forms**: Bottle, Breastfeeding, Diaper, Sleep, Medication, Measurement, Milestone
- **Mobile-First Design**: Large touch targets, responsive layouts
- **Real-Time Sync**: Yjs CRDT integration with optimistic updates
- **French Localization**: All labels and error messages in French
- **Quick Actions**: Fast-add buttons for common activities
- **Full History**: Filterable timeline of all tracking entries
- **Statistics Dashboard**: Activity summaries and counts

## Files Created

### Schemas
- **`schemas/tracking-schemas.ts`** - Zod validation schemas for all forms

### Forms (app/(dashboard)/tracking/)
- **`bottle-form.tsx`** - Bottle feeding tracking
- **`breastfeeding-form.tsx`** - Breastfeeding tracking
- **`diaper-form.tsx`** - Diaper change tracking
- **`sleep-form.tsx`** - Sleep tracking
- **`medication-form.tsx`** - Medication tracking
- **`measurement-form.tsx`** - Growth measurement tracking
- **`milestone-form.tsx`** - Developmental milestone tracking
- **`page.tsx`** - Main tracking dashboard with tabs

### Components
- **`components/ui/textarea.tsx`** - Textarea UI component
- **`components/tracking-card.tsx`** - Display card for tracking entries
- **`components/quick-add-buttons.tsx`** - Quick action buttons

## Usage Example

### Basic Setup

```tsx
import { BottleForm } from "@/app/(dashboard)/tracking/bottle-form";

function MyComponent() {
  const babyId = "baby-123";

  return (
    <BottleForm
      babyId={babyId}
      onSuccess={() => console.log("Saved!")}
    />
  );
}
```

### Main Tracking Dashboard

Navigate to `/tracking` to access the full tracking dashboard with:
- **Quick Tab**: Quick-add buttons and recent entries
- **Forms Tab**: Detailed forms for all tracking types
- **History Tab**: Filterable timeline of all entries
- **Stats Tab**: Activity statistics and summaries

### Quick Actions

```tsx
import { QuickAddButtons } from "@/components/quick-add-buttons";

function QuickAddExample() {
  return <QuickAddButtons babyId="baby-123" />;
}
```

### Tracking Card Display

```tsx
import { TrackingCard } from "@/components/tracking-card";
import { useYjsSync } from "@/hooks/use-yjs-sync";

function HistoryList({ babyId }: { babyId: string }) {
  const { trackingEntries } = useYjsSync();

  return (
    <div className="space-y-3">
      {trackingEntries
        .filter(entry => entry.babyId === babyId)
        .map(entry => (
          <TrackingCard key={entry.id} entry={entry} />
        ))}
    </div>
  );
}
```

## Form Schemas

### Bottle Feeding
```typescript
{
  datetime: string;           // ISO datetime
  milkType: 'breast' | 'formula' | 'mixed';
  quantityMl: number;         // 1-500ml
  durationMin?: number;       // Optional, 0-120min
  temperature?: number;       // Optional, 0-50°C
  regurgitation: boolean;
  notes?: string;             // Optional, max 500 chars
}
```

### Breastfeeding
```typescript
{
  datetime: string;
  side: 'left' | 'right' | 'both';
  durationMin: number;        // 1-120min
  quality?: 'good' | 'medium' | 'poor';
  notes?: string;
}
```

### Diaper Change
```typescript
{
  datetime: string;
  type: 'wet' | 'dirty' | 'mixed' | 'dry';
  color?: 'yellow' | 'green' | 'brown' | 'black' | 'other';
  consistency?: 'liquid' | 'soft' | 'normal' | 'hard';
  rash: boolean;
  notes?: string;
}
```

### Sleep Tracking
```typescript
{
  startTime: string;
  endTime?: string;           // Optional
  sleepType: 'nap' | 'night';
  quality?: 'excellent' | 'good' | 'fair' | 'poor';
  location?: 'crib' | 'bed' | 'carrier' | 'car_seat' | 'stroller' | 'other';
  notes?: string;
}
```

### Medication
```typescript
{
  datetime: string;
  medicationName: string;     // 1-100 chars
  dosage: string;             // 1-50 chars
  reason?: string;            // Max 200 chars
  notes?: string;
}
```

### Measurement
```typescript
{
  datetime: string;
  measurementType: 'weight' | 'height' | 'head_circumference' | 'temperature';
  value: number;              // Positive number
  unit: 'kg' | 'lb' | 'cm' | 'in' | 'celsius' | 'fahrenheit';
  percentile?: number;        // 0-100
  notes?: string;
}
```

### Milestone
```typescript
{
  datetime: string;
  milestoneType: 'physical' | 'cognitive' | 'social' | 'language' | 'other';
  title: string;              // 1-100 chars
  description: string;        // 1-500 chars
  notes?: string;
}
```

## Yjs CRDT Integration

All forms use the `useYjsSync` hook for real-time synchronization:

```typescript
import { useYjsSync } from "@/hooks/use-yjs-sync";

const { addTrackingEntry } = useYjsSync();

// Add entry with optimistic updates
addTrackingEntry({
  type: "bottle",
  babyId: "baby-123",
  startTime: Date.now(),
  volumeMl: 120,
  foodType: "formula",
});
```

### Optimistic Updates

- Forms update UI immediately (optimistic)
- Entries sync in background via Yjs
- `syncStatus` field shows pending/synced state
- Automatic retry on network errors

## Mobile Optimization

All forms include:
- **Large Touch Targets**: 48px minimum height (h-12)
- **Number Input Optimization**: `inputMode="numeric"` for mobile keyboards
- **Base Font Size**: text-base (16px) to prevent iOS zoom
- **Responsive Layout**: Stack on mobile, grid on desktop
- **Touch-Friendly**: Large buttons and form controls

## Validation

French error messages with Zod:
```typescript
quantityMl: z
  .number({ required_error: "La quantité est requise" })
  .min(1, "La quantité doit être supérieure à 0")
  .max(500, "La quantité semble trop élevée")
```

## Toast Notifications

Success feedback after every save:
```typescript
toast({
  title: "Biberon enregistré",
  description: "120ml de lait infantile",
});
```

## Navigation Flow

1. **Quick Tab**: Fast actions → Auto-switch to History
2. **Forms Tab**: Detailed entry → Redirect to History on success
3. **History Tab**: Filter by type, view all entries
4. **Stats Tab**: Overview and analytics

## Customization

### Adding New Form

1. Create schema in `schemas/tracking-schemas.ts`
2. Create form component in `app/(dashboard)/tracking/`
3. Add to tabs in `page.tsx`
4. Update `TrackingCard` render logic
5. Add quick-add button if needed

### Styling

All forms use shadcn/ui components with Tailwind CSS:
- Customize in `tailwind.config.ts`
- Update component variants in `components/ui/`
- Mobile-first responsive classes

## Dependencies

```json
{
  "react-hook-form": "^7.65.0",
  "zod": "^3.25.76",
  "@hookform/resolvers": "^3.10.0",
  "date-fns": "^4.1.0"
}
```

## File Structure

```
app/(dashboard)/tracking/
├── bottle-form.tsx
├── breastfeeding-form.tsx
├── diaper-form.tsx
├── sleep-form.tsx
├── medication-form.tsx
├── measurement-form.tsx
├── milestone-form.tsx
└── page.tsx

components/
├── ui/
│   ├── button.tsx
│   ├── card.tsx
│   ├── form.tsx
│   ├── input.tsx
│   ├── label.tsx
│   ├── select.tsx
│   ├── tabs.tsx
│   ├── textarea.tsx
│   └── toast.tsx
├── tracking-card.tsx
└── quick-add-buttons.tsx

schemas/
└── tracking-schemas.ts

hooks/
├── use-yjs-sync.ts
└── use-toast.ts
```

## Performance

- **Optimistic Updates**: Instant UI feedback
- **Lazy Loading**: Forms load on-demand via tabs
- **Efficient Filtering**: Memoized entry filtering
- **CRDT Sync**: Conflict-free distributed updates

## Accessibility

- Semantic HTML with proper labels
- Form validation with clear error messages
- Keyboard navigation support
- Focus management in forms
- ARIA labels on interactive elements

## Future Enhancements

- [ ] Photo upload for milestones
- [ ] Voice input for notes
- [ ] Export data to PDF/CSV
- [ ] Reminders and notifications
- [ ] Growth charts visualization
- [ ] Pattern detection (feeding schedules)
- [ ] Multi-baby support
- [ ] Offline-first improvements

---

**Created**: 2025-10-26
**Version**: 1.0.0
**License**: MIT
