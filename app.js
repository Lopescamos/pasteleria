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

})();
