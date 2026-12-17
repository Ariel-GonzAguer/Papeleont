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

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    attempts = attempt;
    const result = await chat(messages, { maxTokens: 32_000 });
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
    lastError = `${parsed.error ?? 'salida no parseable'} (finish_reason: ${result.finishReason ?? 'none'}, ${result.content.length} chars)`;

    messages.push({ role: 'assistant', content: result.content || '(vacío)' });
    messages.push({
      role: 'user',
      content:
        'Tu respuesta anterior fue vacía o no era JSON válido. Respondé de nuevo SOLO con el objeto JSON del esquema pedido, sin markdown ni comentarios.',
    });
  }

  return { ok: false, error: lastError, raw: lastRaw, attempts };
}
