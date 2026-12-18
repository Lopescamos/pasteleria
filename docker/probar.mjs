// Prueba el entorno local de punta a punta:  node docker/probar.mjs
// Usa la misma API que la página y el panel, y al final deja los datos como estaban.
import { readFileSync } from 'node:fs';

const SITIO = 'http://localhost:8080', API = 'http://localhost:54321';
const ANON = readFileSync(new URL('./supabase-config.local.js', import.meta.url), 'utf8').match(/anonKey: '([^']+)'/)[1];

let fallos = 0;
const ok = (nombre, pasa, detalle = '') => { if (!pasa) fallos++; console.log(`${pasa ? '  ok  ' : 'FALLA '} ${nombre}${pasa ? '' : '  → ' + detalle}`); };

async function pedir(ruta, { token, metodo = 'GET', cuerpo, prefer, tipo = 'application/json', clave = true } = {}) {
  const headers = { 'Content-Type': tipo };
  if (clave) headers.apikey = ANON;
  if (token) headers.Authorization = 'Bearer ' + token;
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(API + ruta, { method: metodo, headers, body: cuerpo === undefined ? undefined : tipo === 'application/json' ? JSON.stringify(cuerpo) : cuerpo });
  const texto = await r.text();
  let datos; try { datos = JSON.parse(texto); } catch { datos = texto; }
  return { estado: r.status, datos, texto };
}
const entrar = (email, password) => pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email, password } });
const VER = 'return=representation';

console.log('\nPágina');
ok('la página carga', (await fetch(SITIO + '/')).status === 200);
ok('el panel carga', (await fetch(SITIO + '/admin/')).status === 200);
ok('usa la configuración local', (await (await fetch(SITIO + '/js/supabase-config.js')).text()).includes('localhost:54321'));
for (const r of ['/.env', '/.git/config', '/docker-compose.yml']) ok(`no expone ${r}`, (await fetch(SITIO + r)).status === 404);

console.log('\nVisitante (sin sesión)');
const publicos = await pedir('/rest/v1/productos?select=id,activo');
ok('lee productos', publicos.estado === 200 && publicos.datos.length > 0, publicos.texto);
ok('no ve productos ocultos', publicos.estado === 200 && publicos.datos.every(p => p.activo), publicos.texto);
ok('lee la temporada', (await pedir('/rest/v1/temporada?id=eq.1')).datos?.length === 1);
ok('sin clave de API, rechazado', (await pedir('/rest/v1/productos', { clave: false })).estado === 401);
ok('no puede leer admins', (await pedir('/rest/v1/admins')).estado >= 400);
ok('no puede crear productos', (await pedir('/rest/v1/productos', { metodo: 'POST', cuerpo: { id: 'x-hack', grupo: 'tortas', nombre: 'x', titulo: 'x', precio: 1 } })).estado >= 400);
ok('no puede registrarse', (await pedir('/auth/v1/signup', { metodo: 'POST', cuerpo: { email: 'nueva@velma.test', password: 'velma-local-123' } })).estado >= 400);
ok('contraseña incorrecta, rechazada', (await entrar('clienta@velma.test', 'mala')).estado === 400);

console.log('\nCuenta que NO es administradora');
const intrusa = (await entrar('intrusa@velma.test', 'velma-local-123')).datos.access_token;
ok('inicia sesión', !!intrusa);
ok('es_admin() = false', (await pedir('/rest/v1/rpc/es_admin', { metodo: 'POST', cuerpo: {}, token: intrusa })).datos === false);
const r1 = await pedir('/rest/v1/productos?id=eq.fudge', { metodo: 'PATCH', cuerpo: { precio: 1 }, token: intrusa, prefer: VER });
ok('no puede cambiar precios', r1.estado >= 400 || r1.datos.length === 0, r1.texto);
const r2 = await pedir('/rest/v1/productos?id=eq.fudge', { metodo: 'DELETE', token: intrusa, prefer: VER });
ok('no puede borrar', r2.estado >= 400 || r2.datos.length === 0, r2.texto);
ok('no puede hacerse admin', (await pedir('/rest/v1/admins', { metodo: 'POST', cuerpo: { email: 'intrusa@velma.test' }, token: intrusa })).estado >= 400);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
ok('no puede subir fotos', (await pedir('/storage/v1/object/imagenes/prueba/intrusa.png', { metodo: 'POST', cuerpo: PNG, tipo: 'image/png', token: intrusa })).estado >= 400);

