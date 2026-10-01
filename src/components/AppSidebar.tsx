import { Link, useRouterState } from "@tanstack/react-router";
import { ImageIcon, Video, UserSquare2, LayoutGrid, Settings, Sparkles, LogOut, Coins, CreditCard } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: typeof Sparkles; exact?: boolean };
const navItems: NavItem[] = [
  { to: "/", label: "Studio", icon: Sparkles, exact: true },
  { to: "/image", label: "Image", icon: ImageIcon },
  { to: "/video", label: "Vidéo", icon: Video },
  { to: "/swap", label: "Face Swap", icon: UserSquare2 },
  { to: "/gallery", label: "Galerie", icon: LayoutGrid },
  { to: "/pricing", label: "Tarifs", icon: CreditCard },
];

export function AppSidebar() {
  const { user, credits, signOut } = useAuth();
  const { location } = useRouterState();
  const path = location.pathname;

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col glass-strong border-r border-border h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="relative h-8 w-8 rounded-lg bg-foreground flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-background" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-display text-base font-semibold tracking-tight">Lumen</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground -mt-0.5">AI Studio</div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const active = item.exact ? path === item.to : path.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all",
                active
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />}
            </Link>
          );
        })}
      </nav>

      {/* Credits */}
      <div className="px-3 pb-3">
        <div className="rounded-xl border border-border bg-surface p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Crédits</span>
            <Coins className="h-3.5 w-3.5 text-accent" />
          </div>
          <div className="font-display text-2xl font-semibold">{credits}</div>
          <Link
            to="/pricing"
            className="mt-2 block w-full text-center text-xs py-1.5 rounded-md bg-foreground text-background font-medium hover:opacity-90 transition"
          >
            Recharger
          </Link>
        </div>
      </div>

      {/* User */}
      <div className="px-3 pb-4 border-t border-border pt-3">
        <Link
          to="/settings"
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all",
            path.startsWith("/settings")
              ? "bg-secondary text-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
          )}
        >
          <Settings className="h-4 w-4" />
          <span>Paramètres</span>
        </Link>
        {user && (
          <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg">
            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-accent to-destructive flex items-center justify-center text-[11px] font-semibold text-background">
              {user.email?.[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs truncate">{user.email}</div>
            </div>
            <button onClick={signOut} className="text-muted-foreground hover:text-foreground">
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
