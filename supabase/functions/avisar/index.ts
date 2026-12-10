// Función de Supabase "avisar": manda una notificación push a quienes ven tu progreso (tu grupo, o la Arena
// abierta si no tenés grupo) cuando empezás un entrenamiento de gimnasio.
//
// Acciones (POST, con la sesión de quien llama):
//   { accion: "clave" }                      -> { key }   clave pública para suscribir el dispositivo
//   { accion: "empezo", nombre: "Pecho" }    -> { sent }  avisa a los demás
//   { accion: "probar" }                     -> { sent }  se manda un aviso de prueba a tus propios dispositivos
//
// Las claves VAPID las crea esta misma función la primera vez y quedan en la tabla push_keys, que
// ningún cliente puede leer. No hace falta configurar ningún secreto.
// Instalación: ver docs/AVISOS.md.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const COOLDOWN_MS = 20 * 60 * 1000; // como mucho un aviso cada 20 minutos por persona
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[<>\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "método" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // 1) Solo personas con sesión.
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: { user } } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  if (!user) return json({ error: "sesión" }, 401);

  let body: { accion?: unknown; nombre?: unknown };
  try { body = await req.json(); } catch { return json({ error: "formato" }, 400); }

  // 2) Claves VAPID: se crean una sola vez.
  let { data: keys } = await admin.from("push_keys").select("pub,priv").eq("id", 1).maybeSingle();
  if (!keys) {
    const k = webpush.generateVAPIDKeys();
    await admin.from("push_keys").upsert({ id: 1, pub: k.publicKey, priv: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
    ({ data: keys } = await admin.from("push_keys").select("pub,priv").eq("id", 1).maybeSingle());
  }
  if (!keys) return json({ error: "claves" }, 500);
  if (body.accion === "clave") return json({ key: keys.pub });

  const vapid = { subject: url.startsWith("https://") ? url : "https://example.com", publicKey: keys.pub, privateKey: keys.priv };
  const send = async (subs: { user_id: string; endpoint: string; p256dh: string; auth: string }[], payload: unknown) => {
    const seen = new Set<string>(); let sent = 0;
    await Promise.all(subs.filter((s) => !seen.has(s.endpoint) && seen.add(s.endpoint)).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { vapidDetails: vapid, TTL: 900, urgency: "high" });
        sent++;
      } catch (e) {
        const st = (e as { statusCode?: number }).statusCode;
        if (st === 404 || st === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint); // dispositivo dado de baja
        else console.warn("push:", st, (e as Error).message);
      }
    }));
    return sent;
  };

  // 3) Aviso de prueba a mis propios dispositivos.
  if (body.accion === "probar") {
    const { data: mine } = await admin.from("push_subs").select("user_id,endpoint,p256dh,auth").eq("user_id", user.id);
    const sent = await send(mine ?? [], { t: "Los avisos funcionan", b: "Así te va a llegar cuando alguien empiece a entrenar.", k: "prueba" });
    return json({ sent });
  }
  if (body.accion !== "empezo") return json({ error: "acción" }, 400);

  // 4) Quién avisa: solo si comparte su progreso.
  const { data: me } = await admin.from("profiles").select("name,share,grupo").eq("user_id", user.id).maybeSingle();
  if (!me || me.share === false) return json({ sent: 0, motivo: "privado" });

  // 5) Límite: un aviso cada 20 minutos por persona.
  const { data: last } = await admin.from("push_throttle").select("at").eq("user_id", user.id).maybeSingle();
  if (last && Date.now() - new Date(last.at).getTime() < COOLDOWN_MS) return json({ sent: 0, motivo: "reciente" });
  await admin.from("push_throttle").upsert({ user_id: user.id, at: new Date().toISOString() });

  // 6) A quién: los que ven su progreso (mismo grupo, o sin grupo) y también lo comparten.
  let q = admin.from("profiles").select("user_id").eq("share", true).neq("user_id", user.id);
  q = me.grupo ? q.eq("grupo", me.grupo) : q.is("grupo", null);
  const { data: people } = await q;
  const ids = (people ?? []).map((p: { user_id: string }) => p.user_id);
  if (!ids.length) return json({ sent: 0 });
  const { data: subs } = await admin.from("push_subs").select("user_id,endpoint,p256dh,auth").in("user_id", ids);

  const who = clean(me.name, 24) || "Un gladiador", name = clean(body.nombre, 40);
  const sent = await send(subs ?? [], { t: `${who} empezó a entrenar`, b: `${name ? name + " · " : ""}Entrá a la Arena para seguirlo en vivo.`, k: "en-vivo-" + user.id.slice(0, 8) });
  return json({ sent });
});
