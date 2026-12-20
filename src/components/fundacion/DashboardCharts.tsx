"use client";

import { useState } from "react";
import {
  formatCop,
  type DonationTimeRange,
  type MonthlyDonationPoint,
} from "@/data/fundacionMock";

export interface PieSlice {
  id: string;
  label: string;
  count: number;
  color: string;
  details: string[];
}

interface InteractivePieCardProps {
  title: string;
  subtitle: string;
  unitLabel: string;
  slices: PieSlice[];
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

export function InteractivePieCard({
  title,
  subtitle,
  unitLabel,
  slices,
}: InteractivePieCardProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const total = slices.reduce((sum, s) => sum + s.count, 0);

  const nonZeroSlices = slices.filter((s) => s.count > 0);
  const activeSlice =
    slices.find((s) => s.id === hoveredId) ?? nonZeroSlices[0] ?? slices[0];

  let currentAngle = 0;
  const computedSlices = nonZeroSlices.map((slice) => {
    const sweep = total > 0 ? (slice.count / total) * 360 : 0;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    return {
      ...slice,
      startAngle,
      endAngle,
      pct: total > 0 ? Math.round((slice.count / total) * 100) : 0,
    };
  });

  const activePct =
    activeSlice && total > 0
      ? Math.round((activeSlice.count / total) * 100)
      : 0;

  return (
    <article className="min-w-0 rounded-lg texture-paper border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
      <div className="flex flex-col gap-1 min-h-[52px]">
        <h2 className="font-title text-title-lg text-light-primary">{title}</h2>
        <p className="font-body text-label-sm text-light-on-surface-variant">
          {subtitle}
        </p>
      </div>

      <div className="flex flex-col items-center gap-gutter-md">
        <div className="relative w-[136px] h-[136px] shrink-0">
          <svg
            viewBox="0 0 140 140"
            className="w-full h-full overflow-visible"
            role="img"
            aria-label={`${title}: ${total} ${unitLabel}`}
          >
            {total === 0 ? (
              <circle
                cx={70}
                cy={70}
                r={52}
                fill="none"
                stroke="#C0C9C1"
                strokeWidth={22}
              />
            ) : computedSlices.length === 1 ? (
              <circle
                cx={70}
                cy={70}
                r={51}
                fill="none"
                stroke={computedSlices[0].color}
                strokeWidth={24}
                className="cursor-pointer transition-opacity duration-150"
                onMouseEnter={() => setHoveredId(computedSlices[0].id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            ) : (
              computedSlices.map((slice) => {
                const isHovered = hoveredId === slice.id;
                const outerR = isHovered ? 65 : 62;
                const innerR = 38;
                const dimmed = hoveredId !== null && !isHovered;
                return (
                  <path
                    key={slice.id}
                    d={describeDonutSlice(
                      70,
                      70,
                      outerR,
                      innerR,
                      slice.startAngle,
                      slice.endAngle,
                    )}
                    fill={slice.color}
                    stroke="#F6F4DF"
                    strokeWidth={2}
                    opacity={dimmed ? 0.45 : 1}
                    className="cursor-pointer transition-all duration-150"
                    tabIndex={0}
                    aria-label={`${slice.label}: ${slice.count} (${slice.pct}%)`}
                    onMouseEnter={() => setHoveredId(slice.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(slice.id)}
                    onBlur={() => setHoveredId(null)}
                  />
                );
              })
            )}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-headline-md text-light-primary tabular-nums leading-none">
              {hoveredId && activeSlice ? `${activePct}%` : total}
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant mt-0.5">
              {hoveredId && activeSlice
                ? `${activeSlice.count} de ${total}`
                : unitLabel}
            </span>
          </div>
        </div>

        <ul className="w-full min-w-0 flex flex-col gap-1.5">
          {slices.map((slice) => {
            const pct =
              total > 0 ? Math.round((slice.count / total) * 100) : 0;
            const isHovered = hoveredId === slice.id;
            return (
              <li key={slice.id}>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredId(slice.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(slice.id)}
                  onBlur={() => setHoveredId(null)}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-all duration-150 cursor-pointer ${
                    isHovered
                      ? "bg-light-surface border border-light-primary/50 shadow-[0_1px_4px_rgba(15,31,24,0.08)]"
                      : "bg-light-surface/85 border border-light-outline-variant/60 hover:bg-light-surface"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-sm text-light-on-surface whitespace-nowrap">
                      {slice.label}
                    </span>
                  </span>
                  <span className="font-mono text-label-sm text-light-primary tabular-nums shrink-0">
                    {slice.count} ({pct}%)
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}

const RANGE_OPTIONS: {
  id: DonationTimeRange;
  label: string;
  heading: string;
}[] = [
  { id: "all", label: "Todo", heading: "Donaciones históricas y promedio anual" },
  { id: "5y", label: "5 años", heading: "Donaciones de los últimos 5 años" },
  { id: "2y", label: "2 años", heading: "Donaciones trimestrales (2 años)" },
  { id: "1y", label: "1 año", heading: "Donaciones por mes (último año)" },
  { id: "6m", label: "6 meses", heading: "Donaciones por mes y promedio mensual" },
  { id: "1m", label: "1 mes", heading: "Donaciones por semana (último mes)" },
  { id: "1w", label: "1 semana", heading: "Donaciones diarias (última semana)" },
  { id: "1d", label: "1 día", heading: "Donaciones de hoy por franja horaria" },
];

function formatYAxisCop(val: number): string {
  if (val === 0) return "$0";
  if (val >= 1_000_000) {
    const millions = val / 1_000_000;
    return `$${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`;
  }
  return `$${Math.round(val / 1_000)}k`;
}

interface DonationsGrowthChartProps {
  seriesByRange: Record<DonationTimeRange, MonthlyDonationPoint[]>;
}

export function DonationsGrowthChart({
  seriesByRange,
}: DonationsGrowthChartProps) {
  const [range, setRange] = useState<DonationTimeRange>("6m");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = seriesByRange[range] ?? [];

  let cumulative = 0;
  const enriched = data.map((point, index) => {
    cumulative += point.amountCop;
    const runningAverageCop = Math.round(cumulative / (index + 1));
    const prevAmount = index > 0 ? data[index - 1].amountCop : null;
    const growthPct =
      prevAmount && prevAmount > 0
        ? Math.round(((point.amountCop - prevAmount) / prevAmount) * 1000) / 10
        : null;
    return {
      ...point,
      runningAverageCop,
      growthPct,
    };
  });

  const maxAmount = Math.max(
    1,
    ...enriched.map((d) => Math.max(d.amountCop, d.runningAverageCop)),
  );
  const stepUnit = maxAmount >= 2_000_000 ? 500_000 : 100_000;
  const yMax = Math.ceil(maxAmount / stepUnit) * stepUnit;
  const gridSteps = 4;

  const svgWidth = 720;
  const svgHeight = 270;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const slotW = enriched.length > 0 ? plotW / enriched.length : plotW;
  const barW = Math.min(54, slotW * 0.52);

  const getY = (val: number) => padTop + plotH - (val / yMax) * plotH;
  const getCenterX = (i: number) => padLeft + slotW * i + slotW / 2;

  const linePoints = enriched
    .map((d, i) => `${getCenterX(i)},${getY(d.runningAverageCop)}`)
    .join(" ");

  const activeOption =
    RANGE_OPTIONS.find((opt) => opt.id === range) ?? RANGE_OPTIONS[4];
  const activeIndex = hoveredIdx ?? enriched.length - 1;
  const activePoint = enriched[activeIndex];
  const totalAccumulated = enriched.reduce((sum, d) => sum + d.amountCop, 0);
  const latestAvg = enriched[enriched.length - 1]?.runningAverageCop ?? 0;

  return (
    <section
      aria-label="Crecimiento mensual de donaciones"
      className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-secondary">
            Donaciones recibidas · Evolución
          </span>
          <h2 className="font-headline text-headline-md text-light-primary">
            {activeOption.heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <div className="rounded-md bg-light-surface-container border border-light-outline-variant px-gutter-md py-gutter-xs flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Total período
            </span>
            <span className="font-mono text-title-lg text-light-primary tabular-nums">
              {formatCop(totalAccumulated)}
            </span>
          </div>
          <div className="rounded-md bg-light-surface-container border border-light-outline-variant px-gutter-md py-gutter-xs flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Promedio acumulado
            </span>
            <span className="font-mono text-title-lg text-[#B45309] tabular-nums">
              {formatCop(latestAvg)}
            </span>
          </div>
        </div>
      </div>

      <div
        role="group"
        aria-label="Filtrar donaciones por rango de tiempo"
        className="flex flex-wrap items-center gap-gutter-sm"
      >
        {RANGE_OPTIONS.map((opt) => {
          const active = range === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setRange(opt.id);
                setHoveredIdx(null);
              }}
              aria-pressed={active}
              className={`min-h-[40px] rounded-full px-3.5 py-2 font-label text-label-sm transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                active
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-primary"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-gutter-md text-label-sm font-label text-light-on-surface-variant">
        <span className="inline-flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-xs bg-[#1D4E35]"
            aria-hidden="true"
          />
          <span>Donaciones recibidas (COP)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            className="w-4 h-0.5 bg-[#D97706] inline-block"
            aria-hidden="true"
          />
          <span>Promedio acumulado</span>
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[460px] h-auto select-none"
          role="img"
          aria-label="Gráfico de barras de donaciones mensuales con línea de promedio mensual"
        >
          {Array.from({ length: gridSteps + 1 }).map((_, step) => {
            const val = (yMax / gridSteps) * step;
            const y = getY(val);
            return (
              <g key={step}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeDasharray={step === 0 ? undefined : "4 4"}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#3A4A42] text-[11px] font-mono"
                >
                  {formatYAxisCop(val)}
                </text>
              </g>
            );
          })}

          {enriched.map((d, i) => {
            const cx = getCenterX(i);
            const barTop = getY(d.amountCop);
            const barHeight = Math.max(2, padTop + plotH - barTop);
            const isActive = hoveredIdx === i;
            return (
              <g key={d.shortLabel}>
                <rect
                  x={cx - barW / 2}
                  y={barTop}
                  width={barW}
                  height={barHeight}
                  rx={6}
                  fill={isActive ? "#006C49" : "#1D4E35"}
                  opacity={hoveredIdx !== null && !isActive ? 0.55 : 1}
                  className="transition-all duration-150"
                />
                <text
                  x={cx}
                  y={svgHeight - 14}
                  textAnchor="middle"
                  className={`text-[12px] font-sans ${
                    isActive
                      ? "fill-[#1D4E35] font-semibold"
                      : "fill-[#3A4A42]"
                  }`}
                >
                  {d.shortLabel}
                </text>
              </g>
            );
          })}

          <polyline
            fill="none"
            stroke="#D97706"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePoints}
          />

          {enriched.map((d, i) => {
            const cx = getCenterX(i);
            const cy = getY(d.runningAverageCop);
            const isActive = hoveredIdx === i;
            return (
              <g key={`avg-${d.shortLabel}`}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 6 : 4.5}
                  fill="#FFFFFF"
                  stroke="#D97706"
                  strokeWidth={2.5}
                />
                {/* Full-column hover hit target for smooth mouse interaction */}
                <rect
                  x={padLeft + slotW * i}
                  y={padTop}
                  width={slotW}
                  height={plotH + padBottom}
                  fill="transparent"
                  className="cursor-pointer"
                  tabIndex={0}
                  aria-label={`${d.month}: ${formatCop(d.amountCop)} donados, promedio acumulado ${formatCop(d.runningAverageCop)}`}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(i)}
                  onBlur={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {activePoint && (
        <div
          aria-live="polite"
          className="rounded-md bg-light-surface border border-light-outline-variant px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-light-secondary">
              {activePoint.month} ({activePoint.contributionsCount} aportes
              registrados)
            </span>
            <span className="font-mono text-title-lg text-light-primary tabular-nums">
              {formatCop(activePoint.amountCop)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg">
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Promedio mensual hasta este mes
              </span>
              <span className="font-mono text-mono-md text-[#B45309] tabular-nums">
                {formatCop(activePoint.runningAverageCop)}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Variación vs. mes anterior
              </span>
              {activePoint.growthPct !== null ? (
                <span
                  className={`font-mono text-mono-md tabular-nums ${
                    activePoint.growthPct >= 0
                      ? "text-light-secondary"
                      : "text-light-error"
                  }`}
                >
                  {activePoint.growthPct >= 0 ? "+" : ""}
                  {activePoint.growthPct}%
                </span>
              ) : (
                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                  Mes base
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
