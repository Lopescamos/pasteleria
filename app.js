/* =========================================================
   Velma · Pastelería — comportamiento
   Arranca solo, sin esperar a los datos: el menú, los enlaces y las escenas funcionan desde
   el primer momento. Cuando js/contenido.js termina de dibujar la carta, avisa con el evento
   “velma:contenido” y montar() engancha las tarjetas, el pedido y la temporada.
   Los datos del negocio (teléfono, horario…) están en js/negocio.js.
   ========================================================= */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, N = window.VELMA_NEGOCIO;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DESK = matchMedia('(min-width:1000px) and (min-aspect-ratio:1/1) and (min-height:560px)'); // la misma condición que en estilos.css
let W = innerWidth, H = innerHeight; // guardados: leerlos en medio de un cambio obliga a recalcular la página
addEventListener('resize', () => { W = innerWidth; H = innerHeight; });
const QOUT = 'cubic-bezier(.25,1,.5,1)', COUT = 'cubic-bezier(.33,1,.68,1)', CIN = 'cubic-bezier(.32,0,.67,0)', SPR = 'cubic-bezier(.34,1.56,.64,1)';
const soles = n => 'S/ ' + n.toFixed(2);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- títulos: cada letra en su span (para animar y colorear) ---------- */
const PAL = ['#D96A8C', '#9B7FD1', '#4E9E63', '#D89A12', '#E2795A'];
let pi = 0;
function splitText(el) {
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        [...part].forEach(c => {
          const s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
          s.style.setProperty('--hc', PAL[pi++ % PAL.length]); w.appendChild(s);
        });
        frag.appendChild(w);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
  });
  walk(el);
  juntar(el);
}
/* Letras sueltas pierden el ajuste entre pares (“Ve”, “To” quedan separadas): se mide y se devuelve */
function juntar(el) {
  const regla = document.createElement('canvas').getContext('2d'); // nueva cada vez: si no, sigue midiendo con la letra de reserva
  $$('.w', el).forEach(w => {
    const ch = $$('.ch', w); if (ch.length < 2) return;
    const s = getComputedStyle(ch[0]), mide = t => regla.measureText(t).width;
    regla.font = `${s.fontStyle} ${s.fontWeight} 100px ${s.fontFamily}`;
    for (let i = 1; i < ch.length; i++) {
      const a = ch[i - 1].textContent, b = ch[i].textContent, k = mide(a + b) - mide(a) - mide(b);
      ch[i].style.marginLeft = Math.abs(k) > .5 ? (k / 100).toFixed(4) + 'em' : '';
    }
  });
}
$$('.split').forEach(h => { if (!h.closest('[hidden]')) splitText(h); });
if (document.fonts) document.fonts.addEventListener('loadingdone', () => $$('.split').forEach(juntar));
$$('.word i').forEach((l, i) => l.style.setProperty('--hc', ['#F6C3D1', '#DCD0F4', '#CBE6CF', '#FBE7A6', '#FFD5BE'][i % 5]));

/* ---------- avisos breves ---------- */
const toast = $('.toast'), toastTxt = $('span', toast), toastBtn = $('button', toast);
let toastT = 0, toastHacer = null;
function avisar(texto, accion, hacer, ms = 8000) {
  clearTimeout(toastT);
  toast.hidden = false; toastTxt.textContent = texto; toastHacer = hacer || null;
  toastBtn.hidden = !accion; toastBtn.textContent = accion || '';
  const cerrar = () => { if (toast.matches(':hover, :focus-within')) toastT = setTimeout(cerrar, 2000); else toast.hidden = true; };
  toastT = setTimeout(cerrar, ms);
}
toastBtn.addEventListener('click', () => { clearTimeout(toastT); toast.hidden = true; if (toastHacer) toastHacer(); });
const anunciar = t => { $('#anuncio').textContent = t; };

/* =========================================================
   PEDIDO (bandeja) — se guarda en el navegador
   ========================================================= */
let cards = [], catalog = {}, detalles = {};
let order = store.get('velma-pedido') || {};
const quien = Object.assign({ nombre: '', dia: '' }, store.get('velma-datos'));
const tray = $('.tray'), trayPanel = $('.tray__panel'), trayList = $('.tray__list'), trayToggle = $('.tray__toggle');
const pNombre = $('#p-nombre'), pDia = $('#p-dia'), pNota = $('#p-nota');
const botones = new Map($$('[data-pedido] .pill__t').map(t => [t, t.innerHTML]));

const count = () => Object.keys(order).reduce((a, id) => a + (catalog[id] ? order[id] : 0), 0);
const total = () => Object.keys(order).reduce((a, id) => a + (catalog[id] ? catalog[id].precio * order[id] : 0), 0);
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const stepper = (id, q) => `<span class="step" role="group" aria-label="Cantidad de ${attr(catalog[id].nombre)}"><button type="button" data-dec="${id}" aria-label="Quitar uno">−</button><output>${q}</output><button type="button" data-inc="${id}" aria-label="Agregar uno">+</button></span>`;
const agregar = (id, txt) => `<button class="add" type="button" data-inc="${id}" aria-label="${txt}: ${attr(catalog[id].nombre)}">${txt}<svg aria-hidden="true"><use href="#i-plus"/></svg></button>`;

