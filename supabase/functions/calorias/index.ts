// Función de Supabase "calorias": recibe la foto de un plato y devuelve los alimentos con
// gramos, calorías y macros estimados por Claude (visión). La clave ANTHROPIC_API_KEY vive
// como secreto de Supabase: nunca llega al teléfono.
//
// Instalación: ver docs/COMIDA.md.
import Anthropic from "npm:@anthropic-ai/sdk@1.15.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const MAX_B64 = 2_000_000;     // ~1,5 MB de imagen
const PER_DAY = 40;            // fotos por usuario por día
const MIME = ["image/jpeg", "image/png", "image/webp"];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SYSTEM = `Sos un nutricionista que estima calorías a partir de fotos de comida.
Identificá cada alimento visible del plato (o de la bebida) y estimá su porción en gramos usando referencias visuales: tamaño del plato (unos 26 cm), cubiertos, manos, envases.
Para las calorías y macros usá valores de referencia estándar (por ejemplo USDA FoodData Central) del alimento tal como está preparado.
Si se ve frito, salteado o con aderezo, sumá el aceite o el aderezo como un ítem aparte ("Aceite (estimado)") con una cantidad prudente.
No inventes alimentos que no se ven. Si la foto no muestra comida ni bebida, devolvé is_food = false y items vacío.
Escribí los nombres en español rioplatense, cortos (por ejemplo "Milanesa de carne", "Puré de papa").
confidence: "alta" si el alimento y la porción se ven claros, "media" si la porción es dudosa, "baja" si el alimento es dudoso.
notes: una frase corta en español con lo que no se pudo ver bien (o vacío).`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["is_food", "items", "notes"],
  properties: {
    is_food: { type: "boolean" },
    notes: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "grams", "kcal", "protein_g", "carbs_g", "fat_g", "confidence"],
        properties: {
          name: { type: "string" },
          grams: { type: "number" },
          kcal: { type: "number" },
          protein_g: { type: "number" },
          carbs_g: { type: "number" },
          fat_g: { type: "number" },
          confidence: { type: "string", enum: ["alta", "media", "baja"] },
        },
      },
    },
  },
};

const num = (v: unknown, max: number) => {
  const n = typeof v === "number" && Number.isFinite(v) ? v : 0;
  return Math.min(max, Math.max(0, Math.round(n * 10) / 10));
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "método" }, 405);

  // 1) Solo usuarios con sesión.
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  if (!user) return json({ error: "sesión" }, 401);

  // 2) Validar la imagen.
  let body: { image?: unknown; mime?: unknown };
  try { body = await req.json(); } catch { return json({ error: "formato" }, 400); }
  const image = typeof body.image === "string" ? body.image : "";
  const mime = typeof body.mime === "string" && MIME.includes(body.mime) ? body.mime : "";
  if (!image || !mime || !/^[A-Za-z0-9+/=]+$/.test(image)) return json({ error: "imagen" }, 400);
  if (image.length > MAX_B64) return json({ error: "tamaño" }, 413);

  // 3) Límite diario por usuario (tabla food_scans, solo accesible con la clave de servicio).
  const day = new Date().toISOString().slice(0, 10);
  const { data: row, error: e1 } = await admin.from("food_scans").select("n").eq("user_id", user.id).eq("day", day).maybeSingle();
  const used = row?.n ?? 0;
  if (used >= PER_DAY) return json({ error: "límite" }, 429);
  const { error: e2 } = await admin.from("food_scans").upsert({ user_id: user.id, day, n: used + 1 });
  // Si falta la tabla (no se volvió a correr schema.sql) la foto se analiza igual, pero sin límite: queda avisado en los registros.
  if (e1 || e2) console.warn("food_scans: no se pudo contar la foto; ¿falta correr schema.sql?", (e1 ?? e2)?.message);

  // 4) Pedirle a Claude la estimación, con salida estructurada.
  const client = new Anthropic(); // lee ANTHROPIC_API_KEY
  try {
    const res = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mime as "image/jpeg", data: image } },
          { type: "text", text: "Estimá los alimentos de esta foto." },
        ],
      }],
    } as never);
    // deno-lint-ignore no-explicit-any
    const r = res as any;
    if (r.stop_reason === "refusal") return json({ is_food: false, items: [], notes: "No se pudo analizar esta foto." });
    const text = (r.content ?? []).find((b: { type: string }) => b.type === "text")?.text ?? "{}";
    const out = JSON.parse(text);
    const items = (Array.isArray(out.items) ? out.items : []).slice(0, 12).map((it: Record<string, unknown>) => ({
      name: String(it.name ?? "Alimento").slice(0, 60),
      grams: num(it.grams, 3000), kcal: num(it.kcal, 5000),
      protein_g: num(it.protein_g, 500), carbs_g: num(it.carbs_g, 1000), fat_g: num(it.fat_g, 500),
      confidence: ["alta", "media", "baja"].includes(it.confidence as string) ? it.confidence : "media",
    }));
    return json({ is_food: !!out.is_food && items.length > 0, items, notes: String(out.notes ?? "").slice(0, 300) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "ocupado" }, 503);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "clave" }, 500);
    if (e instanceof Anthropic.APIError) return json({ error: "ia", status: e.status }, 502);
    return json({ error: "interno" }, 500);
  }
});
