-- =====================================================================
--  Velma · Pastelería — esquema de Supabase
--  Pegar completo en  Supabase → SQL Editor → New query → Run.
--  Es seguro ejecutarlo más de una vez.
--
--  Quién puede qué:
--    · Cualquier visitante LEE los productos activos y las temporadas.
--    · Solo los correos de la tabla "admins" ESCRIBEN (productos,
--      temporada y fotos). Aunque alguien lograra crear una cuenta,
--      sin estar en "admins" no puede modificar nada.
-- =====================================================================

-- ---------- quién es administrador ----------
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- sin políticas: nadie la lee ni la escribe desde la web; solo se edita en el SQL Editor.

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.es_admin() from public;
grant execute on function public.es_admin() to anon, authenticated;

-- ---------- productos (carta y temporada) ----------
create table if not exists public.productos (
  id                text primary key,                 -- identificador corto, ej. 'fudge'
  seccion           text not null default 'carta' check (seccion in ('carta', 'temporada')),
  grupo             text not null,                    -- carta: tortas | mostrador | tartas · temporada: vendido | mesa
  orden             int  not null default 0,
  activo            boolean not null default true,    -- false = oculto en la página
  nombre            text not null,                    -- nombre completo (pedido de WhatsApp)
  titulo            text not null,                    -- primera parte del título de la tarjeta
  titulo_em         text not null default '',         -- segunda parte, en cursiva
  descripcion       text not null default '',         -- texto corto de la tarjeta
  precio            numeric(10, 2) not null check (precio >= 0),
  imagen_url        text,
  imagen_mini       text,                             -- copia de 560 px para las tarjetas; la crea el panel
  imagen_alt        text not null default '',
  imagen_pos        text,                             -- object-position, ej. '50% 80%'
  imagen_w          int,
  imagen_h          int,
  destacado         boolean not null default false,   -- tarjeta grande (solo grupo 'vendido')
  kicker            text,                             -- rótulo de la tarjeta grande
  etiqueta          text,                             -- insignia de la ventana de detalle
  descripcion_larga text,
  datos             jsonb not null default '[]'::jsonb,        -- [["Porciones","12"], ...]
  ingredientes      text[] not null default '{}',
  alergenos         text,
  nota              text,
  creado            timestamptz not null default now(),
  actualizado       timestamptz not null default now()
);
create index if not exists productos_grupo_orden on public.productos (seccion, grupo, orden);

-- ---------- temporadas (una fila por fecha festiva) ----------
create table if not exists public.temporadas (
  id                 text primary key,                -- ej. 'san-valentin'
  nombre_menu        text not null,                   -- texto en el menú
  diseno             text not null default 'celebracion',  -- clave de js/temporadas.js: colores, guirnalda, adorno
  activa             boolean not null default false,
  cuando             text not null default 'siempre' check (cuando in ('auto', 'anual', 'unica', 'siempre')),
                     -- auto = fechas habituales del diseño · anual = fechas escritas, cada año
                     -- unica = fechas escritas, una vez · siempre = mientras esté activa
  fecha_inicio       date,
  fecha_fin          date,
  animacion          boolean not null default true,   -- lo que cae de fondo
  etiqueta           text not null default '',
  titulo             text not null default '',
  titulo_em          text not null default '',
  texto              text not null default '',
  fantasma           text not null default '',        -- palabra grande de fondo
  destacados_titulo  text not null default 'Lo más vendido',
  destacados_nota    text not null default '',
  mesa_titulo        text not null default 'Más para tu mesa',
  mesa_nota          text not null default '',
  -- vacíos = los del diseño
  guirnalda_url      text,                            -- banner superior 1440×160
  adorno_url         text,                            -- cuadrado 160×160
  color_principal    text check (color_principal ~ '^#[0-9A-Fa-f]{6}$'),
  color_acento       text check (color_acento    ~ '^#[0-9A-Fa-f]{6}$'),
  color_fondo        text check (color_fondo     ~ '^#[0-9A-Fa-f]{6}$'),
  creado             timestamptz not null default now(),
  actualizado        timestamptz not null default now(),
  check (cuando <> 'anual' or (fecha_inicio is not null and fecha_fin is not null)),
  check (cuando <> 'unica' or fecha_inicio is null or fecha_fin is null or fecha_fin >= fecha_inicio)
);

-- cada producto de temporada pertenece a una; al borrar la temporada se borran los suyos
alter table public.productos
  add column if not exists temporada_id text references public.temporadas (id) on delete cascade,
  add column if not exists imagen_mini text;

