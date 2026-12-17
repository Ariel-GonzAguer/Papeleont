import { PapeleoApp } from '../components/papeleo-app';
import { subqConfig } from '../lib/subq';

export default async function HomePage() {
  const config = subqConfig();

  return (
    <div>
      <title>Papeleo · tus papeles, explicados</title>
      <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        Entendé todos tus papeles juntos, en palabras simples.
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-soft">
        Contratos, cartas del seguro, facturas, avisos del Estado. Pegalos todos:
        qué son, qué tenés que hacer, cuándo, cuánto, qué dice la letra chica y un
        borrador de respuesta si hace falta.
      </p>

      <PapeleoApp hasKey={config.hasKey} model={config.model} />
    </div>
  );
}

export const getConfig = async () => {
  return {
    render: 'dynamic',
  } as const;
};
