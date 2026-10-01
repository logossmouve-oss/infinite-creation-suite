import { Link, useRouterState } from "@tanstack/react-router";
import { ImageIcon, Video, UserSquare2, LayoutGrid, Sparkles, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { to: string; label: string; icon: typeof Sparkles; exact?: boolean };
const items: Item[] = [
  { to: "/", label: "Studio", icon: Sparkles, exact: true },
  { to: "/image", label: "Image", icon: ImageIcon },
  { to: "/video", label: "Vidéo", icon: Video },
  { to: "/swap", label: "Swap", icon: UserSquare2 },
  { to: "/gallery", label: "Galerie", icon: LayoutGrid },
  { to: "/pricing", label: "Tarifs", icon: CreditCard },
];

export function MobileNav() {
  const { location } = useRouterState();
  const path = location.pathname;
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 glass-strong border-t border-border">
      <div className="grid grid-cols-6 gap-1 px-2 py-2">
        {items.map((it) => {
          const active = it.exact ? path === it.to : path.startsWith(it.to);
          const Icon = it.icon;
          return (
            <Link key={it.to} to={it.to} className={cn(
              "flex flex-col items-center gap-1 py-1.5 rounded-md text-[10px]",
              active ? "text-foreground" : "text-muted-foreground"
            )}>
              <Icon className="h-4 w-4" />
              <span>{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
