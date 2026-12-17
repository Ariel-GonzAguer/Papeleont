import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { docFromText } from './corpus.ts';
import { parseInforme, parseTriage, verifyCitations } from './prompt.ts';

const VALID = JSON.stringify({
  resumen: 'Paquete de cuatro documentos con dos plazos cortos.',
  documentos: [
    {
      nombre: 'carta.md',
      que_es: 'Carta del seguro sobre un siniestro.',
      acciones: [
        {
          que: 'Reclamar si no está de acuerdo',
          cuando: '10 días corridos',
          monto: '$ 2.250.000',
          prioridad: 'urgente',
          cita: { doc: 'carta.md', line: 3, quote: 'puede reclamar dentro de los 10 días' },
        },
      ],
    },
  ],
  fechas_y_montos: ['10 días: reclamo'],
  riesgos: [
    {
      titulo: 'La franquicia no coincide',
      detalle: 'La carta dice 150.000 y la póliza 250.000.',
      cita: { doc: 'carta.md', line: 5, quote: 'Franquicia a cargo del asegurado: $ 150.000' },
    },
  ],
  falta_informacion: ['El anexo C'],
  borrador: { para: 'Seguros del Sur', asunto: 'Reclamo', cuerpo: 'Hola [completar]' },
});

const docs = [
  docFromText(
    'carta.md',
    [
      'Estimada asegurada:',
      'La liquidación del daño es la siguiente.',
      'Si no está de acuerdo, puede reclamar dentro de los 10 días.',
      'Datos de contacto: reclamos@example.',
      'Franquicia a cargo del asegurado: $ 150.000',
      'El anexo C no viene en este sobre.',
    ].join('\n'),
  ),
];

describe('parseInforme', () => {
  it('parses a full report', () => {
    const { informe, error } = parseInforme(VALID);
    assert.equal(error, undefined);
    assert.equal(informe?.documentos.length, 1);
    assert.equal(informe?.documentos[0]?.acciones[0]?.prioridad, 'urgente');
    assert.equal(informe?.riesgos.length, 1);
    assert.equal(informe?.borrador?.asunto, 'Reclamo');
  });

  it('recovers a truncated report', () => {
    const cut = VALID.slice(0, VALID.indexOf('"line":5') + 4);
    const { informe, truncated } = parseInforme(cut);
    assert.equal(truncated, true);
    assert.equal(informe?.documentos.length, 1);
    assert.equal(informe?.documentos[0]?.acciones.length, 1);
  });

  it('normalizes an unknown priority to tranquilo', () => {
    const raw = JSON.stringify({
      resumen: '',
      documentos: [
        {
          nombre: 'a.md',
          que_es: '',
          acciones: [{ que: 'pagar', prioridad: 'ya mismo', cita: null }],
        },
      ],
      riesgos: [],
      fechas_y_montos: [],
      falta_informacion: [],
      borrador: null,
    });
    const { informe } = parseInforme(raw);
    assert.equal(informe?.documentos[0]?.acciones[0]?.prioridad, 'tranquilo');
  });

  it('rejects prose without JSON', () => {
    const { informe, error } = parseInforme('No pude leer los documentos.');
    assert.equal(informe, null);
    assert.ok(error);
  });
});

describe('verifyCitations', () => {
  it('verifies citations near the cited line', () => {
    const { informe } = parseInforme(VALID);
    assert.ok(informe);
    const checked = verifyCitations(informe, docs);
    assert.deepEqual(checked.stats, { total: 2, verified: 2, unverified: 0 });
  });

  it('marks a citation to a missing document', () => {
    const raw = JSON.stringify({
      resumen: '',
      documentos: [],
      riesgos: [
        {
          titulo: 'r',
          detalle: '',
          cita: { doc: 'no-existe.md', line: 1, quote: 'x' },
        },
      ],
      fechas_y_montos: [],
      falta_informacion: [],
      borrador: null,
    });
    const { informe } = parseInforme(raw);
    assert.ok(informe);
    const checked = verifyCitations(informe, docs);
    assert.equal(checked.stats.verified, 0);
    assert.equal(checked.informe.riesgos[0]?.cita?.verified, false);
  });
});

describe('parseTriage', () => {
  it('parsea candidatos y descarta los vacíos', () => {
    const raw = JSON.stringify({
      candidatos: [
        { id: 1, tipo: 'monto', resumen: 'no coincide', docs: ['carta.md'], lineas: [3, 9] },
        { id: 2, resumen: '' },
      ],
    });
    const { candidates, error } = parseTriage(raw);
    assert.equal(error, undefined);
    assert.equal(candidates?.length, 1);
    assert.equal(candidates?.[0]?.resumen, 'no coincide');
  });

  it('recupera una lista truncada', () => {
    const raw = '{"candidatos":[{"id":1,"resumen":"a","docs":["x.md"],"lineas":[1]},{"id":2,"resumen":"b';
    const { candidates } = parseTriage(raw);
    assert.equal(candidates?.length, 1);
  });

  it('rechaza prosa', () => {
    const { candidates, error } = parseTriage('no hay candidatos');
    assert.equal(candidates, null);
    assert.ok(error);
  });
});
