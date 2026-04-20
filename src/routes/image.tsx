import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { Sparkles, Upload, Image as ImageIcon, Wand2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/image")({
  component: ImagePage,
});

const formats = [
  { id: "1:1", label: "Carré", w: 80, h: 80 },
  { id: "16:9", label: "Paysage", w: 96, h: 54 },
  { id: "9:16", label: "Portrait", w: 54, h: 96 },
  { id: "4:3", label: "Standard", w: 88, h: 66 },
];

const styles = ["Cinématique", "Photoréaliste", "Illustration", "Anime", "3D Render", "Aquarelle"];

const samplePrompts = [
  "Un astronaute marchant dans un désert de sable rose, lumière dorée",
  "Portrait macro d'un papillon aux ailes en cristal, néons cyan",
  "Architecture brutaliste sous une tempête électrique, hyper réaliste",
];

function ImagePage() {
  const [prompt, setPrompt] = useState("");
  const [format, setFormat] = useState("1:1");
  const [style, setStyle] = useState("Cinématique");
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    if (!prompt.trim()) {
      toast.error("Veuillez entrer un prompt.");
      return;
    }
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      toast.success("Module en démo — la génération sera connectée à Flux/Replicate.");
    }, 1800);
  };

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-7xl mx-auto">
        <PageHeader
          eyebrow="Génération"
          title="Image"
          description="Décrivez votre vision, choisissez un format, et laissez l'IA composer."
        />

        <div className="grid lg:grid-cols-[380px_1fr] gap-6">
          {/* Controls */}
          <div className="space-y-5">
            <Section title="Prompt">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Un paysage onirique au coucher du soleil…"
                rows={5}
                className="w-full px-3 py-2.5 bg-input border border-border rounded-lg text-sm focus:outline-none focus:border-accent transition resize-none scrollbar-thin"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {samplePrompts.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => setPrompt(p)}
                    className="text-[11px] px-2 py-1 rounded-md border border-border text-muted-foreground hover:text-foreground hover:border-border-strong transition"
                  >
                    Exemple {i + 1}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Format">
              <div className="grid grid-cols-4 gap-2">
                {formats.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFormat(f.id)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition ${
                      format === f.id ? "border-accent bg-accent/5" : "border-border hover:border-border-strong"
                    }`}
                  >
                    <div
                      className="border border-border rounded-sm"
                      style={{ width: f.w / 2.5, height: f.h / 2.5, backgroundColor: format === f.id ? "var(--accent)" : "var(--muted)" }}
                    />
                    <span className="text-[10px] uppercase tracking-wider">{f.id}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Style">
              <div className="flex flex-wrap gap-1.5">
                {styles.map((s) => (
                  <button
                    key={s}
                    onClick={() => setStyle(s)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition ${
                      style === s
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Image de référence (optionnel)">
              <button className="w-full border border-dashed border-border rounded-lg p-6 flex flex-col items-center gap-2 text-muted-foreground hover:border-accent hover:text-foreground transition">
                <Upload className="h-5 w-5" />
                <span className="text-xs">Glisser une image ou cliquer</span>
              </button>
            </Section>

            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full py-3 rounded-lg bg-foreground text-background font-medium text-sm hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {generating ? "Génération en cours…" : "Générer (1 crédit)"}
            </button>
          </div>

          {/* Preview */}
          <div className="rounded-2xl border border-border bg-surface min-h-[600px] flex items-center justify-center grid-bg relative overflow-hidden">
            {generating ? (
              <div className="text-center">
                <div className="h-16 w-16 mx-auto rounded-full border-2 border-border border-t-accent animate-spin mb-4" />
                <div className="text-sm text-muted-foreground">L'IA dessine votre vision…</div>
              </div>
            ) : (
              <div className="text-center px-6">
                <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-background border border-border mb-4">
                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="font-display text-lg font-medium mb-1">Prévisualisation</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Votre image apparaîtra ici une fois la génération terminée.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2.5 flex items-center gap-2">
        <Sparkles className="h-3 w-3 text-accent" />
        {title}
      </div>
      {children}
    </div>
  );
}
