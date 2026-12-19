/* =========================================================
   Contenido editable: productos y temporadas.
   1) Pide los datos a Supabase (si js/supabase-config.js está rellenado).
   2) Si falla o tarda, usa la última copia guardada y, si no hay, contenido.json.
   3) Dibuja la carta y la temporada y avisa a app.js con el evento “velma:contenido”.

   El resto de la página no espera a este archivo: si los datos demoran, el inicio, el
   menú y los enlaces ya funcionan y la carta muestra el lugar de cada tarjeta.
   ========================================================= */
(function () {
  'use strict';
  const cfg = window.SUPABASE_CONFIG || {};
  const CACHE = 'velma-contenido-v2';

  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const soles = n => 'S/ ' + Number(n).toFixed(2);
  const T = window.VELMA_TEMPORADAS; // diseños y fechas: js/temporadas.js

  /* ---------- obtener los datos ---------- */
  async function pedir(url, headers) {
    const r = await fetch(url, { headers, priority: 'high' });
    if (!r.ok) throw new Error(url + ' → ' + r.status);
    return r.json();
  }
  const copia = {
    leer() { try { const c = JSON.parse(localStorage.getItem(CACHE)); return c && c.productos ? c : null; } catch (e) { return null; } },
    guardar(d) { try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) { /* sin espacio: no pasa nada */ } return d; }
  };
  async function desdeSupabase() {
    const h = { apikey: cfg.anonKey, Accept: 'application/json' }, base = cfg.url.replace(/\/+$/, '') + '/rest/v1/';
    const [productos, temporadas] = await Promise.all([
      pedir(base + 'productos?select=*&activo=eq.true&order=orden.asc', h),
      pedir(base + 'temporadas?select=*', h)
    ]);
    return { productos, temporadas };
  }
  /* Espera hasta ms. El segundo temporizador es por las pestañas en segundo plano: el navegador las
     congela y, al volver, el límite salta antes de leer una respuesta que ya había llegado. */
  const esperar = (promesa, ms) => new Promise((ok, no) => {
    promesa.then(ok, no);
    setTimeout(() => setTimeout(() => no(new Error(`tardó más de ${ms / 1000} s`)), 400), ms);
  });
  /* contenido.json está junto a la página: sin límite de tiempo, porque con internet lento
     es preferible esperar a quedarse sin carta */
  async function respaldo() {
    for (let i = 0; ; i++) {
      try { return await pedir('contenido.json', {}); }
      catch (e) { if (i === 2) throw e; await new Promise(r => setTimeout(r, 900 * (i + 1))); }
    }
  }
  async function obtener() {
    if (cfg.url && cfg.anonKey) {
      const guardada = copia.leer();
      const pedido = desdeSupabase().then(copia.guardar); // aunque se use la copia, deja fresca la próxima visita
      try { return await esperar(pedido, guardada ? 4500 : 8000); }
      catch (e) {
        pedido.catch(() => {});
        console.warn('[velma] Supabase no respondió, uso la copia guardada:', e.message);
        if (guardada) return guardada;
      }
    }
    return respaldo();
  }

  /* ---------- fotos ---------- */
  /* Estas fotos de img/ tienen versión ligera en img/mini/ (480 y 960 px): si cambias una, cambia
     también sus copias. Las que sube la clienta traen la suya en imagen_mini. */
  const LIGERA = /^img\/(cupcakes|tarta-frutas|tarta-frutas-2|torta-chocolate|torta-chocolate-entera|torta-cremino|torta-cumpleanos|vitrina)\.jpg$/;
  function foto(p, ancha) {
    const src = p.imagen_url || 'img/vitrina.jpg', m = src.match(LIGERA);
    const sizes = ancha ? '(max-width:719px) 92vw, 34vw' : '(max-width:599px) 40vw, (max-width:999px) 44vw, 22vw';
    const set = !m && p.imagen_mini ? ` srcset="${esc(p.imagen_mini)} 560w, ${esc(src)} ${p.imagen_w || 1280}w" sizes="${sizes}"` : '';
    const dim = (p.imagen_w && p.imagen_h) ? ` width="${p.imagen_w}" height="${p.imagen_h}"` : '';
    const pos = p.imagen_pos ? ` style="object-position:${esc(p.imagen_pos)}"` : '';
    const img = `<img${set ? set : ''} src="${esc(src)}"${dim} alt="${esc(p.imagen_alt)}" loading="lazy" decoding="async"${pos}>`;
    return m ? `<picture><source type="image/webp" srcset="img/mini/${m[1]}-480.webp 480w, img/mini/${m[1]}-960.webp 960w" sizes="${sizes}">${img}</picture>` : img;
  }
  const grande = p => { const m = (p.imagen_url || '').match(LIGERA); return m ? `img/mini/${m[1]}-960.webp` : p.imagen_url || 'img/vitrina.jpg'; };

  /* ---------- tarjetas ---------- */
  const titulo = p => esc(p.titulo) + (p.titulo_em ? ` <em>${esc(p.titulo_em)}</em>` : '');
  const atributos = p => `data-id="${esc(p.id)}" data-name="${esc(p.nombre)}" data-price="${Number(p.precio)}"`;
  const boton = (p, ancha) => `<button class="ph" type="button" data-open data-grande="${esc(grande(p))}" aria-label="Ver detalle de ${esc(p.nombre)}">${foto(p, ancha)}<span class="ph__hint" aria-hidden="true">Ver detalle</span></button>`;

  function tarjeta(p) {
    return `<article class="card ui" ${atributos(p)}>
  ${boton(p)}
  <div class="cb"><h4>${titulo(p)}</h4><p class="desc">${esc(p.descripcion)}</p><div class="buy"><span class="price">${soles(p.precio)}</span><div class="qty"></div></div></div>
</article>`;
  }

  function tarjetaGrande(p) {
    const datos = (p.datos || []).slice(0, 3).map(([k, v]) => `<li><b>${esc(v)}</b><span>${esc(k)}</span></li>`).join('');
    return `<article class="card card--feature ui" ${atributos(p)}>
  ${boton(p, true)}
  <div class="cb">
    ${p.kicker ? `<p class="kicker">${esc(p.kicker)}</p>` : ''}
    <h4>${titulo(p)}</h4>
    <p class="desc">${esc(p.descripcion)}</p>
    ${datos ? `<ul class="feat-facts">${datos}</ul>` : ''}
    <div class="buy"><span class="price">${soles(p.precio)}</span><div class="qty"></div></div>
  </div>
  <div class="feat-badge" aria-hidden="true">
    <svg viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="58"/>
      <g class="ring">
        <path id="ring4" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0" fill="none"/>
        <text><textPath href="#ring4" textLength="268">MÁS VENDIDO ✦ EDICIÓN LIMITADA ✦</textPath></text>
      </g>
      <path d="M60 44q2 14 16 16q-14 2-16 16q-2-14-16-16q14-2 16-16z"/>
    </svg>
  </div>
</article>`;
  }

  function dibujarGrupos(productos) {
    qa('[data-grupo]').forEach(cont => {
      const items = productos.filter(p => p.grupo === cont.dataset.grupo).sort((a, b) => (a.orden || 0) - (b.orden || 0));
      cont.removeAttribute('aria-busy');
      // un grupo sin productos (todo desactivado) no se muestra, ni su atajo
      const grupo = cont.closest('.group'), chip = q(`.chip[href="#${grupo.id}"]`);
      grupo.hidden = !items.length;
      if (chip) chip.hidden = !items.length;
      const grandes = items.filter(p => p.destacado), normales = items.filter(p => !p.destacado);
      cont.innerHTML = grandes.map(tarjetaGrande).join('') +
        (cont.classList.contains('grid') ? normales.map(tarjeta).join('')
          : normales.length ? `<div class="grid">${normales.map(tarjeta).join('')}</div>` : '');
    });
  }

  /* El precio que se muestra en el inicio es el de la carta: si ella lo cambia, cambia aquí también */
  function preciosSueltos(productos) {
    qa('[data-precio]').forEach(el => {
      const p = productos.find(x => x.id === el.dataset.precio);
      if (p) el.textContent = soles(p.precio); else el.closest('.sticker').hidden = true;
    });
  }

  /* ---------- detalle (ventana del producto) para app.js ---------- */
  /* “48 h” → 48 · “2 días” → 48 · sin dato → 0 */
  function horasAviso(p) {
    const d = (p.datos || []).find(([k]) => /aviso/i.test(k)), m = d && String(d[1]).match(/(\d+)\s*(h|d)/i);
    return m ? m[1] * (/d/i.test(m[2]) ? 24 : 1) : 0;
  }
  function prepararDetalles(productos) {
    window.VELMA_DETALLES = Object.fromEntries(productos.map(p => [p.id, {
      etiqueta: p.etiqueta || '',
      descripcion: p.descripcion_larga || '',
      datos: (p.datos || []).map(([k, v]) => [esc(k), esc(v)]),
      ingredientes: (p.ingredientes || []).map(esc),
      alergenos: esc(p.alergenos || ''),
      nota: esc(p.nota || ''),
      aviso: horasAviso(p)
    }]));
  }

  /* ---------- temporada ---------- */
  /* /?temporada=san-valentin muestra esa temporada aunque esté apagada (botón “Vista previa” del panel) */
  const previa = new URLSearchParams(location.search).get('temporada');
  function avisoPrevia(t) {
    const a = document.createElement('div');
    a.className = 'previa';
    a.textContent = 'Vista previa de ' + t.nombre_menu + ' · tus clientes no la ven así';
    document.body.appendChild(a);
  }

  function dibujarTemporada(t) {
    const txt = (sel, v) => qa(sel).forEach(el => { el.textContent = v; });
    txt('[data-temp-menu]', t.nombre_menu || 'Temporada');
    txt('[data-temp="etiqueta"]', t.etiqueta || '');
    txt('[data-temp="texto"]', t.texto || '');
    txt('[data-temp="fantasma"]', t.fantasma || '');
    txt('[data-temp="destacados_nota"]', t.destacados_nota || '');
    txt('[data-temp="mesa_nota"]', t.mesa_nota || '');
    txt('#gx1', t.destacados_titulo || ''); txt('a.chip[href="#g-vendido"]', t.destacados_titulo || '');
    txt('#gx2', t.mesa_titulo || '');       txt('a.chip[href="#g-mesa"]', t.mesa_titulo || '');
    q('[data-temp="titulo"]').innerHTML = esc(t.titulo) + (t.titulo_em ? `<br><em>${esc(t.titulo_em)}</em>` : '');

    // la carta invita a seguir bajando hacia la temporada
    const et = t.etiqueta || '', min = et && et[0].toLowerCase() + et.slice(1);
    const destino = /^edici[oó]n/i.test(et) ? 'la ' + min : /^especial/i.test(et) ? 'el ' + min : (t.nombre_menu || 'la temporada');
    q('#carta').dataset.next = 'ver ' + destino;
    txt('#carta .next-hint > span:not(.bar)', 'Sigue bajando para ver ' + destino);
    q('#como-pedir').dataset.prev = 'ver ' + destino;

    q('.xmas-garland').src = t.guirnalda_url || T.imagen(t.diseno, 'guirnalda');
    q('.xmas-ornament').src = t.adorno_url || T.imagen(t.diseno, 'adorno');
    const c = T.colores(t), d = T.diseno(t.diseno), poner = (k, v) => document.documentElement.style.setProperty('--xm-' + k, v);
    poner('main', c.principal); poner('accent', c.acento); poner('bg', c.fondo);
    poner('bg2', T.mezcla(c.fondo, '#000000', 78)); poner('bg3', T.mezcla(c.fondo, '#000000', 55)); poner('dark', T.mezcla(c.fondo, '#000000', 60));
    c.tarjetas.forEach((x, i) => poner('c' + (i + 1), x));
    if (d.cae && d.cae !== '❄') poner('cae', T.mezcla(c.acento, '#FFFFFF', 70));
    window.VELMA_TEMPORADA = { cae: t.animacion === false ? '' : d.cae, campana: !!d.campana && t.animacion !== false };

    // recién ahora aparece en la página, en el menú y en el pie
    q('#temporada').hidden = false;
    qa('[data-temporada]').forEach(el => { el.hidden = false; });
    qa('.dots a:not([hidden]) b').forEach((b, i) => { b.textContent = i + 1; });
  }

  /* ---------- arranque ---------- */
  function dibujar(datos) {
    const productos = (datos.productos || []).filter(p => p.activo !== false);
    const conProductos = id => productos.some(p => p.temporada_id === id);
    const vista = previa && (datos.temporadas || []).find(t => t.id === previa);
    const temporada = vista || T.elegir(datos.temporadas, conProductos);
    const visibles = productos.filter(p => p.seccion !== 'temporada' || (temporada && p.temporada_id === temporada.id));

    if (temporada) dibujarTemporada(temporada);
    if (vista) avisoPrevia(vista);
    dibujarGrupos(visibles);
    preciosSueltos(visibles);
    prepararDetalles(visibles);
    document.dispatchEvent(new Event('velma:contenido'));
  }

  function fallo(err) {
    console.error('[velma] no se pudo cargar la carta:', err);
    qa('#carta [data-grupo]').forEach((c, i) => {
      c.removeAttribute('aria-busy');
      c.closest('.group').hidden = i > 0; // un solo aviso, no uno por grupo
      c.innerHTML = i ? '' : '<div class="fallo" role="alert"><p><b>No pudimos cargar la carta.</b> Revisa tu conexión y vuelve a intentar, o escríbenos y te pasamos los precios.</p><button class="pill" type="button">Reintentar</button></div>';
    });
    const b = q('.fallo .pill');
    b.addEventListener('click', () => { b.disabled = true; b.textContent = 'Cargando…'; iniciar(); });
  }

  const iniciar = () => obtener().then(dibujar).catch(fallo);
  iniciar();
})();
