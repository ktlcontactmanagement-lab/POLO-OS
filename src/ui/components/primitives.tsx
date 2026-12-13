import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { LinkState, Provenance, Reading } from '../../core/types';
import { formatAge, formatNumber } from '../format';
import { Icon, type IconName } from './Icon';

// --- Bouton -------------------------------------------------------------------

export interface ButtonProps {
  children?: ComponentChildren;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  label?: string;
  testId?: string;
  wide?: boolean;
}

export function Button({ children, icon, variant = 'secondary', size = 'md', onClick, disabled, label, testId, wide }: ButtonProps) {
  return (
    <button
      type="button"
      class={`p-btn p-btn--${variant} p-btn--${size}${wide ? ' p-btn--wide' : ''}${!children ? ' p-btn--icon' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      data-testid={testId}
    >
      {icon ? <Icon name={icon} size="1.375rem" /> : null}
      {children ? <span>{children}</span> : null}
    </button>
  );
}

// --- Carte --------------------------------------------------------------------

export interface CardProps {
  title?: string;
  icon?: IconName;
  action?: ComponentChildren;
  children?: ComponentChildren;
  class?: string;
  onClick?: () => void;
  testId?: string;
}

export function Card({ title, icon, action, children, class: className, onClick, testId }: CardProps) {
  const header =
    title || action ? (
      <header class="p-card__header">
        {title ? (
          <h2 class="p-card__title">
            {icon ? <Icon name={icon} size="1.125rem" /> : null}
            {title}
          </h2>
        ) : (
          <span />
        )}
        {action}
      </header>
    ) : null;
  if (onClick) {
    return (
      <button type="button" class={`p-card p-card--interactive${className ? ` ${className}` : ''}`} onClick={onClick} data-testid={testId}>
        {header}
        {children}
      </button>
    );
  }
  return (
    <section class={`p-card${className ? ` ${className}` : ''}`} data-testid={testId}>
      {header}
      {children}
    </section>
  );
}

// --- États de liaison ---------------------------------------------------------

export type Tone = 'positive' | 'warning' | 'critical' | 'info' | 'neutral' | 'simulated';

export const LINK_LABEL: Record<LinkState, string> = {
  connected: 'Connecté',
  connecting: 'Connexion…',
  degraded: 'Dégradé',
  disconnected: 'Déconnecté',
  error: 'Erreur',
  unavailable: 'Indisponible',
  disabled: 'Désactivé',
  idle: 'En attente',
};

export function linkTone(state: LinkState): Tone {
  switch (state) {
    case 'connected':
      return 'positive';
    case 'connecting':
      return 'info';
    case 'degraded':
    case 'disconnected':
      return 'warning';
    case 'error':
      return 'critical';
    default:
      return 'neutral';
  }
}

export function StatusDot({ tone }: { tone: Tone }) {
  return <span class={`p-dot p-dot--${tone}`} aria-hidden="true" />;
}

export function StatusPill({ icon, label, state, simulated, testId }: { icon: IconName; label: string; state: LinkState; simulated?: boolean; testId?: string }) {
  const tone = simulated && state === 'connected' ? 'simulated' : linkTone(state);
  return (
    <span class={`p-pill p-pill--${tone}`} data-testid={testId} data-state={state} title={`${label} : ${LINK_LABEL[state]}`}>
      <Icon name={icon} size="1.125rem" />
      <span class="p-pill__label">{label}</span>
      <StatusDot tone={tone} />
    </span>
  );
}

// --- Provenance -----------------------------------------------------------------

export function ProvenanceBadge({ provenance, compact }: { provenance: Provenance; compact?: boolean }) {
  if (provenance === 'measured') return null;
  const label = provenance === 'simulated' ? (compact ? 'SIM' : 'Simulation') : compact ? 'EST.' : 'Estimation';
  return (
    <span class={`p-badge p-badge--${provenance}`} data-testid={`badge-${provenance}`}>
      {provenance === 'simulated' ? <Icon name="flask" size="0.875rem" /> : null}
      {label}
    </span>
  );
}

export function SourceChip({ label, active }: { label: string; active?: boolean }) {
  return <span class={`p-chip${active ? ' p-chip--active' : ''}`}>{label}</span>;
}

// --- Tuile de valeur ------------------------------------------------------------

export type ValueState = 'ok' | 'stale' | 'unsupported' | 'unavailable';

export interface ValueTileProps {
  label: string;
  reading?: Reading | undefined;
  unit?: string;
  decimals?: number;
  state: ValueState;
  /** Texte affiché quand la valeur est indisponible (raison explicite). */
  reason?: string;
  now: number;
  icon?: IconName;
  testId?: string;
}

export function ValueTile({ label, reading, unit, decimals = 0, state, reason, now, icon, testId }: ValueTileProps) {
  const showValue = reading && (state === 'ok' || state === 'stale');
  return (
    <div class={`p-tile p-tile--${state}`} data-testid={testId} data-state={state}>
      <div class="p-tile__label">
        {icon ? <Icon name={icon} size="1rem" /> : null}
        {label}
      </div>
      {showValue ? (
        <div class="p-tile__value">
          <span class="p-num">{formatNumber(reading.value, decimals)}</span>
          <span class="p-tile__unit">{unit ?? reading.unit}</span>
        </div>
      ) : (
        <div class="p-tile__value p-tile__value--empty">—</div>
      )}
      <div class="p-tile__meta">
        {showValue ? (
          <>
            <ProvenanceBadge provenance={reading.provenance} compact />
            {state === 'stale' ? <span class="p-tile__age">{formatAge(now - reading.timestamp)}</span> : null}
          </>
        ) : (
          <span class="p-tile__reason">{state === 'unsupported' ? 'Non pris en charge par le calculateur' : (reason ?? 'Indisponible')}</span>
        )}
      </div>
    </div>
  );
}

// --- Contrôles de réglage -------------------------------------------------------

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  testId,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  testId?: string;
}) {
  return (
    <div class="p-segmented" role="radiogroup" aria-label={label} data-testid={testId}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          class={`p-segmented__item${o.value === value ? ' p-segmented__item--on' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, testId }: { checked: boolean; onChange: (v: boolean) => void; label: string; testId?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} class={`p-toggle${checked ? ' p-toggle--on' : ''}`} onClick={() => onChange(!checked)} data-testid={testId}>
      <span class="p-toggle__thumb" />
    </button>
  );
}

export function Stepper({ value, onChange, step, min, max, unit, decimals = 0, label }: { value: number; onChange: (v: number) => void; step: number; min: number; max: number; unit: string; decimals?: number; label: string }) {
  const clamp = (v: number) => Math.min(max, Math.max(min, +v.toFixed(4)));
  return (
    <div class="p-stepper" aria-label={label}>
      <Button icon="minus" label={`Diminuer ${label}`} onClick={() => onChange(clamp(value - step))} disabled={value <= min} />
      <span class="p-stepper__value p-num">
        {formatNumber(value, decimals)} <span class="p-stepper__unit">{unit}</span>
      </span>
      <Button icon="plus" label={`Augmenter ${label}`} onClick={() => onChange(clamp(value + step))} disabled={value >= max} />
    </div>
  );
}

export function SettingRow({ title, description, children, testId }: { title: string; description?: string; children: ComponentChildren; testId?: string }) {
  return (
    <div class="p-setting" data-testid={testId}>
      <div class="p-setting__text">
        <div class="p-setting__title">{title}</div>
        {description ? <div class="p-setting__desc">{description}</div> : null}
      </div>
      <div class="p-setting__control">{children}</div>
    </div>
  );
}

// --- États vides, notices, dialogue ---------------------------------------------

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ComponentChildren }) {
  return (
    <div class="p-empty">
      <Icon name={icon} size="2.25rem" />
      <div class="p-empty__title">{title}</div>
      {body ? <div class="p-empty__body">{body}</div> : null}
      {action}
    </div>
  );
}

