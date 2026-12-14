/* Configuración del sitio de Animal Home.
 *
 * backend:
 *   "github"  -> GitHub Pages. Los datos viven en la carpeta data/ de este repositorio y el
 *                administrador los guarda con un token de GitHub. Las citas se guardan cifradas.
 *   "netlify" -> Netlify. Los datos viven en Netlify Blobs y se manejan con las funciones de
 *                netlify/functions (contraseña en la variable ADMIN_PASSWORD).
 * Al mudar el sitio a Netlify solo hay que cambiar backend a "netlify".
 */
window.AH_CONFIG = {
  backend: "github",
  github: {
    owner: "Yoshio28",
    repo: "Animal-Home",
    branch: "" // vacío = la rama principal del repositorio (la que publica GitHub Pages)
  },
  whatsapp: "526622164455",
  // Horario por día (0 = domingo). Cada rango es [hora de apertura, hora de cierre].
  hours: { 0: [[9, 17]], 1: [[8, 20]], 2: [[8, 20]], 3: [[8, 20]], 4: [[8, 20]], 5: [[8, 20]], 6: [[8, 20]] },
  citas: {
    slotMinutes: 30,   // cada cuánto empieza un horario
    capacity: 1,       // citas que se pueden atender al mismo tiempo
    daysAhead: 30,     // hasta cuántos días adelante se puede agendar
    minNoticeMinutes: 60 // anticipación mínima para agendar el mismo día
  }
};