/* cambia el contenido sin que quien usa teclado pierda el lugar */
function pintar(box, html) {
  const a = document.activeElement, d = box.contains(a) ? a.dataset : null;
  box.innerHTML = html;
  if (!d) return;
  const busca = k => $(`[data-${k}="${CSS.escape(d.inc || d.dec || '')}"]`, box);
  (d.dec && busca('dec') || busca('inc') || $('button', box) || trayToggle).focus({ preventScroll: true });
}
function renderQty(card, pop) {
  const id = card.dataset.id, q = order[id] || 0, box = $('.qty', card);
  pintar(box, q ? stepper(id, q) : agregar(id, 'Agregar'));
  if (pop) box.firstElementChild.classList.add('pop');
}
function orderText() {
  const lineas = Object.keys(order).map(id => `• ${order[id]} × ${catalog[id].nombre} (${soles(catalog[id].precio * order[id])})`);
  const dia = pDia.value ? pDia.selectedOptions[0].textContent.replace(/^(Hoy|Mañana), /, '') : '';
  return `¡Hola ${N.nombre}! Quiero hacer este pedido:\n${lineas.join('\n')}\nTotal referencial: ${soles(total())}\n\nNombre: ${quien.nombre}\nDía de recojo: ${dia}`;
}
/* con algo agregado, los botones verdes del menú y del pie también envían el pedido */
function enlaces() {
  const n = count(), href = N.waLink(n ? orderText() : N.mensajes.general);
  $$('[data-send], [data-pedido]').forEach(a => { a.href = href; });
  botones.forEach((original, t) => { t.innerHTML = n ? `Enviar<span class="xs-hide"> pedido</span> (${n})` : original; });
}
/* solo se ofrecen días en que la tienda abre y da tiempo a prepararlo todo */
function renderDias() {
  const aviso = Math.max(0, ...Object.keys(order).map(id => catalog[id] ? catalog[id].aviso : 0)), dias = N.dias(aviso, 14);
  const html = '<option value="">Por coordinar</option>' + dias.map(d => `<option value="${d.valor}">${d.texto}</option>`).join('');
  if (pDia.dataset.de !== aviso + (dias[0] || {}).valor) { pDia.innerHTML = html; pDia.dataset.de = aviso + (dias[0] || {}).valor; }
  if (quien.dia && !dias.some(d => d.valor === quien.dia)) {
    quien.dia = ''; store.set('velma-datos', quien);
    if (count()) avisar(`El día que elegiste ya no alcanza: tu pedido necesita ${aviso} h de aviso.`);
  }
  pDia.value = quien.dia;
  pNota.hidden = !aviso;
  pNota.textContent = `Tu pedido se prepara con ${aviso} h de aviso.`;
}
function renderTray() {
  const n = count();
  tray.classList.toggle('show', n > 0); tray.inert = !n;
  document.body.classList.toggle('has-order', n > 0);
  if (!n) setTrayOpen(false);
  $('.tray__count').textContent = n;
  trayToggle.setAttribute('aria-label', `Ver pedido: ${n} ${n === 1 ? 'producto' : 'productos'}, ${soles(total())}`);
  $$('.tray__total').forEach(t => { t.textContent = soles(total()); });
  pintar(trayList, Object.keys(order).filter(id => catalog[id]).map(id =>
    `<li><span>${attr(catalog[id].nombre)}</span>${stepper(id, order[id])}<small>${soles(catalog[id].precio)} c/u</small></li>`).join(''));
  renderDias(); enlaces();
  store.set('velma-pedido', order);
}
function repintar() { cards.forEach(c => renderQty(c)); if (pm.id) renderPmQty(); renderTray(); }
function change(id, d) {
  if (!catalog[id]) return;
  order[id] = Math.max(0, (order[id] || 0) + d);
  const q = order[id]; if (!q) delete order[id];
  const card = cards.find(c => c.dataset.id === id);
  if (card) renderQty(card, true);
  if (pm.id === id) renderPmQty(true);
  renderTray();
  anunciar(q ? `${catalog[id].nombre}: ${q} en tu pedido. Total ${soles(total())}.` : `${catalog[id].nombre}: quitado de tu pedido.`);
  if (d > 0) { const c = $('.tray__count'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
}
function vaciar() {
  const antes = order; order = {}; repintar();
  avisar('Pedido vaciado.', 'Deshacer', () => { order = antes; repintar(); });
  if (document.activeElement === document.body) toastBtn.focus({ preventScroll: true });
}
function setTrayOpen(open) {
  if (open === tray.classList.contains('open')) return;
  tray.classList.toggle('open', open); trayPanel.inert = !open;
  trayToggle.setAttribute('aria-expanded', String(open));
}
pNombre.value = quien.nombre;
pNombre.addEventListener('input', () => { quien.nombre = pNombre.value.trim(); store.set('velma-datos', quien); enlaces(); });
pDia.addEventListener('change', () => { quien.dia = pDia.value; store.set('velma-datos', quien); enlaces(); });

/* al volver de WhatsApp, pregunta si ya lo envió: así no queda un pedido viejo para la próxima */
let enviado = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !enviado) return;
  enviado = false;
  if (count()) avisar('¿Ya enviaste tu pedido?', 'Sí, vaciarlo', vaciar, 14000);
});

document.addEventListener('click', e => {
  const t = e.target, inc = t.closest('[data-inc]'), dec = t.closest('[data-dec]');
  if (t.closest('[data-send], [data-pedido]') && count()) enviado = true;
  if (inc) change(inc.dataset.inc, 1);
  else if (dec) change(dec.dataset.dec, -1);
  else if (t.closest('[data-clear]')) vaciar();
  else if (t.closest('[data-close]')) closePm();
  else if (t.closest('.tray__toggle')) setTrayOpen(!tray.classList.contains('open'));
  else {
    if (!t.closest('.tray, .toast')) setTrayOpen(false);
    const card = t.closest('.card');
    if (card && !t.closest('.qty')) openPm(card);
  }
});

/* =========================================================
   VENTANA DE DETALLE: en computadora la foto crece desde la tarjeta;
   en celular es una hoja que sube y se cierra arrastrándola
   ========================================================= */
const pm = { el: $('.pm'), id: null, card: null, opener: null, turno: 0 };
const pmPanel = $('.pm__panel'), pmImg = $('.pm__img'), pmBack = $('.pm__backdrop'), pmClose = $('.pm__close'), pmBody = $('.pm__body');
const VENTANA = matchMedia('(min-width:720px)');
const PM_EASE = 'cubic-bezier(.22,1,.36,1)';
let pmAnim = [], vuelo = null;
const mover = (el, kf, o) => { const a = el.animate(kf, Object.assign({ easing: PM_EASE, fill: 'backwards' }, o)); pmAnim.push(a); return a; };
const fondo = quieto => $$('.stage, .tray, .fab, .skip').forEach(el => { el.inert = quieto || (el === tray && !count()); });

