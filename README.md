# Papeleo

**Tus papeles, explicados.** Pegá un paquete de documentos administrativos y entendé en palabras simples qué son, qué tenés que hacer, cuándo, cuánto, qué dice la letra chica y qué respuesta conviene mandar.

**Demo de 30 segundos:** [español](demo/papeleo.mp4) · [English](demo/papeleo-en.mp4)

Entrada para la **Contextmaxxing Competition** (categoría Agent Workflow / Document Intelligence).

## Para quién es

Para cualquiera que tenga que lidiar con papeles: un contrato de alquiler, una carta del seguro, una factura con un cobro raro, un aviso del Estado, un recibo. No hace falta saber de tecnología ni de derecho.

## Por qué necesita contexto largo

Los papeles de un mismo trámite se hablan entre sí: la carta del seguro cita la póliza, la póliza remite a un anexo, el contrato tiene anexos que cambian cláusulas del cuerpo principal. Si los leés de a uno, perdés justamente lo más importante: qué dice uno que contradice o condiciona al otro.

Papeleo manda el paquete **entero en un solo pedido** a SubQ Savant, con cada documento numerado por línea, y devuelve un informe estructurado. Sin chunking, sin embeddings, sin base vectorial.

## Cómo usa SubQ Savant

- Modelo `subq-savant-1.4` por la API de SubQ (`https://api.subq.ai/v1`, compatible con OpenAI).
- Un system prompt en español define el rol, las reglas (prioridad, lenguaje simple, no inventar datos) y un esquema JSON estricto ([`src/lib/prompt.ts`](src/lib/prompt.ts)).
- Un único mensaje de usuario lleva el corpus completo, con encabezado por documento y líneas numeradas (`88| texto de la línea 88`), para poder citar exacto.
- Cada cita que devuelve el modelo se verifica contra el documento fuente (existe el documento, existe la línea, el texto aparece en esa línea ± 2). Las que no se pueden verificar se marcan como "sin verificar", nunca se dan por buenas.

## Qué devuelve

- **En pocas palabras**: el resumen del paquete.
- **Qué tenés que hacer**: acciones ordenadas por prioridad (urgente / pronto / cuando puedas), con fecha límite, monto y cita.
- **Fechas y montos**: todo en una lista.
- **Ojo con esto**: riesgos, cláusulas raras, contradicciones entre documentos.
- **Falta información**: qué falta y dónde suele conseguirse.
- **Borrador de respuesta**: texto listo para copiar (con `[completar]` donde falta un dato).
- **Cada papel, uno por uno**.

## Uso

Requiere Node.js 22.18+ o 24 y una clave de SubQ.

```bash
npm install
export SUBQ_API_KEY=sk-...   # de https://console.subq.ai

# interfaz web
npm run dev                 # http://localhost:3000

# o por consola
npm run audit -- samples/paquete

# paquete grande sintético: generarlo y auditarlo
npm run generar                       # escribe samples/paquete-grande/
npm run audit -- samples/paquete-grande --out out/paquete-grande
```

El CLI escribe `out/informe.md` y `out/informe.json`.

## Paquete de ejemplo

[`samples/paquete/`](samples/paquete) tiene cuatro documentos ficticios de una misma persona (contrato de alquiler con anexos, carta del seguro, póliza y factura de luz). Están sembrados con problemas típicos y entrecruzados: una fecha de pago que cambia por anexo, una franquicia que no coincide entre la carta y la póliza, un anexo que no viene en el sobre, un cargo duplicado.

![La interfaz con un informe real](docs/captura-informe.png)

## Un ejemplo real

[`docs/example-informe.md`](docs/example-informe.md) es la salida real sobre el paquete de ejemplo: 15 acciones, 6 riesgos y 6 datos faltantes, con 21/21 citas verificadas contra el fuente, en un solo pedido de ~1.389 tokens de entrada.

