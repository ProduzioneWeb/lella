import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { waitlistReady } from "../../../lib/waitlist-config";

export const runtime = "nodejs";
const MAX_BYTES = 4096;
const headers = { "Cache-Control": "no-store" };
function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function POST(request: NextRequest) {
  // A configured canonical origin is required when hosted behind a reverse proxy.
  const origin = request.headers.get("origin");
  const expectedOrigin = process.env.SITE_ORIGIN || request.nextUrl.origin;
  if (origin !== expectedOrigin)
    return error("Origine della richiesta non consentita.", 403);
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) {
    return error("Formato della richiesta non valido.", 415);
  }
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    return error("Richiesta troppo grande.", 413);

  let body: Record<string, unknown>;
  try {
    // Bound streamed bodies as well as requests declaring Content-Length.
    const reader = request.body?.getReader();
    if (!reader) return error("Richiesta non valida.", 400);
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BYTES) {
        await reader.cancel();
        return error("Richiesta troppo grande.", 413);
      }
      chunks.push(value);
    }
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return error("Richiesta non valida.", 400);
    body = parsed as Record<string, unknown>;
  } catch {
    return error("Richiesta non valida.", 400);
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const task = typeof body.task === "string" ? body.task.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    return error("Inserisci un indirizzo email valido.", 400);
  if (body.audience !== "personal" && body.audience !== "business")
    return error("Seleziona il tipo di utilizzo.", 400);
  if (body.consent !== true)
    return error("È necessario il consenso per la lista d’attesa.", 400);
  if (task.length > 500) return error("Il messaggio è troppo lungo.", 400);
  if (body.website) return error("Impossibile inviare questa richiesta.", 400);
  if (!waitlistReady())
    return error(
      "Le iscrizioni non sono ancora attive. Riprova più avanti.",
      503,
    );

  // Only trust a single-IP header that the deployment proxy overwrites.
  // Never configure this header on a publicly reachable origin without that proxy.
  const ip = request.headers.get(process.env.WAITLIST_IP_HEADER!)?.trim();
  if (!ip || !isIP(ip))
    return error(
      "Impossibile verificare la richiesta. Riprova più tardi.",
      503,
    );
  const day = new Date().toISOString().slice(0, 10);
  const fingerprint = createHmac("sha256", process.env.WAITLIST_HASH_SECRET!)
    .update(`${day}:${ip}`)
    .digest("hex");

  try {
    const database = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (input, init) =>
            fetch(input, { ...init, signal: AbortSignal.timeout(8000) }),
        },
      },
    );
    const { data, error: databaseError } = await database.rpc("join_waitlist", {
      p_email: email,
      p_audience: body.audience,
      p_task: task || null,
      p_fingerprint: fingerprint,
      p_privacy_version: process.env.PRIVACY_VERSION!,
    });
    if (databaseError) {
      console.error("Waitlist database error", databaseError.code);
      return error("Iscrizione non riuscita. Riprova tra poco.", 503);
    }
    if (data === "limited")
      return NextResponse.json(
        { error: "Troppi tentativi. Riprova tra un’ora." },
        { status: 429, headers: { ...headers, "Retry-After": "3600" } },
      );
    if (data !== "ok")
      return error("Iscrizione non riuscita. Riprova tra poco.", 503);
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    return error("Il servizio non risponde. Riprova tra poco.", 503);
  }
}
