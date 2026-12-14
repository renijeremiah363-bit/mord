import React, { useState } from 'react';
import { formatUGX } from '../utils/eduflowLogic';

function formatCompactAxis(v: number, isCurrency: boolean, unitSuffix: string): string {
  if (isCurrency) {
    if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (Math.abs(v) >= 1_000) return `${Math.round(v / 1_000)}K`;
    return String(Math.round(v));
  }
  return `${Math.round(v * 10) / 10}${unitSuffix}`;
}

export interface BarDatum {
  label: string;
  value: number;
  subLabel?: string;
  color?: string;
  id?: string;
}

interface BarChartCardProps {
  title: string;
  subtitle?: string;
  data: BarDatum[];
  height?: number;
  isCurrency?: boolean;
  unitSuffix?: string;
  targetValue?: number;
  targetLabel?: string;
  onSelectBar?: (item: BarDatum, index: number) => void;
  onCardClick?: () => void;
  actionLabel?: string;
  darkMode: boolean;
}

export const BarChartCard: React.FC<BarChartCardProps> = ({
  title,
  subtitle,
  data,
  height = 220,
  isCurrency = false,
  unitSuffix = '',
  targetValue,
  targetLabel,
  onSelectBar,
  onCardClick,
  actionLabel = 'Open Analytics',
  darkMode,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const w = 440;
  const padL = isCurrency ? 50 : 38;
  const padR = 12;
  const padT = 14;
  const chartHeight = height - 48;
  const maxVal = Math.max(1, targetValue || 0, ...data.map((d) => Math.max(0, d.value)));

  const formatVal = (v: number) =>
    isCurrency ? formatUGX(v) : `${Math.round(v * 10) / 10}${unitSuffix}`;

  return (
    <div
      className={`rounded-2xl border p-5 transition-all ${
        darkMode
          ? 'bg-slate-900 border-slate-800 hover:border-emerald-700/60'
          : 'bg-white border-slate-200 hover:border-emerald-300 shadow-sm'
      } ${onCardClick ? 'cursor-pointer' : ''}`}
      onClick={onCardClick}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="font-semibold text-base text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <div className="text-right shrink-0 flex flex-col items-end gap-0.5">
          {hoveredIdx !== null && data[hoveredIdx] ? (
            <>
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {data[hoveredIdx].label}
              </div>
              <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                {formatVal(data[hoveredIdx].value)}
              </div>
            </>
          ) : (
            <>
              {onCardClick && (
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                  {actionLabel} &rarr;
                </span>
              )}
              {targetLabel && (
                <span className="text-[11px] font-medium text-amber-500 whitespace-nowrap">
                  --- {targetLabel}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {data.length === 0 ? (
        <div
          style={{ height }}
          className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400"
        >
          No records available for this chart yet.
        </div>
      ) : (
        <div className="relative" style={{ height }}>
          <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-full">
            {/* Grid lines + Y-axis scale */}
            {[0, 0.5, 1].map((ratio, idx) => {
              const y = padT + chartHeight * (1 - ratio);
              const val = maxVal * ratio;
              return (
                <g key={idx}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={w - padR}
                    y2={y}
                    stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className={`text-[10px] tabular-nums ${
                      darkMode ? 'fill-slate-400' : 'fill-slate-500'
                    }`}
                  >
                    {formatCompactAxis(val, isCurrency, unitSuffix)}
                  </text>
                </g>
              );
            })}

            {/* Optional target line */}
            {typeof targetValue === 'number' && targetValue > 0 && targetValue <= maxVal && (
              <line
                x1={padL}
                y1={padT + chartHeight * (1 - targetValue / maxVal)}
                x2={w - padR}
                y2={padT + chartHeight * (1 - targetValue / maxVal)}
                stroke="#f59e0b"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
            )}

            {/* Bars */}
            {data.map((d, idx) => {
              const plotW = w - padL - padR;
              const slotW = plotW / Math.max(1, data.length);
              const barW = Math.min(36, slotW * 0.62);
              const x = padL + idx * slotW + (slotW - barW) / 2;
              const safeVal = Math.max(0, d.value);
              const barH = safeVal <= 0 ? 0 : Math.max(4, (safeVal / maxVal) * chartHeight);
              const y = padT + chartHeight - barH;
              const isHover = hoveredIdx === idx;
              const fill = d.color || (isHover ? '#34d399' : '#10b981');

              return (
                <g
                  key={d.label + idx}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={(e) => {
                    if (onSelectBar) {
                      e.stopPropagation();
                      onSelectBar(d, idx);
                    }
                  }}
                >
                  <title>
                    {d.label}: {formatVal(safeVal)}
                  </title>
                  <rect
                    x={padL + idx * slotW}
                    y={padT}
                    width={slotW}
                    height={chartHeight}
                    fill="transparent"
                  />
                  {barH > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={5}
                      fill={fill}
                      opacity={hoveredIdx !== null && !isHover ? 0.6 : 1}
                    />
                  )}
                  <text
                    x={x + barW / 2}
                    y={height - 12}
                    textAnchor="middle"
                    className={`text-[10px] font-medium ${
                      darkMode ? 'fill-slate-400' : 'fill-slate-600'
                    }`}
                  >
                    {d.label.length > 10 ? d.label.slice(0, 9) + '…' : d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};

export interface GroupedDatum {
  label: string;
  primary: number;
  secondary: number;
  id?: string;
}

interface GroupedBarChartCardProps {
  title: string;
  subtitle?: string;
  primaryLabel: string;
  secondaryLabel: string;
  data: GroupedDatum[];
  isCurrency?: boolean;
  height?: number;
  onSelectBar?: (item: GroupedDatum, index: number) => void;
  onCardClick?: () => void;
  actionLabel?: string;
  darkMode: boolean;
}

export const GroupedBarChartCard: React.FC<GroupedBarChartCardProps> = ({
  title,
  subtitle,
  primaryLabel,
  secondaryLabel,
  data,
  isCurrency = true,
  height = 220,
  onSelectBar,
  onCardClick,
  actionLabel = 'Open Analytics',
  darkMode,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const w = 440;
  const padL = isCurrency ? 50 : 38;
  const padR = 12;
  const padT = 12;
  const chartHeight = height - 50;
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [Math.max(0, d.primary), Math.max(0, d.secondary)])
  );
  const fmt = (v: number) => (isCurrency ? formatUGX(v) : String(Math.round(v)));

  return (
    <div
      className={`rounded-2xl border p-5 transition-all ${
        darkMode
          ? 'bg-slate-900 border-slate-800 hover:border-emerald-700/60'
          : 'bg-white border-slate-200 hover:border-emerald-300 shadow-sm'
      } ${onCardClick ? 'cursor-pointer' : ''}`}
      onClick={onCardClick}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="font-semibold text-base text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex flex-col items-end gap-1">
          {onCardClick && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {actionLabel} &rarr;
            </span>
          )}
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              {primaryLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600" />
              {secondaryLabel}
            </span>
          </div>
        </div>
      </div>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mb-2 text-xs flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 tabular-nums">
          <span className="font-semibold text-slate-900 dark:text-white">{data[hoveredIdx].label}</span>
          <span className="text-emerald-600 dark:text-emerald-400">
            {primaryLabel}: {fmt(data[hoveredIdx].primary)}
          </span>
          <span className="text-slate-600 dark:text-slate-300">
            {secondaryLabel}: {fmt(data[hoveredIdx].secondary)}
          </span>
        </div>
      )}

      {data.length === 0 ? (
        <div
          style={{ height }}
          className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400"
        >
          No monthly cashflow entries recorded yet.
        </div>
      ) : (
        <div style={{ height }}>
          <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-full">
            {[0, 0.5, 1].map((r, i) => {
              const y = padT + chartHeight * (1 - r);
              const val = maxVal * r;
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={w - padR}
                    y2={y}
                    stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                    strokeDasharray={r === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className={`text-[10px] tabular-nums ${
                      darkMode ? 'fill-slate-400' : 'fill-slate-500'
                    }`}
                  >
                    {formatCompactAxis(val, isCurrency, '')}
                  </text>
                </g>
              );
            })}
            {data.map((d, idx) => {
              const plotW = w - padL - padR;
              const slotW = plotW / Math.max(1, data.length);
              const barW = Math.min(18, slotW * 0.3);
              const center = padL + idx * slotW + slotW / 2;
              const x1 = center - barW - 2;
              const x2 = center + 2;
              const v1 = Math.max(0, d.primary);
              const v2 = Math.max(0, d.secondary);
              const h1 = v1 <= 0 ? 0 : Math.max(3, (v1 / maxVal) * chartHeight);
              const h2 = v2 <= 0 ? 0 : Math.max(3, (v2 / maxVal) * chartHeight);

              return (
                <g
                  key={d.label + idx}
                  className={onSelectBar ? 'cursor-pointer' : undefined}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={(e) => {
                    if (onSelectBar) {
                      e.stopPropagation();
                      onSelectBar(d, idx);
                    }
                  }}
                >
                  <title>
                    {d.label} — {primaryLabel}: {fmt(v1)}, {secondaryLabel}: {fmt(v2)}
                  </title>
                  <rect
                    x={padL + idx * slotW}
                    y={padT}
                    width={slotW}
                    height={chartHeight}
                    fill="transparent"
                  />
                  {h1 > 0 && (
                    <rect
                      x={x1}
                      y={padT + chartHeight - h1}
                      width={barW}
                      height={h1}
                      rx={4}
                      fill="#10b981"
                      opacity={hoveredIdx !== null && hoveredIdx !== idx ? 0.6 : 1}
                    />
                  )}
                  {h2 > 0 && (
                    <rect
                      x={x2}
                      y={padT + chartHeight - h2}
                      width={barW}
                      height={h2}
                      rx={4}
                      fill={darkMode ? '#64748b' : '#94a3b8'}
                      opacity={hoveredIdx !== null && hoveredIdx !== idx ? 0.6 : 1}
                    />
                  )}
                  <text
                    x={center}
                    y={height - 12}
                    textAnchor="middle"
                    className={`text-[10px] font-medium ${
                      darkMode ? 'fill-slate-400' : 'fill-slate-600'
                    }`}
                  >
                    {d.label.length > 10 ? d.label.slice(0, 9) + '…' : d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};

export interface DoughnutSlice {
  label: string;
  value: number;
  color: string;
}

interface DoughnutChartCardProps {
  title: string;
  subtitle?: string;
  centerLabel: string;
  centerValue: string;
  slices: DoughnutSlice[];
  isCurrency?: boolean;
  onCardClick?: () => void;
  actionLabel?: string;
  darkMode: boolean;
}

export const DoughnutChartCard: React.FC<DoughnutChartCardProps> = ({
  title,
  subtitle,
  centerLabel,
  centerValue,
  slices,
  isCurrency = true,
  onCardClick,
  actionLabel = 'Open Analytics',
  darkMode,
}) => {
  const rawTotal = slices.reduce((s, x) => s + Math.max(0, x.value), 0);
  const r = 54;
  const circ = 2 * Math.PI * r;
  let cumulative = 0;

  return (
    <div
      className={`rounded-2xl border p-5 transition-all ${
        darkMode
          ? 'bg-slate-900 border-slate-800 hover:border-emerald-700/60'
          : 'bg-white border-slate-200 hover:border-emerald-300 shadow-sm'
      } ${onCardClick ? 'cursor-pointer' : ''}`}
      onClick={onCardClick}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="font-semibold text-base text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        {onCardClick && (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
            {actionLabel} &rarr;
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
            <circle
              cx={70}
              cy={70}
              r={r}
              fill="transparent"
              stroke={darkMode ? '#1e293b' : '#f1f5f9'}
              strokeWidth={18}
            />
            {rawTotal > 0 &&
              slices.map((slice, i) => {
                const safeVal = Math.max(0, slice.value);
                if (safeVal <= 0) return null;
                const frac = safeVal / rawTotal;
                const dash = frac * circ;
                const offset = -cumulative * circ;
                cumulative += frac;
                return (
                  <circle
                    key={slice.label + i}
                    cx={70}
                    cy={70}
                    r={r}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth={18}
                    strokeDasharray={`${dash} ${circ - dash}`}
                    strokeDashoffset={offset}
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
            <span className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {centerLabel}
            </span>
            <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
              {rawTotal > 0 ? centerValue : 'No Data'}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          {slices.map((s) => {
            const safeVal = Math.max(0, s.value);
            const pct = rawTotal > 0 ? Math.round((safeVal / rawTotal) * 100) : 0;
            return (
              <div key={s.label} className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  {s.label}
                </span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                  {isCurrency ? formatUGX(safeVal) : safeVal}{' '}
                  <span className="text-slate-400 font-normal">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export interface ExnessPoint {
  id?: string;
  label: string;
  value: number;
  secondaryValue?: number;
  volume?: number;
  open?: number;
  close?: number;
  high?: number;
  low?: number;
}

interface ExnessTrendChartProps {
  title: string;
  subtitle?: string;
  series: ExnessPoint[];
  chartMode: 'line' | 'candles' | 'bars';
  showMA: boolean;
  showTarget: boolean;
  targetValue: number;
  targetLabel: string;
  isCurrency?: boolean;
  unitSuffix?: string;
  onSelectPoint?: (point: ExnessPoint, index: number) => void;
  darkMode: boolean;
  height?: number;
}

export const ExnessTrendChart: React.FC<ExnessTrendChartProps> = ({
  title,
  subtitle,
  series,
  chartMode,
  showMA,
  showTarget,
  targetValue,
  targetLabel,
  isCurrency = false,
  unitSuffix = '',
  onSelectPoint,
  darkMode,
  height = 300,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 780;
  const padL = isCurrency ? 78 : 54;
  const padR = 28;
  const padT = 20;
  const mainH = height - 92;
  const volH = 24;

  const fmt = (v: number) =>
    isCurrency
      ? v >= 1_000_000
        ? `UGX ${(v / 1_000_000).toFixed(1)}M`
        : formatUGX(v)
      : `${Math.round(v * 10) / 10}${unitSuffix}`;

  if (series.length === 0) {
    return (
      <div
        className={`rounded-2xl border p-5 ${
          darkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="mb-3">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        <div
          style={{ height: Math.max(160, height - 60) }}
          className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-sm text-slate-400"
        >
          No trend data recorded for this view yet.
        </div>
      </div>
    );
  }

  const allVals = series.flatMap((p) => [
    p.value,
    p.high ?? p.value,
    p.low ?? p.value,
    showTarget ? targetValue : p.value,
  ]);
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const minVal = Math.max(0, Math.floor(rawMin * 0.85));
  const maxVal = Math.max(minVal + 1, Math.ceil(rawMax * 1.1));
  const maxVol = Math.max(1, ...series.map((s) => Math.max(0, s.volume ?? s.secondaryValue ?? 0)));

  const xPos = (idx: number) => {
    if (series.length <= 1) return padL + (w - padL - padR) / 2;
    return padL + (idx / (series.length - 1)) * (w - padL - padR);
  };
  const yPos = (val: number) => padT + mainH - ((val - minVal) / (maxVal - minVal)) * mainH;

  // Compute 3-point Simple Moving Average
  const maValues = series.map((_, idx) => {
    const start = Math.max(0, idx - 2);
    const slice = series.slice(start, idx + 1);
    return slice.reduce((a, b) => a + b.value, 0) / slice.length;
  });

  const linePath = series
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xPos(idx).toFixed(1)} ${yPos(p.value).toFixed(1)}`)
    .join(' ');
  const areaPath =
    series.length > 1
      ? `${linePath} L ${xPos(series.length - 1).toFixed(1)} ${(padT + mainH).toFixed(1)} L ${xPos(0).toFixed(1)} ${(padT + mainH).toFixed(1)} Z`
      : '';
  const maPath = maValues
    .map((v, idx) => `${idx === 0 ? 'M' : 'L'} ${xPos(idx).toFixed(1)} ${yPos(v).toFixed(1)}`)
    .join(' ');

  const activePoint = hoverIdx !== null ? series[hoverIdx] : series[series.length - 1];
  const labelStride = series.length > 9 ? 2 : 1;

  return (
    <div
      className={`rounded-2xl border p-5 ${
        darkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {activePoint && (
          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="font-semibold text-slate-700 dark:text-slate-300">{activePoint.label}</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              Value: {isCurrency ? formatUGX(activePoint.value) : `${activePoint.value}${unitSuffix}`}
            </span>
            {showMA && hoverIdx !== null && (
              <span className="text-amber-500 font-medium">
                MA(3): {isCurrency ? formatUGX(maValues[hoverIdx]) : `${maValues[hoverIdx].toFixed(1)}${unitSuffix}`}
              </span>
            )}
            {typeof activePoint.secondaryValue === 'number' && (
              <span className="text-sky-500 font-medium">
                Outflow/Ref: {isCurrency ? formatUGX(activePoint.secondaryValue) : activePoint.secondaryValue}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${height}`} className="w-full min-w-[540px] h-auto select-none">
          <defs>
            <linearGradient id="exnessAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
            </linearGradient>
          </defs>

          {/* Horizontal Grid + Y Axis labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
            const val = minVal + (maxVal - minVal) * r;
            const y = yPos(val);
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={y}
                  x2={w - padR}
                  y2={y}
                  stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  className={`text-[10px] tabular-nums ${darkMode ? 'fill-slate-400' : 'fill-slate-500'}`}
                >
                  {fmt(val)}
                </text>
              </g>
            );
          })}

          {/* Target / Benchmark line */}
          {showTarget && targetValue >= minVal && targetValue <= maxVal && (
            <g>
              <line
                x1={padL}
                y1={yPos(targetValue)}
                x2={w - padR}
                y2={yPos(targetValue)}
                stroke="#f59e0b"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <text
                x={w - padR - 4}
                y={yPos(targetValue) - 5}
                textAnchor="end"
                className="fill-amber-500 text-[10px] font-semibold"
              >
                {targetLabel}: {fmt(targetValue)}
              </text>
            </g>
          )}

          {/* Main plot by mode */}
          {chartMode === 'line' && series.length > 1 && (
            <>
              <path d={areaPath} fill="url(#exnessAreaGrad)" />
              <path d={linePath} fill="none" stroke="#10b981" strokeWidth={2.5} strokeLinejoin="round" />
            </>
          )}

          {chartMode === 'bars' &&
            series.map((p, idx) => {
              const slotW = (w - padL - padR) / Math.max(1, series.length);
              const bw = Math.min(34, slotW * 0.55);
              const cx = xPos(idx);
              const top = yPos(p.value);
              const base = padT + mainH;
              const barH = p.value <= 0 ? 0 : Math.max(2, base - top);
              return barH > 0 ? (
                <rect
                  key={p.label + idx}
                  x={cx - bw / 2}
                  y={top}
                  width={bw}
                  height={barH}
                  rx={4}
                  fill="#10b981"
                  opacity={hoverIdx === idx ? 1 : 0.82}
                />
              ) : null;
            })}

          {chartMode === 'candles' &&
            series.map((p, idx) => {
              const cx = xPos(idx);
              const open = p.open ?? (idx > 0 ? series[idx - 1].value : p.value * 0.94);
              const close = p.close ?? p.value;
              const high = p.high ?? Math.max(open, close) * 1.04;
              const low = p.low ?? Math.min(open, close) * 0.96;
              const bullish = close >= open;
              const color = bullish ? '#10b981' : '#f43f5e';
              const bodyTop = yPos(Math.max(open, close));
              const bodyBot = yPos(Math.min(open, close));
              const bodyH = Math.max(4, bodyBot - bodyTop);
              return (
                <g key={p.label + idx}>
                  <line x1={cx} y1={yPos(high)} x2={cx} y2={yPos(low)} stroke={color} strokeWidth={1.8} />
                  <rect x={cx - 8} y={bodyTop} width={16} height={bodyH} rx={2} fill={color} />
                </g>
              );
            })}

          {/* Moving Average Overlay */}
          {showMA && series.length > 1 && (
            <path d={maPath} fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeDasharray="4 3" />
          )}

          {/* Bottom Volume / Activity Bars */}
          <line
            x1={padL}
            y1={padT + mainH}
            x2={w - padR}
            y2={padT + mainH}
            stroke={darkMode ? '#334155' : '#cbd5e1'}
            strokeWidth={1}
          />
          {series.map((p, idx) => {
            const vol = Math.max(0, p.volume ?? p.secondaryValue ?? p.value);
            const vh = vol <= 0 ? 0 : Math.max(3, (vol / maxVol) * volH);
            const cx = xPos(idx);
            return vh > 0 ? (
              <rect
                key={`vol-${idx}`}
                x={cx - 6}
                y={padT + mainH + 10 + (volH - vh)}
                width={12}
                height={vh}
                rx={2}
                fill={darkMode ? '#334155' : '#cbd5e1'}
              />
            ) : null;
          })}

          {/* Crosshair + Hover Points */}
          {hoverIdx !== null && series[hoverIdx] && (
            <line
              x1={xPos(hoverIdx)}
              y1={padT}
              x2={xPos(hoverIdx)}
              y2={padT + mainH + volH + 10}
              stroke={darkMode ? '#64748b' : '#94a3b8'}
              strokeDasharray="3 3"
            />
          )}

          {series.map((p, idx) => {
            const cx = xPos(idx);
            const cy = yPos(p.value);
            const showXLabel = idx % labelStride === 0 || idx === series.length - 1;
            return (
              <g key={`pt-${idx}`}>
                {chartMode === 'line' && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={hoverIdx === idx ? 5.5 : 3.5}
                    fill={hoverIdx === idx ? '#34d399' : '#10b981'}
                    stroke={darkMode ? '#020617' : '#ffffff'}
                    strokeWidth={1.5}
                  />
                )}
                {showXLabel && (
                  <text
                    x={cx}
                    y={height - 8}
                    textAnchor="middle"
                    className={`text-[10px] font-medium ${darkMode ? 'fill-slate-400' : 'fill-slate-600'}`}
                  >
                    {p.label.length > 14 ? p.label.slice(0, 13) + '…' : p.label}
                  </text>
                )}
                <rect
                  x={cx - 24}
                  y={padT}
                  width={48}
                  height={mainH + volH + 20}
                  fill="transparent"
                  className={onSelectPoint ? 'cursor-pointer' : 'cursor-crosshair'}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onClick={() => onSelectPoint && onSelectPoint(p, idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
