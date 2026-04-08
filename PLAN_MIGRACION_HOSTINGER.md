# Plan de migración progresiva: Backend actual en Hostinger + Frontend alternativo en Vercel

## 1) Respuesta directa
Sí, **es una excelente estrategia**: dejar la producción actual intacta en Hostinger y levantar un **frontend alternativo en Vercel** para migrar sin tumbar nada.

Referencia de producción actual confirmada:
- `https://formulariobiomedica.clinicalhouse.co/formulario_parte1`

Como la BD ya está en Hostinger (`u528159717_formulariobiom`) y ya tienen base de frontend en Git, la ruta más segura es:
1. Mantener backend PHP productivo estable.
2. Exponer APIs controladas en Hostinger (`/public/api/v1`).
3. Consumir esas APIs desde un frontend nuevo en React + TypeScript desplegado en Vercel.
4. Hacer switch gradual por módulos (no big-bang).

---

## 2) Arquitectura objetivo sin afectar producción

## 2.1 Esquema recomendado
- **Producción actual (sin cambios bruscos):** Hostinger (PHP + MySQL).
- **Nueva capa frontend:** Vercel (`app.empresa.com` o `staging-app.empresa.com`).
- **Canal de integración:** API HTTPS en Hostinger con CORS restringido al dominio Vercel.

```text
Usuario
  -> Frontend Vercel (React + TypeScript)
     -> API PHP Hostinger (/public/api/v1)
        -> MySQL Hostinger (u528159717_formulariobiom)
```

## 2.2 Ventajas de este enfoque
- Cero downtime del sistema actual.
- Migración módulo por módulo.
- Rollback instantáneo (volver al frontend legacy).
- Mejor velocidad de iteración en frontend.

---

## 3) Stack recomendado para frontend alternativo

Para empresa privada y mantenibilidad:
- React 19
- TypeScript estricto
- Vite
- Tailwind CSS
- Lucide React
- React Router

Estructura sugerida:

```text
frontend/src
  /api
  /authContext
  /layouts
  /router
  /types
  /utils
  /modulos
    /inventario
      /components
      /pages
      /services
      /hooks
    /reportes
      /components
      /pages
      /services
      /hooks
    /usuarios
      /components
      /pages
      /services
      /hooks
    /traslados
      /components
      /pages
      /services
      /hooks
```

Reglas:
- No `fetch` directo fuera de `/api`.
- `services` sin hooks.
- `pages` sin lógica pesada.
- Código en español.

---

## 4) Base de datos actual (Hostinger) y contratos API sugeridos

## 4.1 Tablas clave confirmadas

### `areas`
- `id`, `nombre_area`

### `inventario`
- `id`, `nombre_equipo`, `marca`, `modelo`, `serie`, `registro_invima`,
  `periodicidad_mantenimiento`, `sede_id`, `area_id`, `fecha_ingreso`

### `reportes`
- `id`, `inventario_id`, `tipo_mantenimiento`, `descripcion`,
  `repuestos_cambiados`, `estado_final`, `responsable`

### `usuarios`
- `id`, `nombre`, `usuario`, `password` (hash), `rol`, `area_id`

### `firmas`
- `id`, `usuario_id`, `ruta_firma`, `created_at`

### `traslados`
- `id`, `inventario_id`, `sede_origen`, `sede_destino`, `motivo`

## 4.2 Relaciones funcionales
- `inventario (1) -> (N) reportes`
- `usuarios (1) -> (1) firmas`
- `areas (1) -> (N) inventario`
- `areas (1) -> (N) usuarios`

## 4.3 Endpoints mínimos (`/public/api/v1`)
- `POST /auth/login`
- `GET /inventario`
- `GET /inventario/{id}`
- `POST /inventario`
- `PUT /inventario/{id}`
- `GET /reportes?inventario_id=...`
- `POST /reportes`
- `GET /usuarios`
- `GET /firmas/{usuario_id}`
- `POST /traslados`

---

## 5) Plan de migración sin tumbar producción

## Fase 0 — Seguridad y compatibilidad (1-2 días)
- Mover credenciales a `.env` en backend.
- Desactivar `display_errors` en producción.
- Activar logs de aplicación (archivo separado por ambiente).
- Crear capa API básica versionada (`v1`) sin romper endpoints viejos.

## Fase 1 — Frontend alternativo en Vercel (2-4 días)
- Crear `frontend/` con React + TS + Vite.
- Configurar variables de entorno en Vercel:
  - `VITE_API_BASE_URL=https://formulariobiomedica.clinicalhouse.co/api/v1`
- Implementar login + layout + rutas protegidas.
- Configurar CORS en backend para permitir solo dominio Vercel.

## Fase 2 — Migración por módulos (1-3 semanas)
1. Inventario
2. Reportes
3. Traslados
4. Usuarios/Firmas

Cada módulo sale a staging, luego a producción.

## Fase 3 — Cutover controlado (1-2 días)
- Publicar frontend Vercel como principal (subdominio primero).
- Monitorear errores y performance 48h.
- Mantener frontend legacy disponible como fallback.

---

## 6) Buenas prácticas por entorno

## Desarrollo (local)
- Backend local o túnel seguro a staging, nunca a producción real.
- `APP_ENV=local`, `APP_DEBUG=true` (solo local).
- Frontend: `npm run dev`, `npm run typecheck`.

## Staging
- Clon funcional de producción (misma versión de PHP y esquema DB).
- `APP_DEBUG=false`.
- Datos anonimizados si se replica información sensible.
- Pruebas smoke por módulo antes de promover.

## Producción
- `APP_ENV=production`, `APP_DEBUG=false`.
- Secrets solo en panel Hostinger/Vercel (no en Git).
- CORS estricto al dominio frontend oficial.
- Backups diarios + prueba de restauración.

---

## 7) Checklist técnico para Vercel + Hostinger

1. Crear subdominio para frontend (`app.tudominio.com`) apuntando a Vercel.
2. Mantener backend en Hostinger (`api.tudominio.com` o ruta `/public/api/v1`).
3. Configurar SSL en ambos lados.
4. Configurar CORS + cookies seguras (SameSite/HttpOnly/Secure según estrategia).
5. Pipeline PR: lint + typecheck + build frontend.
6. Pipeline backend: validación sintáctica PHP + pruebas mínimas API.
7. Monitoreo: errores JS (frontend) + errores PHP (backend).

---

## 8) Riesgos y mitigación

- **Riesgo:** CORS mal configurado bloquea frontend.
  - **Mitigación:** lista blanca de dominios por ambiente.

- **Riesgo:** Diferencias de contrato API entre legacy y nuevo front.
  - **Mitigación:** versionado `v1`, DTOs tipados y pruebas de contrato.

- **Riesgo:** Dependencia directa de tabla sin capa de validación.
  - **Mitigación:** validaciones server-side y sanitización obligatoria.

---

## 9) Sprint 1 recomendado (entregable real)

1. Carpeta `frontend/` inicial con React + TS + Tailwind.
2. Cliente API central (`apiCliente.ts`) y manejo de token.
3. Login funcional contra backend Hostinger.
4. Módulo `inventario` (listado + detalle).
5. Deploy a Vercel en ambiente staging.

Con este enfoque, migras de forma segura, sin apagar lo que ya está funcionando en producción.

> Nota de decisión técnica: revisar `DECISION_API_LARAVEL.md` para estimación de esfuerzo y estrategia incremental si deciden mover la API a Laravel.
