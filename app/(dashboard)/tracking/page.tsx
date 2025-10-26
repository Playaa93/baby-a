"use client";

export const dynamic = 'force-dynamic';

import { useState, useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useYjsSync } from "@/hooks/use-yjs-sync";
import { TrackingCard } from "@/components/tracking-card";
import { QuickAddButtons } from "@/components/quick-add-buttons";
import { AddBabyModal } from "@/components/add-baby-modal";
import { EditEntryDialog } from "@/components/edit-entry-dialog";
import { QuickAddDialog } from "@/components/quick-add-dialog";
import { BottleForm } from "./bottle-form";
import { BreastfeedingForm } from "./breastfeeding-form";
import { DiaperForm } from "./diaper-form";
import { SleepForm } from "./sleep-form";
import { MedicationForm } from "./medication-form";
import { MeasurementForm } from "./measurement-form";
import { MilestoneForm } from "./milestone-form";
import type { TrackingEntry } from "@/lib/crdt/types";

export default function TrackingPage() {
  const { babies, trackingEntries, deleteTrackingEntry } = useYjsSync();
  const [activeTab, setActiveTab] = useState("quick");
  const [historyTab, setHistoryTab] = useState("all");
  const [editingEntry, setEditingEntry] = useState<TrackingEntry | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState<"bottle" | "breastfeeding" | "diaper-wet" | "diaper-dirty" | "diaper-both" | "sleep" | null>(null);
  const [isQuickAddDialogOpen, setIsQuickAddDialogOpen] = useState(false);

  const handleEdit = (entry: TrackingEntry) => {
    setEditingEntry(entry);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    deleteTrackingEntry(id);
  };

  const handleQuickAdd = (type: "bottle" | "breastfeeding" | "diaper-wet" | "diaper-dirty" | "diaper-both" | "sleep") => {
    setQuickAddType(type);
    setIsQuickAddDialogOpen(true);
  };

  // Get the first baby (for now, we'll assume one baby)
  const baby = babies[0];
  const babyId = baby?.id || "";

  // Filter entries by baby
  const babyEntries = useMemo(() => {
    return trackingEntries
      .filter((entry) => entry.babyId === babyId)
      .sort((a, b) => {
        const timeA = "timestamp" in a ? a.timestamp : a.startTime;
        const timeB = "timestamp" in b ? b.timestamp : b.startTime;
        return timeB - timeA; // Most recent first
      });
  }, [trackingEntries, babyId]);

  // Filter entries by type for history tabs
  const filterEntriesByType = (type: TrackingEntry["type"] | "feeding" | "all") => {
    if (type === "all") return babyEntries;
    if (type === "feeding") {
      return babyEntries.filter(
        (entry) => entry.type === "bottle" || entry.type === "breastfeeding"
      );
    }
    return babyEntries.filter((entry) => entry.type === type);
  };

  const filteredEntries = filterEntriesByType(historyTab as any);

  if (!baby) {
    return <AddBabyModal />;
  }

  return (
    <div className="container max-w-4xl mx-auto p-4 pb-20">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Suivi de {baby.name}</h1>
        <p className="text-muted-foreground">
          Enregistrez les activités quotidiennes de votre bébé
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="quick">Rapide</TabsTrigger>
          <TabsTrigger value="forms">Formulaires</TabsTrigger>
          <TabsTrigger value="history">Historique</TabsTrigger>
          <TabsTrigger value="stats">Stats</TabsTrigger>
        </TabsList>

        {/* Quick Add Tab */}
        <TabsContent value="quick" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Ajout rapide</CardTitle>
            </CardHeader>
            <CardContent>
              <QuickAddButtons babyId={babyId} onQuickAdd={handleQuickAdd} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dernières entrées</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {babyEntries.slice(0, 5).length > 0 ? (
                babyEntries.slice(0, 5).map((entry) => (
                  <TrackingCard
                    key={entry.id}
                    entry={entry}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">Aucune entrée pour le moment</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Forms Tab */}
        <TabsContent value="forms" className="space-y-4">
          <Tabs defaultValue="bottle" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="bottle" className="text-xs sm:text-sm">
                🍼
              </TabsTrigger>
              <TabsTrigger value="breast" className="text-xs sm:text-sm">
                🤱
              </TabsTrigger>
              <TabsTrigger value="diaper" className="text-xs sm:text-sm">
                🧷
              </TabsTrigger>
              <TabsTrigger value="sleep" className="text-xs sm:text-sm">
                😴
              </TabsTrigger>
            </TabsList>
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="medication" className="text-xs sm:text-sm">
                💊
              </TabsTrigger>
              <TabsTrigger value="measurement" className="text-xs sm:text-sm">
                📏
              </TabsTrigger>
              <TabsTrigger value="milestone" className="text-xs sm:text-sm">
                ⭐
              </TabsTrigger>
            </TabsList>

            <TabsContent value="bottle">
              <BottleForm babyId={babyId} onSuccess={() => setActiveTab("history")} />
            </TabsContent>

            <TabsContent value="breast">
              <BreastfeedingForm babyId={babyId} onSuccess={() => setActiveTab("history")} />
            </TabsContent>

            <TabsContent value="diaper">
              <DiaperForm babyId={babyId} onSuccess={() => setActiveTab("history")} />
            </TabsContent>

            <TabsContent value="sleep">
              <SleepForm babyId={babyId} onSuccess={() => setActiveTab("history")} />
            </TabsContent>

            <TabsContent value="medication">
              <MedicationForm babyId={babyId} onSuccess={() => setActiveTab("history")} />
            </TabsContent>

            <TabsContent value="measurement">
              <MeasurementForm babyId={babyId} onSuccess={() => setActiveTab("history")} />
            </TabsContent>

            <TabsContent value="milestone">
              <MilestoneForm babyId={babyId} onSuccess={() => setActiveTab("history")} />
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historique</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs value={historyTab} onValueChange={setHistoryTab}>
                <TabsList className="grid w-full grid-cols-4 mb-4">
                  <TabsTrigger value="all" className="text-xs">
                    Tout
                  </TabsTrigger>
                  <TabsTrigger value="feeding" className="text-xs">
                    🍼
                  </TabsTrigger>
                  <TabsTrigger value="diaper" className="text-xs">
                    🧷
                  </TabsTrigger>
                  <TabsTrigger value="sleep" className="text-xs">
                    😴
                  </TabsTrigger>
                </TabsList>
                <TabsList className="grid w-full grid-cols-3 mb-4">
                  <TabsTrigger value="health" className="text-xs">
                    💊
                  </TabsTrigger>
                  <TabsTrigger value="growth" className="text-xs">
                    📏
                  </TabsTrigger>
                  <TabsTrigger value="milestone" className="text-xs">
                    ⭐
                  </TabsTrigger>
                </TabsList>

                <div className="space-y-3 mt-4">
                  {filteredEntries.length > 0 ? (
                    filteredEntries.map((entry) => (
                      <TrackingCard
                        key={entry.id}
                        entry={entry}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    ))
                  ) : (
                    <p className="text-center text-muted-foreground py-8">Aucune entrée à afficher</p>
                  )}
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Stats Tab */}
        <TabsContent value="stats">
          <Card>
            <CardHeader>
              <CardTitle>Statistiques</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Total d&apos;entrées</p>
                    <p className="text-2xl font-bold">{babyEntries.length}</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Aujourd&apos;hui</p>
                    <p className="text-2xl font-bold">
                      {
                        babyEntries.filter((entry) => {
                          const timestamp = "timestamp" in entry ? entry.timestamp : entry.startTime;
                          const today = new Date();
                          const entryDate = new Date(timestamp);
                          return entryDate.toDateString() === today.toDateString();
                        }).length
                      }
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold">Par type</h3>
                  {[
                    { type: "bottle", label: "🍼 Biberons", entries: filterEntriesByType("bottle") },
                    {
                      type: "breastfeeding",
                      label: "🤱 Allaitements",
                      entries: filterEntriesByType("breastfeeding"),
                    },
                    { type: "diaper", label: "🧷 Changes", entries: filterEntriesByType("diaper") },
                    { type: "sleep", label: "😴 Sommeils", entries: filterEntriesByType("sleep") },
                    { type: "health", label: "💊 Santé", entries: filterEntriesByType("health") },
                    { type: "growth", label: "📏 Mesures", entries: filterEntriesByType("growth") },
                    {
                      type: "milestone",
                      label: "⭐ Étapes",
                      entries: filterEntriesByType("milestone"),
                    },
                  ].map(({ type, label, entries }) => (
                    <div key={type} className="flex items-center justify-between p-3 bg-muted rounded">
                      <span className="text-sm">{label}</span>
                      <span className="font-semibold">{entries.length}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <EditEntryDialog
        entry={editingEntry}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
      />

      <QuickAddDialog
        babyId={babyId}
        type={quickAddType}
        open={isQuickAddDialogOpen}
        onOpenChange={setIsQuickAddDialogOpen}
      />
    </div>
  );
}
