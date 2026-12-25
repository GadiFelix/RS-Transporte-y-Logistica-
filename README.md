# RS Transporte y Logística — sitio web

Sitio estático (HTML, CSS y JavaScript sin dependencias ni paso de compilación), publicado en Vercel desde GitHub.

```
index.html        Página única (el mapa de cobertura es un SVG dentro del HTML)
css/styles.css    Estilos, escritos "celular primero", divididos en secciones numeradas
js/main.js        Comportamiento (módulo ES, una función por bloque de la página)
vercel.json       Encabezados: seguridad (CSP), caché y bloqueo de indexación
robots.txt        Bloqueo de indexación mientras el sitio es un proyecto
fonts/ img/ video/
```

## Cambiar datos de contacto

| Dato | Dónde aparece |
| --- | --- |
| **WhatsApp** (5493434431008) | `js/main.js` → constante `WHATSAPP` (la usa el formulario y todos los botones verdes). En `index.html`, los 3 enlaces `wa.me/…` con clase `js-wa` (portada, banda "Respondemos trabajando" y botón flotante): conviene actualizarlos también, porque son el respaldo si el JavaScript no carga. |
| **Teléfono** (343 443-1008) | `index.html`: bloque "Contacto" (datos), pie de página ("Llamar") y aviso `<noscript>` del formulario. Buscá `4431008`. |
| **Dirección** (Av. Zanni 2650) | `index.html`: datos de contacto, pie, mapa de Google (`data-src` de `#mapa-embed`, que usa las coordenadas del lugar, y enlace "Cómo llegar") y línea de copyright. `js/main.js`: título del mapa (`iframe.title`). Buscá `Zanni`. |
| **Horarios** (8 a 17 hs / 24 hs) | `index.html`: datos de contacto, pie y la pregunta frecuente "¿En qué horario trabajan?". Buscá `17 hs`. |
| **Correo** | `js/main.js` → constante `MAIL` (se arma por partes para que no lo junten robots de spam). |
| **Destinos del mapa** | Los textos de la lista accesible salen solos de los `<title>` de cada punto `.dest` del SVG en `index.html`: si agregás un destino, se suma solo. |

## Agregar o cambiar fotos

- Formato `.webp`, en dos tamaños: `nombre.webp` y `nombre-chica.webp` (para celular).
- El encuadre se ajusta con una clase `foco-nombre` en `css/styles.css` (bloque "Encuadre de cada foto", dentro de la sección 6. Portada), **no** con `style="…"` en el HTML: la política de seguridad bloquea los estilos en línea.
- Siempre con `alt` que describa la foto. Si es decorativa, `alt=""`.

## Reglas que no hay que romper

1. **Nada de `style="…"` ni `onclick="…"` en el HTML.** La CSP (`vercel.json`) los bloquea a propósito. Estilos van al CSS y comportamiento al JS.
2. **El único script en línea** es el de `<head>` que cambia `no-js` por `js`. Si lo modificás, hay que recalcular su hash `sha256-…` en `vercel.json`, o el navegador lo bloquea. Comando en PowerShell (copiá el contenido exacto entre `<script>` y `</script>`):
   ```powershell
   $s = "document.documentElement.classList.replace('no-js','js')"; [Convert]::ToBase64String([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($s)))
   ```
3. **Servicios externos nuevos** (analítica, chat, otro mapa) no van a funcionar hasta sumar su dominio a la directiva que corresponda de la CSP.
4. Al agregar una sección: `<section aria-labelledby="id-del-titulo">` y un `<h2 id="id-del-titulo">`, sin saltear niveles de título.

## Cuando el sitio esté listo para publicarse

Hoy está bloqueado para buscadores en **tres** lugares. Para que aparezca en Google hay que sacar los tres:

1. `index.html` → borrar `<meta name="robots" content="noindex, nofollow">`.
2. `robots.txt` → borrar el archivo (o reemplazar `Disallow: /` por `Allow: /`).
3. `vercel.json` → borrar la línea del encabezado `X-Robots-Tag`.

## Actualizar el sitio

En GitHub: **Add file → Upload files**, arrastrar el contenido de esta carpeta (no la carpeta en sí) y confirmar con **Commit changes**. Vercel publica solo en uno o dos minutos.

Para revisar después de publicar:
- Abrir la página con la consola del navegador (F12): no debería haber errores en rojo de "Content Security Policy".
- Probar en el celular: menú, carrusel de flota, filtros del mapa, video y formulario.
