'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatBytes, pad } from '../lib/format';
import type { Informe, InformeMeta } from '../lib/render';
import { informeToMarkdown } from '../lib/render';
import type { SampleFile } from '../lib/report-types';

type InformeResponse = { informe: Informe; meta: InformeMeta };

const PRIORIDAD: Record<
  string,
  { label: string; className: string; order: number }
> = {
  urgente: {
    label: 'URGENTE',
    className: 'bg-stamp text-white',
    order: 0,
  },
  pronto: {
    label: 'PRONTO',
    className: 'bg-caution-soft text-caution-ink',
    order: 1,
  },
  tranquilo: {
    label: 'CUANDO PUEDAS',
    className: 'bg-ok-soft text-ok-ink',
    order: 2,
  },
};

function CitationLine({
  cita,
}: {
  cita: { doc: string; line: number; quote: string; verified?: boolean } | null;
}) {
  if (!cita) return null;
  return (
    <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-xs text-muted">
      <span
        className={cita.verified ? 'text-ok-ink' : 'text-caution-ink'}
        title={
          cita.verified
            ? 'La cita fue verificada contra el documento'
            : 'No pude verificar esta cita automáticamente'
        }
      >
        {cita.verified ? 'verificado' : 'sin verificar'}
      </span>
      <span className="font-mono text-[11px] text-ink-soft">
        {cita.doc}:{cita.line}
      </span>
      {cita.quote && <span className="italic">“{cita.quote}”</span>}
    </p>
  );
}

