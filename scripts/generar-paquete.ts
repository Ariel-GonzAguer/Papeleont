#!/usr/bin/env node
/**
 * Genera un paquete administrativo sintético grande para Papeleo:
 * ~19 documentos de una misma persona (~80 KB) en samples/paquete-grande/.
 *
 * Sintético y determinista (semilla fija), con problemas sembrados a propósito
 * entre documentos, que es justo lo que se pierde leyendo de a uno:
 * - devolución de garantía: 15 días (anexo) vs 30 días (contrato);
 * - franquicia del seguro: 15.000 (póliza) vs 20.000 (carta de renovación);
 * - cargo por mora de enero en la factura de febrero, con el pago incluido en el sobre;
 * - CUIL con un dígito distinto entre el contrato y la carta del banco;
 * - fecha de notificación de obra: 2026-01-20 (cédula) vs 2026-01-25 (carta del municipio);
 * - cobertura dental: 40% (factura) vs 50% (carta de cobertura);
 * - vencimiento de tarjeta: 10 (aviso) vs 15 (resumen);
 * - el total del plan de pagos no coincide con la suma de las cuotas;
 * - un Anexo C citado por el inventario que no viene en el sobre.
 *
 * Uso: node scripts/generar-paquete.ts [destino]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const PERSONA = 'Mariana Sosa';
const CUIL_OK = '27-31456789-4';
const CUIL_MAL = '27-31456789-1';
const DOMICILIO = 'Av. Siempreviva 742, 3° B';
const dir = resolve(process.argv[2] ?? join(process.cwd(), 'samples', 'paquete-grande'));

const PIEZA = (titulo: string, cuerpo: string, pie = ''): string =>
  `# ${titulo}\n\n${cuerpo}${pie ? `\n\n---\n\n${pie}` : ''}\n`;

const CONTRATO = PIEZA(
  'Contrato de alquiler — Depto Av. Siempreviva 742, 3° B',
  `Entre ${PERSONA}, CUIL ${CUIL_OK}, domicilio ${DOMICILIO}, en adelante "LA LOCATARIA",
y Propiedades Delta SRL, CUIT 30-71234567-8, en representación del propietario, en adelante
"LA ADMINISTRACIÓN", acuerdan:

1. **Objeto.** Locación del departamento de 2 ambientes con balcón del piso 3° B, con uso
   habitacional exclusivo.
2. **Plazo.** Veinticuatro (24) meses desde el 1 de febrero de 2026 hasta el 31 de enero de 2028.
3. **Canon.** Doscientos diez mil pesos ($ 210.000) mensuales, pagaderos **hasta el día 5 de
   cada mes** por transferencia a la cuenta informada por LA ADMINISTRACIÓN.
4. **Depósito de garantía.** Equivalente a dos (2) cánones ($ 420.000), que se restituye
   **dentro de los treinta (30) días** de la entrega del inmueble, previa deducción de daños
   comprobados.
5. **Anexos.** Forman parte del contrato el Anexo A (garantía) y el Anexo B (inventario).
   Toda mención al "reglamento del edificio" se entiende remitida al Anexo C, que las partes
   declaran recibir en este acto.
6. **Actualización.** El canon se ajusta semestralmente por el índice ICL.
7. **Servicios.** Por cuenta de LA LOCATARIA: luz, gas, internet. Expensas ordinarias por
   cuenta del propietario.`,
  `Firmado en dos ejemplares. — Propiedades Delta SRL — ${PERSONA}`,
);

const ANEXO_A = PIEZA(
  'Anexo A — Recibo de garantía',
  `La ADMINISTRACIÓN recibe de ${PERSONA} la suma de **$ 420.000** en concepto de depósito
de garantía, conforme cláusula 4 del contrato de locación.

**Condiciones de restitución:**

- El depósito se devuelve **dentro de los quince (15) días** de realizada la entrega del
  inmueble con inventario conforme.
- Si hubiese daños, LA ADMINISTRACIÓN entregará presupuesto de reparación dentro de esos
  mismos quince días y el saldo restante en los diez días siguientes.
- El depósito no actualiza por inflación salvo pacto escrito contrario.`,
);

const ANEXO_B = PIEZA(
  'Anexo B — Inventario del inmueble',
  `Inventario al 1 de febrero de 2026, departamento 3° B:

| Ítem | Estado |
|---|---|
| Cocina con horno | Buena |
| Calefactor tiro balanceado | Bueno |
| Aire acondicionado 3000 frigorías | Nuevo |
| Termotanque eléctrico 80 L | Bueno |
| Placard empotrado 2 hojas | Bueno |
| blinds y cerrojos | Completos |

Observaciones: pintura completa hace dos años. Las llaves entregadas son 3 (entrada,
balcón, garaje). Cualquier diferencia al momento de la devolución se registra en el acta
de entrega, que se firma junto con el Anexo C (reglamento del edificio).`,
);

const POLIZA = PIEZA(
  'Póliza de seguro integral de hogar — Póliza N° 55-88-2213',
  `Aseguradora Río Uruguay S.A. — CUIT 30-52223334-4

**Asegurada:** ${PERSONA}, CUIL ${CUIL_OK}.

**Riesgo asegurado:** departamento 3° B, Av. Siempreviva 742.

**Vigencia:** desde el 10 de enero de 2026 a las 12:00 hasta el 10 de enero de 2027 a las 12:00.

**Coberturas y suma asegurada:**

| Cobertura | Suma |
|---|---|
| Incendio edificio y contenido | $ 12.000.000 |
| Robo de contenido | $ 1.500.000 |
| Responsabilidad civil | $ 3.000.000 |
| Daños por agua | $ 800.000 |

**Franquicia:** en el caso de daños por agua, se aplica franquicia de **$ 15.000** por siniestro.
En el resto de las coberturas no se aplica franquicia.

**Prima anual:** $ 96.400, pago en dos cuotas de $ 48.200 (febrero y agosto).

Condiciones particulares: el siniestro debe denunciarse dentro de las 72 horas de conocido.
La aseguradora puede requerir presupuesto o verificación previa al pago.`,
);

const CARTA_RENOVACION = PIEZA(
  'Carta de la aseguradora — Renovación y condiciones 2027',
  `Aseguradora Río Uruguay S.A. — Ref. Póliza 55-88-2213

Estimada ${PERSONA}: le informamos que su póliza **anterior venció el 5 de enero de 2026**
y fue renovada automáticamente por el período 2027 bajo las siguientes condiciones:

- Vigencia nueva: del **10 de enero de 2027** al 10 de enero de 2028.
- Prima anual: $ 118.900, en dos cuotas.
- **Franquicia por daños por agua: $ 20.000** por siniestro, según tarifario vigente.
- Resto de las coberturas sin cambios.

Si no desea la renovación, comuníquese al 0800 antes del 31 de diciembre de 2026.
Atte. Gerencia de Cartera.`,
);

const FACTURA_LUZ_ENERO = PIEZA(
  'Factura de energía eléctrica — Enero 2026',
  `Distribuidora Litoral S.A. — Cliente N° 77-2210-9 — Medidor 0314-2231

Titular: ${PERSONA} — Av. Siempreviva 742, 3° B — Categoría R2.

| Concepto | Importe |
|---|---|
| Energía consumida (231 kWh) | $ 38.900 |
| Cargo fijo | $ 4.480 |
| IVA 21% | $ 9.110 |
| **Total** | **$ 52.490** |

**Vencimiento: 3 de febrero de 2026.** Vencido el plazo se calcula punitorios del 1,5%
mensual y se paga en el banco con la factura original.`,
);

const FACTURA_LUZ_FEBRERO = PIEZA(
  'Factura de energía eléctrica — Febrero 2026',
  `Distribuidora Litoral S.A. — Cliente N° 77-2210-9 — Medidor 0314-2231

Titular: ${PERSONA} — Av. Siempreviva 742, 3° B — Categoría R2.

| Concepto | Importe |
|---|---|
| Energía consumida (204 kWh) | $ 34.870 |
| Cargo fijo | $ 4.480 |
| **Cargo por mora período anterior** | **$ 1.850** |
| IVA 21% | $ 8.653 |
| **Total** | **$ 49.853** |

**Vencimiento: 4 de marzo de 2026.**

Nota: el cargo por mora corresponde a la factura de enero emitida el 2026-01-12.`,
);

const RECIBO_SUELDO = PIEZA(
  'Recibo de sueldo — Diciembre 2026',
  `Editorial La Trama S.A. — CUIT 30-69876543-2

Empleado/a: ${PERSONA} — CUIL ${CUIL_OK} — Ingreso: 15/03/2021 — Categoría: Administrativa B.

| Remuneración | Monto |
|---|---|
| Sueldo básico | $ 460.000 |
| Antigüedad (5%) | $ 23.000 |
| Presentismo | $ 46.000 |
| **Bruto** | **$ 529.000** |
| Jubilación (11%) | −$ 58.190 |
| Ley 19.032 | −$ 1.587 |
| Obra social (3%) | −$ 15.870 |
| **Neto** | **$ 453.353** |

En este recibo se incluye **SAC proporcional (aguinaldo)** por $ 229.500 pagado aparte el
18/12/2026, según detalle de transferencia bancaria.`,
);

const RESUMEN_TARJETA = PIEZA(
  'Resumen de tarjeta — Banco del Centro, cierre 23/01/2027',
  `Titular: ${PERSONA} — Visa terminada en 4417.

| Detalle | Importe |
|---|---|
| Saldo anterior | $ 0 |
| Supermercado Norte — 12/01 | $ 31.200 |
| Farmacia Central — 14/01 | $ 12.450 |
| Pago de seguro hogar (2° cuota) | $ 48.200 |
| Intereses | $ 0 |
| **Total a pagar** | **$ 91.850** |

**Vencimiento: 15 de febrero de 2027.** Pago mínimo: $ 9.185 (10%).

Opción en cuotas: si adhiere al Plan 3, el total se refinancia en **3 cuotas fijas de
$ 30.616,67**, total $ 91.850.`,
);

const AVISO_VENCIMIENTO = PIEZA(
  'Aviso de vencimiento — Banco del Centro',
  `Estimado/a cliente: le recordamos que el resumen de su tarjeta Visa terminada en 4417
vence el **10 de febrero de 2027**.

- Pago total: puede abonarlo por home banking o en cajeros.
- Pago mínimo: generar intereses sobre el saldo remanente según CFT informado en el resumen.
- Si ya abonó, ignore este aviso.

Banco del Centro — Mensajería automática.`,
);

const CARTA_MUNICIPIO = PIEZA(
  'Carta del Municipio — Aviso de obra en la vereda',
  `Municipalidad de la Ciudad — Dirección de Obras Particulares
Expediente N° 2027-0441-OBRA

Señora ${PERSONA}: le comunicamos que se aprobó la obra de reposición de vereda y bajada
de discapacitados frente al frente de su domicilio (Av. Siempreviva 742). **La notificación
se practicó el 25 de enero de 2027** según constancia de la oficina de notificaciones.

**Usted tiene 10 días hábiles desde la notificación para:**

1. retirar los macetones y objetos de la vereda;
2. informar si tiene inversor de cata o rampa propia que deba preservarse.

Vencido el plazo, la cuadrilla retirará los objetos, que podrán reclamarse en el depósito
municipal dentro de 30 días.`,
);

const CEDULA = PIEZA(
  'Cédula de notificación — Expediente 2027-0441-OBRA',
  `Oficina de Notificaciones — Constancia N° 88-2210

**Notificada/o:** ${PERSONA}, ${DOMICILIO}.

**Documento notificado:** aviso de obra de vereda, Expediente 2027-0441-OBRA.

**Fecha y hora de la notificación: 20 de enero de 2027, 10:42 hs.** Entregado a la
interesada en forma personal, contra firma.

La presente constancia tiene carácter de fe notarial para el cómputo de plazos.`,
);

const CARNET_OS = PIEZA(
  'Carnet de obra social — vigencia',
  `Obra Social de Empleados Privados — OSEP

Afiliada: ${PERSONA} — CUIL ${CUIL_OK} — Titular por relación de dependencia.

**Carnet vigente hasta el 31 de marzo de 2027.** Renovación automática si continúa la
relación de dependencia. Autorizaciones: app OSEP o al 0800-222-6737, de lunes a viernes
de 8 a 20 hs.`,
);

const CARTA_OS_DOMICILIO = PIEZA(
  'Carta de la obra social — Actualización de datos',
  `OSEP — Gerencia de Afiliaciones

Estimada afiliada: en el marco de la auditoría anual de padrones, solicitamos actualizar
su domicilio declarado y grupo familiar **antes del 30 de marzo de 2027**.

Puede hacerlo:

- por la app OSEP, sección "Mis datos";
- por correo a actualizacion@osep.ejemplo.ar adjuntando DNI y un servicio a su nombre;
- personalmente en cualquier delegación.

La falta de actualización puede derivar en la **suspensión preventiva de autorizaciones no
urgentes** hasta regularizar.`,
);

const FACTURA_DENTAL = PIEZA(
  'Factura B — Clínica dental Sonrisas',
  `Clínica Sonrisas SRL — CUIT 30-71112223-4 — Res. 4210/97

Paciente: ${PERSONA} — Fecha: 12/02/2027.

| Prestación | Importe |
|---|---|
| Limpieza y raspado | $ 38.000 |
| Dos empastes de resina | $ 86.000 |
| **Total** | **$ 124.000** |

**Cobertura de obra social: 40%** (según lo pactado con OSEP, se factura el 60% al paciente).

Abona hoy: **$ 74.400** (efectivo, comprobante adjunto). Saldo: $ 0.`,
);

const CARTA_COBERTURA = PIEZA(
  'Carta de la obra social — Cobertura odontológica 2027',
  `OSEP — Dirección de Prestaciones

Le informamos las coberturas odontológicas vigentes para afiliados titulares:

| Prestación | Cobertura |
|---|---|
| Consulta de control | 100% |
| Limpieza y raspado (1 por año) | 100% |
| Empastes de resina | 50% |
| Endodoncia | 50% |
| Prótesis | 30% (con autorización previa) |

La cobertura se aplica sobre el arancel de referencia OSEP; si el prestador factura por
encima, la diferencia queda a cargo del afiliado.`,
);

const COMPROBANTE_PAGO_ALQUILER = PIEZA(
  'Comprobante de transferencia — Alquiler enero 2027',
  `Banco del Centro — Comprobante N° 99-112-3345

**Fecha: 4 de enero de 2027, 11:03 hs.**

Origen: ${PERSONA} — Cta. 44-2210-9
Destino: Propiedades Delta SRL — Cta. 77-3344-1
Monto: **$ 210.000**
Concepto: "Alquiler enero 3B — Sosa".

Acreditado. Este comprobante tiene validez como constancia de pago.`,
);

const CARTA_BANCO_PLAN = PIEZA(
  'Carta del banco — Adhesión al plan de pagos',
  `Banco del Centro — Ref. Visa 4417

Estimada ${PERSONA}, CUIL ${CUIL_MAL}: confirmamos su adhesión al **Plan 3 cuotas** por el
total de su resumen del 23/01/2027:

| Cuota | Vencimiento | Importe |
|---|---|---|
| 1 | 15/03/2027 | $ 30.616,67 |
| 2 | 15/04/2027 | $ 30.616,67 |
| 3 | 15/05/2027 | $ 30.616,67 |
| **Total financiado** | | **$ 91.850** |

Al adherir, el vencimiento original del 15/02/2027 queda sin efecto; la primera cuota se
debita el 15 de marzo. Puede cancelar el plan anticipadamente desde la app.`,
);

const RECIBO_DEDAU = PIEZA(
  'Comprobante de pago — Clínica Sonrisas',
  `Clínica Sonrisas SRL — Recibo N° 4471

Recibimos de ${PERSONA} la suma de **$ 74.400** en efectivo, en concepto del 60% de la
factura B N° 2210 del 12/02/2027. Saldo: $ 0.

Cajero: L.M. — 12/02/2027, 17:20 hs.`,
);

/* ── Año completo de facturas de luz (marzo a diciembre 2026), deterministas ── */

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const;
const CONSUMO_KWH: Record<string, number> = {
  enero: 231, febrero: 204, marzo: 176, abril: 140, mayo: 118, junio: 152,
  julio: 168, agosto: 160, septiembre: 130, octubre: 124, noviembre: 158, diciembre: 210,
};
const TARIFA_KWH = 168.4;
const CARGO_FIJO = 4480;
const money = (n: number): string => '$ ' + n.toLocaleString('es-AR');

