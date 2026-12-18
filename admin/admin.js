/* =========================================================
   Panel de administración · Velma
   Habla directo con Supabase (Auth, PostgREST y Storage) por fetch,
   sin librerías. La seguridad la ponen las políticas RLS de
   supabase/schema.sql: aquí solo se edita lo que el servidor permita.
   ========================================================= */
(() => {
'use strict';

const cfg = window.SUPABASE_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const soles = n => 'S/ ' + Number(n).toFixed(2);
const limpio = s => String(s || '').replace(/[<>]/g, '').trim();
const opcional = s => limpio(s) || null;

const SESION = 'velma-admin-sesion';
const GRUPOS = {
  carta: [['tortas', 'Tortas enteras'], ['mostrador', 'Del mostrador'], ['tartas', 'Tartas']],
  temporada: [['vendido', 'Primer grupo (con tarjeta grande)'], ['mesa', 'Segundo grupo']]
};
const DEFECTO = { guirnalda_url: 'img/guirnalda.svg', adorno_url: 'img/adorno.svg' };
const COLOR_DEFECTO = { color_fondo: '#1f4b3a', color_principal: '#2f6b4f', color_acento: '#e5b96b' };

let sesion = null;
let productos = [];
let temporada = null;
let seccion = 'carta';
let editando = null;     // producto abierto en el editor (null = nuevo)
let fotoNueva = null;    // imagen ya procesada, pendiente de subir
let fotoLista = Promise.resolve(true); // termina cuando la foto elegida está procesada (false = falló)
let turnoFoto = 0;       // descarta fotos de un editor que ya se cerró

try { sesion = JSON.parse(localStorage.getItem(SESION)); } catch (e) { sesion = null; }

/* ---------- avisos ---------- */
let toastT = 0;
function aviso(msg, error) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'toast' + (error ? ' err' : ''); t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, error ? 6000 : 2800);
}
function mostrarError(id, msg) { const e = $(id); e.textContent = msg; e.hidden = !msg; }
function traducir(m) {
  m = String(m || '');
  if (/invalid login|invalid_credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/row-level security|permission denied|42501/i.test(m)) return 'No tienes permiso para guardar. Revisa que tu correo esté en la tabla admins.';
  if (/duplicate key|23505/i.test(m)) return 'Ya existe un producto con ese identificador. Cambia el nombre.';
  if (/failed to fetch|networkerror|load failed/i.test(m)) return 'Sin conexión con Supabase. Revisa tu internet e inténtalo otra vez.';
  if (/new password should be different/i.test(m)) return 'La nueva contraseña debe ser distinta a la actual.';
  if (/password should be at least/i.test(m)) return 'La contraseña es muy corta (mínimo 8 caracteres).';
  return m;
}

