"use client";

import { Button } from "@/components/ui/button";

type QuickAddType = "bottle" | "breastfeeding" | "diaper-wet" | "diaper-dirty" | "diaper-both" | "sleep";

interface QuickAddButtonsProps {
  babyId: string;
  onQuickAdd: (type: QuickAddType) => void;
}

export function QuickAddButtons({ babyId, onQuickAdd }: QuickAddButtonsProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Cliquez pour ouvrir un formulaire pré-rempli que vous pourrez ajuster avant d'enregistrer.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-0.5"
          onClick={() => onQuickAdd("bottle")}
        >
          <span className="text-2xl">🍼</span>
          <span className="text-sm font-medium">Biberon</span>
          <span className="text-xs text-muted-foreground">120ml infantile</span>
        </Button>

        <Button
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-0.5"
          onClick={() => onQuickAdd("breastfeeding")}
        >
          <span className="text-2xl">🤱</span>
          <span className="text-sm font-medium">Allaitement</span>
          <span className="text-xs text-muted-foreground">15min gauche</span>
        </Button>

        <Button
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-0.5"
          onClick={() => onQuickAdd("diaper-wet")}
        >
          <span className="text-2xl">💧</span>
          <span className="text-sm font-medium">Pipi</span>
          <span className="text-xs text-muted-foreground">Couche mouillée</span>
        </Button>

        <Button
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-0.5"
          onClick={() => onQuickAdd("diaper-dirty")}
        >
          <span className="text-2xl">💩</span>
          <span className="text-sm font-medium">Caca</span>
          <span className="text-xs text-muted-foreground">Couche sale</span>
        </Button>

        <Button
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-0.5"
          onClick={() => onQuickAdd("sleep")}
        >
          <span className="text-2xl">😴</span>
          <span className="text-sm font-medium">Sommeil</span>
          <span className="text-xs text-muted-foreground">Début et fin</span>
        </Button>

        <Button
          variant="outline"
          className="h-24 flex flex-col items-center justify-center gap-0.5"
          onClick={() => onQuickAdd("diaper-both")}
        >
          <span className="text-2xl">🧷</span>
          <span className="text-sm font-medium">Mixte</span>
          <span className="text-xs text-muted-foreground">Pipi + caca</span>
        </Button>
      </div>
    </div>
  );
}
