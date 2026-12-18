// Genera seed.sql a partir de contenido.json, para que los dos digan lo mismo:
//   node supabase/generar-seed.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const { productos, temporadas } = JSON.parse(readFileSync(new URL('../contenido.json', import.meta.url), 'utf8'));
const texto = v => "'" + String(v).replace(/'/g, "''") + "'";
const valor = (v, k) => v === null ? 'null'
  : k === 'datos' ? texto(JSON.stringify(v)) + '::jsonb'
  : Array.isArray(v) ? (v.length ? `array[${v.map(texto).join(', ')}]` : `'{}'`) + '::text[]'
  : typeof v === 'string' ? texto(v) : String(v);
const tabla = (nombre, filas) => {
  const cols = Object.keys(filas[0]);
  return `insert into public.${nombre} (${cols.join(', ')}) values\n${filas.map(f => `  (${cols.map(c => valor(f[c], c)).join(', ')})`).join(',\n')}\non conflict (id) do nothing;\n`;
};
writeFileSync(new URL('./seed.sql', import.meta.url), `-- Datos iniciales: la carta y las temporadas con productos de ejemplo.
-- Archivo generado por generar-seed.mjs; no lo edites a mano.
-- Ejecutar DESPUÉS de schema.sql. Es seguro repetirlo (no duplica ni pisa filas).

${tabla('temporadas', temporadas)}
${tabla('productos', productos)}`);
console.log(`seed.sql: ${productos.length} productos, ${temporadas.length} temporadas`);
