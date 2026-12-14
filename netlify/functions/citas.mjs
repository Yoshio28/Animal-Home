// Citas de Animal Home (para cuando el sitio viva en Netlify; en GitHub Pages se usa assets/store.js).
// GET    /api/citas          -> horarios ocupados desde hoy [{date,time,dur}], sin datos personales (público)
// GET    /api/citas?all=1    -> todas las citas (requiere contraseña)
// POST   /api/citas          -> público: solicita una cita (queda "pendiente"); con contraseña: crea cita o bloqueo
// PUT    /api/citas?id=...   -> edita (requiere contraseña)
// DELETE /api/citas?id=...   -> elimina (requiere contraseña)
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { json, authorized, todayHermosillo, text } from "../lib/common.mjs";

const KEY = "list";
const HOURS = { 0: [[9, 17]], 1: [[8, 20]], 2: [[8, 20]], 3: [[8, 20]], 4: [[8, 20]], 5: [[8, 20]], 6: [[8, 20]] };
const STEP = 30, CAPACITY = 1, DAYS_AHEAD = 30, MIN_NOTICE = 60;
const STATUS = ["pendiente", "confirmada", "completada", "cancelada", "no-asistio"];
const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const isActive = (c) => c.type === "bloqueo" || c.status === "pendiente" || c.status === "confirmada";
const int = (v, min, max, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= min && n <= max ? n : def; };
const occupied = (list) => { const t = todayHermosillo(); return list.filter((c) => isActive(c) && c.date >= t).map(({ date, time, dur }) => ({ date, time, dur })); };
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

function read(b, prev = {}) {
  const c = {
    type: b.type === "bloqueo" ? "bloqueo" : "cita",
    serviceId: text(b.serviceId, 60), service: text(b.service, 80),
    date: String(b.date || ""), time: String(b.time || ""), dur: int(b.dur, 15, 600, 30),
    status: STATUS.includes(b.status) ? b.status : prev.status || "pendiente",
    owner: text(b.owner, 80), phone: text(b.phone, 20).replace(/[^\d+ ()-]/g, ""), pet: text(b.pet, 60),
    species: text(b.species, 30), notes: text(b.notes, 400),
  };
  if (!DATE.test(c.date) || Number.isNaN(Date.parse(c.date + "T00:00:00Z"))) return { error: "Elige una fecha válida." };
  if (!TIME.test(c.time)) return { error: "Elige un horario válido." };
  if (c.type === "cita") {
    if (!c.service) return { error: "Elige el servicio." };
    if (!c.owner) return { error: "Escribe el nombre de quien agenda." };
    if (c.phone.replace(/\D/g, "").length < 10) return { error: "Escribe un teléfono de 10 dígitos." };
  } else { c.status = "confirmada"; c.service = c.service || "Horario bloqueado"; }
  return { c };
}

// ¿El horario está dentro del horario de atención y con lugar? (solo para solicitudes públicas)
function fits(list, c) {
  const t = todayHermosillo();
  if (c.date < t || c.date > addDays(t, DAYS_AHEAD)) return "Esa fecha no está disponible para agendar.";
  const s = toMin(c.time), e = s + c.dur;
  if (s % STEP) return "Elige uno de los horarios disponibles.";
  const day = new Date(c.date + "T12:00:00Z").getUTCDay();
  if (!(HOURS[day] || []).some(([a, b]) => s >= a * 60 && e <= b * 60)) return "Ese horario está fuera de nuestro horario de atención.";
  if (c.date === t) { const n = new Date(Date.now() - 7 * 3600e3); if (s < n.getUTCHours() * 60 + n.getUTCMinutes() + MIN_NOTICE) return "Ese horario ya no está disponible hoy."; }
  const busy = list.filter((o) => isActive(o) && o.date === c.date && toMin(o.time) < e && s < toMin(o.time) + o.dur).length;
  return busy >= CAPACITY ? "Ese horario acaba de ocuparse. Elige otro, por favor." : "";
}

export default async (req) => {
  const store = getStore("citas");
  const url = new URL(req.url);
  const list = (await store.get(KEY, { type: "json" })) || [];
  const admin = authorized(req);

  if (req.method === "GET") {
    if (url.searchParams.get("all") === "1") return admin ? json(list) : json({ error: "Contraseña incorrecta." }, 401);
    return json(occupied(list));
  }

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "Datos inválidos." }, 400); }
    if (!admin) {
      if (body.website) return json({ error: "Solicitud no válida." }, 400); // campo trampa para bots
      body.type = "cita"; body.status = "pendiente";
      if (list.filter((c) => c.status === "pendiente" && c.date >= todayHermosillo()).length >= 300) return json({ error: "No podemos recibir más solicitudes por ahora. Llámanos, por favor." }, 429);
    }
    const { c, error } = read(body);
    if (error) return json({ error }, 400);
    if (!admin) { const why = fits(list, c); if (why) return json({ error: why }, 409); }
    const cita = { id: randomUUID(), ...c, created: new Date().toISOString() };
    const cut = addDays(todayHermosillo(), -365);
    await store.setJSON(KEY, [...list.filter((x) => x.date >= cut), cita]);
    return json(admin ? cita : { id: cita.id, service: cita.service, date: cita.date, time: cita.time, status: cita.status }, 201);
  }

  if (!admin) return json({ error: "Contraseña incorrecta." }, 401);
  const id = url.searchParams.get("id");

  if (req.method === "PUT") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "Datos inválidos." }, 400); }
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return json({ error: "No existe esa cita." }, 404);
    const { c, error } = read(body, list[i]);
    if (error) return json({ error }, 400);
    list[i] = { ...list[i], ...c, id, updated: new Date().toISOString() };
    await store.setJSON(KEY, list);
    return json(list[i]);
  }

  if (req.method === "DELETE") {
    if (!list.some((x) => x.id === id)) return json({ error: "No existe esa cita." }, 404);
    await store.setJSON(KEY, list.filter((x) => x.id !== id));
    return json({ ok: true });
  }

  return json({ error: "Método no permitido." }, 405);
};

export const config = { path: "/api/citas" };
