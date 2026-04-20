import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { Video, Wand2, Loader2, Film, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/video")({
  component: VideoPage,
});

function VideoPage() {
  const [mode, setMode] = useState<"text" | "image">("text");
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(5);
  const [model, setModel] = useState("Luma Dream Machine");
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    if (mode === "text" && !prompt.trim()) {
      toast.error("Veuillez entrer un prompt.");
      return;
    }
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      toast.success("Module en démo — connectez Luma ou Runway pour activer.");
    }, 2200);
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
            {/* Mode toggle */}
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
                <button className="w-full aspect-video border border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-accent hover:text-foreground transition">
                  <ImageIcon className="h-6 w-6" />
                  <span className="text-xs">Importer une image</span>
                </button>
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
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-3 py-2.5 bg-input border border-border rounded-lg text-sm focus:outline-none focus:border-accent"
              >
                <option>Luma Dream Machine</option>
                <option>Runway Gen-2</option>
                <option>Kling AI</option>
              </select>
            </div>

            <div>
              <Label>Durée : {duration}s</Label>
              <div className="flex gap-2">
                {[5, 10].map((d) => (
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
              {generating ? "Animation en cours…" : `Générer (${duration === 10 ? 10 : 5} crédits)`}
            </button>
          </div>

          <div className="rounded-2xl border border-border bg-surface aspect-video lg:aspect-auto lg:min-h-[600px] flex items-center justify-center grid-bg relative overflow-hidden">
            {generating ? (
              <div className="text-center">
                <div className="h-16 w-16 mx-auto rounded-full border-2 border-border border-t-accent animate-spin mb-4" />
                <div className="text-sm text-muted-foreground">Rendu de la séquence vidéo…</div>
                <div className="mt-3 w-48 mx-auto h-1 bg-border rounded-full overflow-hidden">
                  <div className="h-full bg-accent animate-pulse" style={{ width: "60%" }} />
                </div>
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
