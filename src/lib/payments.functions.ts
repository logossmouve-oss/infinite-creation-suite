import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listPackages = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("credit_packages")
    .select("id, name, description, price, currency, credits, sort_order")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return { packages: data ?? [] };
});

export const getMyTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("transactions")
      .select("id, provider, amount, currency, credits_added, payment_method, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return { transactions: data ?? [] };
  });

// Crée une transaction pending + initialise un paiement Notch Pay
export const createPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ packageId: z.string().uuid(), origin: z.string().url() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { userId, claims } = context as any;
    const key = process.env.NOTCHPAY_PUBLIC_KEY;
    if (!key) throw new Error("Notch Pay non configuré");

    const { data: pkg } = await supabaseAdmin
      .from("credit_packages").select("*")
      .eq("id", data.packageId).eq("active", true).single();
    if (!pkg) throw new Error("Pack introuvable");

    const { data: tx, error: txErr } = await supabaseAdmin
      .from("transactions")
      .insert({
        user_id: userId, package_id: pkg.id, provider: "notchpay",
        amount: pkg.price, currency: pkg.currency, credits_added: pkg.credits, status: "pending",
      })
      .select().single();
    if (txErr || !tx) throw new Error(txErr?.message ?? "Erreur création transaction");

    const resp = await fetch("https://api.notchpay.co/payments", {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        amount: Number(pkg.price),
        currency: pkg.currency,
        customer: { email: claims?.email ?? undefined },
        description: `Pack ${pkg.name} — ${pkg.credits} crédits`,
        callback: `${data.origin}/checkout/success`,
        reference: tx.id,
      }),
    });
    const json: any = await resp.json().catch(() => ({}));
    if (!resp.ok || !json?.authorization_url) {
      await supabaseAdmin.from("transactions")
        .update({ status: "failed", metadata: { notchpay_init_error: json } }).eq("id", tx.id);
      throw new Error(json?.message ?? "Erreur initialisation Notch Pay");
    }
    const notchRef: string | undefined = json?.transaction?.reference;
    if (notchRef) {
      await supabaseAdmin.from("transactions")
        .update({ provider_transaction_id: notchRef }).eq("id", tx.id);
    }
    return { transactionId: tx.id, paymentUrl: json.authorization_url as string };
  });

// Vérifie le paiement au retour de Notch Pay
export const verifyPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ reference: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: own } = await context.supabase
      .from("transactions").select("id").eq("id", data.reference).maybeSingle();
    if (!own) return { status: "not_found" as const };
    const { verifyAndCreditNotchPay } = await import("./notchpay.server");
    return verifyAndCreditNotchPay(data.reference);
  });
