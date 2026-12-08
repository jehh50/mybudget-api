# Mis Cuentas API

API REST con NestJS, Prisma y PostgreSQL. Requiere Node.js 22 (indicado en
`.nvmrc`) y PostgreSQL 16 o compatible.

Los overrides de `glob`, `deepmerge-ts` y `effect` mantienen corregidas
dependencias transitivas de Nest CLI y Prisma sin forzar actualizaciones
mayores de esas herramientas.

## Desarrollo local

1. Crea una base `cuentas` y un usuario PostgreSQL con permisos sobre ella.
2. Configura el entorno e inicia la API:

   ```bash
   cp .env.example .env
   # Edita DATABASE_URL y JWT_SECRET.
   npm ci
   npm run prisma:generate
   npm run prisma:push
   npm run start:dev
   ```

La API escucha en `http://localhost:3000/api`. `prisma:push` crea o actualiza
las tablas según `prisma/schema.prisma`; usa migraciones y copias de seguridad
para cambios de esquema en producción.

## Despliegue

Configura `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` y el `PORT` asignado por
el proveedor. `CORS_ORIGIN` es una lista separada por comas de orígenes web
completos, por ejemplo `https://cuentas.tudominio.com` (sin rutas). No guardes
secretos en Git.

Instala y compila con:

```bash
npm ci
npm run prisma:generate
npm run build
```

En una base nueva, ejecuta `npm run prisma:push` una vez antes de iniciar. El
comando de inicio es `npm start`; no ejecutes `prisma db push` en cada reinicio.
El proceso de producción requiere PostgreSQL y un entorno Node.js 20 o
superior.

En cPanel compartido solo funcionará si el plan habilita aplicaciones Node.js
(Passenger o equivalente), deja el proceso activo y proporciona PostgreSQL
accesible a la aplicación. Comprueba esas capacidades con el proveedor.

## Desplegar en Render

El archivo `render.yaml` configura el servicio Node: Render ejecuta
`npm ci --include=dev`, genera el cliente Prisma y compila con `npm run build`;
el comando de inicio es `npm start`.

1. Conecta el repositorio `mybudget-api` en Render y crea el servicio desde el
   Blueprint `render.yaml`.
2. Usa una base PostgreSQL administrada y configura `DATABASE_URL` con su URL
   de conexión. No uses la base de datos de tu computadora.
3. En `CORS_ORIGIN`, agrega el origen exacto de producción de la web de Vercel,
   sin ruta ni barra final. Render genera `JWT_SECRET` al crear el servicio.
4. Después del primer despliegue, aplica el esquema una sola vez con
   `npm run prisma:push` desde un shell que tenga acceso a `DATABASE_URL`.
   No incluyas ese comando en el arranque.

Render proporciona `PORT`; la API lo usa automáticamente.