export function Notice({ tone = 'info', icon = 'info', children, testId }: { tone?: Tone; icon?: IconName; children: ComponentChildren; testId?: string }) {
  return (
    <div class={`p-notice p-notice--${tone}`} role={tone === 'critical' ? 'alert' : 'status'} data-testid={testId}>
      <Icon name={icon} size="1.25rem" />
      <div>{children}</div>
    </div>
  );
}

export interface ConfirmDialogProps {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, body, confirmLabel, danger, onConfirm, onCancel }: ConfirmDialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div class="p-scrim" onClick={onCancel}>
      <div class="p-dialog" role="dialog" aria-modal="true" aria-label={title} ref={ref} onClick={(e) => e.stopPropagation()} data-testid="confirm-dialog">
        <h2 class="p-dialog__title">{title}</h2>
        <p class="p-dialog__body">{body}</p>
        <div class="p-dialog__actions">
          <Button onClick={onCancel} size="lg">
            Annuler
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} size="lg" testId="confirm-action">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; icon?: IconName }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div class="p-tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={t.id === value} class={`p-tabs__tab${t.id === value ? ' p-tabs__tab--on' : ''}`} onClick={() => onChange(t.id)}>
          {t.icon ? <Icon name={t.icon} size="1.25rem" /> : null}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function KeyValue({ label, value, testId }: { label: string; value: ComponentChildren; testId?: string }) {
  return (
    <div class="p-kv" data-testid={testId}>
      <span class="p-kv__label">{label}</span>
      <span class="p-kv__value">{value}</span>
    </div>
  );
}
