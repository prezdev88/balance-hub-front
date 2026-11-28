# Feature: ingresos remotos

## Objetivo

Registrar los pagos de un trabajo remoto, asociados a una boleta, y consultar ingresos, impuestos estimados y montos líquidos por pago, por mes y en el historial. La referencia visual e interactiva está en [`balance-hub-front/mockups/ingresos-remotos.html`](balance-hub-front/mockups/ingresos-remotos.html).

## Estado al 28 de noviembre de 2026

- Existe **solo una maqueta HTML independiente**. Permite probar el formulario, el modal de impuestos, los filtros y la vista móvil, pero usa datos de ejemplo en memoria. Al recargar, los cambios se pierden.
- La feature **no está integrada** en React, en la API ni en PostgreSQL. No hay migración de base de datos creada.
- El frontend y el backend son dos repositorios Git separados dentro de este directorio: `balance-hub-front/` y `balance-hub-backend/`.
- La sección actual **Sueldos** guarda el sueldo activo usado en el presupuesto; los ingresos remotos deben ser una sección y un modelo de datos independientes.

## Comportamiento acordado

### Registro de pagos

Cada pago incluye:

1. Monto recibido en USD, con decimales.
2. Precio del dólar de ese día, en CLP por USD, con decimales.
3. Monto en CLP, calculado inicialmente como `USD × precio del dólar` y redondeado al peso. Hay un botón con lápiz para editarlo manualmente. Si se edita, los cambios en USD o en el precio del dólar no sobrescriben esa corrección; el botón permite volver al cálculo automático.
4. Número de boleta compuesto únicamente por dígitos.
5. Fecha de pago. Si se deja vacía, se usa la fecha actual. **No se pide hora** en el formulario ni se muestra en la tabla.

Conviene guardar también automáticamente la fecha y hora de creación del registro para auditoría. El monto CLP guardado debe ser el valor finalmente aceptado por el usuario, incluso si lo corrigió a mano. En la maqueta la edición manual se expresa en pesos enteros.

### Impuesto

- La tasa inicial es **15,25 %**.
- En la vista principal se muestra la tasa vigente como un botón. Al pulsarlo se abre un modal para cambiarla.
- Un cambio de tasa **rige desde el mes en que se hace y para los meses siguientes**. Recalcula el mes actual, incluidos los pagos ya registrados. Los meses anteriores conservan su tasa.
- Si se cambia más de una vez durante el mismo mes, debe quedar vigente el último valor de ese mes.
- Un pago agregado con fecha de un mes anterior usa la tasa correspondiente a ese mes.
- El impuesto de un mes se calcula sobre la **suma CLP de todos los pagos de ese mes**, con redondeo al peso. El histórico de impuestos es la suma de los impuestos mensuales.
- La tabla muestra, por pago, el porcentaje aplicado, el impuesto asignado en CLP y el líquido (`monto CLP − impuesto`). Para que la suma de las filas coincida exactamente con el impuesto mensual, la maqueta reparte las diferencias de redondeo mediante el impuesto acumulado de los pagos ordenados por fecha.
- Las cifras se llaman **impuestos calculados / impuesto a pagar**. No existe todavía un registro de impuestos efectivamente pagados.

### Consulta y diseño

- La tabla muestra por defecto los pagos de los **últimos 12 meses calendario**, incluido el mes actual, ordenados del más reciente al más antiguo. Cada fila muestra fecha, boleta, USD, precio del dólar, CLP, tasa de impuesto, impuesto CLP y líquido CLP.
- Dos selectores independientes permiten filtrar por **mes y año**. Un botón «Últimos 12 meses» recupera la vista por defecto.
- Bajo la tabla aparecen el total CLP, impuesto y líquido del período visible. En la vista de 12 meses, el impuesto se suma mes a mes usando la tasa de cada uno.
- Debajo aparece el acumulado histórico: total recibido en CLP e impuestos históricos calculados, incluidos los pagos fuera del último año.
- Ingresos, impuestos y líquido usan colores e iconos distintos. En pantallas de hasta 700 px, cada fila se presenta como una tarjeta etiquetada.

## Propuesta de persistencia

Crear una migración Flyway posterior a `V11` en `balance-hub-backend/src/main/resources/db/migration/` con dos tablas nuevas:

- `remote_income_payments`: `id`, `user_id` (FK a `auth_users`), `receipt_number` (texto validado como dígitos, para conservar ceros iniciales), `payment_date` (`DATE`), `amount_usd` (`NUMERIC`), `exchange_rate_clp` (`NUMERIC`), `amount_clp` (`NUMERIC`), `created_at` (`TIMESTAMPTZ`). Índice por usuario y fecha; restricción de boleta única por usuario si esa regla se confirma.
- `remote_income_tax_rates`: `id`, `user_id`, `effective_month` (primer día del mes, `DATE`), `rate_percent` (`NUMERIC`), con unicidad por usuario y mes. Guardar una nueva vigencia al cambiar la tasa; si ya existe una para el mes actual, actualizarla. La tasa inicial o de respaldo es 15,25 %.

La tasa se consulta por la última vigencia cuyo `effective_month` sea menor o igual al mes del pago. No conviene sobrescribir una tasa histórica. Los totales e impuestos se pueden calcular desde pagos y tasas; no hace falta guardar totales mensuales derivados.

## Próximos pasos

1. Implementar migración, dominio, repositorios, casos de uso y endpoints en `balance-hub-backend/`.
2. Integrar una pestaña «Ingresos remotos» en `balance-hub-front/src/App.tsx`, siguiendo la maqueta y los estilos existentes.
3. Validar en backend montos positivos, boleta numérica, fecha válida, tasa entre 0 y 100, unicidad de boleta si aplica y acceso a datos del usuario correcto. Usar `BigDecimal` para cálculos monetarios y definir el redondeo al peso.
4. Probar cambios de tasa entre meses, cambios dentro del mes, pagos retroactivos, importes CLP editados, redondeo mensual y vista de los últimos 12 meses.

## Decisiones aún no cerradas

- Confirmar si el número de boleta debe ser **único por usuario** o si puede repetirse.
- Confirmar qué roles pueden usar la nueva sección. La maqueta la sitúa entre «Sueldos» y «Bolsas» del menú de administrador.
- Confirmar si después se necesitará editar o eliminar pagos ya guardados; la maqueta solo permite crearlos y consultarlos.
