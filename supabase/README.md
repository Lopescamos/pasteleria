# Conectar la página con Supabase

La página sigue en GitHub Pages. Supabase guarda los **productos, las temporadas y las fotos**, y la clienta los edita en `/admin` con correo y contraseña.

```
Visitante ──► página (GitHub Pages) ──► lee Supabase ──► dibuja carta y temporada vigente
Clienta   ──► /admin (correo + clave) ──► escribe en Supabase (productos, temporadas, fotos)
```

Mientras `js/supabase-config.js` esté vacío, la página usa `contenido.json` y se ve igual que siempre.

## Lo que tienes que configurar (una sola vez)

Los nombres de los menús de Supabase cambian con el tiempo; si alguno no coincide, busca el equivalente.

### 1. Crear el proyecto
1. Entra a <https://supabase.com> y crea una cuenta gratuita.
2. **New project**: ponle un nombre (ej. `velma`), elige una región cercana a tus clientes y guarda la contraseña de la base de datos.
3. Espera a que termine de crearse.

### 2. Crear las tablas, la seguridad y las fotos
1. **SQL Editor → New query**, pega todo `supabase/schema.sql` y pulsa **Run**. Si ya lo habías ejecutado antes, hazlo otra vez: agrega lo nuevo sin borrar nada.
2. Otra consulta nueva: pega `supabase/seed.sql` y **Run**. Carga la carta y ocho temporadas con productos de ejemplo. Solo Navidad queda activada; las demás esperan a que ella revise sus productos.

### 3. Crear el usuario de la clienta
1. **Authentication → Users → Add user → Create new user**.
2. Escribe su correo y una contraseña; marca **Auto Confirm User** y crea el usuario.
3. En **SQL Editor** autoriza ese correo como administrador (cámbialo por el real):

   ```sql
   insert into public.admins (email) values ('correo-de-ella@gmail.com');
   ```

   Sin este paso la cuenta puede entrar, pero el servidor no le dejará guardar nada.

### 4. Cerrar el registro público
**Authentication → Sign In / Providers → Email** (o *Settings*): desactiva **Allow new users to sign up**. Así nadie más puede crear cuentas. (Aunque alguien lo lograra, sin estar en `admins` no puede modificar nada.)

### 5. Copiar las claves a la página
1. **Project Settings → API** (o *API Keys*).
2. Copia la **Project URL** y la clave **anon public** (o *publishable*).
3. Pégalas en `js/supabase-config.js`:

   ```js
   window.SUPABASE_CONFIG = {
     url: 'https://TU-PROYECTO.supabase.co',
     anonKey: 'eyJ…'
   };
   ```

   Esa clave es pública por diseño. **Nunca** pongas la `service_role` ni la `secret` en el código.

### 6. (Recomendado) Dirección del sitio
**Authentication → URL Configuration → Site URL**: la dirección de tu GitHub Pages. No hace falta para entrar con correo y contraseña, pero evita sorpresas si luego activas recuperación de contraseña por correo.

### 7. Publicar y probar
1. Sube el cambio a GitHub (el sitio se republica en uno o dos minutos).
2. Abre `https://tu-sitio/admin/`, entra con el correo y la contraseña de ella.
3. Cambia un precio, recarga la página pública y comprueba que se actualizó.

## Qué no hay que configurar
- **CORS**: Supabase acepta peticiones desde cualquier origen por defecto.
- **Bucket de fotos**: lo crea `schema.sql` (`imagenes`, público, 5 MB, JPG/PNG/WebP/SVG).
- **Servidor propio**: no hay ninguno.

## Temporadas

Cada fecha festiva trae hecho su diseño (colores, guirnalda, adorno, animación, fechas y textos de ejemplo): Navidad, Año Nuevo, San Valentín, Pascua, Día de la Madre, Día del Padre, Fiestas Patrias y Halloween. Hay uno más, Celebración, para fechas propias.

- Al crear una temporada, el panel reconoce el nombre y elige el diseño. Ella solo escribe los textos y agrega los productos.
- Una temporada se ve cuando está **activada**, es su fecha y tiene productos visibles. Si coinciden dos, gana la que empezó más tarde.
- **Vista previa** abre `/?temporada=<id>` y la muestra aunque esté apagada. Esa dirección funciona para cualquiera que la tenga.
- Para agregar otro diseño, sigue las instrucciones al inicio de `js/temporadas.js`.
- Si cambias `contenido.json`, ejecuta `node supabase/generar-seed.mjs` para que `seed.sql` diga lo mismo.

## Cosas a tener en cuenta
- **Copia de respaldo**: si Supabase no responde, la página usa la última copia guardada en el navegador y, si no hay, `contenido.json` (el catálogo original). Espera 4,5 s cuando ya tiene una copia y 8 s en la primera visita. Ese archivo no se actualiza solo.
- **Proyecto en pausa**: el plan gratuito puede pausar los proyectos sin actividad durante un tiempo (confirma la política vigente). Se reactiva con un clic en el panel de Supabase, y mientras tanto la página muestra el respaldo.
- **Olvidó la contraseña**: ella puede cambiarla en la pestaña *Cuenta* del panel; si la perdió del todo, la restableces tú en *Authentication → Users*.
- **Posicionamiento en Google**: al dibujarse con JavaScript, los productos se indexan peor. Para una pastelería local suele bastar.
- **Fotos**: el panel las achica a 1280 px de ancho antes de subirlas y guarda además una copia de 560 px para las tarjetas, que pesa cerca de la tercera parte. La grande solo se descarga al ampliar el producto. La guirnalda (1440×160) y el adorno (160×160) se ajustan solas a su medida.
