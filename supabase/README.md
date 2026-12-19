# Configuración de Supabase para BellaSkin

## 1. Crear proyecto en Supabase
1. Ingresa a [supabase.com](https://supabase.com) y crea un proyecto nuevo (ej. `bellaskin`).
2. Ve a **SQL Editor -> New query**.
3. Ejecuta los scripts en orden (o pega directamente `schema_complete.sql`):
   - `migrations/001_schema_and_rls.sql` (tablas, índices, triggers, RLS, Realtime y bucket `product-images`)
   - `migrations/002_rpc_create_order.sql` (función atómica `create_order_atomic`)
   - `migrations/003_seed_data.sql` (6 productos iniciales, 3 cupones, 4 empleados y configuración)

## 2. Configurar credenciales en tu app React
1. En la carpeta `bellaskin-react`, copia `.env.example` a `.env`.
2. En Supabase ve a **Project Settings -> API** y copia:
   - **Project URL** -> `VITE_SUPABASE_URL`
   - **Publishable / anon key** -> `VITE_SUPABASE_ANON_KEY`
3. Reinicia `npm run dev`.

## 3. Crear tu usuario Administrador
1. Regístrate normalmente desde la web (por ejemplo con `admin@bellaskin.com` o tu correo personal).
2. En el **SQL Editor** de Supabase ejecuta:

```sql
update public.profiles
set role = 'admin'
where lower(email) = 'tu-correo@ejemplo.com';
```

3. Cierra y vuelve a iniciar sesión (o recarga) para acceder a `/admin`.
