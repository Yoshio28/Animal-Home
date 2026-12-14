// Servicios de Animal Home: /api/services (ver netlify/lib/catalog.mjs).
import { catalog } from "../lib/catalog.mjs";

// Valores iniciales. Los precios son de ejemplo (placeholder: true) hasta que se editen.
const DEFAULTS = [
  { id: "consulta", title: "Consulta", description: "Revisión de tu mascota y orientación clara sobre lo que necesita.", price: 350, image: "", placeholder: true, duration: 30 },
  { id: "preventiva", title: "Medicina preventiva", description: "Vacunas, desparasitación y revisiones para mantenerla sana.", price: 250, image: "", placeholder: true, duration: 30 },
  { id: "estetica", title: "Estética", description: "Baño, corte de pelo, uñas y limpieza de oídos, en la misma clínica.", price: 300, image: "", placeholder: true, duration: 90 },
  { id: "seguimiento", title: "Seguimiento", description: "Te acompañamos después de la consulta para ver cómo evoluciona.", price: 200, image: "", placeholder: true, duration: 30 },
];

export default catalog({
  store: "services", defaults: DEFAULTS, noun: "servicio",
  extra: (b) => { const n = Math.round(Number(b.duration)); return { duration: n >= 15 && n <= 480 ? n : 30 }; },
});
export const config = { path: "/api/services" };
