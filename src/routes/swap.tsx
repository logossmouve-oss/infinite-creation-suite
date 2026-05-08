import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { Upload, UserSquare2, ArrowRight, Loader2, Sparkles, Download } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { generateSwap } from "@/lib/generation.functions";
import { uploadSource } from "@/lib/uploads.functions";
import { useAuth } from "@/hooks/useAuth";
import { fileToBase64 } from "@/lib/file-utils";

export const Route = createFileRoute("/swap")({
  component: SwapPage,
});

function SwapPage() {
  const { user, session, refreshCredits } = useAuth();
  const navigate = useNavigate();
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [targetUrl, setTargetUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const upload = useServerFn(uploadSource);
  const swap = useServerFn(generateSwap);

  const handleUpload = async (file: File, kind: "source" | "target") => {
    try {
      const { base64, contentType, filename } = await fileToBase64(file);
      const res = await upload({
        data: { dataBase64: base64, contentType, filename },
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
      });
      if (kind === "source") setSourceUrl(res.url);
      else setTargetUrl(res.url);
      toast.success(`${kind === "source" ? "Source" : "Cible"} importée.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Échec de l'upload");
    }
  };

  const handleRun = async () => {
    if (!user) {
      toast.error("Connectez-vous pour utiliser le face swap.");
      navigate({ to: "/auth" });
      return;
    }
    if (!session?.access_token) {
      toast.error("Session expirée. Reconnectez-vous.");
      navigate({ to: "/auth" });
      return;
    }
    if (!sourceUrl || !targetUrl) {
      toast.error("Importez les deux images.");
      return;
    }
    setRunning(true);
    setResultUrl(null);
    try {
      const res = await swap({
        data: { sourceUrl, targetUrl },
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
      });
      setResultUrl(res.url);
      await refreshCredits();
      toast.success(`Swap réalisé — ${res.cost} crédits débités.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setRunning(false);
    }
  };

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Visage"
          title="Face Swap"
          description="Intégrez un visage source dans une image cible avec un rendu réaliste."
        />

        <div className="grid md:grid-cols-[1fr_auto_1fr] items-center gap-6">
          <UploadCard
            label="Source — votre visage"
            hint="JPG ou PNG, visage net de face"
            url={sourceUrl}
            onFile={(f) => handleUpload(f, "source")}
          />
          <div className="flex justify-center">
            <div className="h-12 w-12 rounded-full bg-foreground flex items-center justify-center">
              <ArrowRight className="h-5 w-5 text-background" />
            </div>
          </div>
          <UploadCard
            label="Cible — image"
            hint="JPG ou PNG"
            url={targetUrl}
            onFile={(f) => handleUpload(f, "target")}
          />
        </div>

        <div className="mt-8 rounded-2xl border border-border bg-surface p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="font-display text-lg font-semibold mb-1">Lancer le swap</div>
              <p className="text-sm text-muted-foreground">
                Le traitement prend généralement 15 à 60 secondes.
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
        </div>

        <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface/50 min-h-[280px] flex items-center justify-center grid-bg overflow-hidden relative">
          {resultUrl ? (
            <>
              <img src={resultUrl} alt="résultat swap" className="max-w-full max-h-[600px]" />
              <a
                href={resultUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-background/80 backdrop-blur border border-border text-xs flex items-center gap-1.5 hover:bg-background"
              >
                <Download className="h-3.5 w-3.5" /> Télécharger
              </a>
            </>
          ) : running ? (
            <div className="text-center">
              <Loader2 className="h-10 w-10 mx-auto animate-spin text-accent mb-3" />
              <div className="text-sm text-muted-foreground">Fusion des visages en cours…</div>
            </div>
          ) : (
            <div className="text-center px-6">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-background border border-border mb-4">
                <UserSquare2 className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-display text-lg font-medium mb-1">Résultat</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Votre swap apparaîtra ici en haute résolution.</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

function UploadCard({
  label,
  hint,
  url,
  onFile,
}: {
  label: string;
  hint: string;
  url: string | null;
  onFile: (f: File) => void;
}) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">{label}</div>
      <label className="block w-full aspect-square border border-dashed border-border rounded-2xl flex flex-col items-center justify-center gap-3 text-muted-foreground hover:border-accent hover:text-foreground transition bg-surface cursor-pointer overflow-hidden">
        {url ? (
          <img src={url} alt={label} className="w-full h-full object-cover" />
        ) : (
          <>
            <div className="h-12 w-12 rounded-xl bg-background border border-border flex items-center justify-center">
              <Upload className="h-5 w-5" />
            </div>
            <span className="text-sm">Importer un fichier</span>
            <span className="text-[11px] text-muted-foreground">{hint}</span>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
        />
      </label>
    </div>
  );
}