-- si ya habías ejecutado la versión anterior (una sola "temporada"), se pasa a la tabla nueva
do $$
begin
  if to_regclass('public.temporada') is not null then
    insert into public.temporadas (id, nombre_menu, diseno, activa, cuando, fecha_inicio, fecha_fin, etiqueta, titulo, titulo_em, texto, fantasma,
      destacados_titulo, destacados_nota, mesa_titulo, mesa_nota, guirnalda_url, adorno_url, color_principal, color_acento, color_fondo)
    select 'navidad', nombre_menu, 'navidad', activa, case when fecha_inicio is null and fecha_fin is null then 'siempre' else 'unica' end,
      fecha_inicio, fecha_fin, etiqueta, titulo, titulo_em, texto, fantasma, destacados_titulo, destacados_nota, mesa_titulo, mesa_nota,
      nullif(guirnalda_url, 'img/guirnalda.svg'), nullif(adorno_url, 'img/adorno.svg'), color_principal, color_acento, color_fondo
    from public.temporada
    on conflict (id) do nothing;
    update public.productos set temporada_id = 'navidad'
      where seccion = 'temporada' and temporada_id is null and exists (select 1 from public.temporadas where id = 'navidad');
    drop table public.temporada;
  end if;
end $$;

alter table public.productos drop constraint if exists productos_temporada;
alter table public.productos add constraint productos_temporada
  check ((seccion = 'temporada') = (temporada_id is not null));
create index if not exists productos_temporada_id on public.productos (temporada_id);

-- fecha de última modificación automática
create or replace function public.tocar_actualizado()
returns trigger language plpgsql as $$
begin
  new.actualizado := now();
  return new;
end;
$$;
drop trigger if exists productos_actualizado on public.productos;
create trigger productos_actualizado before update on public.productos
  for each row execute function public.tocar_actualizado();
drop trigger if exists temporadas_actualizado on public.temporadas;
create trigger temporadas_actualizado before update on public.temporadas
  for each row execute function public.tocar_actualizado();

-- ---------- seguridad por filas (RLS) ----------
alter table public.productos enable row level security;
alter table public.temporadas enable row level security;

drop policy if exists productos_leer     on public.productos;
drop policy if exists productos_insertar on public.productos;
drop policy if exists productos_editar   on public.productos;
drop policy if exists productos_borrar   on public.productos;
create policy productos_leer     on public.productos for select using (activo or public.es_admin());
create policy productos_insertar on public.productos for insert with check (public.es_admin());
create policy productos_editar   on public.productos for update using (public.es_admin()) with check (public.es_admin());
create policy productos_borrar   on public.productos for delete using (public.es_admin());

drop policy if exists temporadas_leer     on public.temporadas;
drop policy if exists temporadas_insertar on public.temporadas;
drop policy if exists temporadas_editar   on public.temporadas;
drop policy if exists temporadas_borrar   on public.temporadas;
create policy temporadas_leer     on public.temporadas for select using (true);
create policy temporadas_insertar on public.temporadas for insert with check (public.es_admin());
create policy temporadas_editar   on public.temporadas for update using (public.es_admin()) with check (public.es_admin());
create policy temporadas_borrar   on public.temporadas for delete using (public.es_admin());

-- ---------- permisos de tabla ----------
grant select on public.productos, public.temporadas to anon, authenticated;
grant insert, update, delete on public.productos to authenticated;
grant insert, update, delete on public.temporadas to authenticated;

-- ---------- fotos: bucket público "imagenes" ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists imagenes_leer     on storage.objects;
drop policy if exists imagenes_subir    on storage.objects;
drop policy if exists imagenes_cambiar  on storage.objects;
drop policy if exists imagenes_borrar   on storage.objects;
create policy imagenes_leer    on storage.objects for select using (bucket_id = 'imagenes');
create policy imagenes_subir   on storage.objects for insert with check (bucket_id = 'imagenes' and public.es_admin());
create policy imagenes_cambiar on storage.objects for update using (bucket_id = 'imagenes' and public.es_admin());
create policy imagenes_borrar  on storage.objects for delete using (bucket_id = 'imagenes' and public.es_admin());

-- =====================================================================
--  ÚLTIMO PASO (cambia el correo por el de tu clienta y ejecútalo):
--
--    insert into public.admins (email) values ('correo-de-ella@gmail.com')
--    on conflict do nothing;
-- =====================================================================
