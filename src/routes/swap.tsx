import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { Upload, UserSquare2, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/swap")({
  component: SwapPage,
});

function SwapPage() {
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);

  const handleRun = () => {
    setRunning(true);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          setRunning(false);
          toast.success("Module en démo — connectez Akool ou Replicate.");
          return 100;
        }
        return p + 8;
      });
    }, 200);
  };

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Visage"
          title="Face Swap"
          description="Intégrez un visage source dans une image ou vidéo cible avec un rendu réaliste."
        />

        <div className="grid md:grid-cols-[1fr_auto_1fr] items-center gap-6">
          <UploadCard label="Source — votre visage" hint="JPG ou PNG, visage net de face" />
          <div className="flex justify-center">
            <div className="h-12 w-12 rounded-full bg-foreground flex items-center justify-center">
              <ArrowRight className="h-5 w-5 text-background" />
            </div>
          </div>
          <UploadCard label="Cible — image ou vidéo" hint="JPG, PNG ou MP4 jusqu'à 30s" video />
        </div>

        <div className="mt-8 rounded-2xl border border-border bg-surface p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="font-display text-lg font-semibold mb-1">Lancer le swap</div>
              <p className="text-sm text-muted-foreground">
                Le traitement prend généralement 15 à 60 secondes selon la cible.
              </p>
            </div>
            <button
              onClick={handleRun}
              disabled={running}
              className="px-6 py-2.5 rounded-lg bg-foreground text-background font-medium text-sm hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {running ? "Traitement…" : "Exécuter le swap (3 crédits)"}
            </button>
          </div>

          {running && (
            <div className="mt-5">
              <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                <span>Progression</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-accent to-destructive transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface/50 min-h-[280px] flex items-center justify-center grid-bg">
          <div className="text-center px-6">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-background border border-border mb-4">
              <UserSquare2 className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="font-display text-lg font-medium mb-1">Résultat</h3>
            <p className="text-sm text-muted-foreground max-w-xs">Votre swap apparaîtra ici en haute résolution.</p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function UploadCard({ label, hint, video }: { label: string; hint: string; video?: boolean }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">{label}</div>
      <button className="w-full aspect-square border border-dashed border-border rounded-2xl flex flex-col items-center justify-center gap-3 text-muted-foreground hover:border-accent hover:text-foreground transition bg-surface">
        <div className="h-12 w-12 rounded-xl bg-background border border-border flex items-center justify-center">
          <Upload className="h-5 w-5" />
        </div>
        <span className="text-sm">Importer un fichier</span>
        <span className="text-[11px] text-muted-foreground">{hint}</span>
      </button>
    </div>
  );
}
