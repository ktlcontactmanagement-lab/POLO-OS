import { Icon } from '../ui/icons';
import { PIDS, useMockup } from '../model';

/**
 * Diagnostic : liaison, tableau des mesures (valeur, unité, provenance, âge) et codes défaut.
 * Lecture seule affirmée ; aucun bouton d'effacement.
 */
export function Diagnostic() {
  const { scenario } = useMockup();
  const sim = scenario === 'sim';
  return (
    <div class="diag">
      <section class="diag__link">
        <span class={`diag__icon ${sim ? 'diag__icon--sim' : 'diag__icon--off'}`}>
          <Icon name="obd" size={26} />
        </span>
        <div>
          <div class="diag__title">{sim ? 'Adaptateur simulé' : 'Aucun adaptateur connecté'}</div>
          <div class="caption">
            {sim ? 'Protocole ISO 9141-2 (hypothèse) · lecture seule' : 'ELM327 Bluetooth attendu · protocole à confirmer sur le véhicule'}
          </div>
        </div>
        <button class="btn btn--secondary diag__btn">{sim ? 'Reconnecter' : 'Rechercher'}</button>
      </section>
      <section class="diag__table" aria-label="Mesures OBD-II">
        <div class="trow trow--head">
          <span>Mesure</span>
          <span class="t-right">Valeur</span>
          <span>Source</span>
          <span class="t-right">Âge</span>
        </div>
        {PIDS.map((r) => (
          <div key={r.pid} class={`trow trow--${sim ? r.state : 'unavailable'}`}>
            <span class="trow__label">
              {r.label}
              <span class="trow__pid num">{r.pid}</span>
            </span>
            <span class="t-right trow__value num">
              {sim && r.value ? (
                <>
                  {r.value}
                  <span class="unit">{r.unit}</span>
                </>
              ) : (
                '—'
              )}
            </span>
            <span class="trow__src">
              {!sim
                ? 'Non connecté'
                : r.state === 'error'
                  ? (
                      <span class="trow__err">
                        <Icon name="warn" size={14} />
                        {r.note}
                      </span>
                    )
                  : r.state === 'unavailable'
                    ? r.note
                    : 'Simulé'}
            </span>
            <span class={`t-right trow__age num ${sim && r.state === 'stale' ? 'trow__age--stale' : ''}`}>
              {sim && r.age ? r.age : ''}
            </span>
          </div>
        ))}
      </section>
      <aside class="diag__dtc">
        <div class="overline">Codes défaut · mode 03</div>
        <div class="diag__dtc-count num">{sim ? '0' : '—'}</div>
        <div class="diag__dtc-text">{sim ? 'Aucun code mémorisé' : 'Lecture impossible sans adaptateur'}</div>
        <div class="diag__ro">
          <Icon name="check" size={18} />
          <span>
            Lecture seule. L’effacement des codes (mode 04) et toute écriture dans les calculateurs sont exclus de cette
            version.
          </span>
        </div>
      </aside>
    </div>
  );
}