Sobre un sobre más grande —[`samples/paquete-grande/`](samples/paquete-grande), 34 documentos que cubren un año entero (facturas de luz, recibos de sueldo, seguro, obra social, banco, municipio)— la corrida de referencia real ([`docs/ejemplo-paquete-grande.md`](docs/ejemplo-paquete-grande.md)) devolvió 43 acciones (9 urgentes), 6 riesgos y **49/49 citas verificadas**, en un solo pedido de ~6.055 tokens de entrada: 1 intento, 186 segundos y 44.618 caracteres de razonamiento interno (`reasoning_effort: minimal`). Entre lo encontrado: el vencimiento del resumen que difiere entre el aviso del banco (10/2) y el resumen (15/2), el cargo por mora de enero repetido en febrero, la franquicia que cambia entre póliza y carta de renovación, y el CUIL con un dígito distinto entre contrato y carta del banco.

- Variables opcionales para corridas grandes: `SUBQ_MAX_TOKENS` (presupuesto de salida, por defecto 32k) y `SUBQ_REASONING_EFFORT` (por defecto `minimal`, el valor más bajo aceptado y el único que deja lugar seguro para la respuesta; `none` está rechazado por la API).

## Formatos y tests

- Entrada de texto: `.txt`, `.md`, `.csv`, `.json`, `.xml`, `.html`, `.log`, `.yaml`, **`.pdf`** (capa de texto extraída con `unpdf`) y **`.docx`** (texto extraído con `mammoth`; el `.doc` viejo, Word 97-2003, no está soportado).
- `npm test` corre los tests del núcleo (parseo, recorte de JSON, verificación de citas).
- El botón **Ver ejemplo** (o `/?example=1`) muestra el informe real guardado en `docs/example-informe.json` sin gastar una llamada.

## Cuando el modelo no devuelve nada

Savant razona internamente antes de responder y ese razonamiento se cobra contra el presupuesto de salida (tope real: 32k tokens). En corpus largos puede agotarlo y devolver una respuesta vacía. No es un problema de longitud de contexto: importa la dificultad de la tarea, no cuántos tokens entran.

Papeleo lo maneja en capas: el `reasoning_effort` por defecto es `minimal` en todos los pedidos (override con `SUBQ_REASONING_EFFORT`), la salida está acotada, y en el modo `auto` (default) hay una **corrección en dos fases**: un triaje corto de candidatos y una pasada de detalle que solo verifica esos candidatos. Cada fase manda el paquete completo y tiene un reintento breve ("respondé solo con el JSON, máximo N ítems") si la respuesta vuelve vacía o no parseable. Se fuerza con `--two-phase` en el CLI.

## Estructura

```
src/
  lib/
    subq.ts          cliente de la API de SubQ (clave solo desde el entorno)
    corpus.ts        armado del corpus, numeración de líneas, límite de tamaño
    prompt.ts        prompt en español, parseo del JSON, verificación de citas
    audit.ts         una corrida con un reintento automático
    render.ts        informe a Markdown
  components/
    papeleo-app.tsx  interfaz completa
  pages/
    index.tsx        página
    _api/
      analizar.ts    POST /analizar
      sample.ts      GET /paquete-ejemplo
scripts/
  audit.ts           CLI sobre una carpeta o archivos
  generar-paquete.ts genera el paquete grande sintético (npm run generar)
samples/
  paquete/           documentos de ejemplo
  paquete-grande/    sobre de 34 documentos, un año completo (npm run generar)
```

Hecho con [Waku](https://waku.gg), React 19 y Tailwind CSS.

## Límites

- PDF (capa de texto) y `.docx` (`mammoth`) sí; el `.doc` viejo (Word 97-2003) no.
- El informe puede equivocarse en la interpretación; las citas se verifican, las conclusiones no.
- No reemplaza a un abogado, contador o asesor.

## Licencia

MIT (ver [LICENSE](LICENSE)). Copyright 2026 Ariel-GonzAguer.
Es la licencia más simple y permisiva: la herramienta llega a quien la necesite
sin fricción legal.
