"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { bottleFeedingSchema, type BottleFeedingFormData } from "@/schemas/tracking-schemas";
import { useYjsSync } from "@/hooks/use-yjs-sync";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface BottleFormProps {
  babyId: string;
  onSuccess?: () => void;
}

export function BottleForm({ babyId, onSuccess }: BottleFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addTrackingEntry } = useYjsSync();
  const { toast } = useToast();

  const form = useForm<BottleFeedingFormData>({
    resolver: zodResolver(bottleFeedingSchema),
    defaultValues: {
      datetime: new Date().toISOString().slice(0, 16),
      milkType: "formula",
      quantityMl: 120,
      regurgitation: false,
      notes: "",
    },
  });

  const onSubmit = async (data: BottleFeedingFormData) => {
    try {
      setIsSubmitting(true);

      const timestamp = new Date(data.datetime).getTime();

      addTrackingEntry({
        type: "bottle",
        babyId,
        startTime: timestamp,
        volumeMl: data.quantityMl,
        foodType: data.milkType === "breast" ? "breast_milk" : data.milkType === "formula" ? "formula" : "mixed",
        temperature: data.temperature,
        notes: data.notes,
      });

      toast({
        title: "Biberon enregistré",
        description: `${data.quantityMl}ml de ${
          data.milkType === "breast"
            ? "lait maternel"
            : data.milkType === "formula"
            ? "lait infantile"
            : "lait mixte"
        }`,
      });

      form.reset();
      onSuccess?.();
    } catch (error) {
      console.error("Error saving bottle feeding:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer le biberon",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Biberon</CardTitle>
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
                    <Input type="datetime-local" {...field} className="text-base" />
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
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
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
              name="durationMin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Durée (minutes) - Optionnel</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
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
              name="regurgitation"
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
                  <FormLabel className="!mt-0 cursor-pointer">Régurgitation</FormLabel>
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
