# RemotoSpeak

🌐 **Aplicación en vivo (Producción HTTPS / PWA):** [https://remotospeak.vercel.app](https://remotospeak.vercel.app)

Simulador por voz *mobile-first* (PWA) para que profesionales de Latinoamérica (inglés B1/B2) practiquen entrevistas laborales y reuniones diarias en inglés a su propio ritmo (con **botón de grabación 100% manual** que nunca interrumpe pausas para pensar), recibiendo correcciones en español sencillo y audio nativo de su propia respuesta mejorada.

## 1. Configuración de IA (`.env.local`)

```ini
GEMINI_API_KEY="AQ...."
GEMINI_MODEL="gemini-3.8-flash"
GEMINI_TTS_MODEL="gemini-3.8-flash-tts"
```

## 2. Conectar Supabase (Auth con Google/Correo + PostgreSQL + Cuotas en Servidor)

1. Crea un proyecto gratuito en [supabase.com/dashboard](https://supabase.com/dashboard).
2. En el panel de Supabase abre **SQL Editor**, pega todo el contenido de `supabase/schema.sql` y pulsa **Run** (crea las tablas `profiles`, `practice_attempts`, `saved_phrases`, las políticas RLS, el trigger automático de nuevos usuarios y la función atómica `consume_evaluation_quota`).
3. En **Project Settings → API**, copia la *Project URL* y la clave *anon public* y pégalas en `.env.local`:
   ```ini
   NEXT_PUBLIC_SUPABASE_URL="https://xxxx.supabase.co"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."
   ```
4. *(Opcional para botón "Continuar con Google"):* En **Authentication → Providers → Google**, actívalo pegando tu Client ID y Client Secret de Google Cloud, y en **Authentication → URL Configuration** agrega `http://localhost:3000/auth/callback` en *Redirect URLs*. *(El acceso con correo y contraseña funciona de inmediato sin configuración adicional).*

## 3. Ejecutar en local

```powershell
cd C:\Users\jfran\OneDrive\Escritorio\DevJesus\Proyectos\remotospeak
npm run dev
```
