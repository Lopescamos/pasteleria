/* =========================================================
   Contenido editable: productos y temporadas.
   1) Pide los datos a Supabase (si js/supabase-config.js está rellenado).
   2) Si falla o tarda, usa la última copia guardada y, si no hay, contenido.json.
   3) Dibuja la carta y la temporada y, al final, carga app.js.
   ========================================================= */
(function () {
  'use strict';
  const cfg = window.SUPABASE_CONFIG || {};
  const CACHE = 'velma-contenido-v2';
  const TIMEOUT = 4500;

  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const soles = n => 'S/ ' + Number(n).toFixed(2);
  const T = window.VELMA_TEMPORADAS; // diseños y fechas: js/temporadas.js

  /* ---------- obtener los datos ---------- */
  async function pedir(url, headers) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
      const r = await fetch(url, { headers, signal: ctl.signal });
      if (!r.ok) throw new Error(url + ' → ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  async function desdeSupabase() {
    const h = { apikey: cfg.anonKey, Accept: 'application/json' };
    const base = cfg.url.replace(/\/+$/, '') + '/rest/v1/';
    const [productos, temporadas] = await Promise.all([
      pedir(base + 'productos?select=*&activo=eq.true&order=orden.asc', h),
      pedir(base + 'temporadas?select=*', h)
    ]);
    return { productos, temporadas };
  }

  async function obtener() {
    if (cfg.url && cfg.anonKey) {
      try {
        const inicio = Date.now();
        const d = await desdeSupabase().catch(e => {
          // pestaña en segundo plano: el navegador la congela y el límite salta tarde, aunque
          // Supabase haya respondido. Se pide otra vez para no mostrar precios viejos.
          if (Date.now() - inicio > TIMEOUT + 1000) return desdeSupabase();
          throw e;
        });
        try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) { /* sin espacio: no pasa nada */ }
        return d;
      } catch (e) {
        console.warn('[velma] Supabase no respondió, uso copia local:', e.message);
        try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c && c.productos) return c; } catch (e2) { /* sin copia */ }
      }
    }
    return pedir('contenido.json', {});
  }

  /* ---------- tarjetas ---------- */
  function foto(p) {
    const src = p.imagen_url || 'img/vitrina.jpg';
    const dim = (p.imagen_w && p.imagen_h) ? ` width="${p.imagen_w}" height="${p.imagen_h}"` : '';
    const pos = p.imagen_pos ? ` style="object-position:${esc(p.imagen_pos)}"` : '';
    return `<img src="${esc(src)}"${dim} alt="${esc(p.imagen_alt)}" loading="lazy" decoding="async"${pos}>`;
  }
  const titulo = p => esc(p.titulo) + (p.titulo_em ? ` <em>${esc(p.titulo_em)}</em>` : '');
  const atributos = p => `data-id="${esc(p.id)}" data-name="${esc(p.nombre)}" data-price="${Number(p.precio)}"`;

  function tarjeta(p) {
    return `<article class="card ui" ${atributos(p)}>
  <button class="ph" type="button" data-open>${foto(p)}<span class="ph__hint">Ver detalle</span></button>
  <div class="cb"><h4>${titulo(p)}</h4><p class="desc">${esc(p.descripcion)}</p><div class="buy"><span class="price">${soles(p.precio)}</span><div class="qty"></div></div></div>
</article>`;
  }

  function tarjetaGrande(p) {
    const datos = (p.datos || []).slice(0, 3).map(([k, v]) => `<li><b>${esc(v)}</b><span>${esc(k)}</span></li>`).join('');
    return `<article class="card card--feature ui" ${atributos(p)}>
  <button class="ph" type="button" data-open>${foto(p)}<span class="ph__hint">Ver detalle</span></button>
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
      const g = cont.dataset.grupo;
      const items = productos.filter(p => p.grupo === g).sort((a, b) => (a.orden || 0) - (b.orden || 0));
      if (!items.length) {
        const grupo = cont.closest('.group');
        const chip = q(`.chip[href="#${grupo ? grupo.id : ''}"]`);
        if (chip) chip.remove();
        if (grupo) grupo.remove();
        return;
      }
      const grandes = items.filter(p => p.destacado), normales = items.filter(p => !p.destacado);
      cont.innerHTML = grandes.map(tarjetaGrande).join('') +
        (cont.classList.contains('grid') ? normales.map(tarjeta).join('')
          : normales.length ? `<div class="grid">${normales.map(tarjeta).join('')}</div>` : '');
    });
    // los grupos pueden quedar vacíos si todo está desactivado
    qa('.groups-pair').forEach(par => { if (!q('.group', par)) par.remove(); });
  }

  /* ---------- detalle (ventana del producto) para app.js ---------- */
  function prepararDetalles(productos) {
    const out = {};
    productos.forEach(p => {
      out[p.id] = {
        etiqueta: p.etiqueta || '',
        descripcion: p.descripcion_larga || '',
        datos: (p.datos || []).map(([k, v]) => [esc(k), esc(v)]),
        ingredientes: (p.ingredientes || []).map(esc),
        alergenos: esc(p.alergenos || ''),
        nota: esc(p.nota || '')
      };
    });
    window.VELMA_DETALLES = out;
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

  function quitarTemporada() {
    const escena = q('#temporada');
    if (escena) escena.remove();
    qa('a[href="#temporada"]').forEach(a => a.closest('li') ? a.closest('li').remove() : a.remove());
    qa('.dots button').forEach(b => {
      if (q('span', b) && q('span', b).hasAttribute('data-temp-menu')) {
        const regla = b.nextElementSibling;
        if (regla && regla.classList.contains('rule')) regla.remove();
        b.remove();
      }
    });
    // los botones “ir a la escena N” se vuelven a numerar
    const escenas = qa('.scene');
    qa('[data-go]').forEach(el => {
      const h = el.getAttribute('href');
      if (!h || h.length < 2) return;
      const dest = document.getElementById(h.slice(1));
      const sc = dest && dest.closest('.scene');
      if (sc) el.dataset.go = escenas.indexOf(sc);
    });
    qa('.dots button').forEach((b, i) => { b.dataset.go = i; b.firstChild.nodeValue = String(i + 1); });
    const carta = q('#carta');
    if (carta) { carta.dataset.next = 'ver cómo pedir'; const s = q('.next-hint span', carta); if (s) s.textContent = 'Sigue bajando para ver cómo pedir'; }
    const dur = q('#como-pedir'); if (dur) dur.dataset.prev = 'volver a la carta';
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
    const h2 = q('[data-temp="titulo"]');
    if (h2) h2.innerHTML = esc(t.titulo) + (t.titulo_em ? `<br><em>${esc(t.titulo_em)}</em>` : '');
    // la carta invita a seguir bajando hacia la temporada
    const et = t.etiqueta || '', destino = /^edici[oó]n/i.test(et) ? 'la ' + et[0].toLowerCase() + et.slice(1) : /^especial/i.test(et) ? 'el ' + et[0].toLowerCase() + et.slice(1) : (t.nombre_menu || 'la temporada');
    const carta = q('#carta');
    if (carta) { carta.dataset.next = 'ver ' + destino; txt('#carta .next-hint > span:not(.bar)', 'Sigue bajando para ver ' + destino); }
    const gar = q('.xmas-garland'), ado = q('.xmas-ornament');
    if (gar) gar.src = t.guirnalda_url || T.imagen(t.diseno, 'guirnalda');
    if (ado) ado.src = t.adorno_url || T.imagen(t.diseno, 'adorno');
    const c = T.colores(t), d = T.diseno(t.diseno), poner = (k, v) => document.documentElement.style.setProperty('--xm-' + k, v);
    poner('main', c.principal); poner('accent', c.acento); poner('bg', c.fondo);
    poner('bg2', T.mezcla(c.fondo, '#000000', 78)); poner('bg3', T.mezcla(c.fondo, '#000000', 55)); poner('dark', T.mezcla(c.fondo, '#000000', 60));
    c.tarjetas.forEach((x, i) => poner('c' + (i + 1), x));
    if (d.cae && d.cae !== '❄') poner('cae', T.mezcla(c.acento, '#FFFFFF', 70));
    window.VELMA_TEMPORADA = { cae: t.animacion === false ? '' : d.cae, campana: !!d.campana && t.animacion !== false };
  }

  /* ---------- arranque ---------- */
  function cargarApp() {
    const s = document.createElement('script');
    s.src = 'app.js?v=9';
    document.body.appendChild(s);
  }

  obtener().then(datos => {
    const productos = (datos.productos || []).filter(p => p.activo !== false);
    const conProductos = id => productos.some(p => p.temporada_id === id);
    const vista = previa && (datos.temporadas || []).find(t => t.id === previa);
    const temporada = vista || T.elegir(datos.temporadas, conProductos);
    const visibles = productos.filter(p => p.seccion !== 'temporada' || (temporada && p.temporada_id === temporada.id));

    if (temporada) dibujarTemporada(temporada); else quitarTemporada();
    if (vista) avisoPrevia(vista);
    dibujarGrupos(visibles);
    prepararDetalles(visibles);
  }).catch(err => {
    console.error('[velma] no se pudo cargar el contenido:', err);
    qa('[data-grupo]').forEach(c => { c.innerHTML = '<p class="desc">No pudimos cargar la carta. Recarga la página.</p>'; });
    window.VELMA_DETALLES = {};
  }).then(cargarApp);
})();