function facturaLuz(mes: (typeof MESES)[number], lecturaAnterior: number): { file: string; doc: string; lectura: number } {
  const kwh = CONSUMO_KWH[mes]!;
  const lectura = lecturaAnterior + kwh;
  const energia = Math.round(kwh * TARIFA_KWH);
  const iva = Math.round((energia + CARGO_FIJO) * 0.21);
  const total = energia + CARGO_FIJO + iva;
  const idx = MESES.indexOf(mes);
  const vto = idx === 11 ? '3 de enero de 2027' : `3 de ${MESES[idx + 1]!} de 2026`;
  const titulo = `Factura de energía eléctrica — ${mes[0]!.toUpperCase()}${mes.slice(1)} 2026`;
  const cuerpo = `Distribuidora Litoral S.A. — Cliente N° 77-2210-9 — Medidor 0314-2231

Titular: ${PERSONA} — Av. Siempreviva 742, 3° B — Categoría R2.

| Concepto | Importe |
|---|---|
| Energía consumida (${kwh} kWh) | ${money(energia)} |
| Cargo fijo | ${money(CARGO_FIJO)} |
| IVA 21% | ${money(iva)} |
| **Total** | **${money(total)}** |

**Vencimiento: ${vto}.** Vencido el plazo se calcula punitorios del 1,5% mensual y se paga
en el banco con la factura original.

Detalle de lectura: lectura anterior ${lecturaAnterior.toLocaleString('es-AR')} — lectura
actual ${lectura.toLocaleString('es-AR')} — factor de multiplicación 1. Período facturado:
mes calendario. La tarifa R2 corresponde a residencial de consumo medio y se revisa con
cada cuadro tarifario vigente.`;
  return { file: `factura-luz-${mes}.md`, doc: PIEZA(titulo, cuerpo), lectura };
}