function renderPmQty(pop) {
  const id = pm.id, q = order[id] || 0, box = $('.pm__qty');
  pintar(box, q ? stepper(id, q) : agregar(id, 'Agregar al pedido'));
  if (pop) box.firstElementChild.classList.add('pop');
  const n = Math.max(1, q);
  $('.pm__wa').href = N.waLink(`¡Hola ${N.nombre}! Quiero pedir: ${n} × ${catalog[id].nombre} (${soles(catalog[id].precio * n)}).\n\nNombre: ${quien.nombre}\nDía de recojo:`);
}
function fillPm(card) {
  const id = card.dataset.id, d = detalles[id] || {}, img = $('.ph img', card), g = $('.ph', card).dataset.grande;
  pmImg.src = img.currentSrc || img.src; pmImg.alt = img.alt; pmImg.style.objectPosition = img.style.objectPosition || '';
  if (g) { // primero la que ya está en pantalla; la grande entra cuando termina de bajar
    const buena = new Image(); buena.src = g;
    buena.decode().then(() => { if (pm.id === id) pmImg.src = buena.src; }).catch(() => {});
  }
  $('.pm__badge').textContent = d.etiqueta || '';
  $('.pm__cat').textContent = $('h3', card.closest('.group')).textContent;
  $('.pm__title').innerHTML = $('h4', card).innerHTML;
  $('.pm__desc').textContent = d.descripcion || $('.desc', card).textContent;
  const datos = d.datos || [], ing = d.ingredientes || [];
  $('.pm__facts').innerHTML = datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('.pm__facts').hidden = !datos.length;
  $('.pm__ing').innerHTML = ing.map(x => `<li>${x}</li>`).join('');
  $('.pm__ing').hidden = $('.pm__h').hidden = !ing.length;
  $('.pm__note').innerHTML = (d.alergenos ? `<b>Contiene:</b> ${d.alergenos}. ` : '') + (d.nota || '');
  $('.pm__price').textContent = soles(catalog[id].precio);
  renderPmQty();
}
/* una copia de la foto vuela de un rectángulo a otro */
function volar(de, a, radioDe, radioA, ms) {
  const g = document.createElement('img');
  g.className = 'pm-ghost'; g.src = pmImg.src; g.alt = ''; g.style.objectPosition = pmImg.style.objectPosition;
  document.body.appendChild(g); vuelo = g;
  const caja = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  return mover(g, [{ ...caja(de), borderRadius: radioDe }, { ...caja(a), borderRadius: radioA }], { duration: ms, fill: 'both' });
}
function aterrizar() { if (vuelo) vuelo.remove(); vuelo = null; pmImg.style.opacity = ''; }
const radio = el => getComputedStyle(el).borderRadius;

function openPm(card) {
  if (pm.id || !catalog[card.dataset.id]) return;
  const turno = ++pm.turno;
  pmAnim.forEach(a => a.cancel()); pmAnim = []; aterrizar(); $$('.card.lifted').forEach(c => c.classList.remove('lifted'));
  Object.assign(pm, { id: card.dataset.id, card, opener: document.activeElement });
  pm.el.classList.toggle('pm--xmas', !!card.closest('.s-xmas'));
  fillPm(card);
  pm.el.hidden = false; root.classList.add('pm-open'); setTrayOpen(false); fondo(true);
  pmPanel.style.transform = ''; pmPanel.scrollTop = pmBody.scrollTop = 0;
  history.pushState({ pm: pm.id }, ''); // el botón Atrás del teléfono cierra la ventana en vez de salir de la página
  pmClose.focus({ preventScroll: true });
  if (RM) return;
  mover(pmBack, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  if (!VENTANA.matches) { mover(pmPanel, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 440 }); return; }
  const foto = $('.ph img', card), de = foto.getBoundingClientRect(), a = pmImg.getBoundingClientRect();
  card.classList.add('lifted'); pmImg.style.opacity = 0;
  mover(pmPanel, [{ opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 420 });
  $$('.pm-in', pm.el).filter(x => !x.hidden).forEach((x, i) => mover(x, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 110 + i * 32 }));
  volar(de, a, radio(foto.closest('.ph')), radio(pmImg), 480).onfinish = () => { if (pm.turno === turno) aterrizar(); };
}
function closePm() { if (!pm.id) return; if (history.state && history.state.pm) history.back(); else cerrarPm(); }
function cerrarPm() {
  if (!pm.id) return;
  const { card, opener } = pm, turno = ++pm.turno, desde = pmImg.getBoundingClientRect(), enVuelo = !!vuelo;
  pmAnim.forEach(a => a.cancel()); pmAnim = []; aterrizar();
  pm.id = pm.card = null;
  root.classList.remove('pm-open'); fondo(false);
  // se vuelve a la tarjeta de donde salió; un instante después, porque al retroceder el navegador suelta el foco
  const volver = opener && opener.isConnected && opener.closest('.card') ? opener : $('.ph', card);
  setTimeout(() => { if (!pm.id) volver.focus({ preventScroll: true }); }, 0);
  const fin = () => {
    if (pm.turno !== turno) return; // ya se abrió otra
    pmAnim.forEach(a => a.cancel()); pmAnim = []; aterrizar();
    pm.el.hidden = true; pmPanel.style.transform = ''; card.classList.remove('lifted');
  };
  if (RM) { fin(); return; }
  mover(pmBack, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'both' });
  if (!VENTANA.matches) {
    mover(pmPanel, [{ transform: pmPanel.style.transform || 'none' }, { transform: 'translateY(100%)' }], { duration: 260, easing: CIN, fill: 'both' }).onfinish = fin;
    return;
  }
  const foto = $('.ph img', card), hasta = foto.getBoundingClientRect(), seVe = hasta.width > 0 && hasta.bottom > 0 && hasta.top < H;
  const sale = mover(pmPanel, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.985)' }], { duration: 220, easing: CIN, fill: 'both' });
  if (!seVe || enVuelo) { sale.onfinish = fin; return; }
  pmImg.style.opacity = 0; card.classList.add('lifted');
  volar(desde, hasta, radio(pmImg), radio(foto.closest('.ph')), 360).onfinish = fin;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (pm.id) closePm(); else if (tray.classList.contains('open')) { setTrayOpen(false); trayToggle.focus(); } } });

