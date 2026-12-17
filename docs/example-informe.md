# Papeleo · informe del paquete

Documentos: 4 · 163 líneas · ~1,389 tokens de entrada
Citas verificadas: 21/21

## En pocas palabras

El paquete son cuatro documentos de la misma persona (María Sansoni): un contrato de alquiler de 24 meses desde septiembre de 2026, una carta del seguro sobre una filtración de agua, la póliza de hogar de ese seguro y una factura de luz. La situación general: hay dos cosas con fecha corta (la factura de luz y el plazo de reclamo del seguro) y varios números que no cierran entre documentos.

## Qué tenés que hacer

- [URGENTE] Si no está de acuerdo con el monto, reclamar
  Cuándo: 10 días corridos desde que recibió la carta (la carta está fechada 12/11/2026)
  Monto: $ 2.250.000 a liquidar (si acepta)
  ✓ carta-seguro.md:26 — "puede reclamar dentro de los 10 días corridos de"
- [URGENTE] Pagar la factura antes del vencimiento
  Cuándo: 20/11/2026
  Monto: $ 48.380
  ✓ factura-luz.md:7 — "Vencimiento: 20/11/2026"
- [URGENTE] Reclamar la mora cobrada dos veces (figura repetida y el total la suma)
  Cuándo: antes del vencimiento
  Monto: $ 2.340
  ✓ factura-luz.md:17 — "| Mora período anterior   | $ 2.340    |"
- [Pronto] Pagar el alquiler todos los meses
  Cuándo: del 1 al 10 de cada mes (desde la segunda cuota; la primera, del 1 al 5)
  Monto: $ 480.000 inicial, ajustable cada 4 meses
  ✓ contrato-alquiler.md:21 — "2.2 El pago debe realizarse del 1 al 5 de cada mes."
- [Pronto] Pedir por escrito que aclaren qué interés por mora rige (el contrato dice 3% en un lado y 1% en el anexo II)
  Cuándo: sin fecha
  ✓ contrato-alquiler.md:54 — "Por mora, la Inquilina abona un interés del 1% mensual sobre el monto impago,"
- [Pronto] Si está de acuerdo, dar la conformidad para que se pague
  Cuándo: dentro de 15 días hábiles de recibida la carta
  Monto: $ 2.250.000
  ✓ carta-seguro.md:22 — "El pago se acredita dentro de los 15 días hábiles de recibida esta carta y la"
- [Pronto] Juntar fotos y presupuestos del daño
  Cuándo: antes de reclamar
  ✓ carta-seguro.md:27 — "recibida la presente, adjuntando fotos y presupuestos."
- [Pronto] Pedir el anexo C, que no vino en el sobre
  Cuándo: sin fecha
  ✓ carta-seguro.md:37 — "El anexo C no viene en este sobre: fue enviado por correo postal en septiembre."
- [Pronto] Controlar el débito de la prima y evitar que rebote (un pago rechazado suspende la cobertura)
  Cuándo: día 8 de cada mes; suspensión desde el día 20
  Monto: $ 92.000 por mes
  ✓ poliza-hogar.md:32 — "La prima mensual es de $ 92.000 y se debita el día 8 de cada mes."
- [Pronto] Presentar presupuestos de reparación firmados
  Cuándo: sin fecha
  ✓ poliza-hogar.md:28 — "Presentar presupuestos de reparación firmados."
- [Pronto] Verificar con el seguro qué franquicia aplican (la póliza dice $ 250.000, menos 10% en octubre y noviembre)
  Cuándo: sin fecha
  Monto: $ 225.000 aprox.
  ✓ poliza-hogar.md:16 — "La franquicia por filtración de agua es de $ 250.000 por evento."
- [Pronto] Evitar el corte: se produce 40 días después del vencimiento (aprox. 30/12/2026)
  Cuándo: aprox. 30/12/2026
  ✓ factura-luz.md:24 — "El corte por falta de pago se produce 40 días después del vencimiento."
- [Cuando puedas] Avisar si quiere renovar (no hay renovación automática)
  Cuándo: 60 días antes del final del contrato
  ✓ contrato-alquiler.md:13 — "No hay opción de renovación automática."
- [Cuando puedas] Guardar el comprobante del depósito: se devuelve dentro de los 30 días de terminado el contrato
  Cuándo: al terminar el contrato
  Monto: $ 480.000
  ✓ contrato-alquiler.md:27 — "La Inquilina entrega un depósito de un mes de alquiler ($ 480.000)"
- [Cuando puedas] Si hay un siniestro nuevo, denunciarlo rápido
  Cuándo: dentro de 72 horas
  ✓ poliza-hogar.md:27 — "Denunciar el siniestro dentro de las 72 horas."

## Fechas y montos

- 2026-09-01: arranca el contrato de alquiler (24 meses)
- 2026-10-03: filtración de agua que originó el siniestro
- 2026-11-12: fecha de la carta del seguro
- 2026-11-20: vence la factura de luz
- 10 días corridos desde la recepción de la carta: plazo para reclamar al seguro
- $ 480.000: alquiler inicial y también el depósito
- $ 2.250.000: monto que el seguro dice que va a liquidar (con $ 150.000 de franquicia)
- $ 48.380: total de la factura de luz, que incluye $ 2.340 de mora cobrados dos veces

