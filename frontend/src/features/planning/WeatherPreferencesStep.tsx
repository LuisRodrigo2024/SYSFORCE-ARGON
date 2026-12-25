import { motion } from 'motion/react';
import { Field, Panel } from '../../components/ui/Operational';
import type { PlanningDraft } from '../../types/domain';

export function WeatherPreferencesStep({
  sectionId,
  draft,
  errors,
  stepStart,
  stepTransition,
  onUpdate,
}: {
  sectionId: string;
  draft: PlanningDraft;
  errors: Record<string, string>;
  stepStart: false | { opacity: number; x: number };
  stepTransition: { duration: number };
  onUpdate: (key: 'minTemperature' | 'maxWind', value: string) => void;
}) {
  return (
    <motion.section
      id={sectionId}
      tabIndex={-1}
      className="planning-form-section"
      initial={stepStart}
      animate={{ opacity: 1, x: 0 }}
      transition={stepTransition}
    >
      <Panel
        title="Preferencias meteorológicas"
        subtitle="El clima cambia por punto y hora. Puedes usar los mismos límites de preferencia para revisar cada etapa de todas tus salidas."
      >
        <div className="field-pair">
          <Field
            label="Temperatura mínima deseada · °C"
            htmlFor="min-temperature"
            error={errors.minTemperature}
            hint="Por ejemplo, 5 °C marca las etapas con una temperatura menor. Puedes dejarlo vacío."
          >
            <input
              id="min-temperature"
              type="number"
              step="0.5"
              placeholder="Sin preferencia"
              value={draft.minTemperature}
              onChange={(event) => onUpdate('minTemperature', event.target.value)}
            />
          </Field>
          <Field
            label="Viento máximo deseado · km/h"
            htmlFor="max-wind"
            error={errors.maxWind}
            hint="Por ejemplo, 30 km/h marca las etapas con un viento mayor. Puedes dejarlo vacío."
          >
            <input
              id="max-wind"
              type="number"
              min="0"
              step="1"
              placeholder="Sin preferencia"
              value={draft.maxWind}
              onChange={(event) => onUpdate('maxWind', event.target.value)}
            />
          </Field>
        </div>
      </Panel>
    </motion.section>
  );
}