/* arrastrar la hoja hacia abajo para cerrarla (celular) */
let asaY = null, asaD = 0, asaT = 0;
pmPanel.addEventListener('touchstart', e => {
  asaY = VENTANA.matches || pmPanel.scrollTop > 0 || e.touches.length > 1 ? null : e.touches[0].clientY; asaD = 0; asaT = e.timeStamp;
}, { passive: true });
pmPanel.addEventListener('touchmove', e => {
  if (asaY === null) return;
  const d = e.touches[0].clientY - asaY;
  if (d <= 0 && !asaD) { asaY = null; return; } // está leyendo hacia abajo: es scroll normal
  if (e.cancelable) e.preventDefault();
  asaD = Math.max(1, d); pmPanel.style.transform = `translateY(${asaD}px)`;
}, { passive: false });
const suelta = e => {
  if (asaY === null || !asaD) { asaY = null; return; }
  asaY = null;
  if (asaD > 130 || asaD / Math.max(1, e.timeStamp - asaT) > .55) { closePm(); return; }
  const de = pmPanel.style.transform; pmPanel.style.transform = '';
  if (!RM) mover(pmPanel, [{ transform: de }, { transform: 'none' }], { duration: 320 });
};
pmPanel.addEventListener('touchend', suelta); pmPanel.addEventListener('touchcancel', suelta);

/* el globo del botón flotante aparece una sola vez por visita */
const fab = $('.fab');
if (!sessionStorage.getItem('velma-globo')) setTimeout(() => {
  if (count() || pm.id) return;
  try { sessionStorage.setItem('velma-globo', '1'); } catch (e) {}
  fab.classList.add('tip'); setTimeout(() => fab.classList.remove('tip'), 3500);
}, 6000);

/* ---------- video: se descarga recién cuando se va a ver ---------- */
const video = $('.vid video'), playBtn = $('.vid .play');
const ahorra = navigator.connection && navigator.connection.saveData;
let userPaused = false, enPausa = true;
const setPlayUI = () => {
  const p = video.paused;
  if (p === enPausa) return;
  enPausa = p;
  playBtn.setAttribute('aria-label', p ? 'Reproducir video' : 'Pausar video');
  playBtn.innerHTML = p
    ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2l7 4-7 4z" fill="currentColor"/></svg><span>Ver</span>'
    : '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor"/></svg><span>Pausa</span>';
};
const playVideo = () => { if (!userPaused && !RM && !ahorra) video.play().then(setPlayUI).catch(setPlayUI); };
const stopVideo = () => { if (!video.paused) video.pause(); setPlayUI(); };
playBtn.addEventListener('click', () => {
  if (video.paused) { userPaused = false; video.play().then(setPlayUI).catch(setPlayUI); }
  else { userPaused = true; stopVideo(); }
});

/* =========================================================
   TEMPORADA: lo que cae de fondo, la campanita y, en computadora, el cambio de color
   En computadora la clase .en-temporada tiñe toda la pantalla: de la animación se encarga
   estilos.css, moviendo una mancha con la tarjeta gráfica. En celular la sección trae su propio
   fondo y el texto siempre se lee.
   ========================================================= */
const xmasScene = $('.s-xmas'), snowLayer = $('.snow', xmasScene);
let TEMP = { cae: '', campana: false }; // lo llena montar() con el diseño vigente (js/temporadas.js)
let xmasOn = false, flakesOn = false, snowTimer = 0;
function spawnFlake() {
  const f = document.createElement('span'), r = Math.random;
  f.className = 'flake';
  f.textContent = TEMP.cae + '\uFE0E'; // siempre como texto, nunca como emoji
  f.style.cssText = `left:${(r() * 100).toFixed(1)}%;font-size:${(7 + r() * 11).toFixed(1)}px;opacity:${(.5 + r() * .4).toFixed(2)};` +
    `animation-duration:${(7 + r() * 6).toFixed(1)}s,${(2 + r() * 2).toFixed(1)}s;animation-delay:${(-r() * 8).toFixed(1)}s,${(-r() * 3).toFixed(1)}s`;
  snowLayer.appendChild(f);
  setTimeout(() => f.remove(), 14000);
}
function startSnow() {
  if (flakesOn || RM || document.hidden || !TEMP.cae) return;
  flakesOn = true;
  const n = DESK.matches ? 14 : 8;
  for (let i = 0; i < n; i++) setTimeout(() => flakesOn && spawnFlake(), i * 110);
  snowTimer = setInterval(spawnFlake, DESK.matches ? 450 : 900);
}
function stopSnow() { flakesOn = false; clearInterval(snowTimer); snowLayer.textContent = ''; }

/* Campanita breve: tres notas que se escriben aquí mismo como un archivo WAV pequeñito. Se reproduce
   como un audio común porque crear un AudioContext congela la página mientras arranca el sonido del
   equipo. Suena una sola vez por visita y solo si entró con un clic: un sonido que aparece al
   desplazarse asusta más de lo que alegra. */