export function PapeleoApp({
  hasKey,
  model,
}: {
  hasKey: boolean;
  model: string;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InformeResponse | null>(null);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  useEffect(() => {
    if (!result) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultRef.current?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [result]);

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('example')) return;
    fetch('/example')
      .then((response) => response.json())
      .then((data) => setResult(data as InformeResponse))
      .catch(() => undefined);
  }, []);

  const addFiles = useCallback((incoming: File[]) => {
    setFiles((current) => {
      const known = new Set(current.map((file) => `${file.name}:${file.size}`));
      return [
        ...current,
        ...incoming.filter((file) => !known.has(`${file.name}:${file.size}`)),
      ];
    });
    setError(null);
  }, []);

  const loadSample = async () => {
    setSampleLoading(true);
    setError(null);
    try {
      const response = await fetch('/paquete-ejemplo');
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error ?? 'No disponible.');
      setFiles(
        (data.files as SampleFile[]).map(
          (file) =>
            new File([file.content], file.name, { type: 'text/markdown' }),
        ),
      );
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No disponible.');
    } finally {
      setSampleLoading(false);
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (files.length === 0) {
      setError('Agregá al menos un documento.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    const body = new FormData();
    for (const file of files) body.append('files', file);
    body.append('instruction', note);

    try {
      const response = await fetch('/analizar', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error ?? `Falló el pedido (${response.status}).`);
      } else {
        setResult(data as InformeResponse);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de red.');
    } finally {
      setLoading(false);
    }
  };

  const download = (kind: 'md' | 'json') => {
    if (!result) return;
    const content =
      kind === 'md'
        ? informeToMarkdown(result.informe, result.meta)
        : JSON.stringify(result, null, 2);
    const blob = new Blob([content], {
      type: kind === 'md' ? 'text/markdown' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `informe-papeleo.${kind}`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyDraft = async () => {
    if (!result?.informe.borrador) return;
    const { asunto, cuerpo } = result.informe.borrador;
    await navigator.clipboard.writeText(
      [asunto ? `Asunto: ${asunto}` : '', cuerpo].filter(Boolean).join('\n\n'),
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  const acciones = result
    ? result.informe.documentos
        .flatMap((doc) => doc.acciones.map((accion) => ({ ...accion, doc: doc.nombre })))
        .sort(
          (a, b) =>
            (PRIORIDAD[a.prioridad]?.order ?? 3) -
            (PRIORIDAD[b.prioridad]?.order ?? 3),
        )
    : [];

  return (
    <div className="mt-8">
      <form onSubmit={onSubmit} className="space-y-6">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (event.dataTransfer.files.length > 0)
              addFiles(Array.from(event.dataTransfer.files));
          }}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Agregar documentos: arrastrá archivos o presioná Enter para elegirlos"
          className={[
            'cursor-pointer rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
            dragging
              ? 'border-ink bg-tray'
              : 'border-line bg-tray hover:border-ink-soft',
          ].join(' ')}
        >
          <p className="text-xl font-medium text-ink sm:text-2xl">
            Arrastrá tus papeles acá
          </p>
          <p className="mt-2 text-sm text-muted">
            o hacé clic para elegirlos · txt · md · pdf · csv · json · xml · html · log
          </p>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) addFiles(Array.from(event.target.files));
              event.target.value = '';
            }}
          />
        </div>

        {files.length > 0 && (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center gap-3 px-4 py-2.5"
              >
                <span className="font-mono text-xs text-muted">
                  {pad(index + 1, 2)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-ink">
                  {file.name}
                </span>
                <span className="font-mono text-xs text-muted">
                  {formatBytes(file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => setFiles((cur) => cur.filter((_, i) => i !== index))}
                  aria-label={`Quitar ${file.name}`}
                  className="rounded px-2 py-1 text-sm text-muted hover:bg-tray hover:text-ink"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        <label className="block">
          <span className="text-sm font-medium text-ink">
            ¿Querés contarme algo más? (opcional)
          </span>
          <input
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Por ejemplo: me llegó una carta del seguro y no entiendo qué tengo que pagar"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading || !hasKey}
            className="rounded-lg bg-ink px-6 py-3 text-base font-medium text-paper transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? 'Leyendo el paquete…' : 'Explicame el paquete'}
          </button>
          <button
            type="button"
            onClick={loadSample}
            disabled={loading || sampleLoading}
            className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-ink-soft hover:border-ink-soft hover:text-ink disabled:opacity-40"
          >
            {sampleLoading ? 'Cargando…' : 'Probar con un ejemplo'}
          </button>
          <button
            type="button"
            onClick={() => {
              fetch('/example')
                .then((response) => response.json())
                .then((data) => setResult(data))
                .catch(() => undefined);
            }}
            disabled={loading}
            className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-ink-soft hover:border-ink-soft hover:text-ink disabled:opacity-40"
          >
            Ver ejemplo
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setResult(null);
                setError(null);
              }}
              disabled={loading}
              className="px-2 py-3 text-sm text-muted hover:text-ink disabled:opacity-40"
            >
              Vaciar
            </button>
          )}
          <span className="ml-auto text-xs text-muted">
            {hasKey ? (
              <>
                Modelo: <span className="font-mono">{model}</span> ·{' '}
                {formatBytes(totalBytes)}
              </>
            ) : (
              <span className="text-stamp">Falta la clave de SubQ en el servidor</span>
            )}
          </span>
        </div>

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-ink-soft"
          >
            Leyendo todos los papeles juntos, en un solo pedido… {elapsed}s
          </div>
        )}
      </form>

      {error && (
        <div className="mt-6 rounded-lg border border-stamp/40 bg-stamp-soft px-4 py-3">
          <p className="text-sm font-medium text-stamp">No pude completarlo</p>
          <p className="mt-1 break-words text-sm text-ink-soft">{error}</p>
        </div>
      )}

      {result && (
        <div ref={resultRef} className="mt-10 scroll-mt-4 space-y-8">
          <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted">
              En pocas palabras
            </h2>
            <p className="mt-2 text-lg leading-relaxed text-ink">
              {result.informe.resumen || 'Sin resumen.'}
            </p>
            <p className="mt-3 text-xs text-muted">
              {result.meta.docs.length} documentos ·{' '}
              {result.meta.docs
                .reduce((sum, doc) => sum + doc.lines, 0)
                .toLocaleString()}{' '}
              líneas · citas verificadas: {result.meta.citationCheck.verified}/
              {result.meta.citationCheck.total} · {(result.meta.elapsedMs / 1000).toFixed(0)}s
              {result.meta.truncated && (
                <span className="text-caution-ink">
                  {' '}· informe incompleto: la respuesta se cortó y se
                  muestran solo las partes completas
                </span>
              )}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-ink">
              Qué tenés que hacer
            </h2>
            {acciones.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No hay acciones concretas.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {acciones.map((accion, index) => {
                  const prioridad = PRIORIDAD[accion.prioridad] ?? PRIORIDAD.tranquilo!;
                  return (
                    <li
                      key={index}
                      className="rounded-lg border border-line bg-white p-4"
                    >
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold tracking-wide ${prioridad.className}`}
                        >
                          {prioridad.label}
                        </span>
                        <span className="font-mono text-xs text-muted">
                          {accion.doc}
                        </span>
                      </div>
                      <p className="mt-2 text-base leading-relaxed text-ink">
                        {accion.que}
                      </p>
                      {(accion.cuando || accion.monto) && (
                        <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-ink-soft">
                          {accion.cuando && <span>Cuándo: {accion.cuando}</span>}
                          {accion.monto && <span>Monto: {accion.monto}</span>}
                        </p>
                      )}
                      <CitationLine cita={accion.cita} />
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {result.informe.fechas_y_montos.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-ink">Fechas y montos</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-ink-soft">
                {result.informe.fechas_y_montos.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {result.informe.riesgos.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-ink">Ojo con esto</h2>
              <ul className="mt-3 space-y-3">
                {result.informe.riesgos.map((riesgo, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-caution/40 bg-caution-soft p-4"
                  >
                    <p className="text-base font-medium text-ink">
                      {riesgo.titulo}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                      {riesgo.detalle}
                    </p>
                    <CitationLine cita={riesgo.cita} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.informe.falta_informacion.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-ink">Falta información</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-ink-soft">
                {result.informe.falta_informacion.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {result.informe.borrador && (
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-semibold text-ink">
                  Borrador de respuesta
                </h2>
                <button
                  type="button"
                  onClick={copyDraft}
                  className="rounded border border-line bg-white px-3 py-1 text-xs text-ink-soft hover:border-ink-soft hover:text-ink"
                >
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <div className="mt-2 rounded-lg border border-line bg-white p-4">
                {result.informe.borrador.para && (
                  <p className="text-sm text-muted">
                    Para: {result.informe.borrador.para}
                  </p>
                )}
                {result.informe.borrador.asunto && (
                  <p className="text-sm text-muted">
                    Asunto: {result.informe.borrador.asunto}
                  </p>
                )}
                <pre className="mt-2 whitespace-pre-wrap font-sans text-base leading-relaxed text-ink">
                  {result.informe.borrador.cuerpo}
                </pre>
              </div>
            </section>
          )}

          <section>
            <h2 className="text-xl font-semibold text-ink">
              Cada papel, uno por uno
            </h2>
            <div className="mt-2 divide-y divide-line rounded-lg border border-line bg-white">
              {result.informe.documentos.map((doc, index) => (
                <details key={index} className="group px-4 py-3">
                  <summary className="flex cursor-pointer items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-ink">
                      {doc.nombre}
                    </span>
                    <span className="text-xs text-muted">
                      {doc.acciones.length} acciones
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {doc.que_es || 'Sin descripción.'}
                  </p>
                </details>
              ))}
            </div>
          </section>

          <div className="flex gap-3 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => download('md')}
              className="rounded-lg border border-line bg-white px-4 py-2 text-sm text-ink-soft hover:border-ink-soft hover:text-ink"
            >
              Descargar informe (MD)
            </button>
            <button
              type="button"
              onClick={() => download('json')}
              className="rounded-lg border border-line bg-white px-4 py-2 text-sm text-ink-soft hover:border-ink-soft hover:text-ink"
            >
              Descargar JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
