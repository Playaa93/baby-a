"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { milestoneSchema, type MilestoneFormData } from "@/schemas/tracking-schemas";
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

interface MilestoneFormProps {
  babyId: string;
  onSuccess?: () => void;
}

export function MilestoneForm({ babyId, onSuccess }: MilestoneFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addTrackingEntry } = useYjsSync();
  const { toast } = useToast();

  const form = useForm<MilestoneFormData>({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      datetime: new Date().toISOString().slice(0, 16),
      milestoneType: "physical",
      title: "",
      description: "",
      notes: "",
    },
  });

  const onSubmit = async (data: MilestoneFormData) => {
    try {
      setIsSubmitting(true);

      const timestamp = new Date(data.datetime).getTime();

      addTrackingEntry({
        type: "milestone",
        babyId,
        timestamp,
        category: data.milestoneType === "other" ? "physical" : data.milestoneType,
        title: data.title,
        description: data.description,
        notes: data.notes,
      });

      const typeLabels = {
        physical: "Physique",
        cognitive: "Cognitif",
        social: "Social",
        language: "Langage",
        other: "Autre",
      };

      toast({
        title: "Étape enregistrée",
        description: `${typeLabels[data.milestoneType]}: ${data.title}`,
      });

      form.reset();
      onSuccess?.();
    } catch (error) {
      console.error("Error saving milestone:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer l'étape",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Étape de développement</CardTitle>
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
              name="milestoneType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type d&apos;étape</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="text-base h-12">
                        <SelectValue placeholder="Sélectionner le type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="physical">Physique</SelectItem>
                      <SelectItem value="cognitive">Cognitif</SelectItem>
                      <SelectItem value="social">Social</SelectItem>
                      <SelectItem value="language">Langage</SelectItem>
                      <SelectItem value="other">Autre</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Titre</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Premier sourire, premier pas..."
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
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Décrivez l'étape..."
                      className="text-base min-h-[120px]"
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
                      placeholder="Observations supplémentaires..."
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
