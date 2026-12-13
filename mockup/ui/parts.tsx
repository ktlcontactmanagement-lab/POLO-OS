import type { ComponentChildren } from 'preact';
import { Icon } from './icons';
import type { DataState } from '../model';

/**
 * Valeur de conduite. États :
 *  fresh → valeur normale ; stale → valeur atténuée + âge en ambre ;
 *  unavailable → « — » + raison ; error → « — » + pictogramme rouge + raison.
 * La simulation n'est PAS signalée ici : elle l'est une seule fois, dans la barre d'état.
 */
export function Metric({
  label,
  value,
  unit,
  extra,
  state = 'fresh',
  note,
  size = 'md',
}: {
  label: string;
  value?: string;
  unit?: string;
  extra?: ComponentChildren;
  state?: DataState;
  note?: string;
  size?: 'md' | 'sm';
}) {
  const missing = state === 'unavailable' || state === 'error';
  return (
    <div class={`metric metric--${state} metric--${size}`}>
      <div class="overline">{label}</div>
      <div class="metric__line">
        {missing ? (
          <span class="metric__dash">—</span>
        ) : (
          <>
            <span class="metric__value num">{value}</span>
            {unit && <span class="unit">{unit}</span>}
            {extra && <span class="metric__extra num">{extra}</span>}
          </>
        )}
      </div>
      {note && (
        <div class="metric__note">
          {state === 'error' && <Icon name="warn" size={14} />}
          {note}
        </div>
      )}
    </div>
  );
}

/** Échelle linéaire graduée « cadran à plat » : héritage analogique, lecture numérique. */
export function SpeedScale({ value, max = 160, width = 580 }: { value: number; max?: number; width?: number }) {
  // marge droite : la dernière graduation (160) reste lisible
  const x = (v: number) => (Math.min(v, max) / max) * (width - 18) + 1;
  const ticks = [];
  for (let v = 0; v <= max; v += 10) {
    const major = v % 20 === 0;
    ticks.push(
      <line key={v} x1={x(v)} x2={x(v)} y1={28} y2={major ? 16 : 22} stroke={v <= value ? '#D69A70' : major ? '#5A626C' : '#3A414A'} stroke-width={major ? 1.5 : 1} />,
    );
    if (major && v > 0)
      ticks.push(
        <text key={`t${v}`} x={x(v)} y={50} text-anchor="middle" class="scale__label">
          {v}
        </text>,
      );
  }
  return (
    <svg class="scale" width={width} height={56} viewBox={`0 0 ${width} 56`} aria-hidden="true">
      <defs>
        <linearGradient id="scale-fill" x1="0" x2="1">
          <stop offset="0" stop-color="#754B35" />
          <stop offset="1" stop-color="#B8734B" />
        </linearGradient>
      </defs>
      <line x1={0} x2={width} y1={30.5} y2={30.5} stroke="#2B323B" />
      <rect x={0} y={29} width={x(value)} height={3} fill="url(#scale-fill)" />
      {ticks}
      <line x1={x(value)} x2={x(value)} y1={8} y2={36} stroke="#F2F3F5" stroke-width={2} stroke-linecap="round" />
    </svg>
  );
}

/** Ligne d'horizon graduée, signature visuelle sous la Polo. */
export function Horizon({ class: cls, style }: { class?: string; style?: Record<string, string | number> }) {
  return (
    <div class={`horizon ${cls ?? ''}`} style={style} aria-hidden="true">
      <span class="horizon__line" />
      <span class="horizon__ticks" />
    </div>
  );
}

export function SectionTitle({ over, title, action }: { over: string; title?: string; action?: ComponentChildren }) {
  return (
    <div class="section-title">
      <div>
        <div class="overline">{over}</div>
        {title && <div class="section-title__title">{title}</div>}
      </div>
      {action}
    </div>
  );
}
