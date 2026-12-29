# Publicar las migraciones pendientes y cómo volver atrás

Prisma no tiene migraciones de bajada. Aquí están los pasos para aplicar las
pendientes y el SQL para deshacerlas a mano. Nada de esta carpeta corre solo.

## Orden (prisma migrate deploy las aplica por nombre)

1. `20261213120000_precios_paquetes` (PR #2, ya en main)
2. `20261213140000_stripe_suscripciones` (PR #2, ya en main)
3. `20261213150000_precios_iniciales` (PR #2, ya en main)
4. `20261218120000_alta_prueba` (PR #5)
5. `20261218130000_modulos_y_limites_plan` (PR #4)

Todas son aditivas para el código viejo: el código que hoy está en producción
sigue funcionando con estas columnas y tablas nuevas. El código nuevo, en cambio,
falla sin ellas. Por eso el orden de publicación es: respaldo, migraciones,
después unir y publicar el código.

Las tablas que tocan son chicas (paquetes, paquete_secciones, empresas,
usuarios): los bloqueos duran milisegundos.

## Antes de aplicar

1. Respaldo de la base de producción: un branch o snapshot del proveedor de
   Postgres, o `pg_dump --format=custom`. Anotar la hora.
2. Ver qué empresas pierden secciones (solo lectura):

   ```sql
   SELECT e.nombre, p.nombre AS paquete, e.estado
   FROM empresas e JOIN paquetes p ON p.id = e."paqueteId"
   WHERE p.id = 'paq_profesional';
   ```

   Las de Profesional dejan de ver Objetivos, Riesgos y Tareas y alertas (sus
   datos se quedan). Si alguna debe conservarlas, darle esas secciones como
   ajuste de empresa en Plataforma antes o después de aplicar.

   Básico no pierde secciones. Con el límite nuevo (10 en Básico, 25 en
   Profesional), una empresa que ya pase del límite conserva a sus usuarios,
   pero no puede agregar ni reactivar más. Para verlas:

   ```sql
   SELECT e.nombre, p.nombre AS paquete, COUNT(u.id) AS activos
   FROM empresas e
   JOIN paquetes p ON p.id = e."paqueteId"
   JOIN usuarios u ON u."empresaId" = e.id AND u.activo AND u."deletedAt" IS NULL
   WHERE p.id IN ('paq_basico', 'paq_profesional')
   GROUP BY e.nombre, p.nombre, p.id
   HAVING COUNT(u.id) > CASE p.id WHEN 'paq_basico' THEN 10 ELSE 25 END;
   ```
3. `npx prisma migrate status` contra producción para confirmar cuáles faltan.

## Aplicar

`npx prisma migrate deploy` con `DATABASE_URL` de producción. Después, unir y
publicar los PR.

## Si algo sale mal

- Si falla el código nuevo: regresar al despliegue anterior en Vercel. No hace
  falta tocar la base, porque las migraciones son aditivas.
- Si hay que deshacer la base: restaurar el respaldo (lo más seguro), o correr
  los `.down.sql` de esta carpeta en orden inverso:
  1. `20261218130000_modulos_y_limites_plan.down.sql`
  2. La bajada de `20261218120000_alta_prueba` (PR #5), abajo.
  3. `20261213_precios_y_stripe.down.sql`

### Bajada de 20261218120000_alta_prueba (PR #5)

Revisar contra la migración final del PR #5 antes de usarla. Borra las altas de
prueba y su registro; las empresas creadas por alta propia se quedan.

```sql
BEGIN;
DROP TABLE IF EXISTS "ajustes_plataforma";
DROP TABLE IF EXISTS "altas_prueba";
ALTER TABLE "empresas" DROP COLUMN IF EXISTS "pruebaTerminaEl";
DROP TYPE IF EXISTS "EstadoAltaPrueba";
DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261218120000_alta_prueba';
COMMIT;
```
