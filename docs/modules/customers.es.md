# Clientes

## Registros

`customers` guarda una fila por cuenta, con borrado lógico (`deletedAt`), y un registro de fusiones para los duplicados detectados por teléfono. El teléfono es el identificador confiable en este negocio — el correo electrónico falta con frecuencia.

## Clasificación

Dos ejes independientes, ambos opcionales:

- **Rubro** — paisajismo, renovación, contratista general, excavación, servicios de propiedad, particular, otro. Un cliente puede tener uno primario (`industry`) y cualquier cantidad de secundarios (`secondaryIndustries`). Los reportes de ingresos atribuyen solo al **primario**, así los totales siguen sumando el total; los filtros coinciden con primario **o** secundario, por lo que no se pierde nada al desglosar.
- **Idioma preferido** — el idioma en el que comunicarse (`en`, `zh`, `other`). Es solo una preferencia de comunicación, nada más.

El vocabulario vive en `shared/customerClassification.ts`. Si editás la clasificación de un cliente a mano, se marca como confirmada.

## Crédito

`creditLimit` junto con `creditEnforcement.ts` controlan los pedidos de crédito (crédito por cuenta). `creditWarning.ts` calcula la exposición para la advertencia que se muestra al momento del pedido. Los pedidos de crédito se liquidan al final, no por pedido, y no pueden reabrirse por nadie por debajo de super admin una vez finalizados.

## Portal

Los clientes se autentican por OTP telefónico (`customerAuth.ts`) y ven solo sus propios pedidos y facturas. Las rutas del portal están en `client/src/pages/portal/`.
