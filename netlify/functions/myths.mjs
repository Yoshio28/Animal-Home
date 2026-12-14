// Mitos y realidades con video de referencia en YouTube: /api/myths (ver netlify/lib/catalog.mjs).
import { catalog } from "../lib/catalog.mjs";
import { text, ytId } from "../lib/common.mjs";

const read = (b) => {
  const s = {
    title: text(b.title, 140),
    description: text(b.description, 500),
    youtube: ytId(b.youtube),
    vertical: b.vertical === true || /\/shorts\//.test(String(b.youtube ?? "")),
  };
  if (!s.title) return { error: "Escribe el mito." };
  if (!s.description) return { error: "Escribe la realidad que lo desmiente." };
  if (!s.youtube) return { error: "Pega un enlace válido de YouTube." };
  return { s };
};

export default catalog({ store: "myths", defaults: [], noun: "mito", max: 40, read });
export const config = { path: "/api/myths" };
