import { motion } from 'motion/react';
import { Field, Panel } from '../../components/ui/Operational';
import { TimeField } from '../../components/ui/TimeField';
import type { PlanningDraft } from '../../types/domain';

export function OperationalRestrictionsStep({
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
  onUpdate: (
    key: 'maxDuration' | 'allowedStart' | 'allowedEnd' | 'operatorNotes',
    value: string,
  ) => void;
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
        title="Restricciones de la operación"
        subtitle="Aquí defines cuánto tiempo tienes y dentro de qué horario debe caber la salida completa."
      >
        <div className="field-pair">
          <Field
            label="Duración máxima disponible · h"
            htmlFor="max-duration"
            error={errors.maxDuration}
            hint="Empieza en 6 h. Ajusta el valor a tu salida o bórralo si no tienes un límite."
          >
            <input
              id="max-duration"
              type="number"
              min="0.25"
              step="0.25"
              placeholder="Sin límite declarado"
              value={draft.maxDuration}
              onChange={(event) => onUpdate('maxDuration', event.target.value)}
            />
          </Field>
          <div className="window-fields">
            <TimeField
              id="allowed-start"
              label="Horario habilitado · desde"
              value={draft.allowedStart}
              invalid={!!errors.allowedHours || undefined}
              describedBy={errors.allowedHours ? 'allowed-hours-error' : undefined}
              onChange={(time) => onUpdate('allowedStart', time)}
            />
            <TimeField
              id="allowed-end"
              label="Hasta"
              value={draft.allowedEnd}
              invalid={!!errors.allowedHours || undefined}
              describedBy={errors.allowedHours ? 'allowed-hours-error' : undefined}
              onChange={(time) => onUpdate('allowedEnd', time)}
            />
          </div>
        </div>
        <p className="muted">
          Ejemplo en hora de Perú: de 10:00 a 16:00. La salida y el fin del recorrido deben quedar
          dentro de ese horario.
        </p>
        {errors.allowedHours && (
          <p id="allowed-hours-error" role="alert" className="field-error">
            {errors.allowedHours}
          </p>
        )}
        <Field
          label="Indicaciones del operador · opcional"
          htmlFor="operator-notes"
          hint="Se incluirán en la ficha de salida. No se envían mensajes automáticamente."
        >
          <textarea
            id="operator-notes"
            rows={2}
            value={draft.operatorNotes}
            onChange={(event) => onUpdate('operatorNotes', event.target.value)}
            placeholder="Añade indicaciones para guías y visitantes"
          />
        </Field>
      </Panel>
    </motion.section>
  );
}
