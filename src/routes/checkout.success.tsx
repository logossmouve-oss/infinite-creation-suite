import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/checkout/success")({
  component: SuccessPage,
});

function SuccessPage() {
  return (
    <AppLayout>
      <div className="px-6 py-20 max-w-md mx-auto text-center">
        <CheckCircle2 className="h-14 w-14 text-accent mx-auto" />
        <h1 className="mt-4 font-display text-3xl font-bold">Paiement reçu</h1>
        <p className="mt-2 text-muted-foreground">
          Tes crédits seront ajoutés dès confirmation de l'opérateur (quelques secondes).
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <Link to="/billing" className="px-4 py-2 rounded-lg border border-border text-sm">
            Voir mes paiements
          </Link>
          <Link to="/image" className="px-4 py-2 rounded-lg bg-foreground text-background text-sm font-medium">
            Commencer à créer
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
