// Utilidades compartidas por las funciones de Animal Home.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// La contraseña vive en la variable de entorno ADMIN_PASSWORD (Netlify) y llega en "x-admin-password".
export function authorized(req) {
  const expected = process.env.ADMIN_PASSWORD || "";
  const given = req.headers.get("x-admin-password") || "";
  if (!expected) return false;
  const a = Buffer.from(expected), b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const todayHermosillo = () => new Date(Date.now() - 7 * 3600e3).toISOString().slice(0, 10);

// Fotos subidas (/api/img/..., o assets/uploads/... si vienen de GitHub Pages) o ilustraciones del sitio (assets/products/...).
const IMG = /^(\/api\/img\/[0-9a-f-]{36}|\/?assets\/(products|uploads)\/[a-z0-9-]+\.(webp|jpe?g|png))$/;
export const cleanImage = (v) => (typeof v === "string" && IMG.test(v) ? v : "");

// Precio en pesos: número entre 0 y 1,000,000, o null si no es válido.
export function cleanPrice(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Math.round(Number(v) * 100) / 100;
  return Number.isFinite(n) && n >= 0 && n <= 1e6 ? n : null;
}

export const text = (v, max) => String(v ?? "").trim().slice(0, max);

// Id de 11 caracteres de un enlace de YouTube (watch, youtu.be, shorts, embed, live) o "" si no es válido.
const YTID = /^[\w-]{11}$/;
export function ytId(v) {
  v = String(v ?? "").trim();
  if (YTID.test(v)) return v;
  let id = "";
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v), h = u.hostname.replace(/^(www|m|music)\./, "");
    if (h === "youtu.be") id = u.pathname.split("/")[1] || "";
    else if (h === "youtube.com" || h === "youtube-nocookie.com") id = u.searchParams.get("v") || (u.pathname.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/) || [])[2] || "";
  } catch { id = ""; }
  return YTID.test(id) ? id : "";
}

export async function deleteImage(url) {
  if (!cleanImage(url) || !url.startsWith("/api/img/")) return;
  try { await getStore("images").delete(url.split("/").pop()); } catch {}
}

// Quita de la lista las promociones cuya fecha de terminación ya pasó (hora de Hermosillo)
// y borra sus fotos. Devuelve { list, removed }.
export async function pruneExpired(list) {
  const t = todayHermosillo();
  const keep = [], removed = [];
  for (const p of list) (p.end && p.end < t ? removed : keep).push(p);
  for (const p of removed) await deleteImage(p.image);
  return { list: keep, removed };
}