## Ojo con esto

- **La franquicia del seguro no coincide**: La carta descuenta $ 150.000 de franquicia, pero la póliza dice $ 250.000 por evento (con 10% menos en octubre y noviembre, o sea unos $ 225.000). Conviene pedir por escrito cuál aplica y cómo se calcula el monto final.
  ✓ poliza-hogar.md:16 — "La franquicia por filtración de agua es de $ 250.000 por evento."
- **Cobran la misma mora dos veces en la factura**: Aparecen dos líneas iguales de mora por $ 2.340 y el total las suma: sin la repetición, el total sería $ 46.040. Reclamar antes del vencimiento.
  ✓ factura-luz.md:17 — "| Mora período anterior   | $ 2.340    |"
- **El contrato se contradice con el interés por mora**: La cláusula 5.3 dice 3% mensual sobre lo impago, pero el anexo II dice 1% y aclara que el 3% queda sin efecto. Pedir que lo dejen por escrito para evitar discusiones al devolver el depósito.
  ✓ contrato-alquiler.md:44 — "se descuenta del depósito con un interés del 3%"
- **Cambia la fecha de pago del alquiler**: El punto 2.2 dice que se paga del 1 al 5, pero el anexo I (línea 49) dice del 1 al 10 desde la segunda cuota. Confirmar con la inmobiliaria cuál vale para no quedar en mora sin querer.
  ✓ contrato-alquiler.md:21 — "2.2 El pago debe realizarse del 1 al 5 de cada mes."
- **Plazo corto para reclamar al seguro**: Solo hay 10 días corridos desde la recepción de la carta para objetar. Si no se contesta, el expediente se archiva a los 30 días. Guardar el comprobante de cuándo llegó la carta.
  ✓ carta-seguro.md:26 — "puede reclamar dentro de los 10 días corridos de"
- **Multa si se va antes del primer año**: Si la inquilina rescinde antes del año, debe pagar 1,5 meses de alquiler como multa. Avisar con 30 días no alcanza para evitar la multa.
  ✓ contrato-alquiler.md:41 — "Si rescinde la Inquilina antes del primer año, debe abonar 1,5 meses de"

## Falta información

- El anexo C de la póliza (cuadro de coberturas y franquicias): la carta dice que se mandó por correo postal en septiembre
- El comprobante de cuándo se recibió la carta del seguro: los 10 días corren desde la recepción, no desde la fecha impresa
- Teléfono de contacto del seguro: la carta dice que no figura
- Teléfono de atención de la factura de luz: la factura dice que no figura
- Fotos y presupuestos de reparación firmados del daño, que el seguro exige para un reclamo
- Una aclaración escrita sobre qué interés por mora rige en el alquiler (3% o 1%)

## Borrador de respuesta

Para: Seguros del Sur S.A. — reclamos@segurosdelsur.example
Asunto: Siniestro N° 44-12093 / póliza 8-B: pedido de aclaración de franquicia y del anexo C

Estimados:

Soy María Sansoni, asegurada de la póliza 8-B. Recibí la carta de ajuste del siniestro N° 44-12093, fechada el 12 de noviembre de 2026.

Antes de dar conformidad, les pido lo siguiente:

1) En la carta figura una franquicia de $ 150.000. En la póliza que tengo, la franquicia por filtración de agua es de $ 250.000 por evento, con un 10% de reducción en octubre y noviembre. ¿Me pueden indicar por escrito qué franquicia aplican y cómo se calcula el monto a liquidar?

2) No recibí el anexo C (cuadro de coberturas). Les pido que me lo envíen por correo electrónico a [completar correo] o por correo postal a [completar dirección].

3) Adjunto fotos del daño y presupuestos de reparación firmados, según lo que pide la póliza.

Quedo a la espera de su respuesta para poder dar conformidad. Mi teléfono es [completar] y mi correo es [completar].

Gracias,
María Sansoni
DNI [completar]

## Cada papel, uno por uno

### contrato-alquiler.md

Contrato de alquiler del departamento 3B de Av. Rivadavia 4820 (CABA), por 24 meses desde el 1 de septiembre de 2026. Fija el precio, el depósito, quién paga los servicios y las reglas para irse.

### carta-seguro.md

Carta del seguro (Seguros del Sur S.A.) con la liquidación del siniestro N° 44-12093 por la filtración de agua del 3 de octubre. Informa cuánto pagarían y en qué plazos.

### poliza-hogar.md

Extracto de la póliza de hogar 8-B, vigente del 01/03/2026 al 28/02/2027. Dice qué está cubierto, cuánto es la franquicia y qué obligaciones tiene la asegurada.

### factura-luz.md

Factura de electricidad de Edesur del período 01/10/2026 al 31/10/2026 por el suministro 4820-3B. Detalla el consumo y avisa cuándo cortan el servicio por falta de pago.
