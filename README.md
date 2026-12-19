# Velma · Pastelería

Página de una pastelería: carta, pedido por WhatsApp y secciones de temporada (Navidad, San Valentín, Pascua…). Es HTML, CSS y JavaScript, sin dependencias ni compilación, y se publica en GitHub Pages.

## Dónde se cambia cada cosa

| Qué | Dónde |
|---|---|
| Productos, precios, fotos y temporadas | Panel `/admin` (cómo conectarlo: [supabase/README.md](supabase/README.md)) |
| Teléfono, dirección, horario, feriados y redes | `js/negocio.js` |
| Textos fijos: inicio, cómo pedir, nosotros | `index.html` |
| Diseños de temporada | `js/temporadas.js` |
| Colores y tamaños de letra | `:root`, al inicio de `estilos.css` |

## Antes de publicar

1. Pon los datos reales en `js/negocio.js`. Con el teléfono de ejemplo, los botones de WhatsApp no llegan a nadie.
2. Revisa la dirección en `og:url` y `og:image` de `index.html`. Ahora dice `https://lopescamos.github.io/pasteleria/`; si la página va a otro dominio y no se cambia, al compartir el enlace no saldrá la foto.
3. Cada vez que cambies un `.css` o un `.js`, sube el número de `?v=` en `index.html` y `admin/index.html`. Así nadie se queda con la versión anterior.

Las fotos y el video son de ejemplo (`creditos.html`). Las fotos de los productos se reemplazan desde el panel. Las dos del inicio, `cupcakes` y `tarta-frutas`, tienen además copias ligeras en `img/mini/` (WebP de 480 y 960 px de ancho): si cambias una, cambia también sus copias.

## Verla en tu computadora

- **Solo la página**, con la carta de `contenido.json`: `python -m http.server 8000` y abre <http://localhost:8000>.
- **Completa**, con panel, base de datos y fotos: [docker/README.md](docker/README.md).
