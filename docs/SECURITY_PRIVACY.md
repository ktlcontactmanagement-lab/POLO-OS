# Sécurité et confidentialité

## 1. Sécurité du véhicule

| Interdit au stade actuel | Garde-fou |
|---|---|
| Démarrage moteur à distance | Aucun code, aucune interface matérielle prévue. |
| Verrouillage / déverrouillage à distance | Idem. |
| Commande des vitres | Idem. |
| Désactivation de l'antidémarrage | Idem. |
| Écriture dans les calculateurs (codage, adaptation, effacement de défauts) | Liste blanche ELM327 en lecture seule ; le mode 04 et toute commande hors liste lèvent `ObdReadOnlyViolation` **avant** l'envoi (test automatique). |
| Intervention sur les circuits électriques | Aucun raccordement prévu par Polo OS. Tout ajout matériel suivra un plan validé (`hardware/HARDWARE_PLAN.md` §3). |

Polo OS **affiche** ; il ne **commande** rien.

## 2. Sécurité d'usage en conduite

- Grandes cibles tactiles, écrans peu denses, aucune saisie de texte nécessaire en roulant.
- Aucune animation permanente ; animations désactivables.
- La caméra de recul reste gérée par l'autoradio ; Polo OS n'intercepte pas la marche arrière.
- Les documents de test demandent que les essais en roulant soient faits par un passager.

## 3. Confidentialité des données

| Principe | Mise en œuvre |
|---|---|
| Local par défaut | Trajets et réglages stockés sur l'appareil (IndexedDB, localStorage). |
| Aucune transmission | Aucune requête réseau ; CSP `connect-src 'self'`. Aucun service tiers, aucune télémétrie, aucune publicité. |
| Pas de sauvegarde cloud implicite | `allowBackup="false"` dans l'APK : les trajets ne partent pas dans la sauvegarde Android. |
| Données et configuration séparées | Réglages (`polo-os.settings.v1`) distincts des trajets (`polo-os-data`). La réinitialisation des réglages ne touche pas aux trajets. |
| Minimisation | Option pour ne **pas** enregistrer le tracé GPS (seules durée et distance sont conservées). |
| Contrôle par l'utilisateur | Export (JSON, GPX), suppression d'un trajet, suppression de tout l'historique (confirmation explicite). |
| Localisation jamais publique | Aucun partage, aucun lien public. Un fichier exporté est sous la responsabilité de l'utilisateur. |
| Aucun secret dans le code | Aucune clé d'API, aucun jeton : l'application n'en utilise aucun. |
| Permissions minimales | Localisation (demandée à l'usage), écriture dans Documents uniquement sur Android ≤ 9. |

## 4. Si une synchronisation est envisagée plus tard

Elle fera l'objet d'une décision d'architecture dédiée et devra au minimum : être désactivée par défaut ; exiger une authentification ; chiffrer les échanges ; ne jamais exposer de position publiquement ; ne stocker aucun secret dans l'application cliente ; permettre la suppression côté serveur.

## 5. Dépendances

Dépendances d'exécution limitées à Preact et Capacitor (cœur et système de fichiers). `npm audit` signale à ce jour 5 vulnérabilités « modérées » dans des outils de **build** (chaîne `@preact/preset-vite` → `vite-prerender-plugin` → `css-what`), fonction de pré-rendu non utilisée par Polo OS et absente de l'application livrée. À surveiller lors des mises à jour.
