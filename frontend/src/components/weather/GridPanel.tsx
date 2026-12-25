import { useEffect, useRef, useState } from 'react';
import type { WeatherGrid } from '../../types/domain';
import { gridColor } from '../../lib/grid-colors';
import { Field, Value } from '../ui/Operational';

export function GridPanel({
  grid,
  scale,
  unit,
  isDemo = true,
}: {
  grid: WeatherGrid;
  scale: { min: number; max: number };
  unit: string;
  isDemo?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [cell, setCell] = useState({ row: 0, column: 0 });
  const title =
    grid.kind === 'gfs'
      ? `GFS original${isDemo ? ' · Simulado' : ''}`
      : `ARGON${isDemo ? ' · Simulado' : ' · 3 km'}`;
  const prefix = grid.kind;
  const missing = grid.values.reduce(
    (total, row) => total + row.filter((value) => value === null).length,
    0,
  );
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const width = canvas.width / grid.columns,
      height = canvas.height / grid.rows;
    context.clearRect(0, 0, canvas.width, canvas.height);
    grid.values.forEach((row, rowIndex) =>
      row.forEach((value, column) => {
        const displayedRow = grid.rowZero === 'north' ? rowIndex : grid.rows - 1 - rowIndex;
        context.fillStyle = gridColor(value, scale.min, scale.max);
        context.fillRect(column * width, displayedRow * height, width + 0.3, height + 0.3);
      }),
    );
    context.strokeStyle = grid.kind === 'gfs' ? '#ffffff35' : '#ffffff0d';
    context.lineWidth = 0.7;
    for (let c = 0; c <= grid.columns; c++) {
      context.beginPath();
      context.moveTo(c * width, 0);
      context.lineTo(c * width, canvas.height);
      context.stroke();
    }
    for (let r = 0; r <= grid.rows; r++) {
      context.beginPath();
      context.moveTo(0, r * height);
      context.lineTo(canvas.width, r * height);
      context.stroke();
    }
    context.strokeStyle = '#102c3c';
    context.lineWidth = 2;
    context.strokeRect(
      cell.column * width + 1,
      (grid.rowZero === 'north' ? cell.row : grid.rows - 1 - cell.row) * height + 1,
      Math.max(1, width - 2),
      Math.max(1, height - 2),
    );
  }, [grid, scale.min, scale.max, cell]);
  function clamp(value: number, max: number) {
    return Math.min(max - 1, Math.max(0, Number.isFinite(value) ? Math.floor(value) : 0));
  }
  return (
    <section className="grid-panel" aria-label={title}>
      <div className="grid-panel-heading">
        <div>
          <h2>{title}</h2>
          <p>
            {grid.rows} × {grid.columns} celdas · ≈ {grid.resolutionKm} km
          </p>
        </div>
        <span>N ↑</span>
      </div>
      <canvas
        ref={ref}
        width={650}
        height={385}
        tabIndex={0}
        role="img"
        aria-label={`${title}, matriz interactiva. Usa flechas o selectores de fila y columna para consultar una celda.`}
        aria-describedby={`grid-scale ${prefix}-availability`}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const displayedRow = clamp(
            ((event.clientY - rect.top) / rect.height) * grid.rows,
            grid.rows,
          );
          setCell({
            row: grid.rowZero === 'north' ? displayedRow : grid.rows - 1 - displayedRow,
            column: clamp(((event.clientX - rect.left) / rect.width) * grid.columns, grid.columns),
          });
        }}
        onKeyDown={(event) => {
          if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
          event.preventDefault();
          const direction = grid.rowZero === 'north' ? 1 : -1;
          setCell((previous) => ({
            row: clamp(
              previous.row +
                (event.key === 'ArrowDown' ? direction : event.key === 'ArrowUp' ? -direction : 0),
              grid.rows,
            ),
            column: clamp(
              previous.column +
                (event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0),
              grid.columns,
            ),
          }));
        }}
      />
      <div className="grid-cell-controls">
        <Field label={`Fila · ${prefix.toUpperCase()}`} htmlFor={`${prefix}-row`}>
          <input
            id={`${prefix}-row`}
            type="number"
            min="0"
            max={grid.rows - 1}
            value={cell.row}
            onChange={(event) =>
              setCell((previous) => ({
                ...previous,
                row: clamp(Number(event.target.value), grid.rows),
              }))
            }
          />
        </Field>
        <Field label={`Columna · ${prefix.toUpperCase()}`} htmlFor={`${prefix}-column`}>
          <input
            id={`${prefix}-column`}
            type="number"
            min="0"
            max={grid.columns - 1}
            value={cell.column}
            onChange={(event) =>
              setCell((previous) => ({
                ...previous,
                column: clamp(Number(event.target.value), grid.columns),
              }))
            }
          />
        </Field>
        <output
          aria-label={`Valor de celda · ${prefix.toUpperCase()}`}
          aria-live="polite"
          data-testid={`${prefix}-cell-value`}
        >
          <Value value={grid.values[cell.row]?.[cell.column] ?? null} unit={unit} />
        </output>
      </div>
      <p id={`${prefix}-availability`} className="grid-availability">
        {missing === 0
          ? `${grid.rows * grid.columns} celdas ${isDemo ? 'con datos simulados' : 'válidas disponibles'}`
          : `${missing} de ${grid.rows * grid.columns} celdas sin datos · No se interpolan`}
      </p>
      <p className="muted">
        Datos: fila 0 al {grid.rowZero === 'north' ? 'norte' : 'sur'} · Columna 0 al oeste.
        Visualización: norte arriba.{' '}
        {grid.coordinates ? `CRS ${grid.coordinates.crs}.` : 'Referencia espacial sintética.'}
      </p>
    </section>
  );
}
