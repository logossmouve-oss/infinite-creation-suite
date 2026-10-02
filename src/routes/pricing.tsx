import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { listPackages, createPayment } from "@/lib/payments.functions";
import { Check, Coins, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
  head: () => ({
    meta: [
      { title: "Tarifs — Acheter des crédits" },
      { name: "description", content: "Achetez des crédits via Notch Pay : Orange Money, MTN MoMo, carte." },
    ],
  }),
});

function PricingPage() {
  const fetchPackages = useServerFn(listPackages);
  const pay = useServerFn(createPayment);
  const navigate = useNavigate();
  const { user, session } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["credit-packages"],
    queryFn: () => fetchPackages(),
  });

  const mutation = useMutation({
    mutationFn: async (packageId: string) => {
      if (!session?.access_token) throw new Error("Session expirée. Reconnectez-vous.");
      try {
        return await pay({
          data: { packageId, origin: window.location.origin },
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
      } catch (e) {
        if (e instanceof Response) {
          throw new Error(e.status === 401 ? "Session expirée. Reconnectez-vous." : `Erreur paiement (${e.status})`);
        }
        throw e;
      }
    },
    onSuccess: (res) => {
      if (res?.paymentUrl) {
        window.location.href = res.paymentUrl;
      } else {
        toast.error("Paiement non disponible");
      }
    },
    onError: (err: any) => toast.error(err?.message ?? "Erreur paiement"),
  });

  return (
    <AppLayout>
      <div className="px-6 md:px-10 py-10 max-w-5xl mx-auto">
        <PageHeader
          eyebrow="Tarifs"
          title="Achetez des crédits"
          description="Payez par Mobile Money (Orange, MTN) ou carte via Notch Pay. Crédits ajoutés instantanément."
        />

        {isLoading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {data?.packages.map((pkg, i) => {
              const featured = i === 1;
              return (
                <div
                  key={pkg.id}
                  className={`rounded-2xl border p-6 flex flex-col ${
                    featured ? "border-accent bg-accent/5" : "border-border bg-surface"
                  }`}
                >
                  {featured && (
                    <div className="text-xs uppercase tracking-wider text-accent font-semibold mb-2">
                      Le plus populaire
                    </div>
                  )}
                  <h3 className="font-display text-xl font-semibold">{pkg.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{pkg.description}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-bold">{Number(pkg.price).toLocaleString("fr-FR")}</span>
                    <span className="text-sm text-muted-foreground">{pkg.currency}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Coins className="h-3.5 w-3.5 text-accent" />
                    {pkg.credits.toLocaleString("fr-FR")} crédits
                  </div>

                  <ul className="mt-5 space-y-2 text-sm flex-1">
                    <Feature>Génération images, vidéos, face swap</Feature>
                    <Feature>Mobile Money — paiement instantané</Feature>
                    <Feature>Crédits sans expiration</Feature>
                  </ul>

                  <button
                    disabled={mutation.isPending}
                    onClick={() => {
                      if (!user) return navigate({ to: "/auth" });
                      mutation.mutate(pkg.id);
                    }}
                    className={`mt-6 w-full py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-50 ${
                      featured
                        ? "bg-accent text-accent-foreground hover:opacity-90"
                        : "bg-foreground text-background hover:opacity-90"
                    }`}
                  >
                    {mutation.isPending ? "Redirection..." : "Acheter"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <Check className="h-4 w-4 text-accent shrink-0 mt-0.5" />
      <span>{children}</span>
    </li>
  );
}