const luzExtra: [string, string][] = [];
let lectura = 44_102 + 231 + 204; /* enero y febrero ya emitidas */
for (const mes of MESES.slice(2)) {
  const f = facturaLuz(mes, lectura);
  lectura = f.lectura;
  luzExtra.push([f.file, f.doc]);
}

const COMPROBANTE_PAGO_LUZ = PIEZA(
  'Comprobante de pago — Factura de luz enero 2026',
  `Pago Fácil — Comprobante N° 55-2210-8891

**Fecha: 28 de enero de 2026, 19:44 hs.**

Pagado por: ${PERSONA}
Empresa: Distribuidora Litoral S.A. — Cliente 77-2210-9
Período: enero 2026 — Factura emitida el 12/01/2026
Importe: **$ 52.490**

Pago registrado. Conserve este comprobante.`,
);

const RESUMEN_NOV = PIEZA(
  'Resumen de tarjeta — Banco del Centro, cierre 23/11/2026',
  `Titular: ${PERSONA} — Visa terminada en 4417.

| Detalle | Importe |
|---|---|
| Saldo anterior | $ 12.450 |
| Farmacia Central — 02/11 | $ 9.830 |
| Kiosco de la esquina — 09/11 | $ 4.210 |
| Supermercado Norte — 15/11 | $ 28.970 |
| **Total a pagar** | **$ 55.460** |

**Vencimiento: 15 de diciembre de 2026.** Pago mínimo: $ 5.546 (10%).`,
);

