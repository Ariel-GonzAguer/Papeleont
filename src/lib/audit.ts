import type { CorpusDoc } from './corpus.ts';
import type { ChatUsage } from './report-types.ts';
import {
  SYSTEM_PROMPT,
  buildUserPrompt,
  parseInforme,
  verifyCitations,
  type Informe,
} from './prompt.ts';
import { chat, type ChatMessage } from './subq.ts';

import type { InformeMeta } from './report-types.ts';

export type { InformeMeta };

export type InformeOutcome =
  | { ok: true; informe: Informe; meta: InformeMeta }
  | { ok: false; error: string; raw: string; attempts: number };

export type RetryPlan = {
  reasoningEffort?: string;
  extraInstruction: string;
};

/**
 * Decide cómo cambia el siguiente intento respecto del fallido. Cuando el
 * modelo quemó todo el presupuesto razonando y no emitió nada, repetir el mismo
 * pedido solo pierde otra corrida larga: se baja el esfuerzo y se pide menos.
 */
export function planRetry(input: {
  finishReason: string | null;
  contentLength: number;
  currentEffort?: string;
}): RetryPlan {
  const burnedOnReasoning =
    input.finishReason === 'length' && input.contentLength === 0;
  if (burnedOnReasoning && input.currentEffort !== 'low') {
    return {
      reasoningEffort: 'low',
      extraInstruction:
        'El intento anterior agotó todo el presupuesto de salida en razonamiento interno. ' +
        'Esta vez sé breve: máximo 10 ítems por lista, textos cortos, y respondé solo con el objeto JSON.',
    };
  }
  return {
    extraInstruction:
      'Tu respuesta anterior fue vacía o no era JSON válido. Respondé de nuevo SOLO con el objeto JSON ' +
      'del esquema pedido, sin markdown ni comentarios.',
  };
}

/** Texto accionable para el fallo más común: el presupuesto de razonamiento. */
export function explainFailure(error: string): string {
  if (!/finish_reason: length/.test(error)) return error;
  return (
    `${error}\n` +
    'El modelo gastó todo el presupuesto de salida antes de escribir el informe. Qué ayuda: ' +
    'correr con SUBQ_REASONING_EFFORT=low, o procesar un subconjunto más chico. Qué no ayuda: ' +
    'subir SUBQ_MAX_TOKENS por encima de 32k, porque el modelo se detiene igual a los 32k tokens de salida.'
  );
}

export async function runPapeleo(
  corpus: { text: string; docs: InformeMeta['docs']; chars: number; approxTokens: number },
  docs: CorpusDoc[],
  options: { instruction?: string; maxAttempts?: number } = {},
): Promise<InformeOutcome> {
  const started = Date.now();
  const maxAttempts = options.maxAttempts ?? 2;
  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildUserPrompt(corpus.text, options.instruction) },
  ];

  let lastRaw = '';
  let lastError = 'error desconocido';
  let usage: ChatUsage = null;
  let model = '';
  let attempts = 0;
  let reasoningEffort: string | undefined =
    process.env.SUBQ_REASONING_EFFORT || undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    attempts = attempt;
    const result = await chat(messages, {
      maxTokens: 32_000,
      ...(reasoningEffort ? { reasoningEffort } : {}),
    });
    model = result.model;
    usage = result.usage;

    const parsed = parseInforme(result.content);
    if (parsed.informe) {
      const checked = verifyCitations(parsed.informe, docs);
      return {
        ok: true,
        informe: checked.informe,
        meta: {
          model,
          docs: corpus.docs,
          chars: corpus.chars,
          approxInputTokens: corpus.approxTokens,
          usage,
          elapsedMs: Date.now() - started,
          attempts,
          citationCheck: checked.stats,
          ...(parsed.truncated ? { truncated: true } : {}),
        },
      };
    }

    lastRaw = result.content;
    lastError = `${parsed.error ?? 'salida no parseable'} (finish_reason: ${
      result.finishReason ?? 'none'
    }, ${result.content.length} chars, ${result.reasoningChars} reasoning chars)`;

    if (attempt < maxAttempts) {
      const plan = planRetry({
        finishReason: result.finishReason,
        contentLength: result.content.length,
        ...(reasoningEffort ? { currentEffort: reasoningEffort } : {}),
      });
      if (plan.reasoningEffort) reasoningEffort = plan.reasoningEffort;
      messages.push({ role: 'assistant', content: result.content || '(vacío)' });
      messages.push({ role: 'user', content: plan.extraInstruction });
    }
  }

  return { ok: false, error: explainFailure(lastError), raw: lastRaw, attempts };
}
