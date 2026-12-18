import type { Informe } from './prompt.ts';
import type { InformeMeta } from './report-types.ts';

export type { Informe, InformeMeta };

const PRIORIDAD: Record<string, string> = {
  urgente: 'URGENTE',
  pronto: 'Pronto',
  tranquilo: 'Cuando puedas',
};

function citaLine(cita: { doc: string; line: number; quote: string; verified?: boolean } | null): string {
  if (!cita) return '';
  const mark = cita.verified ? '✓' : '⚠';
  return `  ${mark} ${cita.doc}:${cita.line}${cita.quote ? ` — "${cita.quote}"` : ''}`;
}

export function informeToMarkdown(informe: Informe, meta: InformeMeta): string {
  const lines: string[] = [];
  lines.push('# Papeleo · informe del paquete', '');
  lines.push(`Documentos: ${meta.docs.length} · ${meta.docs.reduce((n, d) => n + d.lines, 0).toLocaleString()} líneas · ~${meta.approxInputTokens.toLocaleString()} tokens de entrada`);
  if (meta.reasoningChars !== undefined) {
    lines.push(`Razonamiento (último intento): ${meta.reasoningChars.toLocaleString()} caracteres`);
  }
  lines.push(`Citas verificadas: ${meta.citationCheck.verified}/${meta.citationCheck.total}`, '');

  lines.push('## En pocas palabras', '', informe.resumen || '(sin resumen)', '');

  lines.push('## Qué tenés que hacer', '');
  const acciones = informe.documentos
    .flatMap((doc) => doc.acciones.map((accion) => ({ ...accion, doc: doc.nombre })))
    .sort((a, b) => {
      const rank = { urgente: 0, pronto: 1, tranquilo: 2 } as Record<string, number>;
      return (rank[a.prioridad] ?? 3) - (rank[b.prioridad] ?? 3);
    });
  if (acciones.length === 0) lines.push('(sin acciones concretas)', '');
  for (const accion of acciones) {
    lines.push(`- [${PRIORIDAD[accion.prioridad] ?? accion.prioridad}] ${accion.que}`);
    if (accion.cuando) lines.push(`  Cuándo: ${accion.cuando}`);
    if (accion.monto) lines.push(`  Monto: ${accion.monto}`);
    if (accion.cita) lines.push(citaLine(accion.cita));
  }
  lines.push('');

  if (informe.fechas_y_montos.length > 0) {
    lines.push('## Fechas y montos', '');
    for (const item of informe.fechas_y_montos) lines.push(`- ${item}`);
    lines.push('');
  }

  if (informe.riesgos.length > 0) {
    lines.push('## Ojo con esto', '');
    for (const riesgo of informe.riesgos) {
      lines.push(`- **${riesgo.titulo}**: ${riesgo.detalle}`);
      if (riesgo.cita) lines.push(citaLine(riesgo.cita));
    }
    lines.push('');
  }

  if (informe.falta_informacion.length > 0) {
    lines.push('## Falta información', '');
    for (const item of informe.falta_informacion) lines.push(`- ${item}`);
    lines.push('');
  }

  if (informe.borrador) {
    lines.push('## Borrador de respuesta', '');
    if (informe.borrador.para) lines.push(`Para: ${informe.borrador.para}`);
    if (informe.borrador.asunto) lines.push(`Asunto: ${informe.borrador.asunto}`);
    lines.push('', informe.borrador.cuerpo || '', '');
  }

  lines.push('## Cada papel, uno por uno', '');
  for (const doc of informe.documentos) {
    lines.push(`### ${doc.nombre}`, '');
    lines.push(doc.que_es || '(sin descripción)');
    lines.push('');
  }

  return lines.join('\n');
}
