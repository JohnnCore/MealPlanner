'use client';

import { useState } from 'react';

import type { NutrientKey } from '@/constants/statistics';
import { NUTRIENT_BY_KEY, NUTRIENT_COLOR } from '@/constants/statistics';
import { useElementWidth } from '@/hooks/useElementWidth';
import type { DailyStatsDTO } from '@/types/statistics';
import { evenTickIndices, formatDateLabel, formatNutrient, niceCeil } from '@/utils/statistics';

interface TrendChartProps {
  nutrient: NutrientKey;
  daily: DailyStatsDTO[];
  /** Same length as the previous period; aligned to `daily` by day index. */
  previousDaily?: DailyStatsDTO[] | null;
  average: number | null;
}

const HEIGHT = 220;
const MARGIN = { top: 12, right: 8, bottom: 26, left: 44 };
const GRID_LINES = 4;
const X_TICKS = 6;
const WEEKDAY_LABEL_MAX_DAYS = 8;
const MAX_BAR_RADIUS = 4;
const BAR_GAP = 2;

/**
 * Per-day bars for one nutrient, with the period average as a dashed line and — when
 * comparing — the previous period as a line over the same day index. Drawn at the
 * container's real pixel width; the hover readout and a screen-reader table carry the exact values.
 */
export function TrendChart({ nutrient, daily, previousDaily, average }: TrendChartProps) {
  const [containerRef, width] = useElementWidth<HTMLDivElement>();
  const [hovered, setHovered] = useState<number | null>(null);

  const { label, unit } = NUTRIENT_BY_KEY[nutrient];
  const color = NUTRIENT_COLOR[nutrient];

  const values = daily.map(day => day.nutrients[nutrient]);
  const previous = previousDaily?.map(day => day.nutrients[nutrient]) ?? null;
  const yMax = niceCeil(Math.max(...values, ...(previous ?? []), average ?? 0));

  const plotWidth = Math.max(width - MARGIN.left - MARGIN.right, 0);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const slot = daily.length > 0 ? plotWidth / daily.length : 0;
  const barWidth = Math.max(slot - BAR_GAP, 1);
  const x = (i: number) => MARGIN.left + slot * i;
  const y = (value: number) => MARGIN.top + plotHeight - (value / yMax) * plotHeight;

  const showWeekday = daily.length <= WEEKDAY_LABEL_MAX_DAYS;
  const tickIndices = evenTickIndices(daily.length, X_TICKS);

  const hoveredDay = hovered === null ? null : daily[hovered];
  const hoveredPrevious = hovered === null ? null : (previousDaily?.[hovered] ?? null);

  return (
    <div>
      <div ref={containerRef} className="relative w-full">
        {width > 0 ? (
          <svg
            aria-label={`${label} per day, ${daily.length} days`}
            className="block"
            height={HEIGHT}
            role="img"
            width={width}
            onPointerLeave={() => setHovered(null)}
          >
            {/* -- Grid + y axis -- */}
            {Array.from({ length: GRID_LINES + 1 }, (_, i) => {
              const value = (yMax / GRID_LINES) * i;
              return (
                <g key={i}>
                  <line
                    stroke="var(--border)"
                    x1={MARGIN.left}
                    x2={width - MARGIN.right}
                    y1={y(value)}
                    y2={y(value)}
                  />
                  <text
                    dominantBaseline="middle"
                    fill="var(--muted-foreground)"
                    fontSize={11}
                    textAnchor="end"
                    x={MARGIN.left - 6}
                    y={y(value)}
                  >
                    {Math.round(value).toLocaleString('en-US')}
                  </text>
                </g>
              );
            })}

            {/* -- Bars -- */}
            {values.map((value, i) => {
              const barHeight = (value / yMax) * plotHeight;
              if (barHeight <= 0) return null;
              return (
                <rect
                  key={daily[i].date}
                  fill={color}
                  height={barHeight}
                  opacity={hovered === null || hovered === i ? 1 : 0.55}
                  rx={Math.min(MAX_BAR_RADIUS, barWidth / 2)}
                  width={barWidth}
                  x={x(i) + BAR_GAP / 2}
                  y={y(value)}
                />
              );
            })}

            {/* -- Previous period -- */}
            {previous ? (
              <polyline
                fill="none"
                points={previous.map((v, i) => `${x(i) + slot / 2},${y(v)}`).join(' ')}
                stroke="var(--muted-foreground)"
                strokeLinejoin="round"
                strokeWidth={2}
              />
            ) : null}

            {/* -- Average -- */}
            {average !== null ? (
              <line
                stroke="var(--foreground)"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(average)}
                y2={y(average)}
              />
            ) : null}

            {/* -- x axis -- */}
            {tickIndices.map(i => (
              <text
                key={daily[i].date}
                fill="var(--muted-foreground)"
                fontSize={11}
                textAnchor={i === 0 ? 'start' : i === daily.length - 1 ? 'end' : 'middle'}
                x={i === 0 ? x(i) : i === daily.length - 1 ? x(i) + slot : x(i) + slot / 2}
                y={HEIGHT - 8}
              >
                {formatDateLabel(daily[i].date, showWeekday)}
              </text>
            ))}

            {/* -- Hover targets (wider than the marks) -- */}
            {daily.map((day, i) => (
              <rect
                key={day.date}
                fill="transparent"
                height={plotHeight}
                width={slot}
                x={x(i)}
                y={MARGIN.top}
                onPointerEnter={() => setHovered(i)}
              />
            ))}
          </svg>
        ) : (
          <div style={{ height: HEIGHT }} />
        )}

        {hoveredDay && hovered !== null ? (
          <div
            className="pointer-events-none absolute top-0 z-10 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md"
            style={{
              left: Math.min(Math.max(x(hovered) + slot / 2, 70), Math.max(width - 70, 70)),
              transform: 'translateX(-50%)',
            }}
          >
            <p className="mb-1 font-medium">{formatDateLabel(hoveredDay.date)}</p>
            <p>
              <span
                aria-hidden="true"
                className="mr-1.5 inline-block size-2 rounded-sm"
                style={{ backgroundColor: color }}
              />
              {formatNutrient(nutrient, hoveredDay.nutrients[nutrient])}
            </p>
            {hoveredPrevious ? (
              <p className="text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="mr-1.5 inline-block h-0.5 w-2 bg-muted-foreground align-middle"
                />
                {formatDateLabel(hoveredPrevious.date)}:{' '}
                {formatNutrient(nutrient, hoveredPrevious.nutrients[nutrient])}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* -- Legend -- */}
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-sm"
            style={{ backgroundColor: color }}
          />
          {label} per day ({unit})
        </li>
        {average !== null ? (
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0 w-3 border-t-2 border-dashed border-foreground"
            />
            Average {formatNutrient(nutrient, average)}
          </li>
        ) : null}
        {previous ? (
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-3 bg-muted-foreground" />
            Previous period
          </li>
        ) : null}
      </ul>

      {/* -- Table view for assistive tech -- */}
      <table className="sr-only">
        <caption>{label} per day</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">{label}</th>
          </tr>
        </thead>
        <tbody>
          {daily.map(day => (
            <tr key={day.date}>
              <th scope="row">{day.date}</th>
              <td>{formatNutrient(nutrient, day.nutrients[nutrient])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
