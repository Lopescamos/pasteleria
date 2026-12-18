/* =========================================================
   Contenido editable: productos y temporada.
   1) Pide los datos a Supabase (si js/supabase-config.js está rellenado).
   2) Si falla o tarda, usa la última copia guardada y, si no hay, contenido.json.
   3) Dibuja la carta y la temporada y, al final, carga app.js.
   ========================================================= */
(function () {
  'use strict';
  const cfg = window.SUPABASE_CONFIG || {};
  const CACHE = 'velma-contenido-v1';
  const TIMEOUT = 4500;

  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const soles = n => 'S/ ' + Number(n).toFixed(2);
  const hoy = () => new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local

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
    const [productos, temp] = await Promise.all([
      pedir(base + 'productos?select=*&activo=eq.true&order=orden.asc', h),
      pedir(base + 'temporada?select=*&id=eq.1', h)
    ]);
    return { productos, temporada: temp[0] || null };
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
  function temporadaVigente(t) {
    if (!t || !t.activa) return false;
    const d = hoy();
    return (!t.fecha_inicio || d >= t.fecha_inicio) && (!t.fecha_fin || d <= t.fecha_fin);
  }

  function mezcla(hex, con, pct) { // pct = % del color original
    const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const a = n(hex), b = n(con);
    return '#' + a.map((v, i) => Math.round(v * pct / 100 + b[i] * (100 - pct) / 100).toString(16).padStart(2, '0')).join('');
  }
  const hexOk = c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);

  function quitarTemporada() {
    const escena = q('#navidad');
    if (escena) escena.remove();
    qa('a[href="#navidad"]').forEach(a => a.closest('li') ? a.closest('li').remove() : a.remove());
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
    const et = t.etiqueta || '', destino = /^edici[oó]n/i.test(et) ? 'la ' + et[0].toLowerCase() + et.slice(1) : (t.nombre_menu || 'la temporada');
    const carta = q('#carta');
    if (carta) { carta.dataset.next = 'ver ' + destino; txt('#carta .next-hint > span:not(.bar)', 'Sigue bajando para ver ' + destino); }
    const gar = q('.xmas-garland'), ado = q('.xmas-ornament');
    if (gar && t.guirnalda_url) gar.src = t.guirnalda_url;
    if (ado && t.adorno_url) ado.src = t.adorno_url;
    const s = document.documentElement.style;
    if (hexOk(t.color_principal)) s.setProperty('--xm-main', t.color_principal);
    if (hexOk(t.color_acento)) s.setProperty('--xm-accent', t.color_acento);
    if (hexOk(t.color_fondo)) {
      s.setProperty('--xm-bg', t.color_fondo);
      s.setProperty('--xm-bg2', mezcla(t.color_fondo, '#000000', 78));
      s.setProperty('--xm-bg3', mezcla(t.color_fondo, '#000000', 55));
      s.setProperty('--xm-dark', mezcla(t.color_fondo, '#000000', 60));
    }
  }

  /* ---------- arranque ---------- */
  function cargarApp() {
    const s = document.createElement('script');
    s.src = 'app.js?v=8';
    document.body.appendChild(s);
  }

  obtener().then(datos => {
    const productos = (datos.productos || []).filter(p => p.activo !== false);
    const temporada = datos.temporada;
    const hayTemporada = temporadaVigente(temporada);
    const visibles = productos.filter(p => p.seccion !== 'temporada' || hayTemporada);

    if (hayTemporada) dibujarTemporada(temporada); else quitarTemporada();
    dibujarGrupos(visibles);
    prepararDetalles(visibles);
  }).catch(err => {
    console.error('[velma] no se pudo cargar el contenido:', err);
    qa('[data-grupo]').forEach(c => { c.innerHTML = '<p class="desc">No pudimos cargar la carta. Recarga la página.</p>'; });
    window.VELMA_DETALLES = {};
  }).then(cargarApp);
})();
