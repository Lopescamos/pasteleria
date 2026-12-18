# Entorno local

Imita en tu computadora el proyecto de Supabase, para probar todo antes de tocar la nube. Solo necesitas Docker Desktop abierto.

```
docker compose up -d
```

La primera vez descarga las imágenes y tarda unos minutos. Cuando el comando termina, ya está listo.

| Qué | Dónde |
|---|---|
| Página | <http://localhost:8080> |
| Panel | <http://localhost:8080/admin/> |
| API (hace de `xxxx.supabase.co`) | `http://localhost:54321` |
| Postgres | `localhost:54322`, base `postgres`, usuario `postgres`, clave `velma-local` |

## Cuentas de prueba

| Correo | Contraseña | Para probar |
|---|---|---|
| `clienta@velma.test` | `velma-local-123` | Lo que verá tu clienta: puede editar todo |
| `intrusa@velma.test` | `velma-local-123` | Tiene cuenta pero no está en `admins`: el panel no la deja entrar |

## Comandos

| Comando | Qué hace |
|---|---|
| `node docker/probar.mjs` | Prueba permisos, productos, fotos, temporadas y sus fechas |
| `docker compose logs preparar` | Muestra si el esquema y los datos se cargaron bien |
| `docker compose down` | Apaga y **conserva** los datos |
| `docker compose down -v` | Apaga y **borra** los datos: el próximo arranque vuelve al catálogo inicial |

Si cambias `supabase/schema.sql`, aplícalo con `docker compose run --rm preparar`.

## Qué contiene

Son las mismas piezas que usa Supabase (Postgres, Auth, Data API y Storage), con los mismos `supabase/schema.sql` y `supabase/seed.sql` que irán a la nube. Se suma un producto oculto de prueba.

- La página recibe `docker/supabase-config.local.js` en lugar de `js/supabase-config.js`, así que no hay que editar nada para pasar de local a producción.
- Las claves son de mentira y solo valen aquí. El entorno no usa tu `.env`.
- Los puertos solo se abren en tu computadora, no en la red. Para probar en el celular usa el modo responsive del navegador.

## Qué no cubre

- El panel web de Supabase (Table Editor, SQL Editor): usa un cliente de Postgres con los datos de arriba.
- Los ajustes de la cuenta en la nube: registro público desactivado, pausa por inactividad y límites del plan gratuito.
