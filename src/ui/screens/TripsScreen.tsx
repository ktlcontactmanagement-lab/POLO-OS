import { useEffect, useRef, useState } from 'preact/hooks';
import { errorMessage } from '../../core/logger';
import { projectToBox } from '../../modules/location/geo';
import { tripDistanceM, tripDurationMs, type TrackPoint, type TripRecord } from '../../modules/trips/model';
import { Icon } from '../components/Icon';
import { Button, Card, ConfirmDialog, EmptyState, KeyValue, Notice, ProvenanceBadge, type ConfirmDialogProps } from '../components/primitives';
import { fileStamp, formatDistance, formatDuration, formatNumber, formatShortDate, formatTimeOfDay } from '../format';
import { navigate, useKernel, useNow, useStore } from '../hooks';

const STATUS_LABEL: Record<TripRecord['status'], string> = {
  recording: 'En cours',
  completed: 'Terminé',
  interrupted: 'Interrompu',
};

const END_REASON: Record<NonNullable<TripRecord['endReason']>, string> = {
  manual: 'Arrêt manuel',
  'auto-stop': 'Arrêt automatique (immobilisation)',
  'source-changed': 'Source de position changée',
  recovered: 'Application fermée pendant le trajet',
  'recording-disabled': 'Enregistrement désactivé',
};

type Feedback = { tone: 'positive' | 'critical' | 'info'; text: string } | null;

function useTrips(): { trips: TripRecord[] | null; error: string | null } {
  const kernel = useKernel();
  const revision = useStore(kernel.recorder.revision);
  const [trips, setTrips] = useState<TripRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    kernel.repo
      .listTrips()
      .then((t) => !cancelled && setTrips(t))
      .catch((e: unknown) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [kernel, revision]);
  return { trips, error };
}

function TripBadges({ trip }: { trip: TripRecord }) {
  return (
    <span class="p-row" style={{ gap: '0.4rem' }}>
      <ProvenanceBadge provenance={trip.provenance} compact />
      {trip.status !== 'completed' ? (
        <span class={`p-badge ${trip.status === 'recording' ? 'p-badge--critical' : 'p-badge--neutral'}`}>{STATUS_LABEL[trip.status]}</span>
      ) : null}
      {!trip.trackStored ? <span class="p-badge p-badge--neutral">Sans tracé</span> : null}
    </span>
  );
}

