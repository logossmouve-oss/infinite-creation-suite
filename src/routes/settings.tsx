import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { Coins, Key, User, Bell, Shield } from "lucide-react";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user, credits } = useAuth();

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-3xl mx-auto">
        <PageHeader eyebrow="Compte" title="Paramètres" description="Gérez votre compte, vos crédits et vos préférences." />

        <div className="space-y-4">
          <Card icon={User} title="Profil">
            <Row label="Email" value={user?.email ?? "—"} />
            <Row label="ID utilisateur" value={user?.id?.slice(0, 12) + "…"} mono />
          </Card>

          <Card icon={Coins} title="Crédits">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-display text-3xl font-semibold">{credits}</div>
                <div className="text-xs text-muted-foreground mt-0.5">crédits restants ce mois-ci</div>
              </div>
              <Link to="/pricing" className="px-4 py-2 rounded-lg bg-foreground text-background text-sm font-medium hover:opacity-90 transition">
                Acheter des crédits
              </Link>
            </div>
          </Card>

          <Card icon={Key} title="Clés API (à venir)">
            <p className="text-sm text-muted-foreground">
              Connectez vos propres clés Replicate, Akool ou OpenAI pour utiliser vos quotas dédiés.
            </p>
          </Card>

          <Card icon={Bell} title="Notifications">
            <Row label="Email à la fin d'un rendu" value="Activé" />
          </Card>

          <Card icon={Shield} title="Sécurité">
            <p className="text-sm text-muted-foreground">Modifier le mot de passe (à venir).</p>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}

function Card({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="h-7 w-7 rounded-lg bg-background border border-border flex items-center justify-center">
          <Icon className="h-3.5 w-3.5 text-accent" />
        </div>
        <h2 className="font-display font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}
