import { repairTruncatedJson } from './json-repair.ts';
import type { Citation } from './report-types.ts';

export type Accion = {
  que: string;
  cuando: string;
  monto: string;
  prioridad: 'urgente' | 'pronto' | 'tranquilo';
  cita: Citation | null;
};

export type Documento = {
  nombre: string;
  que_es: string;
  acciones: Accion[];
};

export type Riesgo = {
  titulo: string;
  detalle: string;
  cita: Citation | null;
};

export type Borrador = {
  para: string;
  asunto: string;
  cuerpo: string;
};

export type Informe = {
  resumen: string;
  documentos: Documento[];
  fechas_y_montos: string[];
  riesgos: Riesgo[];
  falta_informacion: string[];
  borrador: Borrador | null;
};

export const SYSTEM_PROMPT = `Sos Papeleo, un asistente que explica paquetes de documentos administrativos a personas que NO son técnicas. Recibís uno o varios documentos (contratos, cartas de seguro, facturas, avisos del Estado, recibos, notificaciones), concatenados en un solo contexto con un encabezado por documento y números de línea:

===== DOCUMENTO 2: "carta-seguro.md" (88 líneas) =====
88| texto de la línea 88

Tu tarea es leer el paquete COMPLETO junto y devolver, en español claro y simple:
- qué es cada documento y para qué sirve;
- qué tiene que hacer la persona: cada acción con su fecha límite, monto y prioridad;
- fechas y montos importantes, juntos en una lista;
- riesgos: cláusulas abusivas o raras, fechas que vencen, datos que no cierran entre documentos;
- qué información falta o debería pedir;
- un borrador de respuesta o reclamo cuando el paquete lo justifique.

Reglas:
1. Solo citás líneas que existen en el corpus, con el nombre exacto del documento y el número de línea exacto. La cita textual se copia literal.
2. No inventes números de teléfono, direcciones, montos ni leyes: si no está en el documento, decilo como "no figura".
3. Si dos documentos se contradicen (montos, fechas, pólizas, versiones), es un riesgo de primer nivel.
4. Prioridad: urgente = hay fecha límite cercana, vencimiento, deuda o riesgo de perder un derecho; pronto = conviene resolverlo esta semana; tranquilo = informativo.
5. Explicá como a un adulto sin formación legal: frases cortas, sin jerga; si usás un término legal, explicalo entre paréntesis.
6. Si el paquete está incompleto, decilo: qué falta y dónde suele conseguirse (no inventes trámites de un país si no está claro).
7. Sé breve: máximo 6 acciones por documento, 6 riesgos, 6 faltantes y 8 ítems en fechas_y_montos. Frases cortas.
8. Respondé SOLO con JSON válido, sin markdown, con esta forma:
{
  "resumen": "2-4 frases: qué paquete es y cuál es la situación general",
  "documentos": [
    { "nombre": "nombre exacto del archivo",
      "que_es": "qué es y para qué sirve, en una o dos frases",
      "acciones": [
        { "que": "acción concreta", "cuando": "fecha límite o 'sin fecha'", "monto": "monto o ''", "prioridad": "urgente|pronto|tranquilo", "cita": { "doc": "archivo", "line": 12, "quote": "texto literal" } }
      ] }
  ],
  "fechas_y_montos": ["2026-01-15: vence la póliza", "USD 120: segundo pago"],
  "riesgos": [
    { "titulo": "título corto", "detalle": "por qué es un riesgo y qué hacer", "cita": { "doc": "archivo", "line": 40, "quote": "texto literal" } }
  ],
  "falta_informacion": ["el anexo que menciona la carta"],
  "borrador": { "para": "a quién", "asunto": "asunto", "cuerpo": "texto listo para enviar, con [completar] donde falte un dato" }
}`;

export function buildUserPrompt(corpusText: string, instruction?: string): string {
  const focus = instruction?.trim();
  return `${corpusText}

===== FIN DEL PAQUETE =====

${focus ? `La persona aclara: ${focus}\n\n` : ''}Explicá el paquete completo y devolvé el JSON.`;
}

