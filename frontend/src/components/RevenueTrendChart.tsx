import { useState } from 'react';

export interface RevenueTrendSeries {
  name: string;
  values: number[];
  color: string;
}

interface RevenueTrendChartProps {
  periods: string[];
  series: RevenueTrendSeries[];
}

const chartWidth = 1000;
const chartHeight = 320;
const plotLeft = 76;
const plotRight = 980;
const plotTop = 24;
const plotBottom = 264;

function formatCurrency(value: number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value);
}

function formatAxisValue(value: number) {
  return `$${new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`;
}

function formatPeriod(period: string) {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(period);
  if (dateOnly) {
    return new Date(`${period}T00:00:00.000Z`).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }

  const monthOnly = /^(\d{4})-(\d{2})$/.exec(period);
  if (monthOnly) {
    return new Date(`${period}-01T00:00:00.000Z`).toLocaleDateString(undefined, {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  return period;
}

export default function RevenueTrendChart({ periods, series }: RevenueTrendChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const allValues = series.flatMap((item) => item.values).filter(Number.isFinite);
  const maxValue = Math.max(...allValues, 1);
  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;
  const xFor = (index: number) =>
    periods.length > 1 ? plotLeft + (index / (periods.length - 1)) * plotWidth : plotLeft + plotWidth / 2;
  const yFor = (value: number) => plotBottom - (value / maxValue) * plotHeight;
  const labelStep = Math.max(1, Math.ceil(periods.length / 6));
  const activeX = activeIndex === null ? null : xFor(activeIndex);
  const activeY =
    activeIndex === null
      ? null
      : series.reduce((sum, item) => sum + yFor(item.values[activeIndex] ?? 0), 0) / Math.max(series.length, 1);
  const activeXPercent = activeX === null ? 50 : (activeX / chartWidth) * 100;
  const activeYPercent = activeY === null ? 50 : (activeY / chartHeight) * 100;

  if (periods.length === 0 || series.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No revenue data available.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="relative h-72" onMouseLeave={() => setActiveIndex(null)}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-full w-full overflow-visible"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Revenue trends: ${series.map((item) => item.name).join(', ')}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const y = plotBottom - fraction * plotHeight;
            return (
              <g key={fraction}>
                <line
                  x1={plotLeft}
                  y1={y}
                  x2={plotRight}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="4 6"
                  strokeOpacity="0.16"
                />
                <text
                  x={plotLeft - 12}
                  y={y + 5}
                  textAnchor="end"
                  fill="var(--muted-foreground)"
                  fontSize="13"
                >
                  {formatAxisValue(maxValue * fraction)}
                </text>
              </g>
            );
          })}

          <line
            x1={plotLeft}
            y1={plotBottom}
            x2={plotRight}
            y2={plotBottom}
            stroke="currentColor"
            strokeOpacity="0.28"
          />

          {periods.map((period, index) => {
            if (index % labelStep !== 0 && index !== periods.length - 1) return null;
            return (
              <text
                key={`${period}-${index}`}
                x={xFor(index)}
                y={plotBottom + 28}
                textAnchor={index === 0 ? 'start' : index === periods.length - 1 ? 'end' : 'middle'}
                fill="var(--muted-foreground)"
                fontSize="13"
              >
                {formatPeriod(period)}
              </text>
            );
          })}

          {series.map((item) => {
            const points = item.values.slice(0, periods.length).map((value, index) => ({
              x: xFor(index),
              y: yFor(value),
              value,
              index,
            }));
            const path = points
              .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
              .join(' ');

            return (
              <g key={item.name}>
                <path
                  d={path}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                {points.map((point) => (
                  <g
                    key={`${item.name}-${periods[point.index]}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${periods[point.index]}, ${item.name}: ${formatCurrency(point.value)}`}
                    onMouseEnter={() => setActiveIndex(point.index)}
                    onFocus={() => setActiveIndex(point.index)}
                    onBlur={() => setActiveIndex(null)}
                    className="cursor-pointer"
                  >
                    <circle cx={point.x} cy={point.y} r="12" fill="transparent" />
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={activeIndex === point.index ? 5 : 3.5}
                      fill={item.color}
                      stroke="var(--card)"
                      strokeWidth="2"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ))}
              </g>
            );
          })}
        </svg>

        {activeIndex !== null && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 min-w-44 rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-card-foreground shadow-lg"
            style={{
              left: `${activeXPercent}%`,
              top: `${activeYPercent}%`,
              transform: `${activeXPercent > 80 ? 'translateX(-100%)' : activeXPercent < 20 ? 'translateX(0)' : 'translateX(-50%)'} ${activeYPercent < 30 ? 'translateY(12px)' : 'translateY(calc(-100% - 12px))'}`,
            }}
          >
            <p className="mb-1.5 font-medium">{formatPeriod(periods[activeIndex])}</p>
            {series.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-5">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(item.values[activeIndex] ?? 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs">
        {series.map((item) => (
          <span key={item.name} className="flex items-center gap-2 text-muted-foreground">
            <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: item.color }} />
            {item.name}
          </span>
        ))}
      </div>
    </div>
  );
}