console.log('\nClienta (administradora)');
const ella = (await entrar('clienta@velma.test', 'velma-local-123')).datos.access_token;
ok('inicia sesión', !!ella);
ok('es_admin() = true', (await pedir('/rest/v1/rpc/es_admin', { metodo: 'POST', cuerpo: {}, token: ella })).datos === true);
const todos = await pedir('/rest/v1/productos?select=id,activo', { token: ella });
ok('ve también los ocultos', todos.datos.some?.(p => !p.activo), todos.texto);

const ID = 'prueba-auto', ruta = `/storage/v1/object/imagenes/prueba/${ID}.png`;
await pedir('/rest/v1/productos?id=eq.' + ID, { metodo: 'DELETE', token: ella });
const foto = await pedir(ruta, { metodo: 'POST', cuerpo: PNG, tipo: 'image/png', token: ella });
ok('sube una foto', foto.estado === 200, foto.texto);
const publica = await fetch(`${API}/storage/v1/object/public/imagenes/prueba/${ID}.png`);
ok('la foto es pública', publica.status === 200 && publica.headers.get('content-type') === 'image/png', String(publica.status));
const texto = await pedir('/storage/v1/object/imagenes/prueba/malo.html', { metodo: 'POST', cuerpo: '<b>x</b>', tipo: 'text/html', token: ella });
ok('rechaza archivos que no son imagen', texto.estado >= 400, texto.texto);

const alta = await pedir('/rest/v1/productos', { metodo: 'POST', token: ella, prefer: VER, cuerpo: { id: ID, seccion: 'carta', grupo: 'tortas', orden: 98, nombre: 'Prueba', titulo: 'Prueba', precio: 10, datos: [['Porciones', '8']], ingredientes: ['Limón'] } });
ok('crea un producto', alta.estado === 201, alta.texto);
const cambio = await pedir('/rest/v1/productos?id=eq.' + ID, { metodo: 'PATCH', cuerpo: { precio: 12.5 }, token: ella, prefer: VER });
ok('edita el precio', cambio.datos?.[0]?.precio === 12.5, cambio.texto);
ok('el visitante ve el cambio', (await pedir(`/rest/v1/productos?id=eq.${ID}`)).datos?.[0]?.precio === 12.5);
ok('precio negativo, rechazado', (await pedir('/rest/v1/productos?id=eq.' + ID, { metodo: 'PATCH', cuerpo: { precio: -1 }, token: ella })).estado >= 400);
ok('lo elimina', (await pedir('/rest/v1/productos?id=eq.' + ID, { metodo: 'DELETE', token: ella, prefer: VER })).datos?.length === 1);

const antes = (await pedir('/rest/v1/temporada?id=eq.1')).datos[0];
const temp = await pedir('/rest/v1/temporada?on_conflict=id', { metodo: 'POST', cuerpo: { id: 1, nombre_menu: 'Prueba' }, token: ella, prefer: 'resolution=merge-duplicates,' + VER });
ok('guarda la temporada', temp.datos?.[0]?.nombre_menu === 'Prueba' && temp.datos[0].titulo === antes.titulo, temp.texto);
const vuelta = await pedir('/rest/v1/temporada?id=eq.1', { metodo: 'PATCH', cuerpo: antes, token: ella, prefer: VER });
ok('la temporada queda como estaba', vuelta.datos?.[0]?.nombre_menu === antes.nombre_menu, vuelta.texto);
await pedir(ruta, { metodo: 'DELETE', token: ella });

console.log(fallos ? `\n${fallos} prueba(s) fallaron\n` : '\nTodo en orden\n');
process.exitCode = fallos ? 1 : 0;