/* ---------- sesión (correo + contraseña) ---------- */
async function authPost(ruta, cuerpo, bearer) {
  const h = { apikey: cfg.anonKey, 'Content-Type': 'application/json' };
  if (bearer) h.Authorization = 'Bearer ' + bearer;
  const r = await fetch(cfg.url + '/auth/v1/' + ruta, { method: bearer ? 'PUT' : 'POST', headers: h, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || j.message || ('Error ' + r.status));
  return j;
}
function guardarSesion(j) {
  sesion = {
    access_token: j.access_token, refresh_token: j.refresh_token,
    expires_at: Date.now() + (j.expires_in || 3600) * 1000,
    email: (j.user && j.user.email) || (sesion && sesion.email) || ''
  };
  localStorage.setItem(SESION, JSON.stringify(sesion));
}
async function token() {
  if (!sesion) throw new Error('Sin sesión');
  if (Date.now() > sesion.expires_at - 60000) {
    try { guardarSesion(await authPost('token?grant_type=refresh_token', { refresh_token: sesion.refresh_token })); }
    catch (e) { cerrarSesion(); throw new Error('Tu sesión venció. Entra de nuevo.'); }
  }
  return sesion.access_token;
}
function cerrarSesion() {
  sesion = null; localStorage.removeItem(SESION);
  $('#app').hidden = true; $('#login').hidden = false;
}

/* ---------- API de datos ---------- */
async function api(ruta, { method = 'GET', body, prefer } = {}) {
  const h = { apikey: cfg.anonKey, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' };
  if (prefer) h.Prefer = prefer;
  const r = await fetch(cfg.url + '/rest/v1/' + ruta, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(traducir(j.message || j.hint || j.details || ('Error ' + r.status))); }
  return r.status === 204 ? null : r.json().catch(() => null);
}
const guardarFila = async (tabla, filtro, datos) => {
  const r = await api(`${tabla}?${filtro}`, { method: 'PATCH', body: datos, prefer: 'return=representation' });
  if (!r || !r.length) throw new Error('No se pudo guardar: no tienes permiso o el registro ya no existe.');
  return r[0];
};

async function subirImagen(blob, ruta, tipo) {
  const r = await fetch(`${cfg.url}/storage/v1/object/imagenes/${ruta}`, {
    method: 'POST',
    headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + await token(), 'Content-Type': tipo, 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
    body: blob
  });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(traducir(j.message || j.error || ('No se pudo subir la foto (' + r.status + ')'))); }
  return `${cfg.url}/storage/v1/object/public/imagenes/${ruta}`;
}

/* ---------- imágenes: se achican y ajustan en el navegador ---------- */
const urlVisible = u => !u ? '' : /^(https?:|blob:|data:)/.test(u) ? u : '../' + u;
function leerImagen(file) {
  return new Promise((ok, mal) => {
    const u = URL.createObjectURL(file), i = new Image();
    i.onload = () => { URL.revokeObjectURL(u); ok(i); };
    i.onerror = () => mal(new Error('No se pudo leer esa imagen. Prueba con JPG, PNG o WebP.'));
    i.src = u;
  });
}
async function procesar(file, { caja, maxAncho = 1280, tipo = 'image/jpeg' } = {}) {
  if (file.size > 12 * 1024 * 1024) throw new Error('La foto pesa más de 12 MB. Elige una más ligera.');
  if (file.type === 'image/svg+xml') {
    if (file.size > 300 * 1024) throw new Error('El SVG pesa demasiado (máximo 300 KB).');
    return { blob: file, tipo: file.type, ext: 'svg', w: null, h: null };
  }
  const img = await leerImagen(file), c = document.createElement('canvas'), ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  if (caja) {            // decoración: cabe entera dentro de la medida fija, sin recortes
    c.width = caja[0]; c.height = caja[1];
    const k = Math.min(c.width / img.width, c.height / img.height), w = img.width * k, h = img.height * k;
    ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  } else {               // producto: solo se limita el ancho
    const k = Math.min(1, maxAncho / img.width);
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    if (tipo === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0, c.width, c.height);
  }
  const blob = await new Promise(r => c.toBlob(r, tipo, .86));
  if (!blob) throw new Error('No se pudo preparar la imagen.');
  return { blob, tipo, ext: tipo === 'image/png' ? 'png' : 'jpg', w: c.width, h: c.height };
}
const nombreArchivo = (base, ext) => `${base}-${Date.now().toString(36)}.${ext}`;

/* ---------- entrar y salir ---------- */
async function entrar() {
  $('#login').hidden = true; $('#app').hidden = false;
  $('#who').textContent = sesion.email;
  await cargarTodo();
}
async function cargarTodo() {
  try {
    [productos, temporada] = await Promise.all([
      api('productos?select=*&order=orden.asc'),
      api('temporada?select=*&id=eq.1').then(r => r && r[0] || null)
    ]);
    pintarLista(); pintarTemporada();
  } catch (e) { aviso(e.message, true); }
}

$('#form-login').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = $('button', f);
  mostrarError('#login-error', ''); btn.disabled = true;
  try {
    guardarSesion(await authPost('token?grant_type=password', { email: f.email.value.trim(), password: f.password.value }));
    const esAdmin = await api('rpc/es_admin', { method: 'POST', body: {} });
    if (esAdmin !== true) { cerrarSesion(); throw new Error('Esta cuenta no tiene permiso para editar. Pídele a quien configuró el sitio que agregue tu correo.'); }
    f.password.value = '';
    await entrar();
  } catch (err) { mostrarError('#login-error', traducir(err.message)); }
  finally { btn.disabled = false; }
});
$('#salir').addEventListener('click', cerrarSesion);

