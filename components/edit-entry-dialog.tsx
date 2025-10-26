"use client";

import { useState, useEffect } from "react";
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
import type { TrackingEntry } from "@/lib/crdt/types";
import { format } from "date-fns";

interface EditEntryDialogProps {
  entry: TrackingEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditEntryDialog({ entry, open, onOpenChange }: EditEntryDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { updateTrackingEntry } = useYjsSync();
  const { toast } = useToast();

  const form = useForm();

  // Reset form when entry changes
  useEffect(() => {
    if (entry && open) {
      const timestamp = "timestamp" in entry ? entry.timestamp : entry.startTime;
      const datetime = format(new Date(timestamp), "yyyy-MM-dd'T'HH:mm");

      switch (entry.type) {
        case "bottle":
          form.reset({
            datetime,
            milkType: entry.foodType === "breast_milk" ? "breast" : entry.foodType === "formula" ? "formula" : "mixed",
            quantityMl: entry.volumeMl,
            temperature: entry.temperature || "",
            notes: entry.notes || "",
          });
          break;
        case "breastfeeding":
          form.reset({
            datetime,
            side: entry.side,
            durationMinutes: entry.durationMinutes || "",
            notes: entry.notes || "",
          });
          break;
        case "diaper":
          form.reset({
            datetime,
            type: entry.diaperType,
            rash: entry.rash || false,
            notes: entry.notes || "",
          });
          break;
        case "sleep":
          form.reset({
            datetime,
            quality: entry.quality || "",
            notes: entry.notes || "",
          });
          break;
      }
    }
  }, [entry, open, form]);

  if (!entry) return null;

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      const timestamp = new Date(data.datetime).getTime();

      switch (entry.type) {
        case "bottle":
          updateTrackingEntry(entry.id, {
            startTime: timestamp,
            volumeMl: data.quantityMl,
            foodType: data.milkType === "breast" ? "breast_milk" : data.milkType === "formula" ? "formula" : "mixed",
            temperature: data.temperature || undefined,
            notes: data.notes || undefined,
          });
          break;
        case "breastfeeding":
          updateTrackingEntry(entry.id, {
            startTime: timestamp,
            side: data.side,
            durationMinutes: data.durationMinutes || undefined,
            notes: data.notes || undefined,
          });
          break;
        case "diaper":
          updateTrackingEntry(entry.id, {
            timestamp,
            diaperType: data.type,
            rash: data.rash,
            notes: data.notes || undefined,
          });
          break;
        case "sleep":
          updateTrackingEntry(entry.id, {
            startTime: timestamp,
            quality: data.quality || undefined,
            notes: data.notes || undefined,
          });
          break;
      }

      toast({
        title: "Entrée modifiée",
        description: "Les modifications ont été enregistrées",
      });

      onOpenChange(false);
    } catch (error) {
      console.error("Error updating entry:", error);
      toast({
        title: "Erreur",
        description: "Impossible de modifier l'entrée",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTitle = () => {
    const titles = {
      bottle: "Modifier le biberon",
      breastfeeding: "Modifier l'allaitement",
      diaper: "Modifier le change",
      sleep: "Modifier le sommeil",
      growth: "Modifier la mesure",
      health: "Modifier la santé",
      milestone: "Modifier l'étape",
    };
    return titles[entry.type] || "Modifier l'entrée";
  };

  const renderForm = () => {
    switch (entry.type) {
      case "bottle":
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
                        <SelectValue placeholder="Sélectionner le type" />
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
              name="temperature"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Température (°C) - Optionnel</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      className="text-base h-12"
                      {...field}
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

      case "breastfeeding":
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
                        <SelectValue placeholder="Sélectionner le côté" />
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
                  <FormLabel>Durée (minutes) - Optionnel</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      className="text-base h-12"
                      {...field}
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

      case "diaper":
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
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="text-base h-12">
                        <SelectValue placeholder="Sélectionner le type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="wet">Mouillée</SelectItem>
                      <SelectItem value="dirty">Sale</SelectItem>
                      <SelectItem value="both">Mixte</SelectItem>
                      <SelectItem value="dry">Sèche</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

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

      case "sleep":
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
              name="quality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Qualité - Optionnel</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="text-base h-12">
                        <SelectValue placeholder="Sélectionner la qualité" />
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

      default:
        return <p className="text-sm text-muted-foreground">Type d'entrée non supporté pour l'édition</p>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
          <DialogDescription>
            Modifiez les informations de cette entrée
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
                {isSubmitting ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
