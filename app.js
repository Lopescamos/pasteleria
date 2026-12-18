/* =========================================================
   Velma · Pastelería — comportamiento
   ========================================================= */

/* ---------- DATOS DEL NEGOCIO: cambia aquí lo real ---------- */
const NEGOCIO = {
  nombre: 'Velma',
  // Número de WhatsApp con código de país, sin + ni espacios. REEMPLAZAR por el real.
  whatsapp: '51000000000',
  correo: 'pedidos@velma.example',
  direccion: 'Av. Ejemplo 123, Miraflores',
  referencia: 'Frente al parque, a media cuadra del mercado.',
  mapa: 'Miraflores, Lima, Perú',            // lo que se busca en Google Maps
  redes: {
    instagram: 'https://www.instagram.com/',
    facebook: 'https://www.facebook.com/',
    tiktok: 'https://www.tiktok.com/'
  },
  mensajes: {
    general: '¡Hola! Quiero hacer un pedido.',
    duda: '¡Hola! Tengo una duda sobre un pedido.',
    navidad: '¡Hola! Quiero hacer un pedido navideño (torta o panetón).'
  }
};

/* ---------- DETALLE DE CADA PRODUCTO (ventana que se abre al tocar la foto) ----------
   La clave es el data-id de la tarjeta en index.html. */
