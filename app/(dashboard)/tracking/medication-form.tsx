"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { medicationSchema, type MedicationFormData } from "@/schemas/tracking-schemas";
import { useYjsSync } from "@/hooks/use-yjs-sync";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MedicationFormProps {
  babyId: string;
  onSuccess?: () => void;
}

export function MedicationForm({ babyId, onSuccess }: MedicationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addTrackingEntry } = useYjsSync();
  const { toast } = useToast();

  const form = useForm<MedicationFormData>({
    resolver: zodResolver(medicationSchema),
    defaultValues: {
      datetime: new Date().toISOString().slice(0, 16),
      medicationName: "",
      dosage: "",
      reason: "",
      notes: "",
    },
  });

  const onSubmit = async (data: MedicationFormData) => {
    try {
      setIsSubmitting(true);

      const timestamp = new Date(data.datetime).getTime();

      addTrackingEntry({
        type: "health",
        babyId,
        timestamp,
        medications: [
          {
            name: data.medicationName,
            dosage: data.dosage,
            time: timestamp,
          },
        ],
        notes: [data.reason, data.notes].filter(Boolean).join(" - "),
      });

      toast({
        title: "Médicament enregistré",
        description: `${data.medicationName} - ${data.dosage}`,
      });

      form.reset();
      onSuccess?.();
    } catch (error) {
      console.error("Error saving medication:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer le médicament",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Médicament</CardTitle>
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
              name="medicationName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom du médicament</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Doliprane"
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
              name="dosage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Posologie</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: 5ml ou 1 sachet"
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
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Raison - Optionnel</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Fièvre, douleur..."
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
