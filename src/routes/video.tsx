import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { Video, Wand2, Loader2, Film, Image as ImageIcon, Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { generateVideo } from "@/lib/generation.functions";
import { uploadSource } from "@/lib/uploads.functions";
import { useAuth } from "@/hooks/useAuth";
import { fileToBase64 } from "@/lib/file-utils";

export const Route = createFileRoute("/video")({
  component: VideoPage,
});

function VideoPage() {
  const { user, session, refreshCredits } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"text" | "image">("text");
  const [model, setModel] = useState<"kling-v3" | "minimax-video-01">("kling-v3");
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState<5 | 10>(5);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const generate = useServerFn(generateVideo);
  const upload = useServerFn(uploadSource);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const { base64, contentType, filename } = await fileToBase64(file);
      const res = await upload({
        data: { dataBase64: base64, contentType, filename },
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
      });
      setImageUrl(res.url);
      toast.success("Image source importée.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Échec de l'upload");
    } finally {
      setUploading(false);
    }
  };

  const handleGenerate = async () => {
    if (!user) {
      toast.error("Connectez-vous pour générer.");
      navigate({ to: "/auth" });
      return;
    }
    if (!session?.access_token) {
      toast.error("Session expirée. Reconnectez-vous.");
      navigate({ to: "/auth" });
      return;
    }
    if (!prompt.trim()) {
      toast.error("Veuillez décrire le mouvement.");
      return;
    }
    if (mode === "image" && !imageUrl) {
      toast.error("Veuillez importer une image source.");
      return;
    }
    setGenerating(true);
    setResultUrl(null);
    try {
      const res = await generate({
        data: { prompt, duration, model, imageUrl: mode === "image" ? imageUrl ?? undefined : undefined },
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
      });
      setResultUrl(res.url);
      await refreshCredits();
      toast.success(`Vidéo générée — ${res.cost} crédits débités.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-7xl mx-auto">
        <PageHeader
          eyebrow="Animation"
          title="Vidéo"
          description="Créez des séquences cinématiques courtes à partir de texte ou d'une image source."
        />

        <div className="grid lg:grid-cols-[380px_1fr] gap-6">
          <div className="space-y-5">
            <div className="flex gap-1 p-1 bg-surface rounded-lg border border-border">
              {([
                { id: "text" as const, label: "Texte → Vidéo", icon: Wand2 },
                { id: "image" as const, label: "Image → Vidéo", icon: ImageIcon },
              ]).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`flex-1 py-2 text-xs rounded-md transition flex items-center justify-center gap-1.5 ${
                      mode === m.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {mode === "image" && (
              <div>
                <Label>Image source</Label>
                <label className="block w-full aspect-video border border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-accent hover:text-foreground transition cursor-pointer overflow-hidden">
                  {imageUrl ? (
                    <img src={imageUrl} alt="source" className="w-full h-full object-cover" />
                  ) : uploading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <Upload className="h-6 w-6" />
                      <span className="text-xs">Importer une image</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                  />
                </label>
              </div>
            )}

            <div>
              <Label>Description du mouvement</Label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Travelling avant lent, lumière douce, vapeur ambiante…"
                rows={4}
                className="w-full px-3 py-2.5 bg-input border border-border rounded-lg text-sm focus:outline-none focus:border-accent transition resize-none"
              />
            </div>

            <div>
              <Label>Modèle</Label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { id: "kling-v3" as const, label: "Kling v3", hint: "Cinématique" },
                  { id: "minimax-video-01" as const, label: "Minimax v01", hint: "Rapide" },
                ]).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setModel(m.id)}
                    className={`py-2 px-3 rounded-lg border text-sm transition text-left ${
                      model === m.id ? "border-accent bg-accent/5" : "border-border hover:border-border-strong"
                    }`}
                  >
                    <div className="font-medium">{m.label}</div>
                    <div className="text-[10px] text-muted-foreground">{m.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Durée : {duration}s</Label>
              <div className="flex gap-2">
                {([5, 10] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDuration(d)}
                    className={`flex-1 py-2 rounded-lg border text-sm transition ${
                      duration === d ? "border-accent bg-accent/5" : "border-border hover:border-border-strong"
                    }`}
                  >
                    {d}s
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full py-3 rounded-lg bg-foreground text-background font-medium text-sm hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
              {generating ? "Animation en cours…" : `Générer (${duration === 10 ? 20 : 10} crédits)`}
            </button>
          </div>

          <div className="rounded-2xl border border-border bg-surface aspect-video lg:aspect-auto lg:min-h-[600px] flex items-center justify-center grid-bg relative overflow-hidden">
            {generating ? (
              <div className="text-center">
                <div className="h-16 w-16 mx-auto rounded-full border-2 border-border border-t-accent animate-spin mb-4" />
                <div className="text-sm text-muted-foreground">Rendu de la séquence vidéo…</div>
                <div className="mt-2 text-xs text-muted-foreground">Cela peut prendre 1 à 3 minutes.</div>
              </div>
            ) : resultUrl ? (
              <div className="relative w-full h-full flex items-center justify-center p-6">
                <video
                  src={resultUrl}
                  controls
                  autoPlay
                  loop
                  className="max-w-full max-h-[700px] rounded-lg shadow-2xl"
                />
                <a
                  href={resultUrl}
                  download
                  target="_blank"
                  rel="noreferrer"
                  className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-background/80 backdrop-blur border border-border text-xs flex items-center gap-1.5 hover:bg-background"
                >
                  <Download className="h-3.5 w-3.5" /> Télécharger
                </a>
              </div>
            ) : (
              <div className="text-center px-6">
                <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-background border border-border mb-4">
                  <Video className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="font-display text-lg font-medium mb-1">Lecteur vidéo</h3>
                <p className="text-sm text-muted-foreground max-w-xs">Votre séquence apparaîtra ici une fois prête.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">{children}</div>;
}
