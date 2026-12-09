import React, { useId, useState } from 'react';
import { AlertTriangle, type LucideIcon } from 'lucide-react';
import type { Order } from '../types';
import { useAppState } from '../app/AppStateContext';

declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;

export type DashboardRange = '7d' | '30d' | '90d';

export interface TrendPoint {
  label: string;
  primaryValue: number;
  secondaryValue?: number;
}

const rangeDays: Record<DashboardRange, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

export function filterOrdersByRange(
  orders: readonly Order[],
  range: DashboardRange
): Order[] {
  const validTimes = orders
    .map((order) => Date.parse(order.createdAt))
    .filter(Number.isFinite);
  if (validTimes.length === 0) return [];

  const latest = Math.max(...validTimes);
  const start = latest - rangeDays[range] * 24 * 60 * 60 * 1000;
  return orders.filter((order) => {
    const time = Date.parse(order.createdAt);
    return Number.isFinite(time) && time >= start && time <= latest;
  });
}

export function buildOrderTrendPoints(
  orders: readonly Order[],
  range: DashboardRange,
  primaryChannel: Order['channel']
): TrendPoint[] {
  const byDay = new Map<string, TrendPoint>();
  for (const order of filterOrdersByRange(orders, range)) {
    const day = order.createdAt.slice(0, 10);
    const point = byDay.get(day) ?? {
      label: new Intl.DateTimeFormat('en-NG', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${day}T12:00:00Z`)),
      primaryValue: 0,
      secondaryValue: 0,
    };
    if (order.channel === primaryChannel) {
      point.primaryValue += order.totalNgn;
    } else {
      point.secondaryValue = (point.secondaryValue ?? 0) + order.totalNgn;
    }
    byDay.set(day, point);
  }
  return [...byDay.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, point]) => point);
}

export function DevelopmentFixtureNotice() {
  const { simulation } = useAppState();
  if (!(__NF_DEMO__ || (__NF_INSPECTOR__ && simulation))) return null;

  return (
    <aside
      role="note"
      aria-label="Development fixture notice"
      className="mb-6 flex items-start gap-3 rounded-xl border border-[#EBCB8A] bg-[#FFF8E8] p-4 text-sm text-[#704607]"
    >
      <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-semibold">Development workspace · sample data only</p>
        <p className="mt-1 text-xs leading-relaxed">
          Records and actions are local development fixtures, not live business activity. No real
          orders, payments, approvals, eligibility decisions, or cashback balances are created.
        </p>
      </div>
    </aside>
  );
}

export function DashboardMetric({
  label,
  value,
  context,
  icon: Icon,
  tone = 'forest',
}: {
  label: string;
  value: string | number;
  context: string;
  icon: LucideIcon;
  tone?: 'forest' | 'amber' | 'clay' | 'stone';
}) {
  const tones = {
    forest: 'bg-[#EAF1E8] text-[#285B3B]',
    amber: 'bg-[#FFF3D9] text-[#9A620B]',
    clay: 'bg-[#F9EAE5] text-[#A24C3B]',
    stone: 'bg-[#F0F0EA] text-[#5A6258]',
  };

  return (
    <article className="min-w-0 rounded-2xl border border-[#E4E5DC] bg-white p-4 shadow-[0_3px_14px_rgba(29,71,45,0.035)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626B60]">
          {label}
        </p>
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <p className="mt-3 truncate font-mono text-2xl font-semibold tabular-nums text-[#1D472D] sm:text-[1.7rem]">
        {value}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-[#697166]">{context}</p>
    </article>
  );
}

export function DashboardSectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#71805D]">
            {eyebrow}
          </p>
        )}
        <h2 className="font-editorial text-lg font-semibold text-[#1D472D]">{title}</h2>
        {description && <p className="mt-1 text-xs leading-relaxed text-[#697166]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function DashboardRangeFilter({
  value,
  onChange,
  label = 'Trend period',
}: {
  value: DashboardRange;
  onChange: (range: DashboardRange) => void;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-[#E4E5DC] bg-[#F7F7F3] p-0.5">
      {(['7d', '30d', '90d'] as const).map((range) => (
        <button
          key={range}
          type="button"
          aria-pressed={value === range}
          onClick={() => onChange(range)}
          className={`min-h-8 rounded-md px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B] ${
            value === range ? 'bg-white text-[#1D472D] shadow-sm' : 'text-[#697166] hover:text-[#1D472D]'
          }`}
        >
          {range.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function InteractiveBarChart({
  title,
  description,
  data,
  primaryLabel,
  secondaryLabel,
  formatValue,
  accent = 'forest',
  period,
  onPeriodChange,
  periodLabel,
}: {
  title: string;
  description: string;
  data: TrendPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  formatValue: (value: number) => string;
  accent?: 'forest' | 'moss' | 'amber';
  period?: DashboardRange;
  onPeriodChange?: (range: DashboardRange) => void;
  periodLabel?: string;
}) {
  const titleId = useId();
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const maxValue = Math.max(
    1,
    ...data.flatMap((point) => [point.primaryValue, point.secondaryValue ?? 0])
  );
  const selected = data.find((point) => point.label === selectedLabel) ?? data[data.length - 1];
  const colors = {
    forest: { primary: '#285B3B', secondary: '#A8B58B' },
    moss: { primary: '#62734B', secondary: '#C4B987' },
    amber: { primary: '#B7791F', secondary: '#D8B66B' },
  }[accent];

  return (
    <section
      aria-labelledby={titleId}
      className="min-w-0 rounded-2xl border border-[#E4E5DC] bg-white p-4 shadow-[0_3px_14px_rgba(29,71,45,0.035)] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={titleId} className="font-editorial text-base font-semibold text-[#1D472D]">
            {title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#697166]">{description}</p>
        </div>
        {period && onPeriodChange && (
          <DashboardRangeFilter value={period} onChange={onPeriodChange} label={periodLabel} />
        )}
      </div>

      <div className="mt-5">
        {data.length === 0 ? (
          <p className="rounded-xl bg-[#F7F7F3] px-4 py-8 text-center text-sm text-[#697166]">
            No fixture records in this period.
          </p>
        ) : (
          <div
            role="group"
            aria-label={`${title} data points`}
            className="grid min-h-40 items-end gap-1.5 sm:gap-3"
            style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
          >
            {data.map((point) => {
              const isSelected = selected?.label === point.label;
              const primaryHeight =
                point.primaryValue === 0 ? 0 : Math.max(3, (point.primaryValue / maxValue) * 100);
              const secondaryValue = point.secondaryValue ?? 0;
              const secondaryHeight =
                secondaryValue === 0 ? 0 : Math.max(3, (secondaryValue / maxValue) * 100);
              return (
                <button
                  key={point.label}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${point.label}: ${primaryLabel} ${formatValue(point.primaryValue)}${
                    secondaryLabel
                      ? `, ${secondaryLabel} ${formatValue(point.secondaryValue ?? 0)}`
                      : ''
                  }`}
                  onClick={() => setSelectedLabel(point.label)}
                  className="group flex min-w-0 flex-col items-center justify-end gap-2 rounded-lg px-0.5 pb-1 text-[10px] text-[#697166] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B] sm:px-1"
                >
                  <span className="flex h-28 w-full items-end justify-center gap-1 border-b border-[#E8E8E1] bg-[linear-gradient(to_bottom,transparent_32%,#F2F2EC_33%,transparent_34%,transparent_65%,#F2F2EC_66%,transparent_67%)]">
                    <span
                      className="w-[36%] max-w-7 rounded-t-md transition-[height,opacity] group-hover:opacity-80"
                      style={{ height: `${primaryHeight}%`, backgroundColor: colors.primary }}
                    />
                    {secondaryLabel && (
                      <span
                        className="w-[36%] max-w-7 rounded-t-md transition-[height,opacity] group-hover:opacity-80"
                        style={{
                          height: `${secondaryHeight}%`,
                          backgroundColor: colors.secondary,
                        }}
                      />
                    )}
                  </span>
                  <span className={`max-w-full truncate ${isSelected ? 'font-semibold text-[#1D472D]' : ''}`}>
                    {point.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EFE8] pt-3">
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-[#697166]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-sm" style={{ backgroundColor: colors.primary }} />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-sm" style={{ backgroundColor: colors.secondary }} />
              {secondaryLabel}
            </span>
          )}
        </div>
        {selected && (
          <p role="status" className="text-right text-[11px] font-medium text-[#1D472D]">
            {selected.label}: {formatValue(selected.primaryValue)}
            {secondaryLabel && ` · ${formatValue(selected.secondaryValue ?? 0)}`}
          </p>
        )}
      </div>
    </section>
  );
}
