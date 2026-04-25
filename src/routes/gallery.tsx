import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { ImageIcon, Video, UserSquare2, LayoutGrid } from "lucide-react";

export const Route = createFileRoute("/gallery")({
  component: GalleryPage,
});

type Generation = {
  id: string;
  type: "image" | "video" | "swap";
  prompt: string | null;
  result_url: string | null;
  created_at: string;
};

const filters = [
  { id: "all", label: "Tout", icon: LayoutGrid },
  { id: "image", label: "Images", icon: ImageIcon },
  { id: "video", label: "Vidéos", icon: Video },
  { id: "swap", label: "Swaps", icon: UserSquare2 },
] as const;

function GalleryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Generation[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    supabase
      .from("generations")
      .select("id,type,prompt,result_url,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setItems((data as Generation[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  const filtered = filter === "all" ? items : items.filter((i) => i.type === filter);

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-7xl mx-auto">
        <PageHeader
          eyebrow="Historique"
          title="Galerie"
          description="Toutes vos créations en un seul endroit. Téléchargez, partagez ou itérez."
        />

        <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-thin pb-1">
          {filters.map((f) => {
            const Icon = f.icon;
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`shrink-0 flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-sm transition ${
                  active
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {f.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl bg-surface animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/50 py-20 text-center grid-bg">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-background border border-border mb-4">
              <LayoutGrid className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="font-display text-lg font-medium mb-1">Aucune création pour l'instant</h3>
            <p className="text-sm text-muted-foreground">
              Vos générations apparaîtront ici dès que vous lancerez un outil.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <a
                key={item.id}
                href={item.result_url ?? "#"}
                target="_blank"
                rel="noreferrer"
                className="group rounded-xl border border-border bg-surface overflow-hidden hover:border-border-strong transition block"
              >
                <div className="aspect-square bg-background grid-bg overflow-hidden">
                  {item.result_url && item.type === "video" ? (
                    <video src={item.result_url} className="w-full h-full object-cover" muted loop playsInline />
                  ) : item.result_url ? (
                    <img src={item.result_url} alt={item.prompt ?? ""} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                  ) : null}
                </div>
                <div className="p-3">
                  <div className="text-[10px] uppercase tracking-wider text-accent mb-1">{item.type}</div>
                  <p className="text-sm line-clamp-2 text-muted-foreground">{item.prompt ?? "Sans prompt"}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
