import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Liste publique des packs actifs
export const listPackages = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await supabaseAdmin
    .from("credit_packages")
    .select("id, name, description, price, currency, credits, sort_order")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return { packages: data ?? [] };
});

// Historique de transactions de l'utilisateur connecté
export const getMyTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("transactions")
      .select("id, provider, amount, currency, credits_added, payment_method, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return { transactions: data ?? [] };
  });

// Crée une transaction pending + initialise un paiement CinetPay
export const createPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ packageId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;

    // 1. Récupère le pack
    const { data: pkg, error: pkgErr } = await supabaseAdmin
      .from("credit_packages")
      .select("*")
      .eq("id", data.packageId)
      .eq("active", true)
      .single();
    if (pkgErr || !pkg) throw new Error("Pack introuvable");

    // 2. Crée la transaction pending (via admin pour bypass RLS et set user_id)
    const { data: tx, error: txErr } = await supabaseAdmin
      .from("transactions")
      .insert({
        user_id: userId,
        package_id: pkg.id,
        provider: "cinetpay",
        amount: pkg.price,
        currency: pkg.currency,
        credits_added: pkg.credits,
        status: "pending",
      })
      .select()
      .single();
    if (txErr || !tx) throw new Error(txErr?.message ?? "Erreur création transaction");

    // 3. Appel CinetPay
    const apiKey = process.env.CINETPAY_API_KEY;
    const siteId = process.env.CINETPAY_SITE_ID;
    const notifyUrl = process.env.CINETPAY_NOTIFY_URL; // URL publique du webhook
    const returnUrl = process.env.CINETPAY_RETURN_URL ?? "https://example.com/checkout/success";

    if (!apiKey || !siteId || !notifyUrl) {
      // Mode dégradé : pas de clé → on retourne quand même la transaction mais sans URL
      return {
        transactionId: tx.id,
        paymentUrl: null,
        error: "CinetPay non configuré (CINETPAY_API_KEY / SITE_ID / NOTIFY_URL manquants)",
      };
    }

    const payload = {
      apikey: apiKey,
      site_id: siteId,
      transaction_id: tx.id,
      amount: Number(pkg.price),
      currency: pkg.currency,
      description: `Pack ${pkg.name} — ${pkg.credits} crédits`,
      notify_url: notifyUrl,
      return_url: returnUrl,
      channels: "MOBILE_MONEY",
      metadata: tx.id,
    };

    const resp = await fetch("https://api-checkout.cinetpay.com/v2/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json: any = await resp.json();

    if (json?.code !== "201" || !json?.data?.payment_url) {
      await supabaseAdmin
        .from("transactions")
        .update({ status: "failed", metadata: { cinetpay_init_error: json } })
        .eq("id", tx.id);
      throw new Error(json?.message ?? "Erreur initialisation CinetPay");
    }

    return {
      transactionId: tx.id,
      paymentUrl: json.data.payment_url as string,
      error: null,
    };
  });
