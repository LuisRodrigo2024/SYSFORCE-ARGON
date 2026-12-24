import { useRef, useState } from 'react';
import { Clock3, X } from 'lucide-react';
import { Field } from './Operational';
import '../../styles/time-field.css';

const hours = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
const quarterHours = ['00', '15', '30', '45'];

function normalizeTime(value: string) {
  const digits = value.trim();
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(digits) ?? /^(\d{1,2})(\d{2})$/.exec(digits);
  const hour = match?.[1] ?? (/^\d{1,2}$/.test(digits) ? digits : null);
  const minute = match?.[2] ?? '00';
  if (hour === null || Number(hour) > 23 || Number(minute) > 59) return null;
  return hour.padStart(2, '0') + ':' + minute.padStart(2, '0');
}

export function TimeField({
  id,
  label,
  value,
  onChange,
  disabled,
  invalid,
  describedBy,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [[hour, minute], setSelection] = useState(['09', '00']);
  const minuteOptions = quarterHours.includes(minute)
    ? quarterHours
    : [...quarterHours, minute].sort();

  const openClock = () => {
    const [initialHour, initialMinute] = (normalizeTime(value) ?? '09:00').split(':');
    setSelection([initialHour, initialMinute]);
    dialog.current?.showModal();
  };

  return (
    <Field label={label} htmlFor={id}>
      <div className="argon-time-field">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          maxLength={5}
          autoComplete="off"
          placeholder="HH:MM"
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => {
            const normalized = normalizeTime(event.currentTarget.value);
            if (normalized && normalized !== value) onChange(normalized);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
        <button
          type="button"
          className="argon-time-trigger"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-label={'Elegir hora · ' + label}
          onClick={openClock}
        >
          <Clock3 size={18} aria-hidden="true" />
        </button>
        <dialog
          ref={dialog}
          className="argon-time-dialog"
          aria-labelledby={id + '-clock-title'}
          onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current?.close();
          }}
        >
          <div className="argon-time-picker">
            <header>
              <div>
                <h2 id={id + '-clock-title'}>{label}</h2>
                <p>
                  {hour}:{minute}
                </p>
              </div>
              <button
                type="button"
                className="argon-time-close"
                aria-label="Cerrar selector de hora"
                onClick={() => dialog.current?.close()}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <div className="argon-time-choices" role="group" aria-label="Hora">
              <span aria-hidden="true">Hora</span>
              {hours.map((option) => (
                <button
                  type="button"
                  key={option}
                  aria-pressed={option === hour}
                  aria-label={option + ' horas'}
                  onClick={() => setSelection([option, minute])}
                >
                  {option}
                </button>
              ))}
            </div>
            <div
              className="argon-time-choices argon-time-minutes"
              role="group"
              aria-label="Minutos"
            >
              <span aria-hidden="true">Minutos</span>
              {minuteOptions.map((option) => (
                <button
                  type="button"
                  key={option}
                  aria-pressed={option === minute}
                  aria-label={option + ' minutos'}
                  onClick={() => setSelection([hour, option])}
                >
                  {option}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="button button-primary argon-time-confirm"
              onClick={() => {
                onChange(hour + ':' + minute);
                dialog.current?.close();
              }}
            >
              Aplicar hora
            </button>
          </div>
        </dialog>
      </div>
    </Field>
  );
}
