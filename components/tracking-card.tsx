"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TrackingEntry } from "@/lib/crdt/types";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Pencil, Trash2 } from "lucide-react";

interface TrackingCardProps {
  entry: TrackingEntry;
  onEdit?: (entry: TrackingEntry) => void;
  onDelete?: (id: string) => void;
}

export function TrackingCard({ entry, onEdit, onDelete }: TrackingCardProps) {
  const handleDelete = () => {
    if (window.confirm("Voulez-vous vraiment supprimer cette entrée ?")) {
      onDelete?.(entry.id);
    }
  };
  const formatTime = (timestamp: number) => {
    return format(new Date(timestamp), "HH:mm", { locale: fr });
  };

  const formatDate = (timestamp: number) => {
    return format(new Date(timestamp), "d MMM", { locale: fr });
  };

  const getIcon = (type: TrackingEntry["type"]) => {
    const icons = {
      bottle: "🍼",
      breastfeeding: "🤱",
      diaper: "🧷",
      sleep: "😴",
      growth: "📏",
      health: "💊",
      milestone: "⭐",
    };
    return icons[type] || "📝";
  };

  const getTypeLabel = (type: TrackingEntry["type"]) => {
    const labels = {
      bottle: "Biberon",
      breastfeeding: "Allaitement",
      diaper: "Change",
      sleep: "Sommeil",
      growth: "Mesure",
      health: "Santé",
      milestone: "Étape",
    };
    return labels[type] || type;
  };

  const renderDetails = () => {
    switch (entry.type) {
      case "bottle":
        return (
          <div className="space-y-1">
            <p className="font-medium text-base">{entry.volumeMl}ml</p>
            <p className="text-sm text-muted-foreground">
              {entry.foodType === "breast_milk"
                ? "Lait maternel"
                : entry.foodType === "formula"
                ? "Lait infantile"
                : "Mixte"}
            </p>
            {entry.temperature && (
              <p className="text-sm text-muted-foreground">{entry.temperature}°C</p>
            )}
          </div>
        );

      case "breastfeeding":
        return (
          <div className="space-y-1">
            <p className="font-medium text-base">
              {entry.durationMinutes ? `${entry.durationMinutes}min` : "En cours"}
            </p>
            <p className="text-sm text-muted-foreground">
              {entry.side === "left" ? "Gauche" : entry.side === "right" ? "Droit" : "Les deux"}
            </p>
          </div>
        );

      case "diaper":
        return (
          <div className="space-y-1">
            <p className="font-medium text-base capitalize">
              {entry.diaperType === "wet"
                ? "Mouillée"
                : entry.diaperType === "dirty"
                ? "Sale"
                : entry.diaperType === "both"
                ? "Mixte"
                : "Sèche"}
            </p>
            {entry.rash && (
              <Badge variant="destructive" className="text-xs">
                Érythème fessier
              </Badge>
            )}
          </div>
        );

      case "sleep":
        const duration = entry.endTime
          ? Math.round((entry.endTime - entry.startTime) / (1000 * 60))
          : null;
        return (
          <div className="space-y-1">
            <p className="font-medium text-base">
              {duration ? `${Math.floor(duration / 60)}h ${duration % 60}min` : "En cours"}
            </p>
            {entry.quality && (
              <p className="text-sm text-muted-foreground capitalize">
                {entry.quality === "excellent"
                  ? "Excellente"
                  : entry.quality === "good"
                  ? "Bonne"
                  : entry.quality === "fair"
                  ? "Moyenne"
                  : "Mauvaise"}
              </p>
            )}
          </div>
        );

      case "growth":
        return (
          <div className="space-y-1">
            {entry.weightKg && (
              <p className="font-medium text-base">{entry.weightKg.toFixed(2)}kg</p>
            )}
            {entry.heightCm && (
              <p className="font-medium text-base">{entry.heightCm.toFixed(1)}cm</p>
            )}
            {entry.headCircumferenceCm && (
              <p className="font-medium text-base">{entry.headCircumferenceCm.toFixed(1)}cm</p>
            )}
          </div>
        );

      case "health":
        return (
          <div className="space-y-1">
            {entry.temperatureCelsius && (
              <p className="font-medium text-base">{entry.temperatureCelsius.toFixed(1)}°C</p>
            )}
            {entry.medications && entry.medications.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {entry.medications[0].name} - {entry.medications[0].dosage}
              </p>
            )}
          </div>
        );

      case "milestone":
        return (
          <div className="space-y-1">
            <p className="font-medium text-base">{entry.title}</p>
            <p className="text-sm text-muted-foreground line-clamp-2">{entry.description}</p>
          </div>
        );

      default:
        return null;
    }
  };

  const timestamp = "timestamp" in entry ? entry.timestamp : entry.startTime;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="text-2xl flex-shrink-0">{getIcon(entry.type)}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex-1">
                <h3 className="font-semibold text-sm text-muted-foreground">
                  {getTypeLabel(entry.type)}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {formatDate(timestamp)} à {formatTime(timestamp)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {entry.syncStatus === "pending" && (
                  <Badge variant="outline" className="text-xs mr-1">
                    En attente
                  </Badge>
                )}
                {onEdit && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onEdit(entry)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={handleDelete}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            {renderDetails()}
            {entry.notes && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{entry.notes}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
