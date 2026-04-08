# Guía rápida: Frontend alternativo en Vercel + API en Hostinger

## ¿Necesito capturas del formulario actual?
No son obligatorias para arrancar el esqueleto técnico.
Con lo que ya existe en el repositorio se puede construir la base funcional.

Sí recomiendo capturas para:
- igualar UX visual al formulario actual,
- validar orden de campos en móviles,
- mantener hábitos de los ~50 usuarios activos.

URL actual operativa del formulario legacy:
- `https://formulariobiomedica.clinicalhouse.co/formulario_parte1`

## Lo que ya quedó creado en este repositorio
- `frontend/` con Vite + React + TypeScript + Tailwind + Router + authContext.
- Módulo inicial `inventario` conectado a `GET /api/v1/inventario`.
- Endpoint backend: `api/v1/inventario.php`.
- Rewrite para endpoint limpio sin `.php`: `api/.htaccess`.
- Provisionamiento Vercel: `frontend/vercel.json`.

## Despliegue en Vercel
1. En Vercel: **New Project** -> importar repositorio.
2. Root Directory: `frontend`.
3. Build Command: `npm run build`.
4. Output Directory: `dist`.
5. Variable de entorno:
   - `VITE_API_BASE_URL=https://formulariobiomedica.clinicalhouse.co/api/v1`
6. Deploy.

## Habilitar API en Hostinger
1. Subir carpeta `api/` al servidor.
2. Confirmar que `mod_rewrite` esté activo.
3. Probar endpoint:
   - `https://formulariobiomedica.clinicalhouse.co/api/v1/inventario`
4. Ajustar lista de dominios permitidos (CORS) en `api/v1/inventario.php`.

## Buenas prácticas por entorno
- **dev:** frontend en local (`5173`) + API staging.
- **staging:** dominio Vercel de pruebas + API Hostinger staging/segura.
- **prod:** dominio final Vercel + API Hostinger productiva con CORS estricto.

## Siguiente paso recomendado
Migrar el formulario principal a módulo React responsivo (mobile-first),
reutilizando la misma estructura de datos para alimentar dashboard y formulario
sin duplicar lógica de negocio.
