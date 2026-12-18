/* Conexión con Supabase.
   Se rellena una sola vez (ver supabase/README.md). Mientras `url` o `anonKey`
   estén vacíos, la página usa contenido.json y sigue funcionando igual.

   La clave "anon" / "publishable" es PÚBLICA por diseño: lo que protege los
   datos son las políticas RLS de supabase/schema.sql.
   NUNCA pongas aquí la clave "service_role" ni "secret". */
window.SUPABASE_CONFIG = {
  url: '',       // ej. 'https://abcdefghijk.supabase.co'
  anonKey: ''    // ej. 'eyJhbGciOi…' (anon) o 'sb_publishable_…'
};
