import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const uploadSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      filename: z.string().min(1).max(200),
      contentType: z.string().min(3).max(100),
      dataBase64: z.string().min(10),
    })
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const buffer = Uint8Array.from(atob(data.dataBase64), (c) => c.charCodeAt(0));
    const safeName = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${userId}/${Date.now()}-${safeName}`;
    const { error } = await supabaseAdmin.storage
      .from("sources")
      .upload(path, buffer, { contentType: data.contentType, upsert: false });
    if (error) throw new Error(`Upload échoué: ${error.message}`);
    const { data: pub } = supabaseAdmin.storage.from("sources").getPublicUrl(path);
    return { url: pub.publicUrl };
  });
