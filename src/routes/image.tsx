import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { Sparkles, Image as ImageIcon, Wand2, Loader2, Download, Zap, Crown } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { generateImage } from "@/lib/generation.functions";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/image")({
  component: ImagePage,
});

const formats = [
  { id: "1:1" as const, label: "Carré", w: 80, h: 80 },
  { id: "16:9" as const, label: "Paysage", w: 96, h: 54 },
  { id: "9:16" as const, label: "Portrait", w: 54, h: 96 },
  { id: "4:3" as const, label: "Standard", w: 88, h: 66 },
];

const styles = ["Cinématique", "Photoréaliste", "Illustration", "Anime", "3D Render", "Aquarelle"];

const samplePrompts = [
  "Un astronaute marchant dans un désert de sable rose, lumière dorée",
  "Portrait macro d'un papillon aux ailes en cristal, néons cyan",
  "Architecture brutaliste sous une tempête électrique, hyper réaliste",
];

function ImagePage() {
  const { user, session, refreshCredits } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");
  const [format, setFormat] = useState<"1:1" | "16:9" | "9:16" | "4:3">("1:1");
  const [style, setStyle] = useState("Cinématique");
  const [engine, setEngine] = useState<"standard" | "pro">("standard");
  const [generating, setGenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const generate = useServerFn(generateImage);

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
      toast.error("Veuillez entrer un prompt.");
      return;
    }
    setGenerating(true);
    setResultUrl(null);
    try {
      const res = await generate({
        data: { prompt, format, style, engine },
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : undefined,
      });
      setResultUrl(res.url);
      await refreshCredits();
      toast.success(`Image générée — ${res.cost} crédit${res.cost > 1 ? "s" : ""} débité${res.cost > 1 ? "s" : ""}.`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erreur inconnue";
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const cost = engine === "pro" ? 4 : 1;

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-7xl mx-auto">
        <PageHeader
          eyebrow="Génération"
          title="Image"
          description="Décrivez votre vision, choisissez un format, et laissez l'IA composer."
        />

        <div className="grid lg:grid-cols-[380px_1fr] gap-6">
          <div className="space-y-5">
            <Section title="Moteur">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setEngine("standard")}
                  className={`p-3 rounded-lg border text-left transition ${
                    engine === "standard" ? "border-accent bg-accent/5" : "border-border hover:border-border-strong"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Zap className="h-3.5 w-3.5 text-accent" />
                    <span className="text-xs font-medium">Standard</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground">Rapide · 1 crédit</div>
                </button>
                <button
                  onClick={() => setEngine("pro")}
                  className={`p-3 rounded-lg border text-left transition ${
                    engine === "pro" ? "border-accent bg-accent/5" : "border-border hover:border-border-strong"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Crown className="h-3.5 w-3.5 text-accent" />
                    <span className="text-xs font-medium">Pro</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground">Premium · 4 crédits</div>
                </button>
              </div>
            </Section>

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

            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full py-3 rounded-lg bg-foreground text-background font-medium text-sm hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {generating ? "Génération en cours…" : `Générer (${cost} crédit${cost > 1 ? "s" : ""})`}
            </button>
          </div>

          <div className="rounded-2xl border border-border bg-surface min-h-[600px] flex items-center justify-center grid-bg relative overflow-hidden">
            {generating ? (
              <div className="text-center">
                <div className="h-16 w-16 mx-auto rounded-full border-2 border-border border-t-accent animate-spin mb-4" />
                <div className="text-sm text-muted-foreground">L'IA dessine votre vision…</div>
              </div>
            ) : resultUrl ? (
              <div className="relative w-full h-full flex items-center justify-center p-6">
                <img src={resultUrl} alt={prompt} className="max-w-full max-h-[700px] rounded-lg shadow-2xl" />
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
