/* =========================================================
   Diseños de temporada. Los usan la página y el panel /admin.

   Cada diseño trae hechos los colores, la guirnalda, el adorno, lo que cae
   de fondo, las fechas habituales y un texto de ejemplo. Al crear una temporada
   se elige uno y solo se escribe el contenido.

   Para agregar un diseño: copia un bloque, cambia la clave y guarda sus dos
   imágenes en img/temporadas/<clave>-guirnalda.svg (1440×160) y
   img/temporadas/<clave>-adorno.svg (160×160).
   ========================================================= */
(() => {
'use strict';

/* ---------- fechas (texto AAAA-MM-DD, en hora local) ---------- */
const dos = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const fijo = (ini, fin) => a => [`${a}-${ini}`, `${fin < ini ? a + 1 : a}-${fin}`];
const domingo = (a, mes, n) => { const d = new Date(a, mes - 1, 1); d.setDate(1 + (7 - d.getDay()) % 7 + (n - 1) * 7); return d; };
function pascua(a) { // algoritmo gregoriano anónimo
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7;
  return new Date(a, 2, 28 + i - j);
}

/* fondo: color de la sección · principal: cursivas sobre las tarjetas · acento: detalles sobre el fondo
   tarjetas: los cuatro tonos que se alternan · cae: lo que cae de fondo ('' = nada) */
const DISENOS = {
  navidad: {
    nombre: 'Navidad', palabras: /navid|nochebuena|papa noel/, fechas: fijo('11-25', '12-26'), cuando: '25 de noviembre al 26 de diciembre',
    fondo: '#1F4B3A', principal: '#2F6B4F', acento: '#E5B96B', tarjetas: ['#EADFC2', '#BCD3BE', '#F2E2B5', '#D3E4E1'], cae: '❄', campana: true,
    textos: { etiqueta: 'Edición navideña', titulo: 'Endulza tu', titulo_em: 'Navidad', fantasma: 'navidad', texto: 'Tortas, panetón y postres para compartir en familia. Agrégalos a tu pedido igual que el resto de la carta; las tortas navideñas se encargan con anticipación.' }
  },
  'ano-nuevo': {
    nombre: 'Año Nuevo', palabras: /ano nuevo|fin de ano|nochevieja/, fechas: fijo('12-27', '01-02'), cuando: '27 de diciembre al 2 de enero',
    fondo: '#1C2A4D', principal: '#34508C', acento: '#E7C36F', tarjetas: ['#F0E3C4', '#D5DEEC', '#F7EBC8', '#E3DDF0'], cae: '✦',
    textos: { etiqueta: 'Edición de Año Nuevo', titulo: 'Brinda con', titulo_em: 'algo dulce', fantasma: 'brindis', texto: 'Tortas y bocaditos para recibir el año en buena compañía. Encarga con 48 horas de aviso.' }
  },
  'san-valentin': {
    nombre: 'San Valentín', palabras: /valentin|enamorad|amor/, fechas: fijo('02-01', '02-14'), cuando: '1 al 14 de febrero',
    fondo: '#6B1A36', principal: '#A82850', acento: '#F3B6C4', tarjetas: ['#F9D5DE', '#FBE6E0', '#F6E3C5', '#EFD3E6'], cae: '♥',
    textos: { etiqueta: 'Edición de San Valentín', titulo: 'Dilo con', titulo_em: 'algo dulce', fantasma: 'amor', texto: 'Tortas y detalles para regalar a quien más quieres. Escribimos tu mensaje sobre la torta.' }
  },
  pascua: {
    nombre: 'Pascua', palabras: /pascua|semana santa/, fechas: a => { const f = pascua(a), i = new Date(f); i.setDate(i.getDate() - 14); return [iso(i), iso(f)]; }, cuando: 'dos semanas antes, hasta el Domingo de Pascua',
    fondo: '#453A6B', principal: '#6A4FA3', acento: '#F9DD8C', tarjetas: ['#F9E7AE', '#CFE7E1', '#F8D3DB', '#DFD5F0'], cae: '✿',
    textos: { etiqueta: 'Edición de Pascua', titulo: 'Una Pascua', titulo_em: 'muy dulce', fantasma: 'pascua', texto: 'Postres frescos y de colores para la mesa del domingo. Encarga con 48 horas de aviso.' }
  },
  'dia-madre': {
    nombre: 'Día de la Madre', palabras: /madre|mama/, fechas: a => [`${a}-05-01`, iso(domingo(a, 5, 2))], cuando: '1 de mayo al segundo domingo',
    fondo: '#6A2B4C', principal: '#A03A68', acento: '#F8C3D0', tarjetas: ['#F8D5DE', '#D9E8D4', '#FBE9B9', '#E8D8EF'], cae: '✿',
    textos: { etiqueta: 'Especial Día de la Madre', titulo: 'Para la que', titulo_em: 'siempre está', fantasma: 'mamá', texto: 'Tortas con flores y postres para consentirla en su día. Podemos escribir tu mensaje.' }
  },
  'dia-padre': {
    nombre: 'Día del Padre', palabras: /padre|papa/, fechas: a => [`${a}-06-01`, iso(domingo(a, 6, 3))], cuando: '1 de junio al tercer domingo',
    fondo: '#22384F', principal: '#A04434', acento: '#E3BF88', tarjetas: ['#EFE0C6', '#CFDEE8', '#F3E4C0', '#EAD6CB'], cae: '',
    textos: { etiqueta: 'Especial Día del Padre', titulo: 'Para el que', titulo_em: 'repite postre', fantasma: 'papá', texto: 'Chocolate, café y avellana: los sabores que más pide papá, listos para celebrar.' }
  },
  'fiestas-patrias': {
    nombre: 'Fiestas Patrias', palabras: /patria|peru|28 de julio/, fechas: fijo('07-15', '07-29'), cuando: '15 al 29 de julio',
    fondo: '#7E1620', principal: '#B0202C', acento: '#F3D08A', tarjetas: ['#F8DAD6', '#FBF1E6', '#F6E2BC', '#F3D3CF'], cae: '✦',
    textos: { etiqueta: 'Edición Fiestas Patrias', titulo: 'Celebra con', titulo_em: 'sabor peruano', fantasma: 'perú', texto: 'Postres para compartir en el feriado con la familia. Encarga con 48 horas de aviso.' }
  },
  halloween: {
    nombre: 'Halloween', palabras: /hallow|brujas|calabaza/, fechas: fijo('10-15', '10-31'), cuando: '15 al 31 de octubre',
    fondo: '#2B1B3D', principal: '#A3480F', acento: '#F7A656', tarjetas: ['#F8DDBB', '#DCD0EA', '#FAE7B5', '#E3DCD6'], cae: '✦',
    textos: { etiqueta: 'Edición Halloween', titulo: 'Dulce', titulo_em: 'o dulce', fantasma: 'boo', texto: 'Postres para la noche más divertida del año. Pídelos en caja para compartir.' }
  },
  celebracion: {
    nombre: 'Celebración (para cualquier fecha)', palabras: null, fechas: null, cuando: '',
    fondo: '#5B2A47', principal: '#A23A66', acento: '#F6D06F', tarjetas: ['#F9D8DF', '#D3EBE1', '#FBEABB', '#E5DAF2'], cae: '✦',
    textos: { etiqueta: 'Edición especial', titulo: 'Celebra con', titulo_em: 'nosotros', fantasma: 'fiesta', texto: '' }
  }
};
const diseno = clave => DISENOS[clave] || DISENOS.celebracion;
const imagen = (clave, cual) => `img/temporadas/${DISENOS[clave] ? clave : 'celebracion'}-${cual}.svg`;

/* «San Valentín 2027» → 'san-valentin' ('' si no reconoce la fecha) */
function reconocer(nombre) {
  const n = String(nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return Object.keys(DISENOS).find(k => DISENOS[k].palabras && DISENOS[k].palabras.test(n)) || '';
}

/* ---------- cuándo se muestra ----------
   cuando = 'auto'    fechas habituales del diseño, cada año
            'anual'   las fechas escritas, cada año
            'unica'   las fechas escritas, una sola vez
            'siempre' mientras esté activa */
function rango(t, hoy = iso(new Date())) { // la vuelta actual o la próxima
  const a = Number(hoy.slice(0, 4));
  let f = null;
  if (t.cuando === 'auto') f = diseno(t.diseno).fechas;
  else if (t.cuando === 'anual' && t.fecha_inicio && t.fecha_fin) f = fijo(t.fecha_inicio.slice(5), t.fecha_fin.slice(5));
  else if (t.cuando === 'unica') return [t.fecha_inicio || '', t.fecha_fin || ''];
  if (!f) return ['', ''];
  return [a - 1, a, a + 1].map(f).find(r => r[1] >= hoy);
}
function vigente(t, hoy = iso(new Date())) {
  if (!t || !t.activa) return false;
  const [ini, fin] = rango(t, hoy);
  return (!ini || hoy >= ini) && (!fin || hoy <= fin);
}
/* si coinciden varias, gana la que empezó más tarde; sin productos no se muestra */
function elegir(lista, conProductos, hoy = iso(new Date())) {
  return (lista || []).filter(t => vigente(t, hoy) && conProductos(t.id))
    .sort((a, b) => rango(b, hoy)[0].localeCompare(rango(a, hoy)[0]))[0] || null;
}

/* ---------- colores: se corrigen solos para que el texto siempre se lea ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mezcla = (h, con, pct) => { const a = rgb(h), b = rgb(con); return '#' + a.map((v, i) => Math.round(v * pct / 100 + b[i] * (100 - pct) / 100).toString(16).padStart(2, '0')).join(''); };
const luz = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function ajustar(color, contra, minimo, hacia) {
  let c = color;
  for (let p = 95; p >= 0 && contra.some(x => contraste(c, x) < minimo); p -= 5) c = mezcla(color, hacia, p);
  return c;
}
const hexOk = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
function colores(t) {
  const d = diseno(t.diseno), de = k => hexOk(t['color_' + k]) ? t['color_' + k] : d[k];
  const fondo = ajustar(de('fondo'), ['#FBF6EE'], 7, '#000000');
  return {
    fondo, tarjetas: d.tarjetas,
    principal: ajustar(de('principal'), d.tarjetas, 4.5, '#000000'),
    acento: ajustar(de('acento'), [fondo], 4.5, '#FFFFFF')
  };
}

window.VELMA_TEMPORADAS = { DISENOS, diseno, imagen, reconocer, rango, vigente, elegir, colores, mezcla, contraste, hoy: () => iso(new Date()) };
})();
