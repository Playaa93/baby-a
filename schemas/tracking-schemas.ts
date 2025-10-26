/**
 * Zod Validation Schemas for Baby Tracking Forms
 *
 * All schemas include French error messages for better UX
 */

import { z } from 'zod';

/**
 * Bottle Feeding Form Schema
 */
export const bottleFeedingSchema = z.object({
  datetime: z.string({
    required_error: "La date et l'heure sont requises",
  }),
  milkType: z.enum(['breast', 'formula', 'mixed'], {
    required_error: "Le type de lait est requis",
    invalid_type_error: "Type de lait invalide",
  }),
  quantityMl: z
    .number({
      required_error: "La quantité est requise",
      invalid_type_error: "La quantité doit être un nombre",
    })
    .min(1, "La quantité doit être supérieure à 0")
    .max(500, "La quantité semble trop élevée"),
  durationMin: z
    .number({
      invalid_type_error: "La durée doit être un nombre",
    })
    .min(0, "La durée ne peut pas être négative")
    .max(120, "La durée semble trop longue")
    .optional(),
  temperature: z
    .number({
      invalid_type_error: "La température doit être un nombre",
    })
    .min(0, "La température ne peut pas être négative")
    .max(50, "La température semble trop élevée")
    .optional(),
  regurgitation: z.boolean().default(false),
  notes: z.string().max(500, "Les notes ne peuvent pas dépasser 500 caractères").optional(),
});

export type BottleFeedingFormData = z.infer<typeof bottleFeedingSchema>;

/**
 * Breastfeeding Form Schema
 */
export const breastfeedingSchema = z.object({
  datetime: z.string({
    required_error: "La date et l'heure sont requises",
  }),
  side: z.enum(['left', 'right', 'both'], {
    required_error: "Le côté est requis",
    invalid_type_error: "Côté invalide",
  }),
  durationMin: z
    .number({
      required_error: "La durée est requise",
      invalid_type_error: "La durée doit être un nombre",
    })
    .min(1, "La durée doit être supérieure à 0")
    .max(120, "La durée semble trop longue"),
  quality: z.enum(['good', 'medium', 'poor'], {
    invalid_type_error: "Qualité invalide",
  }).optional(),
  notes: z.string().max(500, "Les notes ne peuvent pas dépasser 500 caractères").optional(),
});

export type BreastfeedingFormData = z.infer<typeof breastfeedingSchema>;

/**
 * Diaper Change Form Schema
 */
export const diaperChangeSchema = z.object({
  datetime: z.string({
    required_error: "La date et l'heure sont requises",
  }),
  type: z.enum(['wet', 'dirty', 'mixed', 'dry'], {
    required_error: "Le type est requis",
    invalid_type_error: "Type invalide",
  }),
  color: z.enum(['yellow', 'green', 'brown', 'black', 'other'], {
    invalid_type_error: "Couleur invalide",
  }).optional(),
  consistency: z.enum(['liquid', 'soft', 'normal', 'hard'], {
    invalid_type_error: "Consistance invalide",
  }).optional(),
  rash: z.boolean().default(false),
  notes: z.string().max(500, "Les notes ne peuvent pas dépasser 500 caractères").optional(),
});

export type DiaperChangeFormData = z.infer<typeof diaperChangeSchema>;

/**
 * Sleep Tracking Form Schema
 */
export const sleepTrackingSchema = z.object({
  startTime: z.string({
    required_error: "L'heure de début est requise",
  }),
  endTime: z.string().optional(),
  sleepType: z.enum(['nap', 'night'], {
    required_error: "Le type de sommeil est requis",
    invalid_type_error: "Type de sommeil invalide",
  }),
  quality: z.enum(['excellent', 'good', 'fair', 'poor'], {
    invalid_type_error: "Qualité invalide",
  }).optional(),
  location: z.enum(['crib', 'bed', 'carrier', 'car_seat', 'stroller', 'other'], {
    invalid_type_error: "Emplacement invalide",
  }).optional(),
  notes: z.string().max(500, "Les notes ne peuvent pas dépasser 500 caractères").optional(),
});

export type SleepTrackingFormData = z.infer<typeof sleepTrackingSchema>;

/**
 * Medication Form Schema
 */
export const medicationSchema = z.object({
  datetime: z.string({
    required_error: "La date et l'heure sont requises",
  }),
  medicationName: z
    .string({
      required_error: "Le nom du médicament est requis",
    })
    .min(1, "Le nom du médicament est requis")
    .max(100, "Le nom du médicament est trop long"),
  dosage: z
    .string({
      required_error: "La posologie est requise",
    })
    .min(1, "La posologie est requise")
    .max(50, "La posologie est trop longue"),
  reason: z
    .string()
    .max(200, "La raison est trop longue")
    .optional(),
  notes: z.string().max(500, "Les notes ne peuvent pas dépasser 500 caractères").optional(),
});

export type MedicationFormData = z.infer<typeof medicationSchema>;

/**
 * Growth Measurement Form Schema
 */
export const measurementSchema = z.object({
  datetime: z.string({
    required_error: "La date et l'heure sont requises",
  }),
  measurementType: z.enum(['weight', 'height', 'head_circumference', 'temperature'], {
    required_error: "Le type de mesure est requis",
    invalid_type_error: "Type de mesure invalide",
  }),
  value: z
    .number({
      required_error: "La valeur est requise",
      invalid_type_error: "La valeur doit être un nombre",
    })
    .positive("La valeur doit être positive"),
  unit: z.enum(['kg', 'lb', 'cm', 'in', 'celsius', 'fahrenheit'], {
    required_error: "L'unité est requise",
    invalid_type_error: "Unité invalide",
  }),
  percentile: z
    .number({
      invalid_type_error: "Le percentile doit être un nombre",
    })
    .min(0, "Le percentile ne peut pas être négatif")
    .max(100, "Le percentile ne peut pas dépasser 100")
    .optional(),
  notes: z.string().max(500, "Les notes ne peuvent pas dépasser 500 caractères").optional(),
});

export type MeasurementFormData = z.infer<typeof measurementSchema>;

/**
 * Milestone Form Schema
 */
export const milestoneSchema = z.object({
  datetime: z.string({
    required_error: "La date et l'heure sont requises",
  }),
  milestoneType: z.enum(['physical', 'cognitive', 'social', 'language', 'other'], {
    required_error: "Le type d'étape est requis",
    invalid_type_error: "Type d'étape invalide",
  }),
  title: z
    .string({
      required_error: "Le titre est requis",
    })
    .min(1, "Le titre est requis")
    .max(100, "Le titre est trop long"),
  description: z
    .string({
      required_error: "La description est requise",
    })
    .min(1, "La description est requise")
    .max(500, "La description est trop longue"),
  notes: z.string().max(500, "Les notes ne peuvent pas dépasser 500 caractères").optional(),
});

export type MilestoneFormData = z.infer<typeof milestoneSchema>;
