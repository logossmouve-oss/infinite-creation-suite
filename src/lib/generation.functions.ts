import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// ============================================================
// Helpers
// ============================================================

const COSTS = {
  image_standard: 1,
  image_pro: 4,
  video: 10,
  swap: 3,
} as const;

async function ensureCredits(userId: string, cost: number) {
  const { data, error } = await supabaseAdmin
    .from("credits")
    .select("balance")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Impossible de lire vos crédits");
  if (!data || data.balance < cost) {
    throw new Error(`Crédits insuffisants (${cost} requis, ${data?.balance ?? 0} disponibles)`);
  }
  return data.balance;
}

async function debitCredits(userId: string, cost: number, currentBalance: number) {
  const { error } = await supabaseAdmin
    .from("credits")
    .update({ balance: currentBalance - cost, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  if (error) console.error("Debit error", error);
}

async function uploadToBucket(
  bucket: "generations" | "sources",
  userId: string,
  filename: string,
  buffer: ArrayBuffer,
  contentType: string
): Promise<string> {
  const path = `${userId}/${Date.now()}-${filename}`;
  const { error } = await supabaseAdmin.storage
    .from(bucket)
    .upload(path, buffer, { contentType, upsert: false });
  if (error) throw new Error(`Upload échoué: ${error.message}`);
  const { data } = supabaseAdmin.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

async function downloadAsBuffer(url: string): Promise<{ buffer: ArrayBuffer; contentType: string }> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Download échoué: ${r.status}`);
  const contentType = r.headers.get("content-type") ?? "application/octet-stream";
  return { buffer: await r.arrayBuffer(), contentType };
}

async function recordGeneration(opts: {
  userId: string;
  type: "image" | "video" | "swap";
  engine: string;
  prompt?: string | null;
  format?: string | null;
  resultUrl: string;
  metadata?: Record<string, unknown>;
}) {
  const row = {
    user_id: opts.userId,
    type: opts.type,
    engine: opts.engine,
    prompt: opts.prompt ?? null,
    format: opts.format ?? null,
    status: "completed",
    result_url: opts.resultUrl,
    thumbnail_url: opts.resultUrl,
    metadata: (opts.metadata ?? {}) as never,
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabaseAdmin.from("generations") as any).insert(row);
  if (error) console.error("DB insert error", error);
}

// ============================================================
// Replicate helper (polling-based, works on Worker)
// ============================================================

async function runReplicate(
  modelVersion: string,
  input: Record<string, unknown>
): Promise<unknown> {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) throw new Error("REPLICATE_API_TOKEN manquant");

  // Using the "predictions" endpoint with model name (no version) requires the
  // owner/model format. For pinned versions use { version: "..." } in body.
  const isVersionHash = /^[a-f0-9]{40,}$/i.test(modelVersion);
  const endpoint = isVersionHash
    ? "https://api.replicate.com/v1/predictions"
    : `https://api.replicate.com/v1/models/${modelVersion}/predictions`;

  const body = isVersionHash ? { version: modelVersion, input } : { input };

  const start = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "wait=60",
    },
    body: JSON.stringify(body),
  });

  if (!start.ok) {
    const txt = await start.text();
    throw new Error(`Replicate erreur ${start.status}: ${txt.slice(0, 300)}`);
  }

  let prediction = (await start.json()) as {
    id: string;
    status: string;
    output: unknown;
    error: string | null;
    urls: { get: string };
  };

  // Poll until completion
  const deadline = Date.now() + 8 * 60 * 1000; // 8 min
  while (
    prediction.status !== "succeeded" &&
    prediction.status !== "failed" &&
    prediction.status !== "canceled"
  ) {
    if (Date.now() > deadline) throw new Error("Timeout génération (8 min)");
    await new Promise((r) => setTimeout(r, 2500));
    const poll = await fetch(prediction.urls.get, {
      headers: { Authorization: `Bearer ${token}` },
    });
    prediction = (await poll.json()) as typeof prediction;
  }

  if (prediction.status !== "succeeded") {
    throw new Error(`Génération échouée: ${prediction.error ?? prediction.status}`);
  }
  return prediction.output;
}

// ============================================================
// IMAGE GENERATION
// ============================================================

