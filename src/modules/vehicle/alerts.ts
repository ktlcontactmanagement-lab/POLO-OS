import type { Settings } from '../../core/settings';
import type { Provenance } from '../../core/types';
import type { DtcSnapshot, ObdPhase } from '../obd/obdService';
import type { MonitorStatus } from '../obd/pids';
import { isStale, type VehicleSnapshot } from './vehicleData';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface TechnicalAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  provenance: Provenance;
}

export interface AlertInputs {
  snapshot: VehicleSnapshot;
  obdPhase: ObdPhase;
  monitor: MonitorStatus | null;
  dtcs: DtcSnapshot | null;
  thresholds: Settings['alerts'];
  now: number;
}

/**
 * Alertes techniques à titre INFORMATIF. Les seuils sont réglables et ne remplacent
 * ni les témoins du combiné d'instruments ni un diagnostic professionnel.
 * Seules des valeurs fraîches déclenchent une alerte.
 */
export function evaluateAlerts(input: AlertInputs): TechnicalAlert[] {
  const alerts: TechnicalAlert[] = [];
  const { snapshot, thresholds, now } = input;

  const coolant = snapshot.coolantTemp;
  if (coolant && !isStale('coolantTemp', coolant, now) && coolant.value >= thresholds.coolantHighC) {
    alerts.push({
      id: 'coolant-high',
      severity: 'critical',
      title: 'Température moteur élevée',
      detail: `Liquide de refroidissement à ${Math.round(coolant.value)} °C (seuil ${thresholds.coolantHighC} °C).`,
      provenance: coolant.provenance,
    });
  }

  const voltage = snapshot.adapterVoltage;
  if (voltage && !isStale('adapterVoltage', voltage, now)) {
    if (voltage.value < thresholds.voltageLowV) {
      alerts.push({
        id: 'voltage-low',
        severity: 'warning',
        title: 'Tension batterie basse',
        detail: `${voltage.value.toFixed(1)} V mesurés à la prise OBD (seuil ${thresholds.voltageLowV} V).`,
        provenance: voltage.provenance,
      });
    } else if (voltage.value > thresholds.voltageHighV) {
      alerts.push({
        id: 'voltage-high',
        severity: 'warning',
        title: 'Tension de charge élevée',
        detail: `${voltage.value.toFixed(1)} V mesurés à la prise OBD (seuil ${thresholds.voltageHighV} V).`,
        provenance: voltage.provenance,
      });
    }
  }

  const dtcProvenance = input.dtcs?.provenance ?? 'measured';
  if (input.monitor?.milOn) {
    alerts.push({
      id: 'mil-on',
      severity: 'critical',
      title: 'Témoin moteur allumé (MIL)',
      detail: 'Le calculateur signale un défaut lié aux émissions. Consultez les codes défaut.',
      provenance: dtcProvenance,
    });
  }

  const stored = input.dtcs?.stored.length ?? 0;
  const pending = input.dtcs?.pending.length ?? 0;
  if (stored > 0) {
    alerts.push({
      id: 'dtc-stored',
      severity: 'warning',
      title: `${stored} code${stored > 1 ? 's' : ''} défaut enregistré${stored > 1 ? 's' : ''}`,
      detail: input.dtcs!.stored.map((d) => d.code).join(', '),
      provenance: dtcProvenance,
    });
  }
  if (pending > 0) {
    alerts.push({
      id: 'dtc-pending',
      severity: 'info',
      title: `${pending} code${pending > 1 ? 's' : ''} en attente`,
      detail: input.dtcs!.pending.map((d) => d.code).join(', '),
      provenance: dtcProvenance,
    });
  }

  if (input.obdPhase === 'disconnected') {
    alerts.push({
      id: 'obd-lost',
      severity: 'info',
      title: 'Liaison OBD perdue',
      detail: 'Les données moteur ne sont plus actualisées. Reconnexion automatique en cours.',
      provenance: 'measured',
    });
  }

  const order: Record<AlertSeverity, number> = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}