/* ---------- pestañas ---------- */
$$('.tabs button').forEach(b => b.addEventListener('click', () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  ['productos', 'temporada', 'cuenta'].forEach(v => { $('#view-' + v).hidden = v !== b.dataset.tab; });
}));

/* =========================================================
   PRODUCTOS
   ========================================================= */
$$('#seg-seccion button').forEach(b => b.addEventListener('click', () => {
  seccion = b.dataset.seccion;
  $$('#seg-seccion button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  pintarLista();
}));

function tituloGrupo(g) {
  if (seccion === 'temporada' && temporada) {
    if (g === 'vendido' && temporada.destacados_titulo) return temporada.destacados_titulo;
    if (g === 'mesa' && temporada.mesa_titulo) return temporada.mesa_titulo;
  }
  return GRUPOS[seccion].find(x => x[0] === g)[1];
}
const delGrupo = (s, g) => productos.filter(p => p.seccion === s && p.grupo === g).sort((a, b) => a.orden - b.orden);

function pintarLista() {
  $('#aviso-temporada').hidden = seccion !== 'temporada';
  const cont = $('#lista');
  cont.innerHTML = GRUPOS[seccion].map(([g]) => {
    const items = delGrupo(seccion, g);
    const filas = items.map((p, i) => `
      <div class="fila${p.activo ? '' : ' off'}" data-id="${esc(p.id)}">
        <img src="${esc(urlVisible(p.imagen_url))}" alt="" loading="lazy">
        <div>
          <div class="nom">${esc(p.nombre)}${p.destacado ? '<span class="tag">Tarjeta grande</span>' : ''}${p.activo ? '' : '<span class="tag">Oculto</span>'}</div>
          <div class="sub">${soles(p.precio)} · ${esc(p.descripcion)}</div>
        </div>
        <div class="acc orden">
          <button class="mini" type="button" data-sube aria-label="Subir" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="mini" type="button" data-baja aria-label="Bajar" ${i === items.length - 1 ? 'disabled' : ''}>↓</button>
        </div>
        <div class="acc">
          <label class="check" style="margin:0"><input type="checkbox" data-activo ${p.activo ? 'checked' : ''} aria-label="Visible"> <span>Visible</span></label>
          <button class="btn btn--ghost btn--sm" type="button" data-editar>Editar</button>
        </div>
      </div>`).join('');
    return `<section class="grupo"><h3>${esc(tituloGrupo(g))} <small>${items.length} producto${items.length === 1 ? '' : 's'}</small></h3>${filas || '<div class="vacio">Aún no hay productos en este grupo.</div>'}</section>`;
  }).join('');
}

$('#lista').addEventListener('click', async e => {
  const fila = e.target.closest('.fila'); if (!fila) return;
  const p = productos.find(x => x.id === fila.dataset.id); if (!p) return;
  if (e.target.closest('[data-editar]')) return abrirEditor(p);
  if (e.target.closest('[data-sube]')) return mover(p, -1);
  if (e.target.closest('[data-baja]')) return mover(p, 1);
});
$('#lista').addEventListener('change', async e => {
  if (!e.target.matches('[data-activo]')) return;
  const p = productos.find(x => x.id === e.target.closest('.fila').dataset.id), v = e.target.checked;
  try { Object.assign(p, await guardarFila('productos', 'id=eq.' + encodeURIComponent(p.id), { activo: v })); aviso(v ? 'Ahora se ve en la página' : 'Oculto de la página'); }
  catch (err) { e.target.checked = !v; aviso(err.message, true); }
  pintarLista();
});
async function mover(p, d) {
  const lista = delGrupo(p.seccion, p.grupo), i = lista.indexOf(p), j = i + d;
  if (j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  try {
    for (const [k, x] of lista.entries()) if (x.orden !== k + 1) Object.assign(x, await guardarFila('productos', 'id=eq.' + encodeURIComponent(x.id), { orden: k + 1 }));
    aviso('Orden guardado');
  } catch (err) { aviso(err.message, true); await cargarTodo(); }
  pintarLista();
}

/* ---------- editor ---------- */
const dlg = $('#dlg-producto'), fp = $('#form-producto');
function llenarGrupos(sec, valor) {
  fp.grupo.innerHTML = GRUPOS[sec].map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
  fp.grupo.value = GRUPOS[sec].some(x => x[0] === valor) ? valor : GRUPOS[sec][0][0];
  actualizarDestacado();
}
function actualizarDestacado() { $('#fs-destacado').hidden = !(fp.seccion.value === 'temporada' && fp.grupo.value === 'vendido'); }
fp.seccion.addEventListener('change', () => llenarGrupos(fp.seccion.value));
fp.grupo.addEventListener('change', actualizarDestacado);

function pintarDatos(datos) {
  const d = (datos || []).slice(0, 4); while (d.length < 4) d.push(['', '']);
  $('#datos').innerHTML = d.map(([k, v]) => `<div class="dato"><input placeholder="Ej. Porciones" maxlength="24" value="${esc(k)}"><input placeholder="Ej. 12" maxlength="24" value="${esc(v)}"></div>`).join('');
}

function abrirEditor(p) {
  editando = p || null; fotoNueva = null; fotoLista = Promise.resolve(true); turnoFoto++;
  mostrarError('#prod-error', '');
  $('#dlg-titulo').textContent = p ? 'Editar producto' : 'Nuevo producto';
  $('#borrar').hidden = !p;
  const d = p || { seccion, grupo: GRUPOS[seccion][0][0], activo: true, datos: [], ingredientes: [], destacado: false };
  fp.seccion.value = d.seccion; llenarGrupos(d.seccion, d.grupo);
  for (const k of ['nombre', 'titulo', 'titulo_em', 'descripcion', 'imagen_alt', 'kicker', 'etiqueta', 'descripcion_larga', 'alergenos', 'nota']) fp[k].value = d[k] || '';
  fp.precio.value = d.precio != null ? d.precio : '';
  fp.activo.checked = d.activo !== false;
  fp.destacado.checked = !!d.destacado;
  fp.imagen_pos.value = d.imagen_pos || '';
  fp.ingredientes.value = (d.ingredientes || []).join('\n');
  pintarDatos(d.datos);
  $('#slot-foto .slot-prev').src = urlVisible(d.imagen_url) || '';
  $('#slot-foto input[type=file]').value = '';
  actualizarDestacado();
  dlg.showModal();
}
$('#nuevo').addEventListener('click', () => abrirEditor(null));
$$('[data-cerrar]', dlg).forEach(b => b.addEventListener('click', () => dlg.close()));

$('#slot-foto input[type=file]').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const turno = ++turnoFoto;
  fotoLista = (async () => {
    try {
      const r = await procesar(f);
      if (turno !== turnoFoto) return true;
      fotoNueva = r;
      $('#slot-foto .slot-prev').src = URL.createObjectURL(r.blob);
      mostrarError('#prod-error', '');
      return true;
    } catch (err) {
      if (turno !== turnoFoto) return true;
      fotoNueva = null; e.target.value = ''; mostrarError('#prod-error', err.message);
      fotoLista = Promise.resolve(true);
      return false;
    }
  })();
});

