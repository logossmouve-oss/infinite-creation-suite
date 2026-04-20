import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { ImageIcon, Video, UserSquare2, Sparkles, ArrowUpRight, Zap, Clock } from "lucide-react";

export const Route = createFileRoute("/")({
  component: StudioPage,
});

const tools = [
  {
    to: "/image" as const,
    title: "Génération d'image",
    description: "Créez des visuels haute définition à partir d'un prompt textuel ou d'une image de référence.",
    icon: ImageIcon,
    badge: "Flux · Nano Banana",
    accent: "from-amber-500/20 to-orange-500/10",
  },
  {
    to: "/video" as const,
    title: "Animation vidéo",
    description: "Transformez vos prompts ou images en vidéos cinématiques de 5 à 10 secondes.",
    icon: Video,
    badge: "Luma · Runway",
    accent: "from-cyan-500/20 to-blue-500/10",
  },
  {
    to: "/swap" as const,
    title: "Face Swap",
    description: "Intégrez un visage dans n'importe quelle image ou vidéo avec un rendu naturel.",
    icon: UserSquare2,
    badge: "Akool · InsightFace",
    accent: "from-fuchsia-500/20 to-rose-500/10",
  },
];

function StudioPage() {
  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Studio"
          title="Donnez vie à vos idées."
          description="Choisissez un outil pour commencer. Tous vos résultats sont automatiquement sauvegardés dans la galerie."
        />

        {/* Tools grid */}
        <div className="grid md:grid-cols-3 gap-4">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.to}
                to={tool.to}
                className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-6 hover:border-border-strong transition-all hover:-translate-y-0.5"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${tool.accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
                <div className="relative">
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-10 w-10 rounded-lg bg-background border border-border flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition" />
                  </div>
                  <h3 className="font-display text-lg font-semibold mb-1.5">{tool.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">{tool.description}</p>
                  <div className="text-[10px] uppercase tracking-wider text-accent font-medium">{tool.badge}</div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Stats / quick info */}
        <div className="mt-10 grid md:grid-cols-3 gap-4">
          {[
            { icon: Sparkles, label: "Modèles IA", value: "12+" },
            { icon: Zap, label: "Génération moyenne", value: "~8s" },
            { icon: Clock, label: "Historique", value: "Illimité" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-xl border border-border bg-surface/50 p-5 flex items-center gap-4">
                <div className="h-10 w-10 rounded-lg bg-background border border-border flex items-center justify-center">
                  <Icon className="h-4 w-4 text-accent" />
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{stat.label}</div>
                  <div className="font-display text-xl font-semibold">{stat.value}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
