#!/bin/bash
# Deja la base local lista. Se puede repetir: no pisa lo que hayas editado.
set -euo pipefail
sql() { psql -v ON_ERROR_STOP=1 -q "$@"; }

echo "· esquema y seguridad"
sql -f /sql/schema.sql

# "navidad" sola = base vacía o recién pasada desde la versión de una temporada
if [ "$(sql -tAc "select count(*) from public.temporadas where id <> 'navidad'")" = "0" ]; then
  echo "· catálogo y temporadas de ejemplo"
  sql -f /sql/seed.sql
  sql -f /docker-local/db/datos-prueba.sql
fi

crear_usuario() { # correo contraseña
  local codigo
  codigo=$(curl -sS -o /tmp/r.json -w '%{http_code}' -X POST http://auth:9999/admin/users \
    -H "Authorization: Bearer $SERVICE_KEY" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$2\",\"email_confirm\":true}")
  case "$codigo" in
    200|201) echo "· usuario creado: $1" ;;
    422)     echo "· usuario ya existía: $1" ;;
    *)       echo "ERROR creando $1 ($codigo): $(cat /tmp/r.json)"; exit 1 ;;
  esac
}
crear_usuario clienta@velma.test velma-local-123   # administradora
crear_usuario intrusa@velma.test velma-local-123   # tiene cuenta, pero NO está en admins
sql -c "insert into public.admins (email) values ('clienta@velma.test') on conflict do nothing"
sql -c "notify pgrst, 'reload schema'"
echo "LISTO → http://localhost:8080  ·  panel: http://localhost:8080/admin/"