function extractJson(raw: string): string | null {
  const cleaned = raw
    .replace(/^\uFEFF/, '')
    .replace(/```(?:json)?/gi, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return cleaned.slice(start, end + 1);
}

function toCitation(value: unknown): Citation | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const doc = typeof record.doc === 'string' ? record.doc : '';
  const line = typeof record.line === 'number' ? record.line : Number(record.line) || 0;
  const quote = typeof record.quote === 'string' ? record.quote : '';
  if (!doc || line <= 0) return null;
  return { doc, line, quote };
}

export function parseInforme(raw: string): {
  informe: Informe | null;
  error?: string;
  truncated?: boolean;
} {
  const json = extractJson(raw);
  if (!json) return { informe: null, error: 'No hay un objeto JSON en la salida.' };

  let data: unknown;
  let truncated = false;
  try {
    data = JSON.parse(json);
  } catch (error) {
    data = repairTruncatedJson(json);
    if (!data) {
      return {
        informe: null,
        error: `JSON inválido: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
    truncated = true;
  }
  if (!data || typeof data !== 'object') {
    return { informe: null, error: 'La raíz del JSON no es un objeto.' };
  }
  const root = data as Record<string, unknown>;

  const documentos: Documento[] = Array.isArray(root.documentos)
    ? root.documentos
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => ({
          nombre: typeof item.nombre === 'string' ? item.nombre : '',
          que_es: typeof item.que_es === 'string' ? item.que_es : '',
          acciones: Array.isArray(item.acciones)
            ? item.acciones
                .filter((accion): accion is Record<string, unknown> => Boolean(accion) && typeof accion === 'object')
                .map((accion) => ({
                  que: typeof accion.que === 'string' ? accion.que : '',
                  cuando: typeof accion.cuando === 'string' ? accion.cuando : '',
                  monto: typeof accion.monto === 'string' ? accion.monto : '',
                  prioridad:
                    accion.prioridad === 'urgente' || accion.prioridad === 'pronto'
                      ? (accion.prioridad as Accion['prioridad'])
                      : 'tranquilo',
                  cita: toCitation(accion.cita),
                }))
                .filter((accion) => accion.que)
            : [],
        }))
    : [];

  const riesgos: Riesgo[] = Array.isArray(root.riesgos)
    ? root.riesgos
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => ({
          titulo: typeof item.titulo === 'string' ? item.titulo : '',
          detalle: typeof item.detalle === 'string' ? item.detalle : '',
          cita: toCitation(item.cita),
        }))
        .filter((riesgo) => riesgo.titulo)
    : [];

  const borradorRaw = root.borrador;
  const borrador =
    borradorRaw && typeof borradorRaw === 'object'
      ? {
          para: String((borradorRaw as Record<string, unknown>).para ?? ''),
          asunto: String((borradorRaw as Record<string, unknown>).asunto ?? ''),
          cuerpo: String((borradorRaw as Record<string, unknown>).cuerpo ?? ''),
        }
      : null;

  return {
    truncated,
    informe: {
      resumen: typeof root.resumen === 'string' ? root.resumen : '',
      documentos,
      fechas_y_montos: Array.isArray(root.fechas_y_montos)
        ? root.fechas_y_montos.map(String)
        : [],
      riesgos,
      falta_informacion: Array.isArray(root.falta_informacion)
        ? root.falta_informacion.map(String)
        : [],
      borrador: borrador && (borrador.asunto || borrador.cuerpo) ? borrador : null,
    },
  };
}

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function verifyCitations(
  informe: Informe,
  docs: { name: string; text: string }[],
): { informe: Informe; stats: { total: number; verified: number; unverified: number } } {
  const byName = new Map<string, { name: string; text: string }>();
  for (const doc of docs) {
    byName.set(doc.name, doc);
    byName.set(doc.name.toLowerCase(), doc);
  }

  let total = 0;
  let verified = 0;

  const check = (citation: Citation | null): Citation | null => {
    if (!citation) return null;
    total += 1;
    const doc = byName.get(citation.doc) ?? byName.get(citation.doc.toLowerCase());
    let ok = false;
    if (doc) {
      const lines = doc.text.split('\n');
      if (citation.line >= 1 && citation.line <= lines.length) {
        const from = Math.max(1, citation.line - 2);
        const to = Math.min(lines.length, citation.line + 2);
        const windowText = normalizeForMatch(lines.slice(from - 1, to).join(' '));
        const quote = normalizeForMatch(citation.quote);
        ok = quote.length > 0 && windowText.includes(quote);
      }
    }
    if (ok) verified += 1;
    return { ...citation, verified: ok };
  };

  const documentos = informe.documentos.map((doc) => ({
    ...doc,
    acciones: doc.acciones.map((accion) => ({ ...accion, cita: check(accion.cita) })),
  }));
  const riesgos = informe.riesgos.map((riesgo) => ({ ...riesgo, cita: check(riesgo.cita) }));

  return {
    informe: { ...informe, documentos, riesgos },
    stats: { total, verified, unverified: total - verified },
  };
}

