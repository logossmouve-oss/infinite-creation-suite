import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Vérifie une transaction auprès de Notch Pay (source de vérité) et crédite si payée.
// `reference` = id de notre transaction (merchant_reference) OU référence Notch Pay (trx.…).
export async function verifyAndCreditNotchPay(reference: string) {
  const key = process.env.NOTCHPAY_PUBLIC_KEY;
  if (!key) throw new Error("Notch Pay non configuré");

  const isUuid = /^[0-9a-f-]{36}$/i.test(reference);
  const { data: tx } = await supabaseAdmin
    .from("transactions")
    .select("id, amount, currency, status, provider_transaction_id")
    .eq(isUuid ? "id" : "provider_transaction_id", reference)
    .maybeSingle();
  if (!tx) return { status: "not_found" as const };
  if (tx.status === "paid") return { status: "paid" as const };

  // Notch Pay ne retrouve le paiement que par sa propre référence (trx.…)
  const notchRef = tx.provider_transaction_id ?? (isUuid ? null : reference);
  if (!notchRef) return { status: "pending" as const };

  const resp = await fetch(`https://api.notchpay.co/payments/${encodeURIComponent(notchRef)}`, {
    headers: { Authorization: key, Accept: "application/json" },
  });
  const json: any = await resp.json().catch(() => ({}));
  const t = json?.transaction ?? {};
  const status: string = String(t.status ?? "").toLowerCase();
  if (t.merchant_reference && t.merchant_reference !== tx.id) return { status: "not_found" as const };

  if (status === "complete") {
    if (Number(t.amount) < Number(tx.amount)) {
      await supabaseAdmin.from("transactions")
        .update({ status: "failed", metadata: { reason: "amount_mismatch", notchpay: t } })
        .eq("id", tx.id);
      return { status: "failed" as const };
    }
    await supabaseAdmin.from("transactions").update({
      payment_method: t.payment_method ?? t.channel ?? null,
      metadata: { notchpay: t },
    }).eq("id", tx.id);
    const { error } = await supabaseAdmin.rpc("add_credits_from_payment", { _transaction_id: tx.id });
    if (error) throw new Error(error.message);
    return { status: "paid" as const };
  }

  if (["failed", "canceled", "cancelled", "expired", "rejected"].includes(status)) {
    await supabaseAdmin.from("transactions")
      .update({ status: "failed", metadata: { notchpay: t } })
      .eq("id", tx.id);
    return { status: "failed" as const };
  }
  return { status: "pending" as const };
}
