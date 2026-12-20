---
name: zoria-project-context
description: >-
  Contexto oficial, contratos API, reglas de 3 superficies aisladas, avatar alegre y widget iframe de ZORIA para zoria.web.
  Activar siempre al diseñar o implementar componentes, páginas, servicios HTTP o el bundle embed.js en zoria.web.
---

# ZORIA Frontend Context (`zoria.web`)

## Cuándo usar esta skill
Actívala antes de crear o editar componentes, páginas, rutas, servicios API o el script embebible en `zoria.web` (React + Vite + TypeScript).

## Documentos de referencia locales
- Reglas de negocio, roles y requisitos: [zoria-specs.md](./references/zoria-specs.md)
- Contratos REST `/api/*` esperados desde `zoria.api`: [api-contracts.md](./references/api-contracts.md)

## Procedimiento obligatorio de desarrollo
1. **Respetar fronteras de Vite SPA:**
   - `zoria.web` consume únicamente `zoria.api` vía `src/services/apiClient.ts`. Prohibido importar SDKs de Supabase, Gemini o usar sintaxis de Next.js.
2. **Separación estricta de las 3 superficies:**
   - `/admin/*` (+ `/login`, `/register`, `/verify-email`): Privado; incluye `/admin/preview` para probar el bot dentro de Zoria durante el Trial de 3 días.
   - `/z/:slug`: Página pública dedicada con el **avatar completo en pantalla** (solo activa con plan pago; si recibe `402`/`403` muestra estado adecuado).
   - `/widget/:widgetKey` + `src/embed/embed.ts`: Compilado a `/embed.js`. Primero consulta `/api/public/widget/:widgetKey/config` desde el sitio anfitrión, obtiene `widgetSessionToken` y lo entrega al `<iframe>` por `postMessage`.
3. **Avatar 3D realista, Interacciones alegres, Voz y Chat secuencial:**
   - Renderiza un **personaje 3D realista, profesional y de cuerpo completo** (vía WebGL/Three.js/`.glb` o renders/assets 3D de estudio con fallback elegante, nunca SVG geométrico plano) e implementa los 3 estados base (`espera_viva`, `procesando`, `respondiendo`) + las 12 interacciones del catálogo sin hardcodear cupos (el cupo lo dicta el backend según el plan).
   - En `ChatBox`, bloquea mensajes vacíos o `> 1000` chars y deshabilita envío mientras `isSending === true` (1 consulta por vez); envía `clientMessageId` y muestra tarjeta de contacto cuando `abstained === true`.
4. **Planes y BYOK:**
   - En `/admin/billing`, soporta ciclos **Mensual**, **6 meses (pago único)** y **1 año (pago único)**, más toggle **API Zoria** vs **API propia (BYOK)** (mostrando solo `aiKeyLast4`).
5. **Verificación antes de abrir PR:**
   - Ejecuta `npm run build` y pruebas responsive (móvil y escritorio) sin errores de consola ni `.env` expuestos.
