import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { verifyPayment } from "@/lib/payments.functions";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/checkout/success")({
  validateSearch: (s: Record<string, unknown>) => ({
    reference: typeof s.reference === "string" ? s.reference : undefined,
  }),
  head: () => ({ meta: [{ title: "Paiement — Lumen" }, { name: "description", content: "Confirmation de paiement." }] }),
  component: SuccessPage,
});

function SuccessPage() {
  const { reference } = Route.useSearch();
  const verify = useServerFn(verifyPayment);
  const { user, session, refreshCredits } = useAuth();
  const [status, setStatus] = useState<string>("checking");

  useEffect(() => {
    if (!reference || !user || !session?.access_token) return;
    let tries = 0;
    let stop = false;
    const run = async () => {
      try {
        const r = await verify({
          data: { reference },
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (stop) return;
        setStatus(r.status);
        if (r.status === "paid") refreshCredits();
        else if (r.status === "pending" && tries++ < 10) setTimeout(run, 3000);
      } catch { setStatus("pending"); }
    };
    run();
    return () => { stop = true; };
  }, [reference, user]);

  const paid = status === "paid";
  const failed = status === "failed" || status === "not_found";
  return (
    <AppLayout>
      <div className="px-6 py-20 max-w-md mx-auto text-center">
        {paid ? <CheckCircle2 className="h-14 w-14 text-accent mx-auto" />
          : failed ? <XCircle className="h-14 w-14 text-destructive mx-auto" />
          : <Loader2 className="h-14 w-14 animate-spin mx-auto" />}
        <h1 className="mt-4 font-display text-3xl font-bold">
          {paid ? "Paiement confirmé" : failed ? "Paiement non abouti" : "Vérification du paiement…"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {paid ? "Tes crédits ont été ajoutés." : failed ? "Aucun crédit n'a été débité." : "Quelques secondes…"}
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <Link to="/billing" className="px-4 py-2 rounded-lg border border-border text-sm">Voir mes paiements</Link>
          <Link to="/image" className="px-4 py-2 rounded-lg bg-foreground text-background text-sm font-medium">Commencer à créer</Link>
        </div>
      </div>
    </AppLayout>
  );
}
