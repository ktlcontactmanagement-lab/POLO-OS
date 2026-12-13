/**
 * Codes défaut (DTC) OBD-II — format SAE J2012 / ISO 15031-6.
 */

export interface DiagnosticTroubleCode {
  code: string;
  system: 'Groupe motopropulseur' | 'Châssis' | 'Carrosserie' | 'Réseau';
  /** Générique (normalisé) ou spécifique constructeur. */
  scope: 'generic' | 'manufacturer';
  /** Description générique si connue ; `null` sinon (ne jamais inventer). */
  description: string | null;
}

const SYSTEMS = ['P', 'C', 'B', 'U'] as const;
const SYSTEM_LABEL: Record<(typeof SYSTEMS)[number], DiagnosticTroubleCode['system']> = {
  P: 'Groupe motopropulseur',
  C: 'Châssis',
  B: 'Carrosserie',
  U: 'Réseau',
};

/** Convertit deux octets bruts en code (ex. 0x01 0x33 → P0133). `null` pour 0x0000 (remplissage). */
export function bytesToDtc(a: number, b: number): string | null {
  if (a === 0 && b === 0) return null;
  const system = SYSTEMS[(a & 0xc0) >> 6]!;
  const d1 = (a & 0x30) >> 4;
  const d2 = a & 0x0f;
  return `${system}${d1}${d2.toString(16).toUpperCase()}${b.toString(16).toUpperCase().padStart(2, '0')}`;
}

/** Opération inverse (utilisée par le simulateur et les tests). */
export function dtcToBytes(code: string): [number, number] {
  const m = /^([PCBU])([0-3])([0-9A-F])([0-9A-F]{2})$/i.exec(code);
  if (!m) throw new Error(`Code défaut invalide : ${code}`);
  const sys = SYSTEMS.indexOf(m[1]!.toUpperCase() as (typeof SYSTEMS)[number]);
  const a = (sys << 6) | (Number(m[2]) << 4) | parseInt(m[3]!, 16);
  return [a, parseInt(m[4]!, 16)];
}

/**
 * Descriptions génériques (SAE J2012) d'une sélection de codes courants.
 * Liste volontairement restreinte : un code absent affiche « description non disponible »
 * plutôt qu'une description approximative. Les codes P1xxx sont propres à VAG.
 */
const GENERIC_DESCRIPTIONS: Readonly<Record<string, string>> = {
  P0100: 'Circuit débitmètre d’air (MAF) — dysfonctionnement',
  P0101: 'Débitmètre d’air (MAF) — plage/performance',
  P0105: 'Circuit capteur de pression absolue collecteur (MAP) — dysfonctionnement',
  P0106: 'Capteur MAP — plage/performance',
  P0110: 'Circuit capteur de température d’air d’admission — dysfonctionnement',
  P0115: 'Circuit capteur de température de liquide de refroidissement — dysfonctionnement',
  P0116: 'Capteur de température de liquide de refroidissement — plage/performance',
  P0117: 'Capteur de température de liquide de refroidissement — signal bas',
  P0118: 'Capteur de température de liquide de refroidissement — signal haut',
  P0120: 'Circuit capteur de position papillon — dysfonctionnement',
  P0121: 'Capteur de position papillon — plage/performance',
  P0128: 'Thermostat — température de liquide inférieure à la température de régulation',
  P0130: 'Circuit sonde O2 (banc 1, capteur 1) — dysfonctionnement',
  P0133: 'Sonde O2 (banc 1, capteur 1) — réponse lente',
  P0135: 'Circuit de chauffage sonde O2 (banc 1, capteur 1) — dysfonctionnement',
  P0136: 'Circuit sonde O2 (banc 1, capteur 2) — dysfonctionnement',
  P0141: 'Circuit de chauffage sonde O2 (banc 1, capteur 2) — dysfonctionnement',
  P0171: 'Mélange trop pauvre (banc 1)',
  P0172: 'Mélange trop riche (banc 1)',
  P0300: 'Ratés d’allumage aléatoires/multiples détectés',
  P0301: 'Ratés d’allumage détectés — cylindre 1',
  P0302: 'Ratés d’allumage détectés — cylindre 2',
  P0303: 'Ratés d’allumage détectés — cylindre 3',
  P0304: 'Ratés d’allumage détectés — cylindre 4',
  P0325: 'Circuit capteur de cliquetis 1 — dysfonctionnement',
  P0335: 'Circuit capteur de position vilebrequin — dysfonctionnement',
  P0340: 'Circuit capteur de position arbre à cames — dysfonctionnement',
  P0420: 'Efficacité du catalyseur sous le seuil (banc 1)',
  P0440: 'Système de recyclage des vapeurs de carburant (EVAP) — dysfonctionnement',
  P0441: 'Système EVAP — débit de purge incorrect',
  P0500: 'Capteur de vitesse véhicule — dysfonctionnement',
  P0505: 'Système de régulation du ralenti — dysfonctionnement',
  P0560: 'Tension système — dysfonctionnement',
  P0562: 'Tension système — basse',
  P0563: 'Tension système — haute',
};

