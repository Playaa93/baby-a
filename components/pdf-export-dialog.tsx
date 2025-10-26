"use client";

import { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { format, subDays, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { usePDFExport, ExportOptions, ReportType } from '@/hooks/use-pdf-export';
import { BabyInfo, TrackingEntry } from '@/lib/pdf/report-builder';

interface PDFExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  baby: BabyInfo;
  entries: TrackingEntry[];
}

type DateRangePreset = '7days' | '30days' | '3months' | '6months' | 'custom';

export function PDFExportDialog({
  open,
  onOpenChange,
  baby,
  entries,
}: PDFExportDialogProps) {
  const {
    isExporting,
    progress,
    error,
    currentStep,
    exportReport,
    downloadPDF,
    sharePDF,
    emailPDF,
    printPDF,
    reset,
  } = usePDFExport();

  // Form state
  const [reportType, setReportType] = useState<ReportType>('pediatrician');
  const [dateRangePreset, setDateRangePreset] = useState<DateRangePreset>('30days');
  const [customDateRange, setCustomDateRange] = useState({
    start: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  });

  // Include options
  const [includeGrowth, setIncludeGrowth] = useState(true);
  const [includeFeeding, setIncludeFeeding] = useState(true);
  const [includeSleep, setIncludeSleep] = useState(true);
  const [includeDiaper, setIncludeDiaper] = useState(true);
  const [includeMedication, setIncludeMedication] = useState(true);
  const [includeMilestones, setIncludeMilestones] = useState(true);
  const [includeConcerns, setIncludeConcerns] = useState(false);
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includePhotos, setIncludePhotos] = useState(false);

  // Visit info (for pediatrician report)
  const [visitReason, setVisitReason] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [clinicName, setClinicName] = useState('');

  // Result state
  const [exportResult, setExportResult] = useState<{
    blob?: Blob;
    filename?: string;
  } | null>(null);

  // Calculate date range
  const getDateRange = () => {
    const now = new Date();

    switch (dateRangePreset) {
      case '7days':
        return { start: subDays(now, 7), end: now };
      case '30days':
        return { start: subDays(now, 30), end: now };
      case '3months':
        return { start: subMonths(now, 3), end: now };
      case '6months':
        return { start: subMonths(now, 6), end: now };
      case 'custom':
        return {
          start: new Date(customDateRange.start),
          end: new Date(customDateRange.end),
        };
      default:
        return { start: subDays(now, 30), end: now };
    }
  };

  // Handle export
  const handleExport = async () => {
    const dateRange = getDateRange();

    const options: ExportOptions = {
      reportType,
      dateRange,
      includeGrowth,
      includeFeeding,
      includeSleep,
      includeDiaper,
      includeMedication,
      includeMilestones,
      includeConcerns,
      includeCharts,
      includePhotos: reportType === 'monthly' && includePhotos,
      doctorName: doctorName || undefined,
      clinicName: clinicName || undefined,
      visitInfo: reportType === 'pediatrician' ? {
        date: format(new Date(), 'dd/MM/yyyy', { locale: fr }),
        reason: visitReason || undefined,
        doctor: doctorName || undefined,
      } : undefined,
    };

    const result = await exportReport(baby, entries, options);

    if (result.success && result.blob && result.filename) {
      setExportResult({
        blob: result.blob,
        filename: result.filename,
      });
    }
  };

  // Handle download
  const handleDownload = () => {
    if (exportResult?.blob && exportResult?.filename) {
      downloadPDF(exportResult.blob, exportResult.filename);
      handleClose();
    }
  };

  // Handle share
  const handleShare = async () => {
    if (exportResult?.blob && exportResult?.filename) {
      await sharePDF(exportResult.blob, exportResult.filename);
      handleClose();
    }
  };

  // Handle email
  const handleEmail = () => {
    if (exportResult?.blob && exportResult?.filename) {
      emailPDF(exportResult.blob, exportResult.filename);
      handleClose();
    }
  };

  // Handle print
  const handlePrint = () => {
    if (exportResult?.blob) {
      printPDF(exportResult.blob);
      handleClose();
    }
  };

  // Handle close
  const handleClose = () => {
    reset();
    setExportResult(null);
    onOpenChange(false);
  };

  // Reset when dialog opens
  useEffect(() => {
    if (open) {
      reset();
      setExportResult(null);
    }
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Exporter un Rapport PDF</DialogTitle>
          <DialogDescription>
            Générez un rapport professionnel pour le pédiatre ou un résumé mensuel.
          </DialogDescription>
        </DialogHeader>

        {!exportResult ? (
          <div className="space-y-6 py-4">
            {/* Report Type */}
            <div className="space-y-2">
              <Label htmlFor="report-type">Type de rapport</Label>
              <Select value={reportType} onValueChange={(value) => setReportType(value as ReportType)}>
                <SelectTrigger id="report-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pediatrician">Rapport Pédiatre</SelectItem>
                  <SelectItem value="monthly">Résumé Mensuel</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                {reportType === 'pediatrician'
                  ? 'Rapport médical professionnel pour les rendez-vous pédiatriques'
                  : 'Résumé complet avec photos et souvenirs du mois'}
              </p>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <Label htmlFor="date-range">Période</Label>
              <Select value={dateRangePreset} onValueChange={(value) => setDateRangePreset(value as DateRangePreset)}>
                <SelectTrigger id="date-range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">7 derniers jours</SelectItem>
                  <SelectItem value="30days">30 derniers jours</SelectItem>
                  <SelectItem value="3months">3 derniers mois</SelectItem>
                  <SelectItem value="6months">6 derniers mois</SelectItem>
                  <SelectItem value="custom">Personnalisé</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Custom Date Range */}
            {dateRangePreset === 'custom' && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start-date">Date de début</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={customDateRange.start}
                    onChange={(e) =>
                      setCustomDateRange((prev) => ({ ...prev, start: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-date">Date de fin</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={customDateRange.end}
                    onChange={(e) =>
                      setCustomDateRange((prev) => ({ ...prev, end: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Pediatrician-specific fields */}
            {reportType === 'pediatrician' && (
              <div className="space-y-4 border-t pt-4">
                <h4 className="font-medium">Informations de visite</h4>
                <div className="space-y-2">
                  <Label htmlFor="visit-reason">Motif de visite (optionnel)</Label>
                  <Input
                    id="visit-reason"
                    placeholder="ex: Visite de routine 6 mois"
                    value={visitReason}
                    onChange={(e) => setVisitReason(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="doctor-name">Nom du pédiatre (optionnel)</Label>
                    <Input
                      id="doctor-name"
                      placeholder="Dr. Martin"
                      value={doctorName}
                      onChange={(e) => setDoctorName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clinic-name">Nom de la clinique (optionnel)</Label>
                    <Input
                      id="clinic-name"
                      placeholder="Clinique des Enfants"
                      value={clinicName}
                      onChange={(e) => setClinicName(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Include Options */}
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-medium">Inclure dans le rapport</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-growth"
                    checked={includeGrowth}
                    onCheckedChange={(checked) => setIncludeGrowth(checked as boolean)}
                  />
                  <Label htmlFor="include-growth" className="cursor-pointer">
                    Croissance
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-feeding"
                    checked={includeFeeding}
                    onCheckedChange={(checked) => setIncludeFeeding(checked as boolean)}
                  />
                  <Label htmlFor="include-feeding" className="cursor-pointer">
                    Alimentation
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-sleep"
                    checked={includeSleep}
                    onCheckedChange={(checked) => setIncludeSleep(checked as boolean)}
                  />
                  <Label htmlFor="include-sleep" className="cursor-pointer">
                    Sommeil
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-diaper"
                    checked={includeDiaper}
                    onCheckedChange={(checked) => setIncludeDiaper(checked as boolean)}
                  />
                  <Label htmlFor="include-diaper" className="cursor-pointer">
                    Couches
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-medication"
                    checked={includeMedication}
                    onCheckedChange={(checked) => setIncludeMedication(checked as boolean)}
                  />
                  <Label htmlFor="include-medication" className="cursor-pointer">
                    Médicaments
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-milestones"
                    checked={includeMilestones}
                    onCheckedChange={(checked) => setIncludeMilestones(checked as boolean)}
                  />
                  <Label htmlFor="include-milestones" className="cursor-pointer">
                    Jalons
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-concerns"
                    checked={includeConcerns}
                    onCheckedChange={(checked) => setIncludeConcerns(checked as boolean)}
                  />
                  <Label htmlFor="include-concerns" className="cursor-pointer">
                    Préoccupations
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-charts"
                    checked={includeCharts}
                    onCheckedChange={(checked) => setIncludeCharts(checked as boolean)}
                  />
                  <Label htmlFor="include-charts" className="cursor-pointer">
                    Graphiques
                  </Label>
                </div>
                {reportType === 'monthly' && (
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="include-photos"
                      checked={includePhotos}
                      onCheckedChange={(checked) => setIncludePhotos(checked as boolean)}
                    />
                    <Label htmlFor="include-photos" className="cursor-pointer">
                      Photos
                    </Label>
                  </div>
                )}
              </div>
            </div>

            {/* Progress */}
            {isExporting && (
              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{currentStep}</span>
                  <span className="font-medium">{progress}%</span>
                </div>
                <Progress value={progress} />
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive border-t">
                {error}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 py-4">
            <div className="text-center space-y-2">
              <div className="text-6xl">✅</div>
              <h3 className="text-lg font-semibold">Rapport généré avec succès!</h3>
              <p className="text-sm text-muted-foreground">
                Votre rapport PDF est prêt. Que souhaitez-vous faire?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button onClick={handleDownload} variant="default" className="w-full">
                📥 Télécharger
              </Button>
              <Button onClick={handleShare} variant="outline" className="w-full">
                📤 Partager
              </Button>
              <Button onClick={handleEmail} variant="outline" className="w-full">
                📧 Envoyer par email
              </Button>
              <Button onClick={handlePrint} variant="outline" className="w-full">
                🖨️ Imprimer
              </Button>
            </div>
          </div>
        )}

        <DialogFooter>
          {!exportResult ? (
            <>
              <Button variant="outline" onClick={handleClose} disabled={isExporting}>
                Annuler
              </Button>
              <Button onClick={handleExport} disabled={isExporting}>
                {isExporting ? 'Génération...' : 'Générer le rapport'}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={handleClose}>
              Fermer
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