function campanita() {
  if (RM || !TEMP.campana || sessionStorage.getItem('velma-campana')) return;
  try {
    sessionStorage.setItem('velma-campana', '1');
    const hz = 22050, n = Math.round(hz * 1.3), notas = [987.77, 1318.51, 1567.98], wav = new DataView(new ArrayBuffer(44 + n * 2));
    const texto = (i, s) => [...s].forEach((c, k) => wav.setUint8(i + k, c.charCodeAt(0)));
    texto(0, 'RIFF'); texto(8, 'WAVEfmt '); texto(36, 'data');
    [[4, 36 + n * 2], [16, 16], [24, hz], [28, hz * 2], [40, n * 2]].forEach(([i, v]) => wav.setUint32(i, v, true));
    [[20, 1], [22, 1], [32, 2], [34, 16]].forEach(([i, v]) => wav.setUint16(i, v, true));
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = 0; k < notas.length; k++) {
        const t = i / hz - k * .14;
        if (t > 0) s += Math.asin(Math.sin(2 * Math.PI * notas[k] * t)) * Math.min(1, t / .02) * Math.exp(-7.5 * t);
      }
      wav.setInt16(44 + i * 2, s * 2000, true);
    }
    const a = new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
    a.onended = () => URL.revokeObjectURL(a.src);
    a.play().catch(() => {});
  } catch (e) {}
}
/* activa = la temporada es lo que se está viendo; todo lo demás se deriva de aquí.
   El color llega desde el mismo lado que el contenido y se retira hacia donde este se va. */
function xmasSet(activa, dir = 1) {
  if (activa !== xmasOn) root.classList.toggle('desde-arriba', activa ? dir < 0 : dir > 0);
  xmasOn = activa;
  root.classList.toggle('en-temporada', activa);
  if (activa) { requestAnimationFrame(() => xmasOn && xmasScene.classList.add('xmas-live')); startSnow(); }
  else { stopSnow(); xmasScene.classList.remove('xmas-live', 'xmas-scrolled'); }
}

/* =========================================================
   ANIMACIONES (Web Animations API). La primera entrada del inicio está en estilos.css.
   ========================================================= */
let live = [];
const anim = (el, kf, o, clear) => {
  if (!el) return null;
  const a = el.animate(kf, Object.assign({ fill: 'both' }, o));
  live.push(a);
  if (clear) a.onfinish = () => {
    el.style.transform = ''; el.style.opacity = ''; el.style.clipPath = '';
    a.cancel(); live = live.filter(x => x !== a);
  };
  return a;
};
const commitAll = () => { live.forEach(a => { try { a.commitStyles(); } catch (e) {} a.cancel(); }); live = []; };

/* curva de llegada: rápida al principio, se asienta despacio */
function curve(from) {
  const kf = [];
  for (let k = 0; k <= 54; k++) {
    const t = k / 54 * 1.8;
    let f = t < .47 ? 1 - 1.506 * t : .293 * Math.exp(-(t - .47) / .232);
    if (k === 54) f = 0;
    kf.push({ offset: k / 54, transform: `translateY(${(f * from).toFixed(2)}px)`, opacity: 1 });
  }
  return kf;
}
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < H && r.width > 0; };
const visibles = sc => $$('.ui', sc).filter(el => !el.closest('.scroller') || inView(el));

/* ---------- inicio: entrada (al volver) y salida propias ---------- */
const hero = $('.s-hero');
const lines = $$('.h1 .mask > span'), script = $('.script', hero), intro = $('.intro');
const arch = $('.arch'), circle = $('.circle'), badge0 = $('.badge', hero);
const caps = $$('.caps .mi'), letters = $$('.word i'), word = $('.word');
function heroIn(base) {
  const A = (el, kf, d, dur, ease) => anim(el, kf, { delay: base + d, duration: dur, easing: ease }, true);
  lines.forEach((l, i) => A(l, [{ transform: 'translateY(105%)' }, { transform: 'none' }], i * 70, 760, COUT));
  A(script, [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0% 0 0)' }], 380, 700, COUT);
  A(intro, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 160, 600, COUT);
  A(arch, [{ opacity: 0, transform: 'translateY(60px) scale(.92)' }, { opacity: 1, transform: 'none' }], 0, 950, QOUT);
  A(circle, [{ opacity: 0, transform: 'scale(.4) rotate(-40deg)' }, { opacity: 1, transform: 'none' }], 180, 800, SPR);
  A(badge0, [{ opacity: 0, transform: 'scale(.3) rotate(90deg)' }, { opacity: 1, transform: 'none' }], 300, 700, SPR);
  caps.forEach((c, i) => A(c, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 260 + i * 60, 500, COUT));
  [0, 50, 120, 90, 160].forEach((d, i) =>
    A(letters[i], [{ opacity: 0, transform: 'translateY(.32em) rotate(8deg)' }, { opacity: 1, transform: 'none' }], 120 + d, 800, SPR));
}
function heroOut(caida) {
  const A = (el, kf, d, dur) => anim(el, kf, { delay: d, duration: dur, easing: CIN });
  lines.forEach((l, i) => A(l, { transform: 'translateY(-105%)' }, i * 35, 320));
  A(script, { opacity: 0, clipPath: 'inset(0 0 0 100%)' }, 0, 240);
  A(intro, { opacity: 0, transform: 'translateY(-14px)' }, 20, 240);
  caps.forEach((c, i) => A(c, { opacity: 0, transform: 'translateY(14px)' }, i * 20, 220));
  A(badge0, { opacity: 0, transform: 'scale(.3) rotate(-120deg)' }, 30, 340);
  A(circle, { transform: `translate(${W * .3}px, -40px) rotate(40deg)` }, 50, 460);
  A(arch, { transform: `translateY(${-H}px) rotate(-6deg)` }, 60, 520);
  letters.forEach((l, i) => A(l, { transform: `translateY(${caida}px) rotate(${i % 2 ? 10 : -10}deg)` }, i * 32, 420));
}
/* ---------- resto de escenas: els son los elementos que se ven, ya medidos ---------- */
function sceneIn(sc, dir, base, els) {
  const llegada = curve(dir * H * .9);
  els.forEach((el, i) => {
    anim(el, llegada, { delay: base + Math.min(i, 8) * 42, duration: 1250, easing: 'linear' }, true);
    if (el.classList.contains('card')) el.classList.add('seen');
  });
  $$('.split .ch', sc).forEach((c, j) => anim(c, [{ opacity: 0, transform: `translateY(${dir * .7}em) rotate(${dir * 10}deg)` }, { opacity: 1, transform: 'none' }],
    { delay: base + 110 + Math.min(j, 20) * 18, duration: 700, easing: SPR }, true));
}
function sceneOut(dir, els) {
  els.forEach((el, i) => anim(el, { transform: `translateY(${-dir * H * .28}px)`, opacity: 0 },
    { delay: Math.min(i, 8) * 22, duration: 380, easing: CIN }));
}
function cleanScene(sc) {
  const els = [sc, ...$$('.ui, .ch, .mask > span, .word i, .mi', sc)], suyos = new Set(els);
  sc.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && suyos.has(a.effect.target)) a.cancel(); });
  els.forEach(el => { el.style.transform = ''; el.style.opacity = ''; el.style.clipPath = ''; });
  live = live.filter(a => a.playState !== 'idle');
}

