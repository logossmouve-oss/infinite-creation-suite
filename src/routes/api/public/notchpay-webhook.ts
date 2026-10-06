import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/notchpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.text();
        let event: any = {};
        try { event = JSON.parse(body); } catch { return new Response("bad json", { status: 400 }); }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.from("payment_webhook_logs").insert({
          provider: "notchpay", payload: event, signature: request.headers.get("x-notch-signature"),
        });
        const reference: string | undefined =
          event?.data?.reference ?? event?.data?.merchant_reference ?? event?.reference;
        if (!reference || !/^[0-9a-z._-]{8,80}$/i.test(reference)) return new Response("ignored");
        // Le payload n'est pas cru : on revérifie auprès de Notch Pay
        const { verifyAndCreditNotchPay } = await import("@/lib/notchpay.server");
        await verifyAndCreditNotchPay(reference);
        return new Response("ok");
      },
    },
  },
});
