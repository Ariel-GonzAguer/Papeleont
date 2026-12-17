#!/usr/bin/env node
/**
 * Papeleo CLI: explica un paquete de documentos sin la web.
 *
 * Uso:
 *   SUBQ_API_KEY=... node scripts/audit.ts samples/paquete
 *   node scripts/audit.ts papel1.md papel2.txt --focus "¿tengo que pagar algo?" --out out
 *
 * Requiere Node >= 22.18 (TypeScript nativo) o Node 24.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { runPapeleo } from '../src/lib/audit.ts';
import { assembleCorpus, docFromText, isSupportedText } from '../src/lib/corpus.ts';
import { informeToMarkdown } from '../src/lib/render.ts';
import { subqConfig } from '../src/lib/subq.ts';

type Options = { paths: string[]; focus: string; out: string; twoPhase: boolean };

function parseArgs(argv: string[]): Options {
  const paths: string[] = [];
  let focus = '';
  let out = 'out';
  let twoPhase = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? '';
    if (arg === '--focus') {
      focus = argv[i + 1] ?? '';
      i += 1;
    } else if (arg === '--two-phase') {
      twoPhase = true;
    } else if (arg === '--out') {
      out = argv[i + 1] ?? 'out';
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Uso: node scripts/audit.ts <carpeta-o-archivos...> [--focus "..."] [--out dir]',
      );
      process.exit(0);
    } else {
      paths.push(arg);
    }
  }
  if (paths.length === 0) {
    console.error(
      'Uso: node scripts/audit.ts <carpeta-o-archivos...> [--focus "..."] [--out dir]',
    );
    process.exit(1);
  }
  return { paths, focus, out, twoPhase };
}

async function collectFiles(target: string): Promise<string[]> {
  const absolute = resolve(target);
  const entries = await readdir(absolute, { withFileTypes: true }).catch(
    () => null,
  );
  if (!entries) return [absolute];
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(absolute, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      files.push(...(await collectFiles(full)));
    } else if (isSupportedText(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const config = subqConfig();
  if (!config.hasKey) {
    console.error('Falta SUBQ_API_KEY. Exportala primero: export SUBQ_API_KEY=...');
    process.exit(1);
  }

  const files: string[] = [];
  for (const target of options.paths) files.push(...(await collectFiles(target)));
  if (files.length === 0) {
    console.error('No se encontraron documentos de texto.');
    process.exit(1);
  }

  const docs = [];
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    docs.push(docFromText(basename(file), text));
  }

  const corpus = assembleCorpus(docs);
  console.log(
    `Paquete: ${docs.length} documentos, ${corpus.chars.toLocaleString()} caracteres, ~${corpus.approxTokens.toLocaleString()} tokens`,
  );
  console.log(`Modelo: ${config.model}`);

  const outcome = await runPapeleo(corpus, docs, {
    ...(options.focus ? { instruction: options.focus } : {}),
    ...(options.twoPhase ? { mode: 'two-phase' as const } : {}),
  });

  if (!outcome.ok) {
    console.error(
      `No pude leer el informe tras ${outcome.attempts} intento(s): ${outcome.error}`,
    );
    console.error(outcome.raw.slice(0, 2000));
    process.exitCode = 2;
    return;
  }

  const { informe, meta } = outcome;
  await mkdir(options.out, { recursive: true });
  await writeFile(
    join(options.out, 'informe.json'),
    JSON.stringify({ informe, meta }, null, 2),
  );
  await writeFile(
    join(options.out, 'informe.md'),
    informeToMarkdown(informe, meta),
  );

  console.log('');
  console.log(`Listo en ${(meta.elapsedMs / 1000).toFixed(1)}s.`);
  if (meta.truncated) {
    console.warn(
      'Aviso: la respuesta del modelo se cortó; el informe muestra solo las partes completas.',
    );
  }
  console.log('');
  console.log(informe.resumen);
  console.log('');
  const acciones = informe.documentos.flatMap((doc) => doc.acciones);
  const urgentes = acciones.filter((accion) => accion.prioridad === 'urgente');
  if (urgentes.length > 0) {
    console.log('URGENTE:');
    for (const accion of urgentes) console.log(`  · ${accion.que}`);
    console.log('');
  }
  console.log(
    `Acciones: ${acciones.length} (${urgentes.length} urgentes) · Riesgos: ${informe.riesgos.length}`,
  );
  console.log(
    `Citas: ${meta.citationCheck.verified}/${meta.citationCheck.total} verificadas contra el fuente.`,
  );
  console.log(`Guardé ${options.out}/informe.md y ${options.out}/informe.json`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