const DETALLES = {
  fudge: {
    etiqueta: 'La más pedida',
    descripcion: 'Tres capas de bizcocho de cacao, húmedas y densas, rellenas y cubiertas con fudge de chocolate amargo.',
    datos: [['Porciones', '12'], ['Tamaño', '24 cm'], ['Aviso', '48 h']],
    ingredientes: ['Cacao amargo 70%', 'Fudge de chocolate', 'Mantequilla', 'Harina de trigo', 'Huevos de granja', 'Azúcar rubia', 'Leche fresca'],
    alergenos: 'gluten, huevo y lácteos', nota: 'Se conserva 3 días refrigerada.'
  },
  rosas: {
    etiqueta: 'Para cumpleaños',
    descripcion: 'Bizcocho de vainilla relleno de manjar, cubierto de rosas de crema batida hechas a mano con boquilla.',
    datos: [['Porciones', '14'], ['Tamaño', '26 cm'], ['Aviso', '48 h']],
    ingredientes: ['Bizcocho de vainilla', 'Crema batida', 'Manjar blanco', 'Vainilla natural', 'Colorantes vegetales', 'Huevos', 'Harina de trigo'],
    alergenos: 'gluten, huevo y lácteos', nota: 'Podemos escribir un mensaje y cambiar los colores.'
  },
  moka: {
    descripcion: 'Bizcocho de cacao en dos pisos con una crema suave de café pasado, espolvoreado con azúcar impalpable.',
    datos: [['Porciones', '10'], ['Tamaño', '22 cm'], ['Aviso', '48 h']],
    ingredientes: ['Bizcocho de cacao', 'Crema de café', 'Café pasado', 'Mantequilla', 'Azúcar impalpable', 'Huevos'],
    alergenos: 'gluten, huevo y lácteos'
  },
  avellana: {
    descripcion: 'Bizcocho de avellana tostada con capa de praliné y una cobertura fina de chocolate de leche.',
    datos: [['Porciones', '12'], ['Tamaño', '24 cm'], ['Aviso', '48 h']],
    ingredientes: ['Harina de avellana', 'Praliné', 'Chocolate de leche', 'Mantequilla', 'Huevos', 'Azúcar'],
    alergenos: 'frutos secos, gluten, huevo y lácteos'
  },
  cupcake: {
    etiqueta: 'Del día',
    descripcion: 'Bizcocho esponjoso de vainilla con un remolino de crema de frambuesa natural.',
    datos: [['Unidad', '1'], ['Tamaño', '7 cm'], ['Listo', 'Hoy']],
    ingredientes: ['Bizcocho de vainilla', 'Crema de frambuesa', 'Frambuesas', 'Mantequilla', 'Azúcar'],
    alergenos: 'gluten, huevo y lácteos', nota: 'Pide 6 o más con 24 h de aviso.'
  },
  caracola: {
    etiqueta: 'Del día',
    descripcion: 'Masa hojaldrada enrollada con canela y pasas, y empanadas dulces rellenas de manjar.',
    datos: [['Unidad', '1'], ['Variedad', 'Mixta'], ['Listo', 'Hoy']],
    ingredientes: ['Masa hojaldrada', 'Canela', 'Pasas', 'Manjar blanco', 'Glaseado'],
    alergenos: 'gluten, huevo y lácteos'
  },
  frutas: {
    descripcion: 'Masa sablée crocante, crema pastelera de vainilla y fruta de estación con brillo de damasco.',
    datos: [['Porciones', '8'], ['Tamaño', '22 cm'], ['Aviso', '48 h']],
    ingredientes: ['Masa sablée', 'Crema pastelera', 'Kiwi', 'Durazno', 'Frambuesas', 'Uvas', 'Brillo de damasco'],
    alergenos: 'gluten, huevo y lácteos', nota: 'La fruta cambia según la temporada.'
  },
  tropical: {
    descripcion: 'Una base de masa sablée con crema pastelera, coronada con fruta tropical recién cortada.',
    datos: [['Porciones', '8'], ['Tamaño', '22 cm'], ['Aviso', '48 h']],
    ingredientes: ['Masa sablée', 'Crema pastelera', 'Plátano', 'Piña', 'Kiwi', 'Fresas', 'Uvas'],
    alergenos: 'gluten, huevo y lácteos'
  },
  /* ---- edición navideña (mismos campos que arriba) ---- */
  'x-paneton': {
    etiqueta: 'Lo más vendido',
    descripcion: 'Panetón de masa madre, esponjoso y aromático, con fruta confitada, cáscara de naranja y mantequilla real. Viene en cajita navideña lista para regalar.',
    datos: [['Peso', '1 kg'], ['Porciones', '10'], ['Aviso', '48 h']],
    ingredientes: ['Masa madre', 'Fruta confitada', 'Cáscara de naranja', 'Mantequilla', 'Huevos de granja', 'Pasas', 'Vainilla'],
    alergenos: 'gluten, huevo y lácteos', nota: 'Se conserva 7 días en su caja, en un lugar fresco.'
  },
  'x-moka': {
    etiqueta: 'Nochebuena',
    descripcion: 'Bizcocho de cacao en capas con crema de café y un toque de canela, espolvoreado con azúcar impalpable.',
    datos: [['Porciones', '10'], ['Tamaño', '22 cm'], ['Aviso', '48 h']],
    ingredientes: ['Bizcocho de cacao', 'Crema de café', 'Canela', 'Mantequilla', 'Azúcar impalpable', 'Huevos'],
    alergenos: 'gluten, huevo y lácteos'
  },
  'x-frutas': {
    descripcion: 'Masa sablée crocante, crema pastelera de vainilla y fruta fresca con brillo de damasco.',
    datos: [['Porciones', '8'], ['Tamaño', '22 cm'], ['Aviso', '48 h']],
    ingredientes: ['Masa sablée', 'Crema pastelera', 'Kiwi', 'Durazno', 'Frambuesas', 'Uvas', 'Brillo de damasco'],
    alergenos: 'gluten, huevo y lácteos', nota: 'La fruta cambia según la temporada.'
  },
  'x-cupcakes': {
    descripcion: 'Seis cupcakes de vainilla con crema suave, decorados a mano y empacados en caja para regalar.',
    datos: [['Unidades', '6'], ['Tamaño', '7 cm'], ['Aviso', '48 h']],
    ingredientes: ['Bizcocho de vainilla', 'Crema de mantequilla', 'Frambuesa', 'Huevos', 'Azúcar'],
    alergenos: 'gluten, huevo y lácteos'
  },
  'x-canela': {
    descripcion: 'Masa hojaldrada enrollada con canela y pasas, terminada con un glaseado suave. Caja de ocho unidades.',
    datos: [['Unidades', '8'], ['Variedad', 'Canela'], ['Aviso', '24 h']],
    ingredientes: ['Masa hojaldrada', 'Canela', 'Pasas', 'Mantequilla', 'Glaseado'],
    alergenos: 'gluten, huevo y lácteos'
  }
};

