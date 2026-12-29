import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { recordIntake } from "@/lib/notify";
import { normalizeBrand } from "@/lib/ask";
import { isSupabaseConfigured, signObjectUrl, uploadObject } from "@/lib/supabase";
import {
  clientIp,
  crossSite,
  email as parseEmail,
  emailSpamReason,
  honeypotTripped,
  isObject,
  makeLimiter,
  pagePath,
  phone as parsePhone,
  str,
  stripJpegMetadata,
  text,
  usZip,
} from "@/lib/intake";

// POST /api/inquiry — "Send us a photo or a note." The human door: a seller
// describes what they have (and optionally attaches up to 4 photos) and a
// person replies with an honest range. Photos go to the PRIVATE ask-photos
// bucket under inquiries/; the owner email carries 7-day signed links.
//
// Content type: proof/intake · funnel stage: conversion.

export const dynamic = "force-dynamic";

const limited = makeLimiter(4);
const MAX_PHOTOS = 4;
const MAX_PHOTO_CHARS = 1_400_000; // ~1 MB decoded; client sends ~1280px jpeg
const LINK_TTL_S = 7 * 24 * 3600;

export async function POST(request: Request) {
  if (crossSite(request)) {
    return NextResponse.json({ error: "Please send this from offrampgold.com." }, { status: 403 });
  }
  if (limited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "That upload was too large. Try fewer or smaller photos." }, { status: 400 });
  }
  if (!isObject(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = str(body.name, 80);
  const email = parseEmail(body.email);
  const note = text(body.note, 2000);
  const photosIn = Array.isArray(body.photos) ? body.photos.slice(0, MAX_PHOTOS) : [];

  if (!email) return NextResponse.json({ error: "Please enter a valid email so we can reply." }, { status: 400 });
  if (!note && photosIn.length === 0) {
    return NextResponse.json({ error: "Tell us what you have, or attach a photo." }, { status: 400 });
  }

  const spam = honeypotTripped(body) ? "honeypot" : emailSpamReason(email);

  // Store photos first so the owner email can link them. Spam photos are not stored.
  const photoPaths: string[] = [];
  const links: string[] = [];
  if (!spam && photosIn.length > 0 && isSupabaseConfigured()) {
    const folder = `inquiries/${randomUUID()}`;
    for (const raw of photosIn) {
      if (typeof raw !== "string" || raw.length > MAX_PHOTO_CHARS) continue;
      // JPEG only, stored without EXIF, GPS or other embedded metadata.
      const bytes = stripJpegMetadata(
        Uint8Array.from(Buffer.from(raw.replace(/^data:image\/\w+;base64,/, ""), "base64"))
      );
      if (!bytes) continue;
      const path = `${folder}/${randomUUID()}.jpg`;
      if (await uploadObject("ask-photos", path, bytes, "image/jpeg")) {
        photoPaths.push(path);
        const url = await signObjectUrl("ask-photos", path, LINK_TTL_S);
        if (url) links.push(url);
      }
    }
  }

  const zip = usZip(body.zip);
  const saved = await recordIntake(
    "inquiry",
    email,
    {
      name,
      phone: parsePhone(body.phone),
      zip,
      reason: str(body.reason, 80),
      note,
      photos: photoPaths,
      page: pagePath(body.page),
    },
    {
      spam,
      sourceProperty: normalizeBrand(body.brand),
      zip: zip || null,
      firstName: name.split(" ")[0] || undefined,
      links,
      acknowledge: true,
      summary: `${name || email}${photoPaths.length ? ` · ${photoPaths.length} photo${photoPaths.length > 1 ? "s" : ""}` : ""}`,
    }
  );

  if (!saved && isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "That didn't go through. Please try again, or call (512) 983-5997." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, photos: photoPaths.length });
}
