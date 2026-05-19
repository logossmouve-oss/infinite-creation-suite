import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { getMyTransactions } from "@/lib/payments.functions";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/billing")({
  component: BillingPage,
});

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  pending: { label: "En attente", cls: "bg-yellow-500/10 text-yellow-500" },
  paid: { label: "Payé", cls: "bg-accent/10 text-accent" },
  failed: { label: "Échec", cls: "bg-red-500/10 text-red-500" },
};

function BillingPage() {
  const fetchTx = useServerFn(getMyTransactions);
  const { data, isLoading } = useQuery({ queryKey: ["my-transactions"], queryFn: () => fetchTx() });

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-4xl mx-auto">
        <PageHeader eyebrow="Compte" title="Mes paiements" description="Historique de tes achats de crédits." />

        {isLoading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : !data?.transactions.length ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-muted-foreground mb-4">Aucun paiement pour le moment.</p>
            <Link to="/pricing" className="inline-block px-4 py-2 rounded-lg bg-foreground text-background text-sm font-medium">
              Acheter des crédits
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-surface overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-background/50 text-muted-foreground">
                <tr className="text-left">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Montant</th>
                  <th className="px-4 py-3 font-medium">Crédits</th>
                  <th className="px-4 py-3 font-medium">Méthode</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((t) => {
                  const s = STATUS_LABEL[t.status] ?? { label: t.status, cls: "bg-muted text-muted-foreground" };
                  return (
                    <tr key={t.id} className="border-t border-border">
                      <td className="px-4 py-3">{new Date(t.created_at).toLocaleString("fr-FR")}</td>
                      <td className="px-4 py-3">{Number(t.amount).toLocaleString("fr-FR")} {t.currency}</td>
                      <td className="px-4 py-3">+{t.credits_added}</td>
                      <td className="px-4 py-3">{t.payment_method ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>{s.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