const RESUMEN_DIC = PIEZA(
  'Resumen de tarjeta — Banco del Centro, cierre 23/12/2026',
  `Titular: ${PERSONA} — Visa terminada en 4417.

| Detalle | Importe |
|---|---|
| Saldo anterior | $ 0 |
| Supermercado Norte — 02/12 | $ 41.330 |
| Juguetes Andes — 11/12 | $ 22.100 |
| Nafta Ruta 3 — 19/12 | $ 18.540 |
| **Total a pagar** | **$ 81.970** |

**Vencimiento: 15 de enero de 2027.** Pago mínimo: $ 8.197 (10%).`,
);

const RECIBO_OCT = PIEZA(
  'Recibo de sueldo — Octubre 2026',
  `Editorial La Trama S.A. — CUIT 30-69876543-2

Empleado/a: ${PERSONA} — CUIL ${CUIL_OK} — Categoría: Administrativa B.

| Remuneración | Monto |
|---|---|
| Sueldo básico | $ 445.000 |
| Antigüedad (5%) | $ 22.250 |
| Presentismo | $ 44.500 |
| **Bruto** | **$ 511.750** |
| Jubilación (11%) | −$ 56.293 |
| Ley 19.032 | −$ 1.535 |
| Obra social (3%) | −$ 15.353 |
| **Neto** | **$ 438.569** |`,
);

