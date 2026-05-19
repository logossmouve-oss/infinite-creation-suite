import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/public/cinetpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const bodyText = await request.text();
        let payload: any = {};
        try {
          // CinetPay envoie en form-urlencoded
          const params = new URLSearchParams(bodyText);
          payload = Object.fromEntries(params.entries());
          if (!payload.cpm_trans_id && bodyText.startsWith("{")) {
            payload = JSON.parse(bodyText);
          }
        } catch {
          payload = { raw: bodyText };
        }

        // Log brut (admin-only via RLS)
        const { data: log } = await supabaseAdmin
          .from("payment_webhook_logs")
          .insert({ provider: "cinetpay", payload, signature: request.headers.get("x-token") })
          .select("id")
          .single();

        const transactionId: string | undefined = payload.cpm_trans_id || payload.transaction_id;
        if (!transactionId) {
          return new Response("missing transaction_id", { status: 400 });
        }

        // Vérification côté CinetPay (source de vérité, pas le payload du webhook)
        const apiKey = process.env.CINETPAY_API_KEY;
        const siteId = process.env.CINETPAY_SITE_ID;
        if (!apiKey || !siteId) {
          await markLogError(log?.id, "CinetPay credentials missing");
          return new Response("server misconfigured", { status: 500 });
        }

        const verifyResp = await fetch("https://api-checkout.cinetpay.com/v2/payment/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apikey: apiKey, site_id: siteId, transaction_id: transactionId }),
        });
        const verify: any = await verifyResp.json();

        // CinetPay : code "00" = accepté
        if (verify?.code !== "00" || verify?.data?.status !== "ACCEPTED") {
          await supabaseAdmin
            .from("transactions")
            .update({
              status: "failed",
              metadata: { cinetpay_verify: verify },
              provider_transaction_id: verify?.data?.payment_token ?? transactionId,
            })
            .eq("id", transactionId);
          await markLogProcessed(log?.id);
          return new Response("not accepted", { status: 200 });
        }

        // Vérif montant
        const { data: tx } = await supabaseAdmin
          .from("transactions")
          .select("id, amount, currency, status")
          .eq("id", transactionId)
          .single();

        if (!tx) {
          await markLogError(log?.id, "transaction not found");
          return new Response("not found", { status: 404 });
        }

        const expectedAmount = Number(tx.amount);
        const paidAmount = Number(verify.data.amount);
        if (paidAmount < expectedAmount) {
          await supabaseAdmin
            .from("transactions")
            .update({ status: "failed", metadata: { reason: "amount_mismatch", verify } })
            .eq("id", transactionId);
          await markLogError(log?.id, "amount mismatch");
          return new Response("amount mismatch", { status: 400 });
        }

        // Idempotence : si déjà paid, on ne re-crédit pas
        if (tx.status === "paid") {
          await markLogProcessed(log?.id);
          return new Response("already processed", { status: 200 });
        }

        // Met à jour provider_transaction_id + méthode de paiement
        await supabaseAdmin
          .from("transactions")
          .update({
            provider_transaction_id: verify.data.payment_token ?? transactionId,
            payment_method: verify.data.payment_method ?? null,
            metadata: { cinetpay_verify: verify },
          })
          .eq("id", transactionId);

        // Ajoute les crédits via la fonction SECURITY DEFINER
        const { error: rpcErr } = await supabaseAdmin.rpc("add_credits_from_payment", {
          _transaction_id: transactionId,
        });
        if (rpcErr) {
          await markLogError(log?.id, rpcErr.message);
          return new Response("rpc error", { status: 500 });
        }

        await markLogProcessed(log?.id);
        return new Response("ok", { status: 200 });
      },
    },
  },
});

async function markLogProcessed(id?: string) {
  if (!id) return;
  await supabaseAdmin.from("payment_webhook_logs").update({ processed: true }).eq("id", id);
}
async function markLogError(id: string | undefined, error: string) {
  if (!id) return;
  await supabaseAdmin.from("payment_webhook_logs").update({ processed: false, error }).eq("id", id);
}