/* =========================================================
   ESCENAS (solo computadora)
   ========================================================= */
const tint = $('.tint'), blobs = $('.blobs'), push = $('.push'), pushBar = $('.push .bar');
const BLOB_POSE = ['none', 'translate(-4%,-6%) rotate(10deg) scale(1.08)', 'translate(5%,3%) rotate(-12deg)', 'translate(-3%,5%) rotate(18deg) scale(1.1)', 'translate(4%,-4%) rotate(-6deg) scale(.95)', 'translate(-5%,4%) rotate(8deg) scale(1.05)'];
let scenes = [], scrollers = new Map(), cur = 0, lock = false, pendiente = null;
/* la temporada puede aparecer cuando llegan los datos: se vuelve a leer sin perder el lugar */
function leerEscenas() {
  const actual = scenes[cur];
  scenes = $$('.scene:not([hidden])');
  cur = Math.max(0, scenes.indexOf(actual));
  scrollers = new Map(scenes.map(sc => [sc, $('.scroller', sc)]).filter(([, el]) => el));
}
leerEscenas();
const curScroller = () => scrollers.get(scenes[cur]);
const tinte = sc => getComputedStyle(sc).getPropertyValue('--tinte').trim();
const escenaDe = hash => { const el = hash && hash.length > 1 && document.getElementById(hash.slice(1)); return el ? scenes.indexOf(el.closest('.scene')) : -1; };

const menu = $('.links');
function mark() {
  const h = '#' + scenes[cur].id;
  $$('.dots a, .links a').forEach(a => { if (a.getAttribute('href') === h) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const a = $('[aria-current]', menu);
  if (a && !DESK.matches) menu.scrollTo({ left: a.offsetLeft - (menu.clientWidth - a.offsetWidth) / 2, behavior: RM ? 'auto' : 'smooth' });
}
/* Con un clic se puede volver con el botón Atrás; con la rueda o las flechas no se llena el historial */
function recordar(nueva) {
  const id = scenes[cur].id, url = id === 'inicio' ? location.pathname + location.search : '#' + id;
  history[nueva ? 'pushState' : 'replaceState']({ escena: id }, '', url);
}
function alFinal() { document.body.classList.toggle('at-foot', cur === scenes.length - 1); }
/* al subir desde la siguiente, la carta aparece por el final */
const colocar = (sc, dir) => { const s = scrollers.get(sc); if (s) s.scrollTop = dir < 0 ? s.scrollHeight : 0; };
function onEnter(dir) {
  const sc = scenes[cur];
  if (RM) $$('.card', sc).forEach(c => c.classList.add('seen'));
  if (sc.classList.contains('s-obr')) playVideo(); else stopVideo();
  xmasSet(sc === xmasScene, dir);
}
/* como: 'clic' (menú y botones), 'atras' (historial), 'tecla' (Inicio y Fin) o nada (rueda, flechas, dedo).
   Lo que se pide a propósito durante un cambio espera su turno; la rueda no, porque llega a ráfagas. */
function go(to, como, alLlegar = () => {}) {
  if (!DESK.matches || to < 0 || to >= scenes.length) return;
  if (to === cur) { pendiente = null; alLlegar(); return; }
  if (lock) { if (como) pendiente = { escena: scenes[to], como, alLlegar }; return; }
  const from = cur, dir = to > from ? 1 : -1, A = scenes[from], B = scenes[to];
  // Primero se mide todo y recién después se cambia algo: si se mezclan, el navegador recalcula la
  // página una vez por elemento y el cambio de sección se traba.
  commitAll(); colocar(B, dir);
  const colorA = getComputedStyle(tint).backgroundColor, colorB = tinte(B);
  const salen = from && !RM ? visibles(A) : [], entran = to && !RM ? visibles(B) : [];
  const caida = from ? 0 : H - word.getBoundingClientRect().top + 40;

  setPush(0);
  cur = to; mark(); alFinal();
  if (como !== 'atras') recordar(como === 'clic');
  if (RM) { A.classList.remove('on'); B.classList.add('on'); onEnter(dir); tint.style.background = colorB; alLlegar(); return; }
  lock = true;
  if (from === 0) heroOut(caida); else sceneOut(dir, salen);
  B.classList.add('on');
  onEnter(dir);
  if (to === 0) heroIn(260); else sceneIn(B, dir, 150, entran);
  if (como === 'clic' && B === xmasScene) setTimeout(campanita, 60);
  anim(tint, [{ background: colorA }, { background: colorB }], { delay: 80, duration: 800, easing: COUT });
  anim(blobs, [{ transform: BLOB_POSE[from % 6] }, { transform: BLOB_POSE[to % 6] }], { duration: 1300, easing: QOUT });
  setTimeout(() => { if (scenes[cur] !== A) A.classList.remove('on'); cleanScene(A); }, 620);
  setTimeout(() => {
    lock = false;
    if (pendiente) { const p = pendiente; pendiente = null; go(scenes.indexOf(p.escena), p.como, p.alLlegar); }
  }, 900);
  alLlegar();
}

/* ---------- empujar en el borde de la carta para pasar de escena ---------- */
const NEED = 280;
let pushAmt = 0, pushDir = 0, pushTimer = 0, lastInner = 0;
function setPush(p, dir) {
  const sc = scenes[cur], hb = $('.next-hint .bar', sc);
  if (hb) hb.style.setProperty('--p', dir > 0 ? p : 0);
  pushBar.style.setProperty('--p', p);
  push.classList.toggle('show', p > 0.02);
  push.classList.toggle('top', dir < 0);
  push.classList.toggle('bottom', dir > 0);
  $('.push__t').textContent = dir < 0 ? 'Sigue subiendo para ' + (sc.dataset.prev || 'volver') : 'Sigue bajando para ' + (sc.dataset.next || 'continuar');
}
function pushEdge(dir, amount) {
  if (pushDir !== dir) { pushAmt = 0; pushDir = dir; }
  pushAmt += amount;
  setPush(Math.min(1, pushAmt / NEED), dir);
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { pushAmt = 0; setPush(0, dir); }, 900);
  if (pushAmt >= NEED) { pushAmt = 0; clearTimeout(pushTimer); go(cur + dir); }
}
const canScroll = dir => {
  const sc = curScroller();
  return !!sc && (dir > 0 ? sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2 : sc.scrollTop > 1);
};

/* ---------- rueda del ratón / trackpad ---------- */
let lastWheel = 0, armed = true;
addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey) return;                             // ctrl + rueda es el zoom del navegador: no se toca
  if (pm.id) { if (!e.target.closest('.pm__panel')) e.preventDefault(); return; }
  if (!DESK.matches || e.target.closest('.tray__panel')) return;
  const now = performance.now(), gap = now - lastWheel; lastWheel = now;
  if (Math.abs(e.deltaY) < 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const dir = e.deltaY > 0 ? 1 : -1, sc = curScroller();
  if (sc && !lock) {
    if (canScroll(dir)) {
      if (!sc.contains(e.target)) { e.preventDefault(); sc.scrollBy(0, e.deltaY); }
      lastInner = now; pushAmt = 0; return;
    }
    e.preventDefault();
    if (now - lastInner < 300) return;                            // es la inercia del scroll de la carta
    pushEdge(dir, Math.min(Math.abs(e.deltaY), 300));
    return;
  }
  e.preventDefault();
  if (lock) { armed = false; return; }
  if (!armed && gap < 200) return;                                // sigue siendo el mismo gesto
  armed = true;
  go(cur + dir);
}, { passive: false });