const slug = s => limpio(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'producto';
function idLibre(nombre) {
  const base = slug(nombre); let id = base, n = 2;
  while (productos.some(p => p.id === id)) id = base + '-' + n++;
  return id;
}

fp.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#guardar'); mostrarError('#prod-error', '');
  btn.disabled = true;
  const lista = await fotoLista;   // si la foto aún se está procesando, se espera
  btn.disabled = false;
  if (!lista || !dlg.open) return;
  const nombre = limpio(fp.nombre.value), precio = parseFloat(fp.precio.value);
  if (!nombre || !limpio(fp.titulo.value) || !limpio(fp.descripcion.value)) return mostrarError('#prod-error', 'Completa nombre, título y descripción.');
  if (!(precio >= 0)) return mostrarError('#prod-error', 'Escribe un precio válido.');
  const sec = fp.seccion.value, grupo = fp.grupo.value;
  if (!editando && !fotoNueva) return mostrarError('#prod-error', 'Sube una foto del producto.');

  btn.disabled = true;
  try {
    const id = editando ? editando.id : idLibre(nombre);
    const fila = {
      id, seccion: sec, grupo, activo: fp.activo.checked,
      nombre, titulo: limpio(fp.titulo.value), titulo_em: limpio(fp.titulo_em.value),
      descripcion: limpio(fp.descripcion.value), precio: Math.round(precio * 100) / 100,
      imagen_alt: limpio(fp.imagen_alt.value) || nombre, imagen_pos: fp.imagen_pos.value || null,
      destacado: sec === 'temporada' && grupo === 'vendido' && fp.destacado.checked,
      kicker: opcional(fp.kicker.value), etiqueta: opcional(fp.etiqueta.value),
      descripcion_larga: opcional(fp.descripcion_larga.value),
      datos: $$('.dato', dlg).map(r => $$('input', r).map(i => limpio(i.value))).filter(([k, v]) => k && v),
      ingredientes: fp.ingredientes.value.split('\n').map(limpio).filter(Boolean),
      alergenos: opcional(fp.alergenos.value), nota: opcional(fp.nota.value)
    };
    // orden: un producto nuevo (o que cambia de grupo) va al final de su grupo
    fila.orden = (editando && editando.seccion === sec && editando.grupo === grupo)
      ? editando.orden : delGrupo(sec, grupo).reduce((m, x) => Math.max(m, x.orden), 0) + 1;
    if (fotoNueva) {
      fila.imagen_url = await subirImagen(fotoNueva.blob, `productos/${nombreArchivo(id, fotoNueva.ext)}`, fotoNueva.tipo);
      fila.imagen_w = fotoNueva.w; fila.imagen_h = fotoNueva.h;
    }
    if (editando) Object.assign(editando, await guardarFila('productos', 'id=eq.' + encodeURIComponent(id), fila));
    else productos.push((await api('productos', { method: 'POST', body: fila, prefer: 'return=representation' }))[0]);
    dlg.close(); seccion = sec;
    $$('#seg-seccion button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.seccion === sec)));
    pintarLista(); aviso('Guardado. Ya se ve en la página.');
  } catch (err) { mostrarError('#prod-error', traducir(err.message)); }
  finally { btn.disabled = false; }
});