const RECIBO_NOV = PIEZA(
  'Recibo de sueldo — Noviembre 2026',
  `Editorial La Trama S.A. — CUIT 30-69876543-2

Empleado/a: ${PERSONA} — CUIL ${CUIL_OK} — Categoría: Administrativa B.

| Remuneración | Monto |
|---|---|
| Sueldo básico | $ 452.000 |
| Antigüedad (5%) | $ 22.600 |
| Presentismo | $ 45.200 |
| **Bruto** | **$ 519.800** |
| Jubilación (11%) | −$ 57.178 |
| Ley 19.032 | −$ 1.559 |
| Obra social (3%) | −$ 15.594 |
| **Neto** | **$ 445.469** |`,
);

const DOCS: [string, string][] = [
  ['contrato-alquiler.md', CONTRATO],
  ['anexo-a-garantia.md', ANEXO_A],
  ['anexo-b-inventario.md', ANEXO_B],
  ['poliza-hogar.md', POLIZA],
  ['carta-seguro-renovacion.md', CARTA_RENOVACION],
  ['factura-luz-enero.md', FACTURA_LUZ_ENERO],
  ['factura-luz-febrero.md', FACTURA_LUZ_FEBRERO],
  ...luzExtra,
  ['comprobante-pago-luz-enero.md', COMPROBANTE_PAGO_LUZ],
  ['recibo-sueldo-diciembre.md', RECIBO_SUELDO],
  ['recibo-sueldo-octubre.md', RECIBO_OCT],
  ['recibo-sueldo-noviembre.md', RECIBO_NOV],
  ['resumen-tarjeta-noviembre.md', RESUMEN_NOV],
  ['resumen-tarjeta-diciembre.md', RESUMEN_DIC],
  ['resumen-tarjeta.md', RESUMEN_TARJETA],
  ['aviso-vencimiento-tarjeta.md', AVISO_VENCIMIENTO],
  ['carta-banco-plan-pagos.md', CARTA_BANCO_PLAN],
  ['carta-municipio-obra.md', CARTA_MUNICIPIO],
  ['cedula-notificacion.md', CEDULA],
  ['carnet-obra-social.md', CARNET_OS],
  ['carta-obra-social-datos.md', CARTA_OS_DOMICILIO],
  ['carta-obra-social-cobertura.md', CARTA_COBERTURA],
  ['factura-dental.md', FACTURA_DENTAL],
  ['comprobante-sonrisas.md', RECIBO_DEDAU],
  ['comprobante-pago-alquiler.md', COMPROBANTE_PAGO_ALQUILER],
];

await mkdir(dir, { recursive: true });
let bytes = 0;
for (const [name, body] of DOCS) {
  bytes += body.length;
  await writeFile(join(dir, name), body);
}
console.log(`paquete generado en ${dir}: ${DOCS.length} documentos (${(bytes / 1024).toFixed(0)} KB)`);
