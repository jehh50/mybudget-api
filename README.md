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