$('#borrar').addEventListener('click', async () => {
  if (!editando) return;
  if (!confirm(`¿Eliminar «${editando.nombre}»?\n\nNo se puede deshacer. Si solo quieres ocultarlo, usa “Visible en la página”.`)) return;
  try {
    await api('productos?id=eq.' + encodeURIComponent(editando.id), { method: 'DELETE' });
    productos = productos.filter(p => p !== editando);
    dlg.close(); pintarLista(); aviso('Producto eliminado');
  } catch (err) { mostrarError('#prod-error', err.message); }
});

/* =========================================================
   TEMPORADA
   ========================================================= */
const ft = $('#form-temporada');
const CAMPOS_TEXTO = ['nombre_menu', 'etiqueta', 'titulo', 'titulo_em', 'texto', 'fantasma', 'destacados_titulo', 'destacados_nota', 'mesa_titulo', 'mesa_nota'];
let fotosTemp = {};   // clave → imagen procesada | null (restablecer)
let coloresTemp = {}; // clave → '#rrggbb' | null
const procesando = {}; // clave → promesa de la foto que se está procesando (false = falló)

function pintarTemporada() {
  const t = temporada || { activa: false };
  ft.activa.checked = !!t.activa;
  ft.fecha_inicio.value = t.fecha_inicio || ''; ft.fecha_fin.value = t.fecha_fin || '';
  CAMPOS_TEXTO.forEach(k => { ft[k].value = t[k] || ''; });
  fotosTemp = {}; coloresTemp = {};
  $$('.img-slot[data-slot]', ft).forEach(s => {
    const k = s.dataset.slot;
    $('.slot-prev', s).src = urlVisible(t[k] || DEFECTO[k]);
    $('input[type=file]', s).value = '';
  });
  $$('.color-slot', ft).forEach(s => {
    const k = s.dataset.color; coloresTemp[k] = t[k] || null;
    $('input', s).value = t[k] || COLOR_DEFECTO[k];
  });
  mostrarError('#temp-error', '');
}

