/* Conexión a la nube (opcional).
   Vacío  → la aplicación guarda todo en este navegador (modo local).
   Lleno  → la aplicación pide inicio de sesión y guarda en Supabase.
   La "anon key" de Supabase es pública por diseño: la protección de los datos
   la dan las políticas RLS de supabase/schema.sql. NUNCA ponga aquí la
   "service_role key". Ver facturacion/README.md. */
export const NUBE = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  // Dirección pública del visor que abre el código QR. Vacío = la misma carpeta de la app.
  URL_VISOR: '',
};