/* ---------- toque (tabletas en horizontal) ---------- */
let ty = null, fired = false;
addEventListener('touchstart', e => { ty = e.touches.length > 1 || e.target.closest('.tray') ? null : e.touches[0].clientY; fired = false; }, { passive: true });
addEventListener('touchmove', e => {
  if (pm.id || !DESK.matches || ty === null || fired || e.touches.length > 1) return; // dos dedos = zoom
  const dy = ty - e.touches[0].clientY, dir = dy > 0 ? 1 : -1;
  if (canScroll(dir)) return;
  if (e.cancelable) e.preventDefault();
  if (Math.abs(dy) > 60) { fired = true; go(cur + dir); }
}, { passive: false });
addEventListener('touchend', () => { ty = null; }, { passive: true });

/* ---------- teclado ---------- */
addEventListener('keydown', e => {
  if (pm.id || !DESK.matches || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, .tray')) return;
  const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey), up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
  if (e.key === 'Home') { e.preventDefault(); go(0, 'tecla'); return; }
  if (e.key === 'End') { e.preventDefault(); go(scenes.length - 1, 'tecla'); return; }
  if (!down && !up) return;
  if (e.key === ' ' && e.target.closest('button, a')) return;
  e.preventDefault();
  const dir = down ? 1 : -1;
  if (canScroll(dir)) {
    const sc = curScroller();
    sc.scrollBy({ top: dir * (e.key.startsWith('Page') || e.key === ' ' ? sc.clientHeight * .8 : 90), behavior: RM ? 'auto' : 'smooth' });
    return;
  }
  go(cur + dir);
});