$$('.img-slot[data-slot]', ft).forEach(s => {
  const k = s.dataset.slot, caja = k === 'guirnalda_url' ? [2880, 320] : [320, 320];
  let turno = 0;
  $('input[type=file]', s).addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const mio = ++turno;
    procesando[k] = (async () => {
      try {
        const r = await procesar(f, { caja, tipo: 'image/png' });
        if (mio !== turno) return true;
        fotosTemp[k] = r; $('.slot-prev', s).src = URL.createObjectURL(r.blob); mostrarError('#temp-error', '');
        return true;
      } catch (err) {
        if (mio !== turno) return true;
        e.target.value = ''; mostrarError('#temp-error', err.message);
        delete procesando[k];
        return false;
      }
    })();
  });
  $('[data-reset]', s).addEventListener('click', () => {
    turno++; fotosTemp[k] = null; $('input[type=file]', s).value = ''; $('.slot-prev', s).src = urlVisible(DEFECTO[k]);
  });
});
$$('.color-slot', ft).forEach(s => {
  const k = s.dataset.color, inp = $('input', s);
  inp.addEventListener('input', () => { coloresTemp[k] = inp.value; });
  $('[data-reset]', s).addEventListener('click', () => { coloresTemp[k] = null; inp.value = COLOR_DEFECTO[k]; });
});

ft.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('button[type=submit]', ft); mostrarError('#temp-error', ''); btn.disabled = true;
  try {
    if ((await Promise.all(Object.values(procesando))).includes(false)) return;
    if (ft.fecha_inicio.value && ft.fecha_fin.value && ft.fecha_fin.value < ft.fecha_inicio.value) throw new Error('La fecha “Hasta” no puede ser anterior a “Desde”.');
    if (ft.activa.checked && !limpio(ft.nombre_menu.value)) throw new Error('Escribe el nombre que saldrá en el menú.');
    const fila = { id: 1, activa: ft.activa.checked, fecha_inicio: ft.fecha_inicio.value || null, fecha_fin: ft.fecha_fin.value || null };
    CAMPOS_TEXTO.forEach(k => { fila[k] = limpio(ft[k].value); });
    for (const [k, r] of Object.entries(fotosTemp)) {
      fila[k] = r ? await subirImagen(r.blob, `temporada/${nombreArchivo(k.replace('_url', ''), r.ext)}`, r.tipo) : null;
    }
    for (const k of Object.keys(COLOR_DEFECTO)) fila[k] = coloresTemp[k] || null;
    const res = await api('temporada?on_conflict=id', { method: 'POST', body: fila, prefer: 'resolution=merge-duplicates,return=representation' });
    temporada = res[0]; pintarTemporada(); pintarLista();
    aviso('Temporada guardada. Ya se ve en la página.');
  } catch (err) { mostrarError('#temp-error', traducir(err.message)); }
  finally { btn.disabled = false; }
});

/* =========================================================
   CUENTA
   ========================================================= */
$('#form-cuenta').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = $('button', f); mostrarError('#cuenta-error', ''); btn.disabled = true;
  try {
    await authPost('user', { password: f.nueva.value }, await token());
    f.reset(); aviso('Contraseña cambiada');
  } catch (err) { mostrarError('#cuenta-error', traducir(err.message)); }
  finally { btn.disabled = false; }
});

/* ---------- arranque ---------- */
if (!cfg.url || !cfg.anonKey) $('#sin-config').hidden = false;
else if (sesion) entrar().catch(() => cerrarSesion());
else $('#login').hidden = false;
})();