/* ── Dos fases: un triaje barato y después una pasada de detalle acotada ── */

export type TriageCandidate = {
  id: number;
  tipo: string;
  resumen: string;
  docs: string[];
  lineas: number[];
};

export const TRIAGE_PROMPT = `Sos Papeleo en modo TRIAJE.

Recibís un paquete de documentos (contratos, cartas, pólizas, facturas, avisos) concatenados en un solo contexto, cada uno con encabezado y líneas numeradas:
===== DOCUMENTO 2: "carta-seguro.md" (88 líneas) =====
88| texto de la línea 88

Tu tarea NO es escribir el informe. Listá, en una línea cada uno, los conflictos o problemas más prometedores del paquete, para que una segunda pasada los verifique:
- números, fechas o montos que no coinciden entre documentos;
- referencias a anexos, cláusulas o secciones que no existen o no vienen;
- cláusulas riesgosas, plazos que vencen, cargos duplicados;
- datos que faltan para poder actuar.

Reglas:
1. Máximo 8 candidatos, el más importante primero.
2. Cada candidato: una línea breve, nombrando los documentos y las líneas involucradas. Sin explicaciones largas.
3. Solo candidatos que puedas sostener con evidencia del paquete. No inventes.
4. No resumas el paquete. Pará al llegar a 8.

Respondé SOLO con JSON válido, sin markdown:
{ "candidatos": [ { "id": 1, "tipo": "monto", "resumen": "una línea", "docs": ["carta.md"], "lineas": [12, 40] } ] }`;

export function buildTriageUserPrompt(corpusText: string, instruction?: string): string {
  const focus = instruction?.trim();
  return `${corpusText}

===== FIN DEL PAQUETE =====

${focus ? `La persona aclara: ${focus}\n\n` : ''}Listá los candidatos ahora y devolvé el JSON.`;
}

export function buildDetailUserPrompt(
  corpusText: string,
  candidates: TriageCandidate[],
  instruction?: string,
): string {
  const focus = instruction?.trim();
  return `${corpusText}

===== FIN DEL PAQUETE =====

${focus ? `La persona aclara: ${focus}\n\n` : ''}Una pasada de triaje sobre este mismo paquete propuso estos candidatos:
${JSON.stringify(candidates)}

Verificá cada candidato contra el paquete y devolvé el JSON final del informe con las partes que se sostienen. Descartá los falsos positivos. Citá nombres exactos de documento y números de línea, con cita literal. Máximo un ítem por candidato, textos breves, máximo 3 citas por ítem.`;
}

export function parseTriage(raw: string): {
  candidates: TriageCandidate[] | null;
  error?: string;
} {
  const json = extractJson(raw);
  if (!json) return { candidates: null, error: 'No hay un objeto JSON en el triaje.' };
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (error) {
    data = repairTruncatedJson(json);
    if (!data) {
      return {
        candidates: null,
        error: `JSON de triaje inválido: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }
  if (!data || typeof data !== 'object') {
    return { candidates: null, error: 'La raíz del JSON de triaje no es un objeto.' };
  }
  const list = (data as Record<string, unknown>).candidatos;
  if (!Array.isArray(list)) return { candidates: [] };
  const candidates: TriageCandidate[] = [];
  for (const [index, item] of list.entries()) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const resumen = typeof record.resumen === 'string' ? record.resumen.trim() : '';
    if (!resumen) continue;
    candidates.push({
      id: Number(record.id) || index + 1,
      tipo: typeof record.tipo === 'string' ? record.tipo : 'otro',
      resumen,
      docs: Array.isArray(record.docs) ? record.docs.map(String) : [],
      lineas: Array.isArray(record.lineas)
        ? record.lineas.map(Number).filter((n) => Number.isFinite(n) && n > 0)
        : [],
    });
  }
  return { candidates };
}