export function TripsScreen() {
  const kernel = useKernel();
  const now = useNow(1000);
  const active = useStore(kernel.recorder.state, (s) => s.active);
  const { trips, error } = useTrips();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [confirm, setConfirm] = useState<Omit<ConfirmDialogProps, 'onCancel'> | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const run = async (fn: () => Promise<string>) => {
    try {
      setFeedback({ tone: 'positive', text: await fn() });
    } catch (e) {
      setFeedback({ tone: 'critical', text: errorMessage(e) });
    }
  };

  const onImport = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    await run(async () => {
      const r = await kernel.importTrips(await file.text());
      return `Import : ${r.imported} trajet(s) ajouté(s), ${r.duplicates} doublon(s) ignoré(s), ${r.invalid} entrée(s) invalide(s).`;
    });
  };

  const list = trips ?? [];
  const displayed = list.map((t) => (active && t.id === active.id ? active : t));

  return (
    <div>
      <div class="p-screen__header">
        <div>
          <h1 class="p-screen__title">Trajets</h1>
          <div class="p-screen__subtitle">
            {trips === null ? 'Chargement…' : `${list.length} trajet${list.length > 1 ? 's' : ''} · stockés uniquement sur cet appareil`}
          </div>
        </div>
        <div class="p-actions">
          <Button icon="download" onClick={() => run(() => kernel.exportTrips('all', 'json', fileStamp(Date.now())))} disabled={!list.length} testId="export-json">
            JSON
          </Button>
          <Button icon="download" onClick={() => run(() => kernel.exportTrips('all', 'gpx', fileStamp(Date.now())))} disabled={!list.length} testId="export-gpx">
            GPX
          </Button>
          <Button icon="upload" onClick={() => fileInput.current?.click()} testId="import">
            Importer
          </Button>
          <Button
            icon="trash"
            variant="danger"
            label="Supprimer tout l’historique"
            disabled={!list.length}
            onClick={() =>
              setConfirm({
                title: 'Supprimer tout l’historique ?',
                body: `${list.length} trajet(s) et leurs tracés seront définitivement supprimés de cet appareil. Exportez-les d’abord si vous souhaitez les conserver.`,
                confirmLabel: 'Tout supprimer',
                danger: true,
                onConfirm: () => {
                  setConfirm(null);
                  void run(async () => {
                    await kernel.deleteAllTrips();
                    return 'Historique supprimé.';
                  });
                },
              })
            }
            testId="delete-all"
          />
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={onImport} data-testid="import-input" />
        </div>
      </div>

      {feedback ? (
        <div style={{ marginBottom: 'var(--p-space-md)' }}>
          <Notice tone={feedback.tone} icon={feedback.tone === 'critical' ? 'alert' : 'check'} testId="trips-feedback">
            {feedback.text}
          </Notice>
        </div>
      ) : null}
      {error ? <Notice tone="critical">{error}</Notice> : null}

      {trips !== null && list.length === 0 ? (
        <Card>
          <EmptyState
            icon="route"
            title="Aucun trajet enregistré"
            body="Démarrez un trajet depuis l’accueil, ou activez le démarrage automatique dans Réglages > Trajets."
          />
        </Card>
      ) : (
        <div class="p-list" data-testid="trips-list">
          {displayed.map((trip) => (
            <button key={trip.id} type="button" class="p-list__item" onClick={() => navigate({ screen: 'trip', param: trip.id })} data-testid="trip-row">
              <div style={{ minWidth: 0 }}>
                <div class="p-list__title">
                  {formatShortDate(trip.startedAt)} · {formatTimeOfDay(trip.startedAt)}
                  {trip.endedAt ? ` – ${formatTimeOfDay(trip.endedAt)}` : ''}
                </div>
                <div class="p-list__subtitle p-row">
                  <span>{formatDuration(tripDurationMs(trip, now))}</span>
                  <TripBadges trip={trip} />
                </div>
              </div>
              <div class="p-list__metric p-num">{formatDistance(tripDistanceM(trip))}</div>
              <Icon name="chevronRight" class="p-list__chevron" />
            </button>
          ))}
        </div>
      )}
      {confirm ? <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} /> : null}
    </div>
  );
}