/* ---------- enlaces internos: menú, puntos, botones y categorías ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || !DESK.matches || e.ctrlKey || e.metaKey || e.shiftKey) return; // en celular basta el ancla del navegador
  const hash = a.getAttribute('href'), i = escenaDe(hash); if (i < 0) return;
  e.preventDefault();
  const sc = scenes[i], scr = scrollers.get(sc), destino = document.getElementById(hash.slice(1));
  go(i, 'clic', () => {
    if (scr && destino !== sc) scr.scrollTo({ top: destino.getBoundingClientRect().top - scr.getBoundingClientRect().top + scr.scrollTop - H * .15, behavior: RM ? 'auto' : 'smooth' });
    if (scr && a.matches('.skip')) scr.focus({ preventScroll: true });
  });
});
addEventListener('popstate', () => {
  if (pm.id) { cerrarPm(); return; }
  if (DESK.matches) { const i = escenaDe(location.hash); go(i < 0 ? 0 : i, 'atras'); }
});

/* ---------- tarjetas que aparecen al desplazarse dentro de cada escena ---------- */
let cardIOs = [];
function setupCardIO() {
  cardIOs.forEach(o => o.disconnect()); cardIOs = [];
  if (!DESK.matches || !('IntersectionObserver' in window)) { cards.forEach(c => c.classList.add('seen')); return; }
  scrollers.forEach((sc, scene) => {
    const io = new IntersectionObserver((es, obs) => es.forEach(en => {
      if (!en.isIntersecting || en.target.classList.contains('seen')) return;
      en.target.classList.add('seen'); obs.unobserve(en.target);
      if (RM) return;
      const i = [...en.target.parentElement.children].indexOf(en.target);
      anim(en.target, [{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { delay: (i % 4) * 60, duration: 650, easing: COUT }, true);
    }), { root: sc, threshold: .12 });
    cardIOs.push(io);
    $$('.card:not(.seen)', scene).forEach(c => io.observe(c));
  });
}
/* el adorno colgante de la temporada se esconde al desplazarse por dentro */
$('.scroller', xmasScene).addEventListener('scroll', e => { if (DESK.matches) xmasScene.classList.toggle('xmas-scrolled', e.target.scrollTop > 60); }, { passive: true });

/* =========================================================
   TELÉFONO / TABLET: página normal
   ========================================================= */
let mobileObs = [];
function teardownMobile() { mobileObs.forEach(o => o.disconnect()); mobileObs = []; }
function setupMobile() {
  teardownMobile();
  cards.forEach(c => c.classList.add('seen'));
  if (!('IntersectionObserver' in window)) return;
  const vio = new IntersectionObserver(es => es.forEach(en => en.isIntersecting ? playVideo() : stopVideo()), { threshold: .4 });
  const tio = new IntersectionObserver(es => es.forEach(en => xmasSet(en.isIntersecting)), { rootMargin: '-12% 0px' });
  vio.observe(video); tio.observe(xmasScene);
  mobileObs = [vio, tio];
  if (RM) return;
  // aparecen títulos y textos; las tarjetas no, para que la carta se pueda recorrer rápido
  const reveal = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    reveal.unobserve(en.target); en.target.classList.add('visto');
    anim(en.target, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: COUT }, true);
  }), { threshold: .12 });
  $$('.scene:not(.s-hero) .ui:not(.card):not(.visto)').forEach(el => { if (inView(el)) { el.classList.add('visto'); return; } el.style.opacity = 0; reveal.observe(el); });
  mobileObs.push(reveal);
}
/* qué sección se está viendo: se marca en el menú */
function trackScene() {
  if (DESK.matches) return;
  const y = H * .4, i = scenes.findIndex(sc => { const r = sc.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  if (i >= 0 && i !== cur) { cur = i; mark(); }
}
let scrollTick = 0;
addEventListener('scroll', () => {
  if (DESK.matches || scrollTick) return;
  scrollTick = requestAnimationFrame(() => { scrollTick = 0; trackScene(); });
}, { passive: true });

/* ---------- cambio de dispositivo / tamaño de ventana ---------- */
function onModeChange() {
  live.forEach(a => a.cancel()); live = [];
  scenes.forEach(cleanScene); cleanScene(blobs); $$('.ui').forEach(el => { el.style.opacity = ''; });
  tint.style.background = ''; blobs.style.transform = '';
  xmasSet(false);
  lock = false; pendiente = null; setPush(0);
  scenes.forEach((sc, k) => sc.classList.toggle('on', k === cur));
  if (DESK.matches) {
    teardownMobile(); alFinal(); mark();
    tint.style.background = tinte(scenes[cur]); blobs.style.transform = BLOB_POSE[cur % 6];
    cards.forEach(c => c.classList.add('seen'));
    colocar(scenes[cur], 1); onEnter(1);
  } else {
    document.body.classList.remove('at-foot');
    setupMobile(); mark();
    requestAnimationFrame(() => scenes[cur].scrollIntoView({ behavior: 'instant', block: 'start' }));
  }
}
DESK.addEventListener('change', onModeChange);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSnow(); else if (xmasOn) startSnow(); });

/* =========================================================
   CARGA
   ========================================================= */
/* llegó con un enlace directo (#carta, #visitanos…) */
function abrirEnlace(i) {
  if (i > 0) {
    scenes[cur].classList.remove('on'); cur = i; scenes[i].classList.add('on');
    tint.style.background = tinte(scenes[i]); blobs.style.transform = BLOB_POSE[i % 6];
    mark(); alFinal(); colocar(scenes[i], 1); onEnter(1);
    if (!RM) sceneIn(scenes[i], 1, 60, visibles(scenes[i]));
  }
  root.classList.remove('directo');
}
if (DESK.matches) abrirEnlace(escenaDe(location.hash)); else { root.classList.remove('directo'); setupMobile(); trackScene(); }

/* los datos llegaron y la carta está dibujada */
function montar() {
  detalles = window.VELMA_DETALLES || {};
  TEMP = window.VELMA_TEMPORADA || TEMP;
  cards = $$('.card[data-id]');
  catalog = Object.fromEntries(cards.map(c => [c.dataset.id, { nombre: c.dataset.name, precio: parseFloat(c.dataset.price), aviso: (detalles[c.dataset.id] || {}).aviso || 0 }]));
  const fuera = Object.keys(order).filter(k => !catalog[k] || !(order[k] > 0));
  fuera.forEach(k => delete order[k]);
  repintar();
  if (fuera.length) avisar('Quitamos de tu pedido lo que ya no está en la carta.');

  const titulo = $('#t-xmas');
  if (!xmasScene.hidden && !$('.ch', titulo)) splitText(titulo);
  leerEscenas(); mark();
  if (DESK.matches) {
    setupCardIO(); alFinal();
    if (location.hash === '#temporada' && cur === 0) go(escenaDe('#temporada'), 'atras');
  } else {
    setupMobile();
  }
}
/* En celular, quien llega con un enlace a una sección sigue en ella aunque después aparezca la
   temporada o cambien las letras. Se deja de corregir en cuanto toca algo, y no se hace al recargar:
   ahí el navegador ya recuerda por dónde iba. */
let seguir = location.hash.length > 1 && (performance.getEntriesByType('navigation')[0] || {}).type === 'navigate';
if (seguir && 'ResizeObserver' in window) new ResizeObserver(() => {
  const d = seguir && !DESK.matches && document.getElementById(location.hash.slice(1));
  if (d) d.scrollIntoView({ behavior: 'instant', block: 'start' });
}).observe(document.body);
/* recién con el primer toque los enlaces se desplazan con suavidad (estilos.css): durante la carga, el
   navegador empezaría a bajar hacia un lugar que todavía va a moverse */
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { seguir = false; root.classList.add('tocado'); }, { passive: true, once: true }));
document.addEventListener('velma:contenido', montar);
if (window.VELMA_DETALLES) montar();
})();
