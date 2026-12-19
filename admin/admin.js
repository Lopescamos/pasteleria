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
const T = window.VELMA_TEMPORADAS; // diseños y fechas: js/temporadas.js

let sesion = null;
let productos = [];
let temporadas = [];
let tempVista = '';      // temporada elegida en la pestaña Productos
let tempEditando = null; // temporada abierta en el formulario (null = nueva)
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
  if (/duplicate key|23505/i.test(m)) return 'Ya existe uno con ese nombre. Cámbialo un poco.';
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
  return { blob, tipo, ext: tipo === 'image/png' ? 'png' : 'jpg', w: c.width, h: c.height, mini: caja ? null : await reducir(c, 560) };
}
/* Las tarjetas de la carta usan una copia de 560 px, unas tres veces más liviana: la página abre
   antes en el celular y la transferencia gratis de Supabase alcanza para muchas más visitas. */
function reducir(c, ancho) {
  const m = document.createElement('canvas'), k = Math.min(1, ancho / c.width), x = m.getContext('2d');
  m.width = Math.round(c.width * k); m.height = Math.round(c.height * k);
  x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, m.width, m.height);
  return new Promise(r => m.toBlob(r, 'image/jpeg', .8));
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
    [productos, temporadas] = await Promise.all([
      api('productos?select=*&order=orden.asc'),
      api('temporadas?select=*')
    ]);
    pintarLista(); cerrarTemporada();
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
  const t = seccion === 'temporada' && temporadas.find(x => x.id === tempVista);
  const propio = t && (g === 'vendido' ? t.destacados_titulo : t.mesa_titulo);
  if (propio) return propio;
  return GRUPOS[seccion].find(x => x[0] === g)[1];
}
const delGrupo = (s, g, temp = tempVista) => productos
  .filter(p => p.seccion === s && p.grupo === g && (s !== 'temporada' || p.temporada_id === temp)).sort((a, b) => a.orden - b.orden);

/* ---------- temporadas: orden y estado ---------- */
const visiblesDe = id => productos.filter(p => p.temporada_id === id && p.activo !== false).length;
const laVigente = () => T.elegir(temporadas, visiblesDe);
const ordenadas = () => [...temporadas].sort((a, b) => T.rango(a)[0].localeCompare(T.rango(b)[0]) || a.nombre_menu.localeCompare(b.nombre_menu));
const opcionesTemporada = id => ordenadas().map(t => `<option value="${esc(t.id)}"${t.id === id ? ' selected' : ''}>${esc(t.nombre_menu)}</option>`).join('');
const fechaCorta = f => new Date(f + 'T12:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' });
function fechasTexto(t) {
  const [a, b] = T.rango(t);
  return a && b ? `Del ${fechaCorta(a)} al ${fechaCorta(b)}` : a ? 'Desde el ' + fechaCorta(a) : b ? 'Hasta el ' + fechaCorta(b) : 'Sin fechas';
}
function estado(t) {
  if (!t.activa) return ['Apagada', ''];
  const hoy = T.hoy(), [a, b] = T.rango(t), v = laVigente();
  if (b && b < hoy) return ['Ya terminó', ''];
  if (!visiblesDe(t.id)) return ['Le faltan productos', 'ojo'];
  if (a && a > hoy) return ['Se enciende el ' + fechaCorta(a), ''];
  return v && v.id === t.id ? ['Se ve ahora en la página', 'ahora'] : [`Ahora se muestra ${v.nombre_menu}`, 'ojo'];
}