function TripTrace({ points, simulated }: { points: TrackPoint[]; simulated: boolean }) {
  const W = 560;
  const H = 360;
  const projected = projectToBox(points, W, H, 24);
  const d = projected.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const first = projected[0];
  const last = projected[projected.length - 1];
  return (
    <svg class={`p-trace${simulated ? ' p-trace--simulated' : ''}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Tracé du trajet" data-testid="trip-trace">
      <path class="p-trace__path" d={d} />
      {first ? <circle class="p-trace__start" cx={first.x} cy={first.y} r="7" /> : null}
      {last ? <circle class="p-trace__end" cx={last.x} cy={last.y} r="7" /> : null}
    </svg>
  );
}

export function TripDetailScreen({ id }: { id: string }) {
  const kernel = useKernel();
  const now = useNow(1000);
  const revision = useStore(kernel.recorder.revision);
  const active = useStore(kernel.recorder.state, (s) => s.active);
  const [trip, setTrip] = useState<TripRecord | null | undefined>(undefined);
  const [points, setPoints] = useState<TrackPoint[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const t = await kernel.repo.getTrip(id);
      const p = t ? await kernel.repo.getPoints(id) : [];
      if (!cancelled) {
        setTrip(t ?? null);
        setPoints(p);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kernel, id, revision]);

  if (trip === undefined) return <div class="p-muted">Chargement…</div>;
  if (trip === null) {
    return (
      <Card>
        <EmptyState icon="route" title="Trajet introuvable" action={<Button onClick={() => navigate({ screen: 'trips' })}>Retour aux trajets</Button>} />
      </Card>
    );
  }
  const live = active && active.id === trip.id ? active : trip;
  const run = async (fn: () => Promise<string>) => {
    try {
      setFeedback({ tone: 'positive', text: await fn() });
    } catch (e) {
      setFeedback({ tone: 'critical', text: errorMessage(e) });
    }
  };

  return (
    <div>
      <div class="p-screen__header">
        <div class="p-row">
          <Button icon="chevronLeft" variant="ghost" label="Retour" onClick={() => navigate({ screen: 'trips' })} testId="trip-back" />
          <div>
            <h1 class="p-screen__title">
              {formatShortDate(live.startedAt)} · {formatTimeOfDay(live.startedAt)}
            </h1>
            <div class="p-screen__subtitle p-row">
              {STATUS_LABEL[live.status]}
              <TripBadges trip={live} />
            </div>
          </div>
        </div>
        <div class="p-actions">
          <Button icon="download" onClick={() => run(() => kernel.exportTrips([live.id], 'gpx', fileStamp(live.startedAt)))} testId="trip-export-gpx">
            GPX
          </Button>
          <Button icon="download" onClick={() => run(() => kernel.exportTrips([live.id], 'json', fileStamp(live.startedAt)))} testId="trip-export-json">
            JSON
          </Button>
          <Button icon="trash" variant="danger" label="Supprimer ce trajet" onClick={() => setConfirmDelete(true)} disabled={live.status === 'recording'} testId="trip-delete" />
        </div>
      </div>
      {feedback ? (
        <div style={{ marginBottom: 'var(--p-space-md)' }}>
          <Notice tone={feedback.tone} icon={feedback.tone === 'critical' ? 'alert' : 'check'}>
            {feedback.text}
          </Notice>
        </div>
      ) : null}
      {live.provenance === 'simulated' ? (
        <div style={{ marginBottom: 'var(--p-space-md)' }}>
          <Notice tone="simulated" icon="flask">
            Trajet produit par l’itinéraire simulé : il ne correspond à aucun déplacement réel.
          </Notice>
        </div>
      ) : null}
      <div class="p-trip">
        <Card title="Tracé" icon="route">
          {points.length >= 2 ? (
            <TripTrace points={points} simulated={live.provenance === 'simulated'} />
          ) : (
            <EmptyState
              icon="pin"
              title={live.trackStored ? 'Tracé insuffisant' : 'Tracé non enregistré'}
              body={live.trackStored ? 'Moins de deux positions enregistrées pour ce trajet.' : 'L’enregistrement des coordonnées était désactivé (Réglages > Trajets).'}
            />
          )}
          <span class="p-faint">Représentation sans fond de carte (fonctionnement hors ligne).</span>
        </Card>
        <Card title="Résumé" icon="info">
          <KeyValue label="Distance totale" value={<span class="p-num">{formatDistance(tripDistanceM(live))}</span>} testId="detail-distance" />
          <KeyValue label="dont mesurée (GPS)" value={<span class="p-num">{formatDistance(live.distance.measuredM)}</span>} />
          <KeyValue
            label="dont estimée (coupures)"
            value={<span class="p-num">{live.distance.estimatedGapM > 0 ? formatDistance(live.distance.estimatedGapM) : '—'}</span>}
          />
          <KeyValue label="Durée" value={<span class="p-num">{formatDuration(tripDurationMs(live, now))}</span>} />
          <KeyValue label="Temps en mouvement" value={<span class="p-num">{formatDuration(live.movingTimeMs)}</span>} />
          <KeyValue label="Vitesse max. (GPS)" value={<span class="p-num">{live.maxSpeedKmh !== null ? `${formatNumber(live.maxSpeedKmh)} km/h` : '—'}</span>} />
          <KeyValue label="Positions" value={<span class="p-num">{`${formatNumber(live.fixCount)} reçues · ${formatNumber(points.length)} enregistrées`}</span>} />
          <KeyValue label="Fin" value={live.endReason ? END_REASON[live.endReason] : '—'} />
          <KeyValue label="Identifiant" value={<span class="p-faint">{live.id}</span>} />
        </Card>
      </div>
      {confirmDelete ? (
        <ConfirmDialog
          title="Supprimer ce trajet ?"
          body="Le trajet et son tracé seront définitivement supprimés de cet appareil."
          confirmLabel="Supprimer"
          danger
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            kernel
              .deleteTrip(live.id)
              .then(() => navigate({ screen: 'trips' }))
              .catch((e: unknown) => setFeedback({ tone: 'critical', text: errorMessage(e) }));
          }}
        />
      ) : null}
    </div>
  );
}