export function describeDtc(code: string): DiagnosticTroubleCode {
  const sys = code[0] as (typeof SYSTEMS)[number];
  const d1 = code[1];
  // SAE J2012 : P0/P2 génériques, P1 constructeur, P30–P33 constructeur (P34–P39 génériques) ;
  // C/B/U : 0 générique, 1 et 2 constructeur.
  let scope: DiagnosticTroubleCode['scope'] = 'generic';
  if (sys === 'P') {
    if (d1 === '1' || (d1 === '3' && parseInt(code[2] ?? '0', 16) <= 3)) scope = 'manufacturer';
  } else if (d1 === '1' || d1 === '2') {
    scope = 'manufacturer';
  }
  return {
    code,
    system: SYSTEM_LABEL[sys] ?? 'Groupe motopropulseur',
    scope,
    description: GENERIC_DESCRIPTIONS[code] ?? null,
  };
}

/**
 * Analyse la réponse au mode 03 (codes confirmés) ou 07 (codes en attente).
 *
 * - Ligne K / J1850 (en-têtes désactivés) : chaque ligne = octet de service (0x43/0x47)
 *   + 3 codes de 2 octets, complétés par 0x0000.
 * - CAN : octet de service + nombre de codes + 2 octets par code, éventuellement en
 *   trames multiples ISO-TP préfixées « 0: », « 1: »… par l'ELM327.
 */
export function parseDtcResponse(lines: readonly string[], serviceByte: number, can: boolean): string[] {
  const codes: string[] = [];
  if (can) {
    const bytes: number[] = [];
    for (const raw of lines) {
      const line = raw.replace(/\s+/g, '');
      if (/^[0-9A-F]{3}$/i.test(line)) continue; // longueur ISO-TP
      const payload = line.replace(/^[0-9A-F]:/i, '');
      bytes.push(...hexToBytes(payload));
    }
    const start = bytes.indexOf(serviceByte);
    if (start < 0) return codes;
    const count = bytes[start + 1] ?? 0;
    for (let i = 0; i < count; i++) {
      const a = bytes[start + 2 + i * 2];
      const b = bytes[start + 3 + i * 2];
      if (a === undefined || b === undefined) break;
      const code = bytesToDtc(a, b);
      if (code) codes.push(code);
    }
  } else {
    for (const raw of lines) {
      const bytes = hexToBytes(raw.replace(/\s+/g, ''));
      if (bytes[0] !== serviceByte) continue;
      for (let i = 1; i + 1 < bytes.length; i += 2) {
        const code = bytesToDtc(bytes[i]!, bytes[i + 1]!);
        if (code) codes.push(code);
      }
    }
  }
  return [...new Set(codes)];
}

export function hexToBytes(hex: string): number[] {
  const clean = hex.replace(/[^0-9A-F]/gi, '');
  const out: number[] = [];
  for (let i = 0; i + 1 < clean.length; i += 2) out.push(parseInt(clean.slice(i, i + 2), 16));
  return out;
}