function pintarLista() {
  if (!temporadas.some(t => t.id === tempVista)) tempVista = (laVigente() || ordenadas()[0] || { id: '' }).id;
  $('#elige-temporada').hidden = seccion !== 'temporada';
  $('#sel-temporada').innerHTML = opcionesTemporada(tempVista);
  const cont = $('#lista');
  cont.innerHTML = GRUPOS[seccion].map(([g]) => {
    const items = delGrupo(seccion, g);
    const filas = items.map((p, i) => `
      <div class="fila${p.activo ? '' : ' off'}" data-id="${esc(p.id)}">
        <img src="${esc(urlVisible(p.imagen_mini || p.imagen_url))}" alt="" loading="lazy">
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

$('#sel-temporada').addEventListener('change', e => { tempVista = e.target.value; pintarLista(); });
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
  pintarLista(); pintarTemporadas();
});
async function mover(p, d) {
  const lista = delGrupo(p.seccion, p.grupo, p.temporada_id), i = lista.indexOf(p), j = i + d;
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
function actualizarDestacado() {
  const temp = fp.seccion.value === 'temporada';
  $('#lbl-temporada').hidden = !temp;
  $('#fs-destacado').hidden = !(temp && fp.grupo.value === 'vendido');
}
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
  const d = p || { seccion, temporada_id: tempVista, grupo: GRUPOS[seccion][0][0], activo: true, datos: [], ingredientes: [], destacado: false };
  fp.seccion.value = d.seccion; fp.temporada_id.innerHTML = opcionesTemporada(d.temporada_id || tempVista); llenarGrupos(d.seccion, d.grupo);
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
function idLibre(nombre, lista = productos) {
  const base = slug(nombre); let id = base, n = 2;
  while (lista.some(p => p.id === id)) id = base + '-' + n++;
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
  const sec = fp.seccion.value, grupo = fp.grupo.value, temp = sec === 'temporada' ? fp.temporada_id.value : null;
  if (sec === 'temporada' && !temp) return mostrarError('#prod-error', 'Primero crea una temporada.');
  if (!editando && !fotoNueva) return mostrarError('#prod-error', 'Sube una foto del producto.');

  btn.disabled = true;
  try {
    const id = editando ? editando.id : idLibre(nombre);
    const fila = {
      id, seccion: sec, temporada_id: temp, grupo, activo: fp.activo.checked,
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
    fila.orden = (editando && editando.seccion === sec && editando.grupo === grupo && editando.temporada_id === temp)
      ? editando.orden : delGrupo(sec, grupo, temp).reduce((m, x) => Math.max(m, x.orden), 0) + 1;
    if (fotoNueva) {
      const archivo = nombreArchivo(id, fotoNueva.ext);
      [fila.imagen_url, fila.imagen_mini] = await Promise.all([
        subirImagen(fotoNueva.blob, `productos/${archivo}`, fotoNueva.tipo),
        subirImagen(fotoNueva.mini, `productos/mini-${archivo}`, 'image/jpeg')
      ]);
      fila.imagen_w = fotoNueva.w; fila.imagen_h = fotoNueva.h;
    }
    if (editando) Object.assign(editando, await guardarFila('productos', 'id=eq.' + encodeURIComponent(id), fila));
    else productos.push((await api('productos', { method: 'POST', body: fila, prefer: 'return=representation' }))[0]);
    dlg.close(); seccion = sec; if (temp) tempVista = temp;
    $$('#seg-seccion button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.seccion === sec)));
    pintarLista(); pintarTemporadas();
    const v = laVigente();
    aviso(!fila.activo ? 'Guardado, pero oculto.' : !temp || (v && v.id === temp) ? 'Guardado. Ya se ve en la página.' : 'Guardado. Se verá cuando llegue su temporada.');
  } catch (err) { mostrarError('#prod-error', traducir(err.message)); }
  finally { btn.disabled = false; }
});

$('#borrar').addEventListener('click', async () => {
  if (!editando) return;
  if (!confirm(`¿Eliminar «${editando.nombre}»?\n\nNo se puede deshacer. Si solo quieres ocultarlo, usa “Visible en la página”.`)) return;
  try {
    await api('productos?id=eq.' + encodeURIComponent(editando.id), { method: 'DELETE' });
    productos = productos.filter(p => p !== editando);
    dlg.close(); pintarLista(); pintarTemporadas(); aviso('Producto eliminado');
  } catch (err) { mostrarError('#prod-error', err.message); }
});

/* =========================================================
   TEMPORADAS
   ========================================================= */
const ft = $('#form-temporada');
const CAMPOS_TEXTO = ['etiqueta', 'titulo', 'titulo_em', 'texto', 'fantasma', 'destacados_titulo', 'destacados_nota', 'mesa_titulo', 'mesa_nota'];
const SLOTS = { guirnalda_url: 'guirnalda', adorno_url: 'adorno' };
let fotosTemp = {};        // clave → imagen procesada | null (volver a la del diseño)
let coloresTemp = {};      // clave → '#rrggbb' | null (el del diseño)
let procesando = {};       // clave → promesa de la foto que se está procesando (false = falló)
const turnoTemp = { guirnalda_url: 0, adorno_url: 0 };
let tocados = new Set();   // textos que ella ya escribió: no se pisan con los de ejemplo
let eligioDiseno = false;  // si lo eligió a mano, el nombre ya no lo cambia

function pintarTemporadas() {
  $('#temporadas').innerHTML = ordenadas().map(t => {
    const [txt, cls] = estado(t), n = visiblesDe(t.id);
    return `<article class="temp" data-id="${esc(t.id)}">
      <div class="temp__arte" style="background:${T.colores(t).fondo}">
        <img class="g" src="${esc(urlVisible(t.guirnalda_url || T.imagen(t.diseno, 'guirnalda')))}" alt="">
        <img class="a" src="${esc(urlVisible(t.adorno_url || T.imagen(t.diseno, 'adorno')))}" alt="">
      </div>
      <div class="temp__cuerpo">
        <h3>${esc(t.nombre_menu)}</h3>
        <span class="sub">${esc(fechasTexto(t))} · ${n} producto${n === 1 ? '' : 's'}</span>
        <span class="estado ${cls}">${esc(txt)}</span>
        <div class="temp__acc">
          <label class="check"><input type="checkbox" data-activa ${t.activa ? 'checked' : ''}> Activada</label>
          <button class="btn btn--ghost btn--sm" type="button" data-editar>Editar</button>
          <button class="btn btn--ghost btn--sm" type="button" data-productos>Productos</button>
          <a class="btn btn--ghost btn--sm" href="../?temporada=${encodeURIComponent(t.id)}" target="_blank" rel="noopener">Vista previa</a>
        </div>
      </div>
    </article>`;
  }).join('') || '<div class="vacio">Aún no hay temporadas.</div>';
}
function cerrarTemporada() {
  ft.hidden = true; $('#temp-vista-lista').hidden = false;
  Object.keys(turnoTemp).forEach(k => turnoTemp[k]++); procesando = {};
  pintarTemporadas();
}

$('#temporadas').addEventListener('click', e => {
  const card = e.target.closest('.temp'), t = card && temporadas.find(x => x.id === card.dataset.id); if (!t) return;
  if (e.target.closest('[data-editar]')) abrirTemporada(t);
  if (e.target.closest('[data-productos]')) { tempVista = t.id; $('#seg-seccion [data-seccion=temporada]').click(); $('[data-tab=productos]').click(); }
});
$('#temporadas').addEventListener('change', async e => {
  if (!e.target.matches('[data-activa]')) return;
  const t = temporadas.find(x => x.id === e.target.closest('.temp').dataset.id);
  try { Object.assign(t, await guardarFila('temporadas', 'id=eq.' + encodeURIComponent(t.id), { activa: e.target.checked })); aviso(t.nombre_menu + ': ' + estado(t)[0].toLowerCase()); }
  catch (err) { aviso(err.message, true); }
  pintarTemporadas();
});
$('#nueva-temporada').addEventListener('click', () => abrirTemporada(null));
$('#temp-volver').addEventListener('click', cerrarTemporada);

/* ---------- formulario ---------- */
$('#disenos').innerHTML = Object.entries(T.DISENOS).map(([k, d]) =>
  `<label class="diseno" style="background:${d.fondo}"><img class="g" src="../${T.imagen(k, 'guirnalda')}" alt="" loading="lazy"><input type="radio" name="diseno" value="${k}"><span>${esc(d.nombre)}</span></label>`).join('');

function abrirTemporada(t) {
  tempEditando = t; tocados = new Set(); eligioDiseno = !!t;
  fotosTemp = {}; procesando = {}; Object.keys(turnoTemp).forEach(k => turnoTemp[k]++);
  const d = t || { activa: false, animacion: true, diseno: 'celebracion', cuando: 'anual', destacados_titulo: 'Lo más vendido', destacados_nota: 'Edición limitada', mesa_titulo: 'Más para tu mesa', mesa_nota: 'Con 48 h de aviso' };
  $('#temp-titulo').textContent = t ? 'Editar ' + t.nombre_menu : 'Nueva temporada';
  $('#borrar-temporada').hidden = !t;
  ft.nombre_menu.value = d.nombre_menu || '';
  ft.activa.checked = !!d.activa; ft.animacion.checked = d.animacion !== false;
  ft.fecha_inicio.value = d.fecha_inicio || ''; ft.fecha_fin.value = d.fecha_fin || '';
  CAMPOS_TEXTO.forEach(k => { ft[k].value = d[k] || ''; });
  coloresTemp = { color_fondo: d.color_fondo || null, color_principal: d.color_principal || null, color_acento: d.color_acento || null };
  $$('.img-slot input[type=file]', ft).forEach(i => { i.value = ''; });
  $('details', ft).open = !!(d.guirnalda_url || d.adorno_url || Object.values(coloresTemp).some(Boolean));
  ft.diseno.value = T.DISENOS[d.diseno] ? d.diseno : 'celebracion';
  ft.cuando.value = d.cuando;
  $('#temp-reconocida').textContent = t ? 'Puedes cambiarlo cuando quieras; tus textos se conservan.' : 'Escribe arriba el nombre de la fecha y elegimos el diseño, o escoge uno.';
  mostrarError('#temp-error', '');
  aplicarDiseno(false);
  $('#temp-vista-lista').hidden = true; ft.hidden = false; scrollTo(0, 0);
  if (!t) ft.nombre_menu.focus();
}

/* muestra lo que trae el diseño elegido; en una temporada nueva también propone textos y fechas */
function aplicarDiseno(proponer) {
  const k = ft.diseno.value, d = T.diseno(k), auto = $('option[value=auto]', ft.cuando);
  auto.hidden = auto.disabled = !d.fechas;
  auto.textContent = d.fechas ? `Las de siempre: ${d.cuando}, cada año` : '';
  if (proponer && d.fechas) ft.cuando.value = 'auto';
  else if (!d.fechas && ft.cuando.value !== 'unica' && ft.cuando.value !== 'siempre') ft.cuando.value = 'anual';
  if (proponer) Object.entries(d.textos).forEach(([c, v]) => { if (!tocados.has(c)) ft[c].value = v; });
  $$('.img-slot[data-slot]', ft).forEach(s => {
    const c = s.dataset.slot;
    if (fotosTemp[c]) return;
    const propia = c in fotosTemp ? null : tempEditando && tempEditando[c];
    $('.slot-prev', s).src = urlVisible(propia || T.imagen(k, SLOTS[c]));
  });
  $$('.color-slot', ft).forEach(s => { const c = s.dataset.color; $('input', s).value = (coloresTemp[c] || d[c.replace('color_', '')]).toLowerCase(); });
  pintarCuando();
}
function pintarCuando() {
  const c = ft.cuando.value, conFechas = c === 'anual' || c === 'unica';
  $('#temp-fechas').hidden = !conFechas;
  ft.fecha_inicio.required = ft.fecha_fin.required = c === 'anual';
  const t = { diseno: ft.diseno.value, cuando: c, fecha_inicio: ft.fecha_inicio.value, fecha_fin: ft.fecha_fin.value };
  $('#temp-cuando').textContent = c === 'siempre' ? 'Se verá mientras esté activada.' : T.rango(t).some(Boolean) ? fechasTexto(t) + (c === 'unica' ? '.' : ', y así cada año.') : '';
}
ft.nombre_menu.addEventListener('input', () => {
  if (eligioDiseno) return;
  const k = T.reconocer(ft.nombre_menu.value) || 'celebracion';
  $('#temp-reconocida').textContent = k === 'celebracion' ? 'No tenemos un diseño para esa fecha: usaremos el de celebración, o escoge otro.' : `Listo: pusimos el diseño de ${T.diseno(k).nombre}.`;
  if (k !== ft.diseno.value) { ft.diseno.value = k; aplicarDiseno(true); }
});
$('#disenos').addEventListener('change', () => { eligioDiseno = true; aplicarDiseno(!tempEditando); });
CAMPOS_TEXTO.forEach(k => ft[k].addEventListener('input', () => tocados.add(k)));
[ft.cuando, ft.fecha_inicio, ft.fecha_fin].forEach(x => x.addEventListener('change', pintarCuando));

$$('.img-slot[data-slot]', ft).forEach(s => {
  const k = s.dataset.slot, caja = k === 'guirnalda_url' ? [2880, 320] : [320, 320];
  $('input[type=file]', s).addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const mio = ++turnoTemp[k];
    procesando[k] = (async () => {
      try {
        const r = await procesar(f, { caja, tipo: 'image/png' });
        if (mio !== turnoTemp[k]) return true;
        fotosTemp[k] = r; $('.slot-prev', s).src = URL.createObjectURL(r.blob); mostrarError('#temp-error', '');
        return true;
      } catch (err) {
        if (mio !== turnoTemp[k]) return true;
        e.target.value = ''; mostrarError('#temp-error', err.message);
        delete procesando[k];
        return false;
      }
    })();
  });
  $('[data-reset]', s).addEventListener('click', () => {
    turnoTemp[k]++; fotosTemp[k] = null; $('input[type=file]', s).value = ''; aplicarDiseno(false);
  });
});
$$('.color-slot', ft).forEach(s => {
  const k = s.dataset.color, inp = $('input', s);
  inp.addEventListener('input', () => { coloresTemp[k] = inp.value; });
  $('[data-reset]', s).addEventListener('click', () => { coloresTemp[k] = null; aplicarDiseno(false); });
});

ft.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('button[type=submit]', ft), t = tempEditando; mostrarError('#temp-error', ''); btn.disabled = true;
  try {
    if ((await Promise.all(Object.values(procesando))).includes(false)) return;
    const cuando = ft.cuando.value, conFechas = cuando === 'anual' || cuando === 'unica';
    const ini = conFechas && ft.fecha_inicio.value || null, fin = conFechas && ft.fecha_fin.value || null;
    const nombre = limpio(ft.nombre_menu.value);
    if (!nombre) throw new Error('Escribe el nombre de la fecha.');
    if (cuando === 'unica' && ini && fin && fin < ini) throw new Error('La fecha “Hasta” no puede ser anterior a “Desde”.');
    const fila = { nombre_menu: nombre, diseno: ft.diseno.value, activa: ft.activa.checked, animacion: ft.animacion.checked, cuando, fecha_inicio: ini, fecha_fin: fin, ...coloresTemp };
    CAMPOS_TEXTO.forEach(k => { fila[k] = limpio(ft[k].value); });
    const id = t ? t.id : idLibre(nombre, temporadas);
    for (const [k, r] of Object.entries(fotosTemp)) fila[k] = r ? await subirImagen(r.blob, `temporadas/${nombreArchivo(id + '-' + SLOTS[k], r.ext)}`, r.tipo) : null;
    if (t) Object.assign(t, await guardarFila('temporadas', 'id=eq.' + encodeURIComponent(id), fila));
    else temporadas.push((await api('temporadas', { method: 'POST', body: { id, ...fila }, prefer: 'return=representation' }))[0]);
    tempVista = id; cerrarTemporada(); pintarLista();
    aviso(visiblesDe(id) ? 'Temporada guardada.' : 'Temporada guardada. Ahora agrega sus productos con el botón “Productos”.');
  } catch (err) { mostrarError('#temp-error', traducir(err.message)); }
  finally { btn.disabled = false; }
});

$('#borrar-temporada').addEventListener('click', async () => {
  const t = tempEditando; if (!t) return;
  const n = productos.filter(p => p.temporada_id === t.id).length;
  if (!confirm(`¿Eliminar «${t.nombre_menu}»${n ? ` y sus ${n} producto${n === 1 ? '' : 's'}` : ''}?\n\nNo se puede deshacer. Si solo quieres que no se vea, desmarca “Activada”.`)) return;
  try {
    const r = await api('temporadas?id=eq.' + encodeURIComponent(t.id), { method: 'DELETE', prefer: 'return=representation' });
    if (!r || !r.length) throw new Error('No se pudo eliminar: no tienes permiso o ya no existe.');
    temporadas = temporadas.filter(x => x !== t); productos = productos.filter(p => p.temporada_id !== t.id);
    cerrarTemporada(); pintarLista(); aviso('Temporada eliminada');
  } catch (err) { mostrarError('#temp-error', err.message); }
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
