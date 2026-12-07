# RS Transporte y Logística — sitio web

Página estática: HTML + CSS + JavaScript. No necesita instalar nada.

## Archivos
- `index.html` → contenido y textos de la página
- `css/styles.css` → diseño (colores, tamaños, espaciados)
- `js/main.js` → funcionamiento (carrusel de fotos, menú del celular, formulario a WhatsApp)
- `img/` → fotos e íconos
- `fonts/` → tipografías Barlow y Barlow Condensed (licencia libre SIL OFL), alojadas en la página para que cargue más rápido
- `video/` → `batea-descarga.mp4` (fondo de "Lo que movemos", 10 s, Full HD) y `flota-recorrida.mp4` (video vertical de "La empresa", HD)

## Cambios rápidos
- **Colores:** al principio de `css/styles.css`, en el bloque `:root{ ... }`.
- **Textos:** en `index.html` (buscá la frase con Ctrl + F).
- **WhatsApp:** al principio de `js/main.js`, en `const WHATSAPP = "5493434431008";`.
- **Fotos:** están en formato `.webp`, en dos tamaños (`hero.webp` y `hero-chica.webp`, etc.).
  Para cambiar una, reemplazá los dos archivos manteniendo los nombres.
- **Vista previa al compartir:** la página está publicada en https://rs-transporte.vercel.app.
  Si cambian a un dominio propio, en `index.html` actualizá `og:url` y `og:image` con la dirección nueva.

## Subir a GitHub
Subí todo el contenido de esta carpeta (`index.html`, `README.md` y las carpetas `css`, `js` e `img`)
con "Add file → Upload files → Commit changes".

## Mientras es un proyecto
`index.html` tiene la línea `<meta name="robots" content="noindex, nofollow">` y existe el archivo `robots.txt`.
Los dos le piden a Google que no muestre la página. Cuando la publiquen oficialmente, borren esa línea y el archivo `robots.txt`.