(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DESK = matchMedia('(min-width:900px) and (min-aspect-ratio:1/1) and (min-height:540px)');
const QOUT = 'cubic-bezier(.25,1,.5,1)', COUT = 'cubic-bezier(.33,1,.68,1)', CIN = 'cubic-bezier(.32,0,.67,0)', SPR = 'cubic-bezier(.34,1.56,.64,1)';
const PAL = ['#D96A8C', '#9B7FD1', '#4E9E63', '#D89A12', '#E2795A'];
const soles = n => 'S/ ' + n.toFixed(2);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- datos del negocio en la página ---------- */
const waLink = text => `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(text)}`;
$$('.brand-name').forEach(el => { el.textContent = NEGOCIO.nombre; });
$$('[data-wa]').forEach(a => { a.href = waLink(NEGOCIO.mensajes[a.dataset.wa] || NEGOCIO.mensajes.general); });
$$('[data-social]').forEach(a => { a.href = NEGOCIO.redes[a.dataset.social] || '#'; });
$$('[data-cfg]').forEach(el => { if (NEGOCIO[el.dataset.cfg]) el.textContent = NEGOCIO[el.dataset.cfg]; });
$$('[data-cfg-href="correo"]').forEach(a => { a.href = 'mailto:' + NEGOCIO.correo; });
$$('[data-maps]').forEach(a => { a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(NEGOCIO.mapa); });

/* ---------- títulos: cada letra en su span (para animar y colorear) ---------- */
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
}
$$('.split').forEach(splitText);
$$('.word i').forEach((l, i) => l.style.setProperty('--hc', ['#F6C3D1', '#DCD0F4', '#CBE6CF', '#FBE7A6', '#FFD5BE'][i % 5]));

/* =========================================================
   PEDIDO (bandeja) — se guarda en el navegador
   ========================================================= */
const cards = $$('.card[data-id]');
const catalog = Object.fromEntries(cards.map(c => [c.dataset.id, { name: c.dataset.name, price: parseFloat(c.dataset.price) }]));
let order = store.get('velma-pedido') || {};
Object.keys(order).forEach(k => { if (!catalog[k] || !(order[k] > 0)) delete order[k]; });

const tray = $('.tray'), trayList = $('.tray__list'), trayToggle = $('.tray__toggle');
const stepper = (id, q) => `<span class="step" role="group" aria-label="Cantidad de ${catalog[id].name}"><button type="button" data-dec="${id}" aria-label="Quitar uno">−</button><output>${q}</output><button type="button" data-inc="${id}" aria-label="Agregar uno">+</button></span>`;

function renderQty(card, pop) {
  const id = card.dataset.id, q = order[id] || 0, box = $('.qty', card);
  box.innerHTML = q ? stepper(id, q) : `<button class="add" type="button" data-inc="${id}">Agregar<svg aria-hidden="true"><use href="#i-plus"/></svg></button>`;
  if (pop) box.firstElementChild.classList.add('pop');
}
function orderText() {
  const lines = Object.entries(order).map(([id, q]) => `• ${q} × ${catalog[id].name} (${soles(catalog[id].price * q)})`);
  return `¡Hola ${NEGOCIO.nombre}! Quiero hacer este pedido:\n${lines.join('\n')}\nTotal referencial: ${soles(total())}\n\nNombre:\nFecha de recojo:`;
}
const count = () => Object.values(order).reduce((a, b) => a + b, 0);
const total = () => Object.entries(order).reduce((a, [id, q]) => a + catalog[id].price * q, 0);
function renderTray() {
  const n = count();
  tray.classList.toggle('show', n > 0);
  document.body.classList.toggle('has-order', n > 0);
  if (!n) setTrayOpen(false);
  $('.tray__count').textContent = n;
  $$('.tray__total').forEach(t => { t.textContent = soles(total()); });
  trayList.innerHTML = Object.entries(order).map(([id, q]) =>
    `<li><span>${catalog[id].name}</span>${stepper(id, q)}<small>${soles(catalog[id].price)} c/u</small></li>`).join('');
  $('[data-send]').href = n ? waLink(orderText()) : waLink(NEGOCIO.mensajes.general);
  store.set('velma-pedido', order);
}
function change(id, d) {
  order[id] = Math.max(0, (order[id] || 0) + d);
  if (!order[id]) delete order[id];
  const card = cards.find(c => c.dataset.id === id);
  if (card) renderQty(card, true);
  if (pm.id === id) renderPmQty(true);
  renderTray();
  if (d > 0) { const c = $('.tray__count'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
}
function setTrayOpen(open) {
  tray.classList.toggle('open', open);
  trayToggle.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', e => {
  const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]');
  if (inc) change(inc.dataset.inc, 1);
  else if (dec) change(dec.dataset.dec, -1);
  else if (e.target.closest('[data-clear]')) { order = {}; cards.forEach(c => renderQty(c)); if (pm.id) renderPmQty(); renderTray(); }
  else if (e.target.closest('[data-close]')) closePm();
  else if (e.target.closest('.tray__toggle')) setTrayOpen(!tray.classList.contains('open'));
  else {
    if (!e.target.closest('.tray')) setTrayOpen(false);
    const card = e.target.closest('.card');
    if (card && !e.target.closest('.qty') && !pm.id) openPm(card);
  }
});

