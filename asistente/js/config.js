/* Conexión a la nube (opcional), para sincronizar varios celulares y computadores.
   Vacío → la app guarda todo solo en este dispositivo.
   Lleno → la app pide iniciar sesión una vez; luego funciona con o sin internet y
           sincroniza sola cuando hay conexión.
   Puede ser el MISMO proyecto de Supabase de la app de facturación: ejecute
   asistente/supabase/schema.sql en él. La "anon key" es pública por diseño
   (la protección la dan las políticas RLS). NUNCA ponga la "service_role key". */
export const NUBE = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
};
