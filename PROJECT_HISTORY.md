# Historial de Proyecto - Formulario Biomédico React

Este documento sirve como bitácora técnica de las mejoras, correcciones y decisiones de diseño implementadas en el proyecto por **Grafís** (Elite Expert en Web Design & UX/UI) y el equipo de desarrollo.

---

## 💎 Principios de Diseño de Grafís (Core Rules)

Para mantener la consistencia visual y el nivel "Premium" del proyecto, aplicamos estas reglas de oro:

1.  **Estética Rica y Vibrante:**
    *   Uso de *Glassmorphism* (fondos `bg-white/85` con `backdrop-blur`) para dar profundidad.
    *   Sombras suaves (`shadow-panel`) para separar capas de información.
    *   Paletas de colores sofisticadas (ej. `tide`, `ink`, `blue-300`) evitando colores base del navegador.

2.  **Densidad de Información Inteligente:**
    *   En móvil, evitar el scroll vertical infinito condensando datos en grids de 2 columnas.
    *   Uso de tipografía responsiva: achicar el `tracking` y el `leading` en móviles para que los títulos respiren sin romperse.

3.  **Ergonomía Táctil (Touch-First):**
    *   **Targets:** Botones y selectores con altura mínima de 44px-48px para facilitar el uso con el pulgar.
    *   **Feedback:** Todo elemento interactivo debe reaccionar al tacto (`active:scale-95`).

4.  **Jerarquía Visual Clara:**
    *   Uso de mayúsculas con tracking ancho (`tracking-widest`) para etiquetas secundarias (ej. "EQUIPO #123").
    *   Contrastes fuertes entre encabezados (`slate-900`) y cuerpo de texto (`slate-500`).

---

## 🛠️ Mejoras Implementadas (Log de Trabajo)

### 🎨 Experiencia de Usuario (Frontend)

#### **Inventario Biomédico (`InventarioPage.tsx`)**
- **Cards Responsivas:** Rediseño total de la tarjeta de equipo.
  - El título y la periodicidad ahora se apilan en columna en móvil para evitar colisiones.
  - Grid de información técnica pasó de 1 columna a 2 columnas en móvil.
  - Se añadieron iconos con `strokeWidth={2.5}` para mejor visibilidad en pantallas pequeñas.
- **Micro-diseño:** El número de serie se movió a un pie de página con un divisor sutil, eliminando la caja de color que distraía de la información principal.

#### **Formulario de Limpieza (`FormularioPage.tsx`)**
- **Optimización de Pantalla:** Se redujo el "Header" en dispositivos móviles para que el usuario vea el primer campo sin necesidad de scroll.
- **Interacción:** Los botones de Turno (AM/PM) ahora tienen feedback visual de selección más fuerte (`ring-4`) y efecto de hundimiento al tacto.
- **Buscador de Áreas:** Se aumentó la altura del input de filtrado para uso operativo rápido con guantes o en movimiento.

#### **Gestión de Usuarios (`AdminUsersPage.tsx`)**
- **Adiós al Scroll Horizontal:** Implementación del patrón *Card-Stack*. 
  - En móviles, la lista de usuarios se convierte en una serie de tarjetas fáciles de leer.
  - En escritorio, sigue mostrándose como una tabla profesional.

---

### 🔧 Infraestructura y Backend

#### **API & Routing (`.htaccess`)**
- **Solución de Errores CORS/404:** Se identificó que las llamadas a endpoints nuevos (como `admin_stats`) fallaban porque la configuración de Apache no permitía URLs limpias sin `.php`.
- **Actualización de Reglas:** Se añadieron mapeos para todos los nuevos servicios y se aseguró que las cabeceras CORS se envíen incluso en peticiones preflight (OPTIONS).

#### **Lógica de Firma y Multimedia**
- **getImageUrl Fix:** Se corrigió el helper global para que las rutas de imágenes apunten a la raíz del hosting (`/uploads/`) en lugar de buscar dentro de `/api/v1/uploads/`, resolviendo el problema de las firmas rotas.

#### **Seguridad de Entorno**
- **Unificación de .env:** Limpieza de variables duplicadas y configuración correcta de la whitelist de orígenes para permitir el desarrollo local (`localhost:5173`) sin conflictos con producción.

---

## 🚀 Hitos Recientes

### 🎨 1. Optimización Mobile-First (UX/UI)
Se realizó una auditoría y rediseño de las vistas principales para garantizar una experiencia fluida en smartphones, bajo la dirección de **Grafís**.

#### **Inventario Biomédico (`InventarioPage.tsx`)**
- **Densidad de Información:** Se implementó un grid de 2 columnas para los datos técnicos (`Marca`, `Modelo`) desde móvil para evitar el scroll excesivo.
- **Jerarquía Visual:** Cabecera responsiva (título y etiquetas se apilan en móvil) para evitar colisiones de texto.
- **Estética Premium:** Uso de *Glassmorphism* refinado, bordes redondeados adaptativos (`rounded-24px` en móvil vs `28px` en desktop) y un pie de tarjeta sutil para el número de serie.

