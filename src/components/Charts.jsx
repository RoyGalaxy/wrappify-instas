import React, { useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { DAYS, fmt, fmtHour, fmtHourLong, peakOf, safeHref } from '../utils/format.js';

export function LineChart({ series, labels, area = true, ariaLabel = 'Trend chart' }) {
  const [hover, setHover] = useState(null);
  const isMobile = useMediaQuery('(max-width: 639px)');

  if (!labels.length) {
    return (
      <EmptyState
        title="No monthly timeline data"
        description="This export does not contain timestamped activity for this series."
        isCompact
      />
    );
  }

  const w = isMobile ? 420 : 740;
  const h = isMobile ? 230 : 264;
  const padL = isMobile ? 48 : 64;
  const padR = isMobile ? 14 : 28;
  const padT = 16;
  const padB = isMobile ? 30 : 34;
  const labelFontSize = isMobile ? 12 : 14;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxVal = Math.max(1, ...series.flatMap((s) => s.values));
  const pow = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceMax = Math.max(1, Math.ceil(maxVal / pow) * pow);
  const xAt = (i) => (labels.length <= 1 ? padL + innerW / 2 : padL + (i / (labels.length - 1)) * innerW);
  const yAt = (v) => padT + innerH - (v / niceMax) * innerH;
  const step = Math.max(1, Math.ceil(labels.length / (isMobile ? 4 : 8)));

  return (
    <VStack gap={2}>
      <svg className="chart-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={ariaLabel}>
        {[0, 1, 2, 3, 4].map((i) => {
          const val = Math.round((niceMax * i) / 4);
          const y = yAt(val);
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="var(--color-border)"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                fill="var(--color-text-secondary)"
                fontSize={labelFontSize}
                fontFamily="var(--font-family-code)"
                textAnchor="end"
              >
                {fmt(val)}
              </text>
            </g>
          );
        })}

        {labels.map((lbl, i) => {
          if (i % step !== 0 && i !== labels.length - 1) return null;
          const anchor = i === labels.length - 1 ? 'end' : i === 0 ? 'start' : 'middle';
          return (
            <text
              key={`${lbl}-${i}`}
              x={xAt(i)}
              y={h - 6}
              fill="var(--color-text-secondary)"
              fontSize={labelFontSize}
              fontFamily="var(--font-family-code)"
              textAnchor={anchor}
            >
              {lbl}
            </text>
          );
        })}

        {series.map((s, idx) => {
          const pts = s.values.map((v, i) => [xAt(i), yAt(v)]);
          let dLine = '';
          pts.forEach(([x, y], i) => {
            if (i === 0) dLine += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
            else {
              const [px, py] = pts[i - 1];
              const cx = (px + x) / 2;
              dLine += ` C ${cx.toFixed(1)} ${py.toFixed(1)}, ${cx.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
            }
          });
          const dArea =
            idx === 0 && area && pts.length > 1
              ? `${dLine} L ${pts[pts.length - 1][0].toFixed(1)} ${(padT + innerH).toFixed(1)} L ${pts[0][0].toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
              : null;

          return (
            <g key={s.name}>
              {dArea ? <path d={dArea} fill={s.color} fillOpacity="0.07" /> : null}
              <path d={dLine} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
              {pts.map(([x, y], i) => {
                const tip = `${labels[i]} · ${s.name}: ${fmt(s.values[i])}`;
                return (
                  <g key={`${s.name}-${i}`}>
                    <circle
                      className="chart-dot"
                      cx={x}
                      cy={y}
                      r={isMobile ? 4 : 3}
                      fill="var(--color-background-card)"
                      stroke={s.color}
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={isMobile ? 14 : 8}
                      fill="transparent"
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setHover(tip)}
                      onMouseLeave={() => setHover(null)}
                      onClick={() => setHover(tip)}
                    >
                      <title>{tip}</title>
                    </circle>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>

      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
        <HStack gap={4} wrap="wrap">
          {series.length > 1
            ? series.map((s) => (
                <HStack key={s.name} gap={1.5} vAlign="center">
                  <span className="legend-dot" style={{ background: s.color }} />
                  <Text type="supporting" color="secondary">{s.name}</Text>
                </HStack>
              ))
            : <Text type="supporting" color="secondary">{series[0]?.name}</Text>}
        </HStack>
        <Text type="supporting" color={hover ? 'primary' : 'secondary'} hasTabularNumbers>
          {hover || (isMobile ? 'Tap any point for exact count' : 'Hover any point for exact count')}
        </Text>
      </HStack>
    </VStack>
  );
}

export function BarChart({ items, color = 'var(--series-1)', ariaLabel = 'Bar chart', valueSuffix = '' }) {
  const [hover, setHover] = useState(null);
  const isMobile = useMediaQuery('(max-width: 639px)');

  if (!items.length) {
    return (
      <EmptyState
        title="No chart entries"
        description="No records found in this time window."
        isCompact
      />
    );
  }

  const w = isMobile ? 420 : 740;
  const h = isMobile ? 210 : 220;
  const padL = isMobile ? 48 : 64;
  const padR = isMobile ? 14 : 28;
  const padT = 14;
  const padB = isMobile ? 30 : 34;
  const labelFontSize = isMobile ? 12 : 14;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const barSlot = innerW / Math.max(1, items.length);
  const barW = Math.max(6, Math.min(84, barSlot * 0.62));
  const step = Math.max(1, Math.ceil(items.length / (isMobile ? 4 : 8)));

  return (
    <VStack gap={2}>
      <svg className="chart-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={ariaLabel}>
        {[0, 1, 2, 3].map((i) => {
          const val = Math.round((maxVal * i) / 3);
          const y = padT + innerH - (val / maxVal) * innerH;
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--color-border)" />
              <text
                x={padL - 8}
                y={y + 4}
                fill="var(--color-text-secondary)"
                fontSize={labelFontSize}
                fontFamily="var(--font-family-code)"
                textAnchor="end"
              >
                {fmt(val)}{valueSuffix}
              </text>
            </g>
          );
        })}

        {items.map((it, idx) => {
          const bh = Math.max(2, (it.value / maxVal) * innerH);
          const x = padL + idx * barSlot + (barSlot - barW) / 2;
          const y = padT + innerH - bh;
          const isPeak = it.value === maxVal;
          const tip = `${it.label}: ${fmt(it.value)}${valueSuffix}`;
          return (
            <g key={`${it.label}-${idx}`}>
              <rect
                className="chart-bar"
                x={x}
                y={y}
                width={barW}
                height={bh}
                rx="3"
                fill={isPeak ? color : 'var(--series-3)'}
                onMouseEnter={() => setHover(tip)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover(tip)}
              >
                <title>{tip}</title>
              </rect>
              {(idx % step === 0 || idx === items.length - 1) && (
                <text
                  x={x + barW / 2}
                  y={h - 6}
                  fill="var(--color-text-secondary)"
                  fontSize={labelFontSize}
                  fontFamily="var(--font-family-code)"
                  textAnchor="middle"
                >
                  {it.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <HStack hAlign="end">
        <Text type="supporting" color={hover ? 'primary' : 'secondary'} hasTabularNumbers>
          {hover || (isMobile ? 'Tap any bar for exact count' : 'Hover any bar for exact count')}
        </Text>
      </HStack>
    </VStack>
  );
}

const HEAT_STOPS = [
  'var(--color-background-muted)',
  'color-mix(in srgb, var(--series-1) 18%, transparent)',
  'color-mix(in srgb, var(--series-1) 38%, transparent)',
  'color-mix(in srgb, var(--series-1) 62%, transparent)',
  'var(--series-1)',
];

function colorForHeat(v, maxVal) {
  if (v <= 0) return HEAT_STOPS[0];
  const r = v / maxVal;
  if (r < 0.2) return HEAT_STOPS[1];
  if (r < 0.45) return HEAT_STOPS[2];
  if (r < 0.72) return HEAT_STOPS[3];
  return HEAT_STOPS[4];
}

export function Heatmap({ matrix, unitLabel, tzLabel }) {
  const [hover, setHover] = useState(null);
  const flat = matrix?.flat?.() || [];

  if (!flat.length || flat.every((v) => v === 0)) {
    return (
      <EmptyState
        title="No activity timestamps"
        description={`No ${unitLabel} timestamps were found in your export.`}
        isCompact
      />
    );
  }

  const maxVal = Math.max(1, ...flat);
  const peak = peakOf(matrix);

  return (
    <VStack gap={3}>
      <section className="heatmap-scroll">
        <section className="heatmap-grid">
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="hm-hour">
              {h % 3 === 0 ? fmtHour(h) : ''}
            </span>
          ))}
          {Array.from({ length: 7 }, (_, d) => (
            <React.Fragment key={d}>
              <span className="hm-day">{DAYS[d]}</span>
              {Array.from({ length: 24 }, (_, h) => {
                const val = matrix[d]?.[h] || 0;
                const tip = `${DAYS[d]} ${fmtHourLong(h)} ${tzLabel} · ${fmt(val)} ${unitLabel}`;
                return (
                  <span
                    key={`${d}-${h}`}
                    className={hover === tip ? 'hm-cell active' : 'hm-cell'}
                    style={{ background: colorForHeat(val, maxVal) }}
                    title={tip}
                    onMouseEnter={() => setHover(tip)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => setHover(tip)}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </section>
      </section>

      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Text type="supporting" color={hover ? 'primary' : 'secondary'} hasTabularNumbers>
          {hover || `Peak: ${DAYS[peak.day]} ${fmtHourLong(peak.hour)} ${tzLabel} (${fmt(peak.count)} ${unitLabel})`}
        </Text>
        <HStack gap={1} vAlign="center">
          <Text type="supporting" color="secondary">Less</Text>
          {HEAT_STOPS.map((c, i) => (
            <span key={i} className="hm-swatch" style={{ background: c }} />
          ))}
          <Text type="supporting" color="secondary">More</Text>
        </HStack>
      </HStack>
    </VStack>
  );
}

export function RankList({ items, muted = false }) {
  if (!items.length) {
    return <Text type="supporting" color="secondary">No entries found</Text>;
  }
  const maxVal = Math.max(1, ...items.map((i) => i.count));

  return (
    <VStack gap={3}>
      {items.map((it, idx) => {
        const pct = Math.max(2, (it.count / maxVal) * 100);
        const href = safeHref(it.href);
        return (
          <VStack key={`${it.label}-${idx}`} gap={1}>
            <HStack hAlign="between" vAlign="center" gap={2}>
              {href ? (
                <Link href={href} isExternalLink type="supporting" color="primary">
                  {it.label}
                </Link>
              ) : (
                <Text type="supporting" color="primary" maxLines={1}>
                  {it.label}
                </Text>
              )}
              <Text type="code" color="secondary" size="xsm" hasTabularNumbers>
                {it.valText ?? fmt(it.count)}
              </Text>
            </HStack>
            <span className="bar-track">
              <span
                className={muted ? 'bar-fill muted' : 'bar-fill'}
                style={{ width: `${pct.toFixed(1)}%`, display: 'block' }}
              />
            </span>
          </VStack>
        );
      })}
    </VStack>
  );
}

export function SplitBar({ pct, compact = false, title }) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  return (
    <span className={compact ? 'split-bar compact' : 'split-bar'} title={title}>
      <span className="split-seg-a" style={{ width: `${clamped.toFixed(1)}%` }} />
      <span className="split-seg-b" style={{ width: `${(100 - clamped).toFixed(1)}%` }} />
    </span>
  );
}

export function MetricFigure({ label, value, note }) {
  return (
    <VStack gap={1}>
      <Text type="supporting" color="secondary">{label}</Text>
      <Text type="code" size="2xl" weight="semibold" hasTabularNumbers color="primary">
        {value}
      </Text>
      {note ? (
        <Text type="supporting" color="secondary">{note}</Text>
      ) : null}
    </VStack>
  );
}
