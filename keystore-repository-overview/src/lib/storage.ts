import "server-only";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { images } from "@/db/schema";

const MAX_VIDEO = 50 * 1024 * 1024;
/** Without Cloudinary, videos are stored in PostgreSQL, so keep them small. */
const MAX_DB_VIDEO = 20 * 1024 * 1024;
const VIDEO_MIMES = ["video/mp4", "video/webm", "video/quicktime"] as const;

export function cloudConfig() {
  if (process.env.CLOUDINARY_URL) {
    try {
      const u = new URL(process.env.CLOUDINARY_URL);
      if (u.protocol === "cloudinary:" && u.hostname && u.username && u.password) {
        return { cloud: u.hostname, key: decodeURIComponent(u.username), secret: decodeURIComponent(u.password) };
      }
    } catch { /* fall through to separate variables */ }
  }
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  return cloud && key && secret ? { cloud, key, secret } : null;
}

export function storageInfo() {
  return { cloud: !!cloudConfig(), database: true };
}

/** Checks file bytes, not just the MIME string supplied by a browser. */
export async function validateImage(file: File) {
  if (file.size > 4 * 1024 * 1024) throw new Error("Photos must be 4 MB or smaller.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!png && !jpeg && !webp) throw new Error("Choose a real PNG, JPG or WebP photo. SVGs and other files aren't accepted.");
  return { bytes, mime: png ? "image/png" : jpeg ? "image/jpeg" : "image/webp" };
}

/** Cloudinary's free plan is optional. No credentials: images stay in PostgreSQL. */
export async function saveImage(file: File): Promise<string> {
  const { bytes, mime } = await validateImage(file);
  const id = randomUUID();
  const c = cloudConfig();
  if (c) {
    const f = new FormData();
    f.set("file", `data:${mime};base64,${bytes.toString("base64")}`);
    f.set("folder", "klink/products");
    f.set("public_id", id);
    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(c.cloud)}/image/upload`, {
        method: "POST",
        headers: { Authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` },
        body: f,
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) {
        console.error("Cloudinary upload failed", res.status);
        throw new Error("Cloudinary couldn't save this photo. Check your credentials and free-plan allowance, then retry.");
      }
      const data = await res.json();
      if (typeof data.secure_url !== "string" || !data.secure_url.startsWith("https://res.cloudinary.com/")) {
        throw new Error("Cloudinary returned an invalid image URL. Please retry.");
      }
      return data.secure_url;
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("Cloudinary")) throw e;
      throw new Error("Couldn't reach Cloudinary. Your product wasn't saved; please retry.");
    }
  }
  await db.insert(images).values({ id, mime, data: bytes });
  return `/api/images/${id}`;
}

/** Best-effort cleanup for uploads whose product transaction failed. Never delete historical photos. */
export async function discardImage(image: string) {
  try {
    if (image.startsWith("/api/images/")) await db.delete(images).where(eq(images.id, image.slice("/api/images/".length)));
    else if (image.startsWith("https://res.cloudinary.com/")) {
      const c = cloudConfig();
      const id = image.match(/\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i)?.[1];
      if (c && id) {
        const f = new FormData(); f.set("public_id", id);
        await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(c.cloud)}/image/destroy`, {
          method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` }, body: f, signal: AbortSignal.timeout(10000),
        });
      }
    }
  } catch { /* The product error is more useful than a cleanup error. */ }
}

/** Validates actual MP4/WebM/MOV bytes. MOV is accepted for Cloudinary; browsers may not play it. */
export async function validateVideo(file: File) {
  if (!VIDEO_MIMES.includes(file.type as typeof VIDEO_MIMES[number])) throw new Error("Videos must be MP4, WebM or MOV.");
  if (file.size > MAX_VIDEO) throw new Error("Videos must be 50 MB or smaller.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mp4 = bytes.toString("ascii", 4, 8) === "ftyp";
  const webm = bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  const mov = bytes.toString("ascii", 4, 8) === "ftyp" && ["qt  ", "isom", "mp41", "mp42", "avc1"].some((b) => bytes.toString("ascii", 8, 12) === b);
  if (!mp4 && !webm && !mov) throw new Error("Choose a real MP4, WebM or MOV video file.");
  return { bytes, mime: webm ? "video/webm" : file.type === "video/quicktime" ? "video/quicktime" : "video/mp4" };
}

export async function saveVideo(file: File): Promise<string> {
  const { bytes, mime } = await validateVideo(file);
  const id = randomUUID();
  const c = cloudConfig();
  if (!c) {
    if (bytes.length > MAX_DB_VIDEO) throw new Error("Without Cloudinary, videos are limited to 20 MB. Compress it, or connect Cloudinary for up to 50 MB.");
    await db.insert(images).values({ id, mime, data: bytes });
    return `/api/images/${id}`;
  }
  const f = new FormData();
  f.set("file", `data:${mime};base64,${bytes.toString("base64")}`);
  f.set("folder", "klink/products/videos");
  f.set("public_id", id);
  f.set("resource_type", "video");
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(c.cloud)}/video/upload`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` },
      body: f,
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) {
      console.error("Cloudinary video upload failed", res.status);
      throw new Error("Cloudinary couldn't save this video. Check your credentials and free-plan allowance, then retry.");
    }
    const data = await res.json();
    if (typeof data.secure_url !== "string" || !data.secure_url.startsWith("https://res.cloudinary.com/")) throw new Error("Cloudinary returned an invalid video URL. Please retry.");
    return data.secure_url;
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Cloudinary")) throw e;
    throw new Error("Couldn't reach Cloudinary. Your video wasn't saved; please retry.");
  }
}

export async function discardVideo(url: string) {
  if (url.startsWith("/api/images/")) return discardImage(url);
  try {
    const c = cloudConfig();
    const id = url.match(/\/video\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i)?.[1];
    if (c && id) {
      const f = new FormData(); f.set("public_id", id); f.set("resource_type", "video");
      await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(c.cloud)}/video/destroy`, {
        method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` }, body: f, signal: AbortSignal.timeout(10000),
      });
    }
  } catch { /* The product error is more useful than a cleanup error. */ }
}