#### **Formulario Operativo (`FormularioPage.tsx`)**
- **Touch Targets:** Se ampliaron los objetivos táctiles a un mínimo de 48px para buscadores y filtros.
- **Feedback Hápitico Visual:** Implementación de micro-interacciones `active:scale-95` en botones para simular pulsación física.
- **Aprovechamiento de Pantalla:** Reducción de márgenes y tamaños de fuente en la cabecera para mostrar contenido crítico inmediatamente sin scroll.

#### **Tablas Administrativas (`AdminUsersPage.tsx`)**
- **Patrón Card-Stack:** Se reemplazaron las tablas HTML (que requieren scroll horizontal) por tarjetas apilables en smartphones, manteniendo la vista de tabla solo para pantallas grandes.

---

### 🔧 2. Infraestructura y Backend PHP

#### **Corrección de Enrutamiento (`api/.htaccess`)**
- **El "Falso CORS":** Se detectó que errores 404 en endpoints como `admin_stats` eran reportados por el navegador como errores de CORS debido a la falta de headers en respuestas de error de Apache.
- **Mapeo de Rutas:** Se agregaron reglas de rewrite para endpoints faltantes:
  - `/admin_stats` -> `admin_stats.php`
  - `/admin/sedes` -> `admin_sedes.php`
- **Robustez:** Se reestructuró el `.htaccess` para asignar `RewriteCond` de forma individual a cada regla, garantizando compatibilidad con servidores LiteSpeed (Hostinger).

#### **Configuración de Entorno (`.env`)**
- **Whitelist CORS:** Se unificó `APP_ALLOWED_ORIGINS` eliminando duplicados. Ahora permite `http://localhost:5173` y los dominios de producción de forma simultánea.

---

### 🖼️ 3. Gestión de Archivos y Multimedia

#### **Fix de Firmas Digitales (`apiClient.ts`)**
- **Causa Raíz:** Las firmas se almacenan en la raíz del hosting (`/uploads/`), pero el cliente API intentaba buscarlas dentro de `/api/uploads/`.
- **Solución:** Se ajustó la lógica de `getImageUrl` para eliminar el prefijo `/api/v1` completo del base URL, permitiendo resolver rutas relativas directamente desde la raíz del dominio.

---

### 🛡️ 4. Auditoría de Seguridad (2026-04-22)
Se realizó una auditoría exhaustiva comparando los 16 endpoints PHP del nuevo sistema con la `old_app`, cubriendo: SQL injection, autenticación, autorización por rol, CORS, uploads y exposición de datos.

#### **Resultado General: APROBADO ✅ con 3 fixes aplicados**

#### **Fix 1 — Validación de Uploads (`admin_forms_review.php`)**
- **Riesgo:** Se podían subir archivos `.php` disfrazados como firmas (shell upload attack).
- **Solución:** Validación estricta de extensión (solo `jpg, png, gif, webp`) y tamaño máximo (2MB). Permisos de directorio cambiados de `0777` a `0755`.

#### **Fix 2 — CORS Duplicado (`admin_forms.php`)**
- **Riesgo:** `api_handle_cors()` se llamaba 2 veces, enviando headers duplicados.
- **Solución:** Eliminada la llamada duplicada.

#### **Fix 3 — Protección de `/uploads/` (`.htaccess`)**
- **Riesgo:** Si se lograba subir un `.php`, el servidor lo ejecutaría.
- **Solución:** Nuevo `.htaccess` que bloquea ejecución de PHP, scripts y el listado del directorio.

#### **Mapa de Permisos por Endpoint:**
| Nivel | Endpoints |
|---|---|
| **Público** | `/public/forms/options`, `/public/forms/responsables`, `POST /forms` |
| **Auth (cualquier logueado)** | `/inventario` |
| **Supervisor+** | `/dashboard`, `/admin/forms`, `/admin/forms/review`, `/admin/reset-users`, `/user-signatures` |
| **Solo Sistemas** | `/admin_stats`, `/admin/users`, `/admin/areas`, `/admin/sedes` |

---

## 🛠️ Notas para Futuras IAs/Desarrolladores
- **Arquitectura:** El frontend (React + Vite) consume una API PHP versionada (`/api/v1`).
- **Despliegue:** Backend en Hostinger, Frontend en Vercel.
- **Estilo:** Tailwind CSS con componentes personalizados de alta fidelidad.
- **Regla de Oro:** Siempre verificar el `.htaccess` antes de diagnosticar errores de CORS si el endpoint es nuevo.
- **Errores de extensiones:** Los errores de `searchAnalyzer.js`, `contentScript.js` y `runtime.lastError` **NO son de la app** — son de extensiones del navegador. Ignorarlos siempre.

---
*Ultima actualización: 2026-04-22*
