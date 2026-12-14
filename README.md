# Animal Home · Clínica y estética veterinaria

Sitio de una página para Animal Home (Camelia 534, Luis Encinas, Hermosillo, Son.).
Mismas funciones que el sitio de Haros Veterinaria, con un diseño propio: fondo blanco cálido, el verde de la casita del logo como acento,
portada en dos columnas, botones redondeados y tarjetas con íconos sobre verde pálido,
más un sistema de citas.

## Funciones
- Navbar fijo con menú para celular y sección activa.
- Hero con animación (SVG) de un perro y un gato felices en una casita, y calificación de Google (4,3 · 55 reseñas).
  La escena cambia sola según la fecha en Hermosillo: Navidad (diciembre: nieve, gorros y luces),
  invierno (enero: nieve y bufandas), San Valentín (febrero: corazones y globos), primavera (mar–may),
  verano (jun–ago, playa), otoño (sep–nov) y Halloween (15 oct–2 nov).
  Para ver una en particular: `?temporada=navidad|invierno|sanvalentin|primavera|verano|otono|halloween`.
- Servicios, promociones y tienda de accesorios **administrables**, con fotos.
- Promociones con fecha de inicio y fin; las vencidas dejan de mostrarse y se borran.
- **Mitos y realidades**: pestaña lateral con un birrete (lado derecho de la pantalla) que abre un panel
  con cada mito, la realidad que lo desmiente y un video de referencia de YouTube. El administrador los
  agrega pegando el enlace del video (youtube.com, youtu.be o Shorts); la miniatura sale sola y el
  reproductor (youtube-nocookie) solo se carga al tocar play. La pestaña se oculta mientras no haya mitos.
  Enlace directo al panel: `#mitos`.
- **Citas**: el cliente elige servicio, día y hora (solo se muestran horarios libres, según el
  horario de atención y la duración de cada servicio).
- **Agenda del administrador**: vista por día, estados (pendiente, confirmada, completada,
  cancelada, no asistió), crear/editar/eliminar citas, bloquear horarios, lista de pendientes
  y botón para escribirle al cliente por WhatsApp con la confirmación.
- Horario con el día actual y estado "Abierto / Cerrado" en hora de Hermosillo.

## Dónde se guardan los datos
`assets/config.js` elige el *backend*:

| | GitHub Pages (`backend: "github"`, actual) | Netlify (`backend: "netlify"`) |
|---|---|---|
| Servicios, accesorios, promociones, mitos | `data/*.json` en este repositorio | Netlify Blobs (`/api/...`) |
| Fotos subidas | `assets/uploads/` | Netlify Blobs (`/api/img`) |
| Citas | `data/citas.enc.json`, **cifrado** (AES-256-GCM) con la clave de la agenda | Netlify Blobs (`/api/citas`) |
| Horarios ocupados (sin datos personales) | `data/agenda.json` | `/api/citas` |
| Cómo agenda el cliente | Envía la solicitud por WhatsApp; el mensaje trae un enlace que abre la cita ya llenada en la agenda | La cita se registra sola como "pendiente" |
| Acceso de administrador | Token de GitHub + clave de la agenda | Contraseña `ADMIN_PASSWORD` |

El repositorio es público: por eso los datos de las citas (nombres, teléfonos, notas) se
guardan cifrados y en `data/agenda.json` solo quedan fecha, hora y duración.

## Publicar en GitHub Pages
1. En el repositorio: *Settings → Pages → Build and deployment → Source: Deploy from a branch*,
   y elige la rama principal y la carpeta `/ (root)`.
2. El sitio queda en `https://yoshio28.github.io/Animal-Home/`.
3. Crea un token para administrar: *GitHub → Settings → Developer settings → Fine-grained tokens*,
   con acceso **solo a este repositorio** y permiso **Contents: Read and write**.
4. Entra a `…/Animal-Home/#admin` (o "Administrar el sitio" en el pie de página), pega el token y
   escribe una **clave de la agenda** (mínimo 8 caracteres). La primera vez esa clave queda fija:
   guárdala, sin ella no se pueden leer las citas.

Cada cambio del administrador es un commit en la rama principal; GitHub Pages lo publica en
aproximadamente un minuto (el administrador ve el cambio al instante).

## Mudar a Netlify
1. Conecta el repositorio en Netlify (carpeta raíz, sin comando de build).
2. Crea la variable `ADMIN_PASSWORD`.
3. En `assets/config.js` cambia `backend` a `"netlify"`.
4. Cambia `https://yoshio28.github.io/Animal-Home` en `index.html`, `robots.txt` y `sitemap.xml`
   por el dominio nuevo.
5. Servicios y accesorios arrancan con los valores de `netlify/functions/*.mjs`; las promociones,
   fotos subidas y citas guardadas en GitHub no se copian solas.

El horario de atención y las reglas de las citas están en `assets/config.js`
(y en `netlify/functions/citas.mjs` para Netlify).
