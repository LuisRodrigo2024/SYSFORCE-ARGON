import { useRef, useState } from 'react';
import { Clipboard, Printer } from 'lucide-react';
import { usePlanning } from '../app/planning-context';
import { ActionLink, Badge, Button } from '../components/ui/primitives';
import {
  DataProvenance,
  Field,
  Notice,
  PageHeading,
  Panel,
  ReadingTransition,
  Value,
} from '../components/ui/Operational';
import { StageTable } from '../components/weather/StageTable';
import { formatDuration, formatLimaDate } from '../lib/format';
import { preferenceLabels, operationalLabels } from '../config/weather';

export function DepartureSheet() {
  const { evaluation, selectedId, setSelectedId, draft } = usePlanning();
  const [copyStatus, setCopyStatus] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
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
    'ARGON — FICHA DE DEMOSTRACIÓN. DATOS SIMULADOS.',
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
    'Fuente: escenario sintético ARGON. Emisión y modelo real: no disponibles. Avisos oficiales: no consultados.',
    'No certifica seguridad, disponibilidad ni acceso. Cobertura y coordenadas geográficas no verificadas.',
  ].join('\n');
  async function copy() {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        textRef.current?.focus();
        textRef.current?.select();
        if (!document.execCommand('copy')) throw new Error('copy unavailable');
      }
      setCopyStatus('Resumen copiado.');
    } catch {
      textRef.current?.focus();
      textRef.current?.select();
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
          <Button onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            Imprimir ficha
          </Button>
        </div>
        {copyStatus && (
          <p role="status" className="muted sheet-copy-status">
            {copyStatus}
          </p>
        )}
      </div>
      {outdated && (
        <Notice warning>
          La configuración cambió. Esta ficha conserva los resultados anteriores; reevalúa antes de
          utilizarla.
        </Notice>
      )}
      <ReadingTransition key={selected.id} className="sheet-reading">
        <Panel
          className="sheet-overview"
          title={selected.itineraryName}
          subtitle={`Salida ${formatLimaDate(selected.departureAt)} · Fin ${formatLimaDate(selected.finishAt)} · Hora de Perú`}
          actions={<Badge tone="demo">Datos simulados</Badge>}
        >
          <p>
            {formatDuration(selected.durationMinutes)} estimadas ·{' '}
            {selected.summary.evaluatedStages}/{selected.summary.totalStages} etapas con datos ·{' '}
            {selected.summary.missingStages} sin información
          </p>
          <dl className="weather-metrics">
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
          <p>
            {preferenceLabels[selected.summary.preference]} ·{' '}
            {operationalLabels[selected.operational.state]}
          </p>
          <DataProvenance metadata={response.metadata} />
        </Panel>
        <Panel title="Condiciones por etapa">
          <StageTable stages={selected.stages} />
        </Panel>
      </ReadingTransition>
      <div className="sheet-support">
        <Panel title="Indicaciones del operador">
          <p className="operator-notes">
            {response.request.operatorNotes || 'Sin indicaciones declaradas.'}
          </p>
        </Panel>
        <Panel title="Resumen para copiar" className="sheet-copy-panel">
          <textarea ref={textRef} aria-label="Resumen de la ficha" readOnly value={text} rows={8} />
        </Panel>
      </div>
      <Notice>
        Avisos oficiales no consultados. La ficha no confirma acceso ni seguridad. Datos simulados y
        cobertura geográfica no verificada; no corresponde utilizarla como pronóstico de una salida
        real.
      </Notice>
      <div className="sheet-screen-controls">
        <ActionLink to="/comparar" secondary>
          Volver a la evaluación
        </ActionLink>
      </div>
    </div>
  );
}
