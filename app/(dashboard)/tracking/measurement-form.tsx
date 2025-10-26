"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { measurementSchema, type MeasurementFormData } from "@/schemas/tracking-schemas";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MeasurementFormProps {
  babyId: string;
  onSuccess?: () => void;
}

export function MeasurementForm({ babyId, onSuccess }: MeasurementFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addTrackingEntry } = useYjsSync();
  const { toast } = useToast();

  const form = useForm<MeasurementFormData>({
    resolver: zodResolver(measurementSchema),
    defaultValues: {
      datetime: new Date().toISOString().slice(0, 16),
      measurementType: "weight",
      unit: "kg",
      notes: "",
    },
  });

  const measurementType = form.watch("measurementType");

  const onSubmit = async (data: MeasurementFormData) => {
    try {
      setIsSubmitting(true);

      const timestamp = new Date(data.datetime).getTime();

      const entryData: any = {
        babyId,
        timestamp,
        notes: data.notes,
      };

      if (data.measurementType === "weight") {
        entryData.type = "growth";
        entryData.weightKg = data.unit === "kg" ? data.value : data.value * 0.453592;
      } else if (data.measurementType === "height") {
        entryData.type = "growth";
        entryData.heightCm = data.unit === "cm" ? data.value : data.value * 2.54;
      } else if (data.measurementType === "head_circumference") {
        entryData.type = "growth";
        entryData.headCircumferenceCm = data.unit === "cm" ? data.value : data.value * 2.54;
      } else if (data.measurementType === "temperature") {
        entryData.type = "health";
        entryData.temperatureCelsius =
          data.unit === "celsius" ? data.value : ((data.value - 32) * 5) / 9;
      }

      addTrackingEntry(entryData);

      const typeLabels = {
        weight: "Poids",
        height: "Taille",
        head_circumference: "Périmètre crânien",
        temperature: "Température",
      };

      toast({
        title: "Mesure enregistrée",
        description: `${typeLabels[data.measurementType]}: ${data.value}${data.unit}`,
      });

      form.reset();
      onSuccess?.();
    } catch (error) {
      console.error("Error saving measurement:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer la mesure",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Mesure</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
              name="measurementType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type de mesure</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value);
                      // Auto-update unit based on measurement type
                      if (value === "weight") form.setValue("unit", "kg");
                      else if (value === "height" || value === "head_circumference")
                        form.setValue("unit", "cm");
                      else if (value === "temperature") form.setValue("unit", "celsius");
                    }}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="text-base h-12">
                        <SelectValue placeholder="Sélectionner le type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="weight">Poids</SelectItem>
                      <SelectItem value="height">Taille</SelectItem>
                      <SelectItem value="head_circumference">Périmètre crânien</SelectItem>
                      <SelectItem value="temperature">Température</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valeur</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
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
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unité</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="text-base h-12">
                          <SelectValue placeholder="Unité" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {measurementType === "weight" && (
                          <>
                            <SelectItem value="kg">kg</SelectItem>
                            <SelectItem value="lb">lb</SelectItem>
                          </>
                        )}
                        {(measurementType === "height" ||
                          measurementType === "head_circumference") && (
                          <>
                            <SelectItem value="cm">cm</SelectItem>
                            <SelectItem value="in">in</SelectItem>
                          </>
                        )}
                        {measurementType === "temperature" && (
                          <>
                            <SelectItem value="celsius">°C</SelectItem>
                            <SelectItem value="fahrenheit">°F</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="percentile"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Percentile - Optionnel</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="100"
                      className="text-base h-12"
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(e.target.value ? Number(e.target.value) : undefined)
                      }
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
                      className="text-base min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full h-12 text-base" disabled={isSubmitting}>
              {isSubmitting ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
