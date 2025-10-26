"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { diaperChangeSchema, type DiaperChangeFormData } from "@/schemas/tracking-schemas";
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

interface DiaperFormProps {
  babyId: string;
  onSuccess?: () => void;
}

export function DiaperForm({ babyId, onSuccess }: DiaperFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addTrackingEntry } = useYjsSync();
  const { toast } = useToast();

  const form = useForm<DiaperChangeFormData>({
    resolver: zodResolver(diaperChangeSchema),
    defaultValues: {
      datetime: new Date().toISOString().slice(0, 16),
      type: "wet",
      rash: false,
      notes: "",
    },
  });

  const onSubmit = async (data: DiaperChangeFormData) => {
    try {
      setIsSubmitting(true);

      const timestamp = new Date(data.datetime).getTime();

      addTrackingEntry({
        type: "diaper",
        babyId,
        timestamp,
        diaperType: data.type,
        rash: data.rash,
        notes: data.notes,
      });

      const typeLabels = {
        wet: "Mouillée",
        dirty: "Sale",
        mixed: "Mixte",
        dry: "Sèche",
      };

      toast({
        title: "Couche enregistrée",
        description: typeLabels[data.type],
      });

      form.reset();
      onSuccess?.();
    } catch (error) {
      console.error("Error saving diaper change:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer le change",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Change</CardTitle>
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
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="text-base h-12">
                        <SelectValue placeholder="Sélectionner le type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="wet">Mouillée</SelectItem>
                      <SelectItem value="dirty">Sale</SelectItem>
                      <SelectItem value="mixed">Mixte</SelectItem>
                      <SelectItem value="dry">Sèche</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Couleur - Optionnel</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="text-base h-12">
                        <SelectValue placeholder="Sélectionner la couleur" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="yellow">Jaune</SelectItem>
                      <SelectItem value="green">Vert</SelectItem>
                      <SelectItem value="brown">Marron</SelectItem>
                      <SelectItem value="black">Noir</SelectItem>
                      <SelectItem value="other">Autre</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="consistency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Consistance - Optionnel</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="text-base h-12">
                        <SelectValue placeholder="Sélectionner la consistance" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="liquid">Liquide</SelectItem>
                      <SelectItem value="soft">Molle</SelectItem>
                      <SelectItem value="normal">Normale</SelectItem>
                      <SelectItem value="hard">Dure</SelectItem>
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
