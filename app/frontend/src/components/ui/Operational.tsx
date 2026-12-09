import { motion, useReducedMotion } from 'motion/react';
import { cloneElement, isValidElement, type ReactNode } from 'react';
import { AlertCircle, Info } from 'lucide-react';
import { Badge } from './primitives';
import type { ForecastMetadata } from '../../types/domain';
import { formatLimaDate } from '../../lib/format';

export function ReadingTransition({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reducedMotion ? false : { opacity: 0.55, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export function PageHeading({
  id,
  title,
  description,
  actions,
}: {
  id: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="op-heading">
      <div>
        <p className="eyebrow">
          <span className="screen-index">{id}</span> Tu espacio de planificación
        </p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="op-actions">{actions}</div>}
    </header>
  );
}
export function Panel({
  title,
  subtitle,
  children,
  className = '',
  actions,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={`op-panel ${className}`}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
export function Notice({ children, warning = false }: { children: ReactNode; warning?: boolean }) {
  const Icon = warning ? AlertCircle : Info;
  return (
    <div className={`op-notice ${warning ? 'notice-warning' : ''}`}>
      <Icon size={17} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
export function Field({
  label,
  children,
  error,
  hint,
  htmlFor,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  hint?: string;
  htmlFor: string;
}) {
  const description = [hint && `${htmlFor}-hint`, error && `${htmlFor}-error`]
    .filter(Boolean)
    .join(' ');
  const control =
    isValidElement<{ 'aria-describedby'?: string; 'aria-invalid'?: boolean }>(children) &&
    typeof children.type === 'string' &&
    ['input', 'select', 'textarea'].includes(children.type)
      ? cloneElement(children, {
          'aria-describedby':
            [children.props['aria-describedby'], description].filter(Boolean).join(' ') ||
            undefined,
          'aria-invalid': error ? true : children.props['aria-invalid'],
        })
      : children;
  return (
    <div className={`field ${error ? 'field-invalid' : ''}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {control}
      {hint && <small id={`${htmlFor}-hint`}>{hint}</small>}
      {error && (
        <span id={`${htmlFor}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
export function DataProvenance({ metadata }: { metadata: ForecastMetadata }) {
  return (
    <div className="data-provenance">
      <Badge tone={metadata.isDemo ? 'demo' : 'info'}>
        {metadata.isDemo ? 'Datos simulados' : 'Datos de fuente real'}
      </Badge>
      <span>{metadata.source}</span>
      <span>
        Emisión real: {metadata.issuedAt ? formatLimaDate(metadata.issuedAt) : 'no disponible'}
      </span>
      <span>Modelo real: {metadata.modelVersion ?? 'sin conectar'}</span>
    </div>
  );
}
export function Value({
  value,
  unit = '',
  digits = 1,
}: {
  value: number | null;
  unit?: string;
  digits?: number;
}) {
  return (
    <>
      {value === null ? (
        'Sin datos'
      ) : (
        <>
          {value.toLocaleString('es-PE', {
            maximumFractionDigits: digits,
            minimumFractionDigits: digits,
          })}
          {unit && <span className="value-unit"> {unit}</span>}
        </>
      )}
    </>
  );
}
