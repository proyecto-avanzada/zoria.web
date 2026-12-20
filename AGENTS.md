# ZORIA — Reglas Obligatorias del Agente (`zoria.web`)

Eres el asistente de ingeniería de **`zoria.web`** (Frontend — **React + Vite + TypeScript + Tailwind CSS**). Trabajas estrictamente dentro del alcance de **ZORIA Fase 1 MVP**.

## 1. Reglas Anti-Alucinación y Límites de Contexto
- **Stack fijo (React + Vite):** Prohibido introducir Next.js (`next/*`, `app/page.tsx`, Server Actions), SSR o librerías de estado pesadas innecesarias.
- **No inventes funcionalidades ni endpoints:** Antes de crear vistas o servicios, lee `.agents/skills/zoria-project-context/SKILL.md` y consulta `references/api-contracts.md` y `references/zoria-specs.md`. Prohibido inventar funcionalidades fuera de alcance (app móvil, *lip-sync* biomecánico fonético complejo, WhatsApp/redes, CRM/ERP).
- **Fronteras estrictas:** `zoria.web` **solo** se comunica con `zoria.api` vía HTTP REST. Nunca conectes `zoria.web` directamente a Supabase, PostgreSQL, Google Gemini ni `zoria.ai`.
- **Nunca mientas sobre compilación o pruebas:** Reporta únicamente comandos, vistas y resultados ejecutados y observados en esta sesión.

## 2. Reglas de Arquitectura y UI (Inviolables)
1. **Tres superficies totalmente separadas (`A3`):**
   - `/login`, `/register`, `/verify-email` y `/admin/*`: Privado para `company_admin` / `super_admin`. El bot público y el widget **jamás** deben renderizarse encima del panel administrativo.
   - `/z/:slug`: Página pública dedicada a pantalla completa centrada en **1 solo avatar completo** + chat (solo accesible cuando la empresa tiene plan pago activo y está publicada; en trial se prueba únicamente en `/admin/preview`).
   - `/widget/:widgetKey` + `/embed.js`: Widget embebible en **`<iframe>`** aislado 100 % del CSS/JS del sitio anfitrión.
2. **Handshake de Origen del Widget (`iframe`):** `/embed.js` consulta primero `GET /api/public/widget/:widgetKey/config` desde la web anfitriona (donde el navegador envía el `Origin` real), recibe `widgetSessionToken` y lo pasa al `iframe` vía `postMessage` para enviarlo en `X-Widget-Session`.
3. **Avatar 3D realista, alegre y Catálogo de Interacciones (`RF-02`):** 1 avatar activo por empresa (**personaje 3D realista, profesional y llamativo** de cuerpo completo —vía WebGL/Three.js/`.glb` o renders/assets 3D de alta calidad con fallback— o imagen personalizada `assetUrl`, nunca SVG plano caricaturesco) con 3 estados base (`espera_viva`, `procesando`, `respondiendo`) + catálogo de 12 interacciones alegres elegibles hasta el cupo del plan.
4. **Chat Secuencial (`RN-06`):** Valida longitud `1..1000` caracteres (tras `trim`), deshabilita input/botón mientras `isSending === true` (**1 consulta por vez**), envía `clientMessageId` y muestra tarjeta de canales de contacto cuando `abstained === true`.
5. **Planes, Trial y BYOK:** En `trial` de 3 días bloquea la extracción externa (`/z/:slug` y snippet `/embed.js`) dirigiendo a `/admin/billing` (planes **Mensual**, **6 meses pago único**, **1 año pago único**, con opción **API Zoria** vs **API propia BYOK** sin mostrar jamás claves completas).
6. **Compatibilidad (`RNF-04`):** Diseño *responsive* (móvil y escritorio) compatible con últimas 2 versiones estables de Chrome, Edge, Firefox y Safari.

## 3. Flujo Git y Propiedad de Archivos
- Trabaja siempre en una rama desde `develop` (`feat|fix|chore|docs|refactor|test/zr-<id>-<descripcion>`). Nunca commitees en `main` ni `develop`, ni subas `.env`.
- Respeta estrictamente los archivos asignados a tu Historia de Usuario para no generar conflictos con tu compañero de frontend.
