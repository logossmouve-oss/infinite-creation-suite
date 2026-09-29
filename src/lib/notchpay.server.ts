import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Vérifie une transaction auprès de Notch Pay (source de vérité) et crédite si payée.
export async function verifyAndCreditNotchPay(reference: string) {
  const key = process.env.NOTCHPAY_PUBLIC_KEY;
  if (!key) throw new Error("Notch Pay non configuré");

  const { data: tx } = await supabaseAdmin
    .from("transactions")
    .select("id, amount, currency, status")
    .eq("id", reference)
    .maybeSingle();
  if (!tx) return { status: "not_found" as const };
  if (tx.status === "paid") return { status: "paid" as const };

  const resp = await fetch(`https://api.notchpay.co/payments/${encodeURIComponent(reference)}`, {
    headers: { Authorization: key, Accept: "application/json" },
  });
  const json: any = await resp.json().catch(() => ({}));
  const t = json?.transaction ?? {};
  const status: string = t.status ?? "";

  if (status === "complete") {
    if (Number(t.amount) < Number(tx.amount)) {
      await supabaseAdmin.from("transactions")
        .update({ status: "failed", metadata: { reason: "amount_mismatch", notchpay: t } })
        .eq("id", reference);
      return { status: "failed" as const };
    }
    await supabaseAdmin.from("transactions").update({
      provider_transaction_id: t.reference ?? reference,
      payment_method: t.payment_method ?? t.channel ?? null,
      metadata: { notchpay: t },
    }).eq("id", reference);
    const { error } = await supabaseAdmin.rpc("add_credits_from_payment", { _transaction_id: reference });
    if (error) throw new Error(error.message);
    return { status: "paid" as const };
  }

  if (["failed", "canceled", "cancelled", "expired", "rejected"].includes(status)) {
    await supabaseAdmin.from("transactions")
      .update({ status: "failed", metadata: { notchpay: t } })
      .eq("id", reference);
    return { status: "failed" as const };
  }
  return { status: "pending" as const };
}