export const generateImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      prompt: z.string().min(3).max(2000),
      format: z.enum(["1:1", "16:9", "9:16", "4:3"]).default("1:1"),
      style: z.string().max(100).optional(),
      engine: z.enum(["standard", "pro"]).default("standard"),
    })
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const cost = data.engine === "pro" ? COSTS.image_pro : COSTS.image_standard;
    const balance = await ensureCredits(userId, cost);

    const fullPrompt = data.style ? `${data.prompt}, ${data.style} style` : data.prompt;

    let imageBuffer: ArrayBuffer;
    let contentType = "image/png";

    if (data.engine === "pro") {
      // Replicate wan-2.7-image-pro
      const aspectMap: Record<string, string> = {
        "1:1": "1:1",
        "16:9": "16:9",
        "9:16": "9:16",
        "4:3": "4:3",
      };
      const output = await runReplicate("wan-video/wan-2.7-image-pro", {
        prompt: fullPrompt,
        aspect_ratio: aspectMap[data.format],
      });
      const url = Array.isArray(output) ? (output[0] as string) : (output as string);
      if (!url || typeof url !== "string") throw new Error("Réponse Replicate invalide");
      const dl = await downloadAsBuffer(url);
      imageBuffer = dl.buffer;
      contentType = dl.contentType;
    } else {
      // Lovable AI Gemini
      const apiKey = process.env.LOVABLE_API_KEY;
      if (!apiKey) throw new Error("LOVABLE_API_KEY manquant");
      const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [{ role: "user", content: `${fullPrompt} (aspect ratio ${data.format})` }],
          modalities: ["image", "text"],
        }),
      });
      if (!r.ok) {
        if (r.status === 429) throw new Error("Trop de requêtes, réessayez dans quelques secondes");
        if (r.status === 402) throw new Error("Crédits IA Lovable épuisés");
        throw new Error(`Lovable AI erreur ${r.status}`);
      }
      const json = (await r.json()) as {
        choices: { message: { images?: { image_url: { url: string } }[] } }[];
      };
      const dataUrl = json.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      if (!dataUrl) throw new Error("Aucune image renvoyée par Lovable AI");
      const base64 = dataUrl.split(",")[1];
      imageBuffer = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
    }

    const ext = contentType.includes("jpeg") ? "jpg" : "png";
    const publicUrl = await uploadToBucket("generations", userId, `image.${ext}`, imageBuffer, contentType);
    await debitCredits(userId, cost, balance);
    await recordGeneration({
      userId,
      type: "image",
      engine: data.engine,
      prompt: data.prompt,
      format: data.format,
      resultUrl: publicUrl,
      metadata: { style: data.style ?? null },
    });

    return { url: publicUrl, cost, remaining: balance - cost };
  });

// ============================================================
// VIDEO GENERATION (Kling v3 via Replicate)
// ============================================================

export const generateVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      prompt: z.string().min(3).max(2000),
      duration: z.number().int().min(5).max(10).default(5),
      imageUrl: z.string().url().optional(),
      model: z.enum(["kling-v3", "minimax-video-01"]).default("kling-v3"),
    })
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const cost = COSTS.video * (data.duration === 10 ? 2 : 1);
    const balance = await ensureCredits(userId, cost);

    let modelSlug: string;
    const input: Record<string, unknown> = { prompt: data.prompt };

    if (data.model === "minimax-video-01") {
      // Minimax video-01: ~6s fixe, supporte first_frame_image
      modelSlug = "minimax/video-01";
      input.prompt_optimizer = true;
      if (data.imageUrl) input.first_frame_image = data.imageUrl;
    } else {
      modelSlug = "kwaivgi/kling-v3-video";
      input.duration = data.duration;
      if (data.imageUrl) input.start_image = data.imageUrl;
    }

    const output = await runReplicate(modelSlug, input);
    const videoUrl = Array.isArray(output) ? (output[0] as string) : (output as string);
    if (!videoUrl || typeof videoUrl !== "string") throw new Error("Réponse vidéo invalide");

    const dl = await downloadAsBuffer(videoUrl);
    const publicUrl = await uploadToBucket("generations", userId, "video.mp4", dl.buffer, dl.contentType);
    await debitCredits(userId, cost, balance);
    await recordGeneration({
      userId,
      type: "video",
      engine: data.model,
      prompt: data.prompt,
      format: `${data.duration}s`,
      resultUrl: publicUrl,
      metadata: { sourceImage: data.imageUrl ?? null },
    });

    return { url: publicUrl, cost, remaining: balance - cost };
  });

// ============================================================
// FACE SWAP (Replicate)
// ============================================================

export const generateSwap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      sourceUrl: z.string().url(),
      targetUrl: z.string().url(),
    })
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const cost = COSTS.swap;
    const balance = await ensureCredits(userId, cost);

    // Face-swap model actif sur Replicate (easel/advanced-face-swap)
    const output = await runReplicate("easel/advanced-face-swap", {
      target_image: data.targetUrl,
      swap_image: data.sourceUrl,
      hair_source: "target",
      user_gender: "default",
      user_b_gender: "default",
    });
    const url = Array.isArray(output) ? (output[0] as string) : (output as string);
    if (!url || typeof url !== "string") throw new Error("Réponse swap invalide");

    const dl = await downloadAsBuffer(url);
    const publicUrl = await uploadToBucket("generations", userId, "swap.png", dl.buffer, dl.contentType);
    await debitCredits(userId, cost, balance);
    await recordGeneration({
      userId,
      type: "swap",
      engine: "replicate-faceswap",
      prompt: null,
      format: null,
      resultUrl: publicUrl,
      metadata: { source: data.sourceUrl, target: data.targetUrl },
    });

    return { url: publicUrl, cost, remaining: balance - cost };
  });
