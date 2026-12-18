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