/* =========================================================
   VENTANA DE DETALLE: la foto crece desde la tarjeta
   ========================================================= */
const pm = { el: $('.pm'), id: null, card: null, busy: false };
const pmPanel = $('.pm__panel', pm.el), pmImg = $('.pm__img', pm.el), pmBack = $('.pm__backdrop', pm.el);
const PM_EASE = 'cubic-bezier(.22,1,.36,1)';
function renderPmQty(pop) {
  const id = pm.id, q = order[id] || 0, box = $('.pm__qty', pm.el);
  box.innerHTML = q ? stepper(id, q) : `<button class="add" type="button" data-inc="${id}">Agregar al pedido<svg aria-hidden="true"><use href="#i-plus"/></svg></button>`;
  if (pop) box.firstElementChild.classList.add('pop');
  const d = DETALLES[id] || {}, n = Math.max(1, q);
  $('.pm__wa', pm.el).href = waLink(`¡Hola ${NEGOCIO.nombre}! Quiero pedir: ${n} × ${catalog[id].name} (${soles(catalog[id].price * n)}).\n\nNombre:\nFecha de recojo:`);
}
function fillPm(card) {
  const id = card.dataset.id, d = DETALLES[id] || {}, img = $('.ph img', card);
  pmImg.src = img.currentSrc || img.src;
  pmImg.alt = img.alt;
  pmImg.style.objectPosition = img.style.objectPosition || '';
  $('.pm__badge', pm.el).textContent = d.etiqueta || '';
  $('.pm__cat', pm.el).textContent = card.closest('.group').querySelector('h3').textContent;
  const t = $('.pm__title', pm.el);
  t.innerHTML = $('h4', card).innerHTML;
  splitText(t);
  $('.pm__desc', pm.el).textContent = d.descripcion || $('.desc', card).textContent;
  $('.pm__facts', pm.el).innerHTML = (d.datos || []).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('.pm__ing', pm.el).innerHTML = (d.ingredientes || []).map(x => `<li><i></i>${x}</li>`).join('');
  $('.pm__h', pm.el).hidden = !(d.ingredientes || []).length;
  $('.pm__note', pm.el).innerHTML = d.alergenos ? `<b>Contiene:</b> ${d.alergenos}.${d.nota ? ' ' + d.nota : ''}` : (d.nota || '');
  $('.pm__price', pm.el).textContent = soles(catalog[id].price);
  renderPmQty();
}
/* una copia de la foto vuela de un rectángulo a otro, desenfocándose un poco a medio camino */
function flyImage(from, to, radiusFrom, radiusTo, src, objPos, reverse) {
  const g = document.createElement('img');
  g.className = 'pm-ghost'; g.src = src; g.alt = ''; g.style.objectPosition = objPos || '';
  document.body.appendChild(g);
  const box = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const a = g.animate([
    Object.assign(box(from), { borderRadius: radiusFrom, filter: 'blur(0px) saturate(1)', opacity: 1 }),
    Object.assign(box({ left: (from.left + to.left) / 2, top: (from.top + to.top) / 2 - 20, width: (from.width + to.width) / 2, height: (from.height + to.height) / 2 }),
      { borderRadius: radiusTo, filter: 'blur(6px) saturate(1.15)', opacity: reverse ? .7 : .85, offset: .45 }),
    Object.assign(box(to), { borderRadius: radiusTo, filter: 'blur(0px) saturate(1)', opacity: 1 })
  ], { duration: reverse ? 560 : 820, easing: PM_EASE, fill: 'forwards' });
  // un temporizador en vez de a.finished: ese aviso puede retrasarse si la pestaña no está pintando
  return new Promise(res => setTimeout(() => res(g), (reverse ? 560 : 820) + 30));
}
function openPm(card) {
  if (pm.busy || pm.id) return;
  pm.busy = true; pm.id = card.dataset.id; pm.card = card; pm.opener = document.activeElement;
  pm.el.classList.toggle('pm--xmas', !!card.closest('.s-xmas'));
  fillPm(card);
  pm.el.hidden = false;
  document.documentElement.classList.add('pm-open');
  const phImg = $('.ph img', card), from = phImg.getBoundingClientRect(), to = pmImg.getBoundingClientRect();
  const ins = $$('.pm-in', pm.el).filter(x => !x.hidden), chips = $$('.pm__ing li', pm.el), chars = $$('.pm__title .ch', pm.el);
  $('.pm__close', pm.el).focus({ preventScroll: true });
  if (RM) { pm.busy = false; return; }
  card.classList.add('lifted');
  pmImg.style.opacity = 0;
  pmBack.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
  pmPanel.animate([{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: PM_EASE });
  ins.forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 320 + i * 60, easing: PM_EASE, fill: 'backwards' }));
  chars.forEach((c, j) => c.animate([{ opacity: 0, transform: 'translateY(.5em) rotate(8deg)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 380 + Math.min(j, 24) * 26, easing: SPR, fill: 'backwards' }));
  chips.forEach((c, j) => c.animate([{ opacity: 0, transform: 'translateY(10px) scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 620 + j * 55, easing: SPR, fill: 'backwards' }));
  flyImage(from, to, getComputedStyle(phImg.parentElement).borderRadius, getComputedStyle(pmImg).borderRadius, pmImg.src, pmImg.style.objectPosition)
    .then(g => {
      pmImg.style.opacity = '';
      pmImg.animate([{ filter: 'blur(4px)' }, { filter: 'blur(0px)' }], { duration: 300 });
      g.remove(); pm.busy = false;
    });
}
function closePm() {
  if (!pm.id || pm.busy) return;
  const card = pm.card;
  const done = () => {
    pm.el.hidden = true; pm.id = null; pm.card = null; pm.busy = false;
    card.classList.remove('lifted');
    document.documentElement.classList.remove('pm-open');
    const back = pm.opener && pm.opener.closest && pm.opener.closest('.card') ? pm.opener : $('.ph', card);
    if (back) back.focus({ preventScroll: true });
  };
  if (RM) { done(); return; }
  pm.busy = true;
  const phImg = $('.ph img', card), to = phImg.getBoundingClientRect(), from = pmImg.getBoundingClientRect();
  const visible = to.bottom > 0 && to.top < innerHeight && to.width > 0;
  pmBack.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-in', fill: 'forwards' });
  pmPanel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(.98)' }], { duration: 320, easing: CIN, fill: 'forwards' });
  if (!visible) { setTimeout(() => { pm.el.getAnimations({ subtree: true }).forEach(a => a.cancel()); done(); }, 480); return; }
  pmImg.style.opacity = 0;
  flyImage(from, to, getComputedStyle(pmImg).borderRadius, getComputedStyle(phImg.parentElement).borderRadius, pmImg.src, pmImg.style.objectPosition, true)
    .then(g => {
      pm.el.getAnimations({ subtree: true }).forEach(a => a.cancel());
      pmImg.style.opacity = '';
      done();
      requestAnimationFrame(() => g.remove());
    });
}
pm.el.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); closePm(); return; }
  if (e.key !== 'Tab') return;
  const f = $$('button, a[href], [tabindex]:not([tabindex="-1"])', pmPanel).filter(x => x.offsetParent !== null);
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
cards.forEach(c => { const n = c.dataset.name; $('.ph', c).setAttribute('aria-label', 'Ver detalle de ' + n); });

cards.forEach(c => renderQty(c));
renderTray();

/* el globo del botón flotante aparece una vez */
const fab = $('.fab');
setTimeout(() => { fab.classList.add('tip'); setTimeout(() => fab.classList.remove('tip'), 3500); }, 5000);

/* video: pausa / reproducir */
const video = $('.vid video'), playBtn = $('.vid .play');
let userPaused = false;
const setPlayUI = () => {
  const p = video.paused;
  playBtn.setAttribute('aria-label', p ? 'Reproducir video' : 'Pausar video');
  playBtn.innerHTML = p
    ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2l7 4-7 4z" fill="currentColor"/></svg><span>Ver</span>'
    : '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor"/></svg><span>Pausa</span>';
};
const playVideo = () => { if (!userPaused && !RM) video.play().then(setPlayUI).catch(setPlayUI); };
const stopVideo = () => { video.pause(); setPlayUI(); };
playBtn.addEventListener('click', () => {
  if (video.paused) { userPaused = false; video.play().then(setPlayUI).catch(setPlayUI); }
  else { userPaused = true; stopVideo(); }
});
setPlayUI();

/* =========================================================
   NAVIDAD: un solo estado (--xmas, de 0 a 1)
   Lo mueve la escena (escritorio) o el scroll (móvil). Fondo, círculos,
   nav y textos se mezclan con esa variable, así nada cambia de golpe.
   ========================================================= */
const xmasScene = $('.s-xmas'), snowLayer = $('.snow', xmasScene);
const root = document.documentElement;
let xmasOn = false, xmasVal = 0, xmasRaf = 0, flakesOn = false, snowTimer = 0;
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const setXmas = v => { xmasVal = v; root.style.setProperty('--xmas', v.toFixed(3)); };
function tweenXmas(to, ms) {
  cancelAnimationFrame(xmasRaf);
  const from = xmasVal, t0 = performance.now();
  if (RM || !ms || from === to) { setXmas(to); return; }
  const step = now => {
    const x = Math.min(1, (now - t0) / ms), e = x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    setXmas(from + (to - from) * e);
    if (x < 1) xmasRaf = requestAnimationFrame(step);
  };
  xmasRaf = requestAnimationFrame(step);
}

function spawnFlake() {
  const f = document.createElement('span');
  f.className = 'flake';
  f.textContent = '❄';
  f.style.left = (Math.random() * 100).toFixed(1) + '%';
  f.style.fontSize = (6 + Math.random() * 11).toFixed(1) + 'px';
  f.style.opacity = (.5 + Math.random() * .4).toFixed(2);
  f.style.animationDuration = (7 + Math.random() * 6).toFixed(1) + 's,' + (2 + Math.random() * 2).toFixed(1) + 's';
  f.style.animationDelay = (-Math.random() * 8).toFixed(1) + 's,' + (-Math.random() * 3).toFixed(1) + 's';
  snowLayer.appendChild(f);
  setTimeout(() => f.remove(), 14000);
}
function startSnow() {
  if (flakesOn || RM || document.hidden) return;
  flakesOn = true;
  for (let i = 0; i < 14; i++) setTimeout(() => flakesOn && spawnFlake(), i * 110);
  snowTimer = setInterval(spawnFlake, 450);
}
function stopSnow() {
  flakesOn = false;
  clearInterval(snowTimer);
  snowLayer.innerHTML = '';
}
/* campanita breve sintetizada (sin archivo de audio): fácil de cortar al instante */
let actx = null, chimeNodes = [];
function chime() {
  if (RM) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    [987.77, 1318.51, 1567.98].forEach((freq, i) => {
      const t0 = now + i * .14;
      const osc = actx.createOscillator(), gain = actx.createGain();
      osc.type = 'triangle'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(.0001, t0);
      gain.gain.linearRampToValueAtTime(.16, t0 + .02);
      gain.gain.exponentialRampToValueAtTime(.0001, t0 + .9);
      osc.connect(gain).connect(actx.destination);
      osc.start(t0); osc.stop(t0 + .95);
      chimeNodes.push(osc);
    });
  } catch (e) {}
}
function stopChime() {
  chimeNodes.forEach(o => { try { o.stop(); } catch (e) {} });
  chimeNodes = [];
}

/* active = la escena navideña es la que se ve. Todo lo demás (nieve, campanita,
   guirnalda, color) se deriva de aquí; al salir se corta de inmediato. */
function xmasSet(active, o = {}) {
  const { chimeOn = true, ms = 1300 } = o, was = xmasOn;
  xmasOn = active;
  if (active) {
    if (!was) {
      if (chimeOn) chime();
      requestAnimationFrame(() => xmasOn && xmasScene.classList.add('xmas-live'));
    }
    startSnow();
  } else {
    stopSnow(); stopChime();
    xmasScene.classList.remove('xmas-live', 'xmas-scrolled');
  }
  if (DESK.matches) tweenXmas(active ? 1 : 0, ms);
}
/* móvil: el verde sube con el scroll, a medida que la sección cubre la pantalla */
function xmasScroll(quiet) {
  if (DESK.matches || document.hidden) return;
  const r = xmasScene.getBoundingClientRect(), H = innerHeight;
  const cover = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)) / H;
  cancelAnimationFrame(xmasRaf);
  setXmas(smoothstep(.08, .7, cover));
  xmasSet(cover > .35, { chimeOn: !quiet });
}
/* vuelve a calcular el estado real (sin campanita ni animaciones largas) */
function syncXmas() {
  cancelAnimationFrame(xmasRaf);
  if (DESK.matches) {
    const on = scenes[cur] === xmasScene;
    xmasOn = on; setXmas(on ? 1 : 0);
    xmasScene.classList.toggle('xmas-live', on);
    if (on) startSnow(); else { stopSnow(); stopChime(); xmasScene.classList.remove('xmas-scrolled'); }
  } else xmasScroll(true);
}

})();
