# Animal Home · Clínica y estética veterinaria

Sitio de una página para Animal Home (Camelia 534, Luis Encinas, Hermosillo, Son.).
Mismas funciones que el sitio de Haros Veterinaria, con el estilo "cuaderno blanco"
(fondo blanco, titulares en peso 400, un solo acento: el azul del logotipo `#0272ba`).

## Funciones
- Navbar fijo con menú para celular y sección activa.
- Hero con video en loop (perro y gato en línea) y calificación de Google (4,3 · 55 reseñas).
- Servicios, promociones y tienda de accesorios **administrables** (Netlify Functions + Blobs).
- Promociones con fecha de inicio y fin; se eliminan solas al vencer (función programada diaria).
- Fotos subidas desde el panel (se reducen en el navegador antes de subir).
- Sección de estética con agenda por WhatsApp.
- Horario con el día actual y estado "Abierto / Cerrado" en hora de Hermosillo.
- Mapa, cómo llegar, llamada y WhatsApp en cada sección.

## Publicar en Netlify
1. Conecta este repositorio en Netlify (publica la carpeta raíz, sin comando de build).
2. En *Site configuration → Environment variables* crea `ADMIN_PASSWORD`.
3. Cambia `https://animal-home.netlify.app` en `index.html`, `robots.txt` y `sitemap.xml`
   por el dominio real del sitio.

## Administrar
Abre `/#admin` (o el enlace "Administrar promociones" del pie de página) y escribe la contraseña.
Los precios iniciales de servicios y accesorios son de ejemplo y se marcan como
"Precio de ejemplo" en modo administrador hasta que se editen.
