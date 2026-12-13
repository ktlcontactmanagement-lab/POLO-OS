import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Coque Android de Polo OS.
 * - appId provisoire : le changer plus tard crée une NOUVELLE application (les données locales
 *   de l'ancienne ne sont pas reprises : passer par l'export JSON avant).
 * - Polo OS n'est PAS déclaré comme lanceur (HOME) : l'autoradio garde son lanceur d'origine,
 *   donc l'accès à la caméra de recul et aux réglages constructeur reste intact.
 */
const config: CapacitorConfig = {
  appId: 'fr.poloos.app',
  appName: 'Polo OS',
  webDir: 'dist',
  // Fond identique au thème sombre : pas de flash blanc au lancement.
  backgroundColor: '#0A0B0D',
  android: {
    allowMixedContent: false,
    captureInput: false,
    // Inspection via chrome://inspect : utile pendant la phase d'essai sur l'autoradio.
    webContentsDebuggingEnabled: true,
  },
};

export default config;
