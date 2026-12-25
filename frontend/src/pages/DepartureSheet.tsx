import { useRef, useState } from 'react';
import { Clipboard, Printer } from 'lucide-react';
import { usePlanning } from '../app/planning-context';
import { ActionLink, Badge, Button } from '../components/ui/primitives';
import { ArgonMark } from '../components/ui/ArgonMark';
import {
  DataProvenance,
  Field,
  Notice,
  PageHeading,
  ReadingTransition,
  Value,
} from '../components/ui/Operational';
import { StageTable } from '../components/weather/StageTable';
import { TripCompanion } from '../features/trip/TripCompanion';
import { formatDuration, formatLimaDate } from '../lib/format';
import { preferenceLabels, operationalLabels } from '../config/weather';
import '../styles/departure-document.css';

const sheetDate = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function DepartureSheet() {
  const { evaluation, selectedId, setSelectedId, draft } = usePlanning();
  const [copyStatus, setCopyStatus] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const copyPanel = useRef<HTMLDetailsElement>(null);
  if (!evaluation)
    return (
      <div className="page operational-page">
        <PageHeading
          id="S05"
          title="Ficha para guías y visitantes"
          description="Prepara información de una alternativa previamente evaluada."
        />
        <div className="empty-workspace">
          <h2>Primero necesitas una evaluación.</h2>
          <p>La ficha reutiliza los resultados del comparador; no genera un nuevo pronóstico.</p>
          <ActionLink to="/planificar">Planificar una salida</ActionLink>
        </div>
      </div>
    );
  const { response } = evaluation;
  const selected =
    response.alternatives.find((a) => a.id === selectedId) ?? response.alternatives[0];
  const outdated = evaluation.draftSnapshot !== JSON.stringify(draft);
  const format = (value: number | null, unit: string) =>
    value === null ? 'sin datos' : `${value.toFixed(1)} ${unit}`;
  const text = [
    response.isDemo
      ? 'ARGON — FICHA DE DEMOSTRACIÓN. DATOS SIMULADOS.'
      : 'ARGON — FICHA OPERATIVA DE SALIDA.',
    ...(outdated
      ? ['EVALUACIÓN ANTERIOR: la configuración cambió. Reevalúa antes de utilizar esta ficha.']
      : []),
    selected.itineraryName,
    `Salida: ${formatLimaDate(selected.departureAt)}. Fin: ${formatLimaDate(selected.finishAt)}. Hora de Perú.`,
    `Duración estimada: ${formatDuration(selected.durationMinutes)}.`,
    `Temperatura mínima: ${format(selected.summary.minTemperatureC, '°C')}; viento máximo muestreado: ${format(selected.summary.maxWindKmh, 'km/h')}; humedad media: ${format(selected.summary.meanHumidityPct, '%')}.`,
    ...selected.stages.map(
      (stage) =>
        `${stage.name} — paso ${formatLimaDate(stage.estimatedAt)}, muestra ${formatLimaDate(stage.metadata.validAt)}: ${stage.condition ? format(stage.condition.temperatureC, '°C') + ', ' + format(stage.condition.windKmh, 'km/h') : 'sin información'}.`,
    ),
    `Preferencias: ${preferenceLabels[selected.summary.preference]}. Restricciones: ${operationalLabels[selected.operational.state]}.`,
    `Indicaciones del operador: ${response.request.operatorNotes || 'Sin indicaciones declaradas.'}`,
    `Fuente: ${response.metadata.source}. Modelo: ${response.metadata.modelVersion ?? 'sin versión'}. Avisos oficiales: no consultados.`,
    'No certifica seguridad, disponibilidad ni acceso.',
  ].join('\n');
  function selectSummary() {
    if (copyPanel.current) copyPanel.current.open = true;
    textRef.current?.focus();
    textRef.current?.select();
  }
  async function copy() {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        selectSummary();
        if (!document.execCommand('copy')) throw new Error('copy unavailable');
      }
      setCopyStatus('Resumen copiado.');
    } catch {
      selectSummary();
      setCopyStatus('Selecciona el resumen y usa Ctrl+C o la acción Copiar del dispositivo.');
    }
  }
  return (
    <div className="page operational-page departure-sheet">
      <PageHeading
        id="S05"
        title="Ficha para guías y visitantes"
        description="Información de la alternativa seleccionada, reutilizada desde la evaluación."
      />
      <div className="sheet-screen-controls sheet-toolbar">
        <Field label="Alternativa de la ficha" htmlFor="sheet-alternative">
          <select
            id="sheet-alternative"
            value={selected.id}
            onChange={(event) => {
              setSelectedId(event.target.value);
              setCopyStatus('');
            }}
          >
            {response.alternatives.map((a, index) => (
              <option key={a.id} value={a.id}>
                Alternativa {index + 1} · {a.itineraryName} · {formatLimaDate(a.departureAt)}
              </option>
            ))}
          </select>
        </Field>
        <div className="sheet-actions">
          <Button onClick={() => void copy()}>
            <Clipboard size={16} aria-hidden="true" />
            Copiar resumen
          </Button>
          <button type="button" className="button button-primary" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            Imprimir ficha
          </button>
        </div>
        {copyStatus && (
          <p role="status" className="muted sheet-copy-status">
            {copyStatus}
          </p>
        )}
      </div>
      <ReadingTransition key={selected.id} className="sheet-reading">
        <article className="departure-document" aria-labelledby="departure-document-title">
          <header className="departure-document-header">
            <div className="departure-brand-row">
              <div className="departure-brand">
                <ArgonMark />
                <span>ARGON</span>
              </div>
              <Badge tone={response.isDemo ? 'demo' : 'info'}>
                {response.isDemo ? 'Datos simulados' : 'Pronóstico ARGON'}
              </Badge>
            </div>
            <p className="departure-kicker">Ficha de salida</p>
            <h2 id="departure-document-title">{selected.itineraryName}</h2>
            <dl className="departure-facts">
              <div>
                <dt>Salida · hora de Perú</dt>
                <dd>
                  <time dateTime={selected.departureAt}>
                    {sheetDate.format(new Date(selected.departureAt))}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Fin estimado · hora de Perú</dt>
                <dd>
                  <time dateTime={selected.finishAt}>
                    {sheetDate.format(new Date(selected.finishAt))}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Duración estimada</dt>
                <dd>{formatDuration(selected.durationMinutes)}</dd>
              </div>
            </dl>
          </header>
          {outdated && (
            <Notice warning>
              La configuración cambió. Esta ficha conserva los resultados anteriores; reevalúa antes
              de utilizarla.
            </Notice>
          )}
          <div className="departure-document-body">
            <section aria-labelledby="departure-weather-title">
              <h3 id="departure-weather-title">Resumen meteorológico</h3>
              <dl className="departure-weather">
                <div>
                  <dt>Temperatura mínima</dt>
                  <dd>
                    <Value value={selected.summary.minTemperatureC} unit="°C" />
                  </dd>
                </div>
                <div>
                  <dt>Viento máximo muestreado</dt>
                  <dd>
                    <Value value={selected.summary.maxWindKmh} unit="km/h" />
                  </dd>
                </div>
                <div>
                  <dt>Humedad media</dt>
                  <dd>
                    <Value value={selected.summary.meanHumidityPct} unit="%" />
                  </dd>
                </div>
              </dl>
              <dl className="departure-criteria">
                <div>
                  <dt>Preferencias</dt>
                  <dd>{preferenceLabels[selected.summary.preference]}</dd>
                </div>
                <div>
                  <dt>Restricciones de la salida</dt>
                  <dd>{operationalLabels[selected.operational.state]}</dd>
                </div>
              </dl>
              {selected.operational.state === 'incompatible' && (
                <ul className="departure-reasons">
                  {selected.operational.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </section>
            <section className="departure-stages" aria-labelledby="departure-stages-title">
              <div className="departure-section-heading">
                <h3 id="departure-stages-title">Condiciones por etapa</h3>
                <p>
                  {selected.summary.evaluatedStages} de {selected.summary.totalStages} etapas con
                  datos
                </p>
              </div>
              <StageTable stages={selected.stages} />
            </section>
            <section className="departure-note" aria-labelledby="departure-note-title">
              <h3 id="departure-note-title">Indicaciones del operador</h3>
              <p className="operator-notes">
                {response.request.operatorNotes || 'Sin indicaciones declaradas.'}
              </p>
            </section>
            <footer className="departure-provenance">
              <DataProvenance metadata={response.metadata} />
              <p>
                Avisos oficiales pendientes de consulta. Cobertura geográfica, acceso y seguridad
                por verificar.
              </p>
            </footer>
          </div>
        </article>
      </ReadingTransition>
      {!outdated && (
        <TripCompanion
          key={JSON.stringify([response.id, selected.id])}
          trip={selected}
          isDemo={response.isDemo}
        />
      )}
      <div className="sheet-screen-controls departure-screen-footer">
        <details className="sheet-copy-panel" ref={copyPanel}>
          <summary>Ver resumen para copiar</summary>
          <textarea ref={textRef} aria-label="Resumen de la ficha" readOnly value={text} rows={8} />
        </details>
        <ActionLink to="/comparar" secondary>
          Volver a la evaluación
        </ActionLink>
      </div>
    </div>
  );
}
