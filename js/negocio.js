/* =========================================================
   Datos del negocio. Es el ÚNICO archivo que hay que editar para cambiar
   el teléfono, la dirección, el horario o las redes. De aquí salen los enlaces
   de WhatsApp, el “Abierto ahora”, los días de recojo y la ficha para Google.

   Carga antes que todo lo demás y no depende de los datos de la carta: los
   botones de WhatsApp funcionan desde el primer momento.
   ========================================================= */
(() => {
'use strict';

const NEGOCIO = {
  nombre: 'Velma',
  whatsapp: '51000000000',                   // con código de país (51 es Perú). REEMPLAZAR por el real
  correo: 'pedidos@velma.example',
  direccion: 'Av. Ejemplo 123, Miraflores',
  referencia: 'Frente al parque, a media cuadra del mercado.',
  mapa: 'Miraflores, Lima, Perú',            // lo que se busca en Google Maps
  /* La red que no tenga se deja vacía ('') y su ícono desaparece. Igual con el correo. */
  redes: {
    instagram: 'https://www.instagram.com/',
    facebook: 'https://www.facebook.com/',
    tiktok: 'https://www.tiktok.com/'
  },
  mensajes: {
    general: '¡Hola! Quiero hacer un pedido.',
    duda: '¡Hola! Tengo una duda sobre un pedido.'
  },
  /* Horario de atención. dias: 0 = domingo, 1 = lunes … 6 = sábado. Sin horas = cerrado. */
  zona: 'America/Lima',
  horario: [
    { texto: 'Martes a viernes', dias: [2, 3, 4, 5], abre: '8:30', cierra: '19:30' },
    { texto: 'Sábado y domingo', dias: [6, 0], abre: '9:00', cierra: '14:30' },
    { texto: 'Lunes', dias: [1] }
  ],
  /* Días sueltos en que no se atiende, por ejemplo: ['2026-12-25', '2027-01-01'] */
  feriados: []
};

const $$ = (s, r = document) => [...r.querySelectorAll(s)];
NEGOCIO.whatsapp = NEGOCIO.whatsapp.replace(/\D/g, ''); // por si se pega con +, espacios o guiones
const waLink = texto => `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(texto)}`;

/* ---------- horario: siempre en hora de la tienda, no la del visitante ---------- */
const min = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
function ahora(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: NEGOCIO.zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(d).map(x => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
/* el día que cae n días después de hoy */
function dia(n, hoy) {
  const [a, m, d] = hoy.fecha.split('-').map(Number), f = new Date(Date.UTC(a, m - 1, d + n, 12));
  const valor = f.toISOString().slice(0, 10), h = NEGOCIO.horario.find(x => x.dias.includes(f.getUTCDay()));
  const abierto = h && h.abre && !NEGOCIO.feriados.includes(valor);
  return { valor, n, abre: abierto ? h.abre : null, cierra: abierto ? h.cierra : null, texto: f.toLocaleDateString('es-PE', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''), semana: f.getUTCDay() };
}
function estado(d) {
  const hoy = ahora(d), h = dia(0, hoy);
  if (h.abre && hoy.min >= min(h.abre) && hoy.min < min(h.cierra)) return { abierto: true, texto: `Abierto ahora, hasta las ${h.cierra}` };
  if (h.abre && hoy.min < min(h.abre)) return { abierto: false, texto: `Cerrado, abre hoy a las ${h.abre}` };
  for (let n = 1; n < 15; n++) {
    const x = dia(n, hoy);
    if (x.abre) return { abierto: false, texto: `Cerrado, abre ${n === 1 ? 'mañana' : 'el ' + x.texto.split(/,| /)[0]} a las ${x.abre}` };
  }
  return { abierto: false, texto: 'Cerrado por ahora' };
}
/* próximos días en que se puede recoger, respetando las horas de aviso del pedido */
function dias(horasAviso = 0, cuantos = 14, d) {
  const hoy = ahora(d), listo = hoy.min + horasAviso * 60, r = [];
  for (let n = 0; r.length < cuantos && n < 90; n++) {
    const x = dia(n, hoy);
    if (x.cierra && n * 1440 + min(x.cierra) - 30 >= listo) r.push({ valor: x.valor, texto: n === 0 ? `Hoy, ${x.texto}` : n === 1 ? `Mañana, ${x.texto}` : x.texto[0].toUpperCase() + x.texto.slice(1) });
  }
  return r;
}

/* ---------- poner los datos en la página ---------- */
$$('.brand-name').forEach(el => { el.textContent = NEGOCIO.nombre; });
$$('[data-wa]').forEach(a => { a.href = waLink(NEGOCIO.mensajes[a.dataset.wa] || NEGOCIO.mensajes.general); });
const enlazar = (a, url) => { if (url) a.href = url; else (a.closest('li') || a).hidden = true; };
$$('[data-social]').forEach(a => enlazar(a, NEGOCIO.redes[a.dataset.social]));
$$('.foot__social').forEach(d => { d.hidden = !Object.values(NEGOCIO.redes).some(Boolean); });
$$('[data-cfg]').forEach(el => { if (NEGOCIO[el.dataset.cfg]) el.textContent = NEGOCIO[el.dataset.cfg]; });
$$('[data-cfg-href="correo"]').forEach(a => enlazar(a, NEGOCIO.correo && 'mailto:' + NEGOCIO.correo));
$$('[data-maps]').forEach(a => { a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(NEGOCIO.mapa); });

function pintarHorario() {
  const e = estado(), hoy = dia(0, ahora()).semana;
  $$('.abierto').forEach(el => { el.textContent = e.texto; el.classList.toggle('si', e.abierto); el.hidden = false; });
  $$('.hours').forEach(dl => {
    dl.replaceChildren(...NEGOCIO.horario.map(h => {
      const fila = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = h.texto; dd.textContent = h.abre ? `${h.abre} – ${h.cierra}` : 'Cerrado';
      if (h.dias.includes(hoy)) fila.className = 'hoy';
      fila.append(dt, dd); return fila;
    }));
  });
}
pintarHorario();
setInterval(pintarHorario, 60000);

/* ---------- ficha para Google (no se publica mientras el teléfono sea el de ejemplo) ---------- */
const deEjemplo = /0{6}/.test(NEGOCIO.whatsapp);
if (deEjemplo) console.info('[velma] Faltan los datos reales del negocio: edítalos en js/negocio.js');
else {
  const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], hh = h => h.padStart(5, '0');
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Bakery', name: NEGOCIO.nombre,
    url: location.origin + location.pathname, image: new URL('img/compartir.jpg', location.href).href,
    telephone: '+' + NEGOCIO.whatsapp, email: NEGOCIO.correo || undefined, currenciesAccepted: 'PEN',
    address: { '@type': 'PostalAddress', streetAddress: NEGOCIO.direccion, addressCountry: 'PE' },
    openingHoursSpecification: NEGOCIO.horario.filter(h => h.abre).map(h => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.dias.map(x => D[x]), opens: hh(h.abre), closes: hh(h.cierra) })),
    sameAs: Object.values(NEGOCIO.redes).filter(u => u && new URL(u).pathname.length > 1)
  });
  document.head.appendChild(s);
}

window.VELMA_NEGOCIO = Object.assign(NEGOCIO, { waLink, estado, dias });
})();
