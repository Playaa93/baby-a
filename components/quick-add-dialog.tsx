"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useYjsSync } from "@/hooks/use-yjs-sync";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { format } from "date-fns";

type QuickAddType = "bottle" | "breastfeeding" | "diaper-wet" | "diaper-dirty" | "diaper-both" | "sleep";

interface QuickAddDialogProps {
  babyId: string;
  type: QuickAddType | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuickAddDialog({ babyId, type, open, onOpenChange }: QuickAddDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addTrackingEntry } = useYjsSync();
  const { toast } = useToast();

  const form = useForm({
    defaultValues: getDefaultValues(type),
  });

  // Reset form when type changes
  React.useEffect(() => {
    if (type && open) {
      form.reset(getDefaultValues(type));
    }
  }, [type, open, form]);

  if (!type) return null;

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      const timestamp = new Date(data.datetime).getTime();

      if (type === "bottle") {
        addTrackingEntry({
          type: "bottle",
          babyId,
          startTime: timestamp,
          volumeMl: data.quantityMl,
          foodType: data.milkType === "breast" ? "breast_milk" : data.milkType === "formula" ? "formula" : "mixed",
          temperature: data.temperature || undefined,
          notes: data.notes || undefined,
        });
        toast({
          title: "Biberon ajouté",
          description: `${data.quantityMl}ml`,
        });
      } else if (type === "breastfeeding") {
        addTrackingEntry({
          type: "breastfeeding",
          babyId,
          startTime: timestamp,
          side: data.side,
          durationMinutes: data.durationMinutes || undefined,
          notes: data.notes || undefined,
        });
        toast({
          title: "Allaitement ajouté",
          description: `${data.durationMinutes || "?"}min - ${data.side === "left" ? "Gauche" : data.side === "right" ? "Droit" : "Les deux"}`,
        });
      } else if (type.startsWith("diaper-")) {
        const diaperType = type.replace("diaper-", "") as "wet" | "dirty" | "both";
        addTrackingEntry({
          type: "diaper",
          babyId,
          timestamp,
          diaperType,
          rash: data.rash || false,
          notes: data.notes || undefined,
        });
        const labels = { wet: "Mouillée", dirty: "Sale", both: "Mixte" };
        toast({
          title: "Couche ajoutée",
          description: labels[diaperType],
        });
      } else if (type === "sleep") {
        const endTime = data.endDatetime ? new Date(data.endDatetime).getTime() : undefined;
        addTrackingEntry({
          type: "sleep",
          babyId,
          startTime: timestamp,
          endTime,
          quality: data.quality || undefined,
          notes: data.notes || undefined,
        });
        toast({
          title: endTime ? "Sommeil ajouté" : "Sommeil démarré",
          description: endTime
            ? `Durée: ${Math.round((endTime - timestamp) / 60000)}min`
            : "L'enregistrement du sommeil a commencé",
        });
      }

      onOpenChange(false);
      form.reset();
    } catch (error) {
      console.error("Error adding entry:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter l'entrée",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTitle = () => {
    switch (type) {
      case "bottle": return "Ajouter un biberon";
      case "breastfeeding": return "Ajouter un allaitement";
      case "diaper-wet": return "Ajouter pipi";
      case "diaper-dirty": return "Ajouter caca";
      case "diaper-both": return "Ajouter change mixte";
      case "sleep": return "Ajouter sommeil";
      default: return "Ajouter";
    }
  };

  const renderForm = () => {
    if (type === "bottle") {
      return (
        <>
          <FormField
            control={form.control}
            name="datetime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date et heure</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} className="text-base h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="milkType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type de lait</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="text-base h-12">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="breast">Lait maternel</SelectItem>
                    <SelectItem value="formula">Lait infantile</SelectItem>
                    <SelectItem value="mixed">Mixte</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="quantityMl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quantité (ml)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    className="text-base h-12"
                    {...field}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes - Optionnel</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Observations..."
                    className="text-base min-h-[80px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
      );
    }

    if (type === "breastfeeding") {
      return (
        <>
          <FormField
            control={form.control}
            name="datetime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date et heure</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} className="text-base h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="side"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Côté</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="text-base h-12">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="left">Gauche</SelectItem>
                    <SelectItem value="right">Droit</SelectItem>
                    <SelectItem value="both">Les deux</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="durationMinutes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Durée (minutes)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    className="text-base h-12"
                    {...field}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes - Optionnel</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Observations..."
                    className="text-base min-h-[80px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
      );
    }

    if (type.startsWith("diaper-")) {
      const diaperType = type.replace("diaper-", "");
      const typeLabel = diaperType === "wet" ? "Mouillée" : diaperType === "dirty" ? "Sale" : "Mixte";

      return (
        <>
          <FormField
            control={form.control}
            name="datetime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date et heure</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} className="text-base h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm">Type: <strong>{typeLabel}</strong></p>
          </div>

          <FormField
            control={form.control}
            name="rash"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2 space-y-0">
                <FormControl>
                  <input
                    type="checkbox"
                    className="h-5 w-5 rounded border-gray-300"
                    checked={field.value}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormLabel className="!mt-0 cursor-pointer">Érythème fessier</FormLabel>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes - Optionnel</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Observations..."
                    className="text-base min-h-[80px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
      );
    }

    if (type === "sleep") {
      return (
        <>
          <FormField
            control={form.control}
            name="datetime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Début du sommeil</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} className="text-base h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="endDatetime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Fin du sommeil - Optionnel</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} className="text-base h-12" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="quality"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Qualité - Optionnel</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="text-base h-12">
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="excellent">Excellente</SelectItem>
                    <SelectItem value="good">Bonne</SelectItem>
                    <SelectItem value="fair">Moyenne</SelectItem>
                    <SelectItem value="poor">Mauvaise</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes - Optionnel</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Observations..."
                    className="text-base min-h-[80px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
      );
    }

    return null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
          <DialogDescription>
            Ajustez les valeurs si nécessaire
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {renderForm()}

            <div className="flex gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Ajout..." : "Ajouter"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function getDefaultValues(type: QuickAddType | null) {
  const now = format(new Date(), "yyyy-MM-dd'T'HH:mm");

  switch (type) {
    case "bottle":
      return {
        datetime: now,
        milkType: "formula",
        quantityMl: 120,
        notes: "",
      };
    case "breastfeeding":
      return {
        datetime: now,
        side: "left",
        durationMinutes: 15,
        notes: "",
      };
    case "diaper-wet":
    case "diaper-dirty":
    case "diaper-both":
      return {
        datetime: now,
        rash: false,
        notes: "",
      };
    case "sleep":
      return {
        datetime: now,
        endDatetime: "",
        quality: "",
        notes: "",
      };
    default:
      return {};
  }
}

// Add React import
import * as React from "react";
