# Brief de références — « Dynamic Premium / Copper Edition »

*Remplace le brief « OEM Premium », archivé dans `archive/REFERENCE_BRIEF_v0_oem.md`. Le journal des décisions est `references/DECISIONS.md`.*

## 1. Direction

**ANALOG HERITAGE. DIGITAL PRECISION.** Une expérience centrée sur la voiture, pas un tableau de bord générique. L'héritage analogique se lit dans les graduations, les filets fins et la lumière chaude ; la précision numérique dans les chiffres larges, les états de données explicites et une hiérarchie stricte.

À éviter, conformément au brief :

- interface sombre générique à cartes arrondies ;
- copie des interfaces Audi, Mercedes, BMW ou Volvo ;
- halos permanents, néon, verre généralisé ;
- cartes imbriquées, bordures autour de chaque élément, badges d'état répétés ;
- aspect tableau de bord SaaS, science-fiction ou jeu vidéo ;
- texte trop petit.

## 2. Références étudiées

| Référence | Source | Accès | Fiche |
|---|---|---|---|
| « HMI conceptual design », auteur ARUI (Dribbble, n° 26694722) | https://dribbble.com/shots/26694722-HMI-conceptual-design | La page n'a pas pu être lue automatiquement (réponse vide du site). Elle a été étudiée **uniquement d'après une capture d'écran fournie par l'utilisateur** le 13/12/2026. | `references/home/2026-12-13-arui-hmi-conceptual-design.md` |

**Aucune autre référence visuelle n'a été consultée.** Toute référence future doit suivre les règles du §4.

## 3. Ce que la direction Copper retient et transforme

| Idée observée (ARUI) | Traitement dans Polo OS |
|---|---|
| La voiture est le héros de l'accueil, posée dans un « studio » sombre | Profil de la Polo 9N en scène à droite, posée sur une **ligne d'horizon graduée** (signature analogique) avec une flaque de lumière cuivre |
| Grande heure en chiffres fins, beaucoup d'espace négatif | Heure en Inter 200, colonne de contexte à gauche séparée par des filets, sans cartes |
| Dock inférieur persistant | Dock en trois groupes : écrans Polo OS, applications externes (↗), Applications |
| Rendu photoréaliste en 3/4 avant | Hors de portée sans modèle 3D sous licence. La V1 utilise un profil vectoriel ; la V2 (vidéo précalculée) dépend d'une licence (`ARCHITECTURE_DECISIONS.md` D-08) |
| Boutons ronds flottants sur la voiture (climatisation, verrouillage) | **Rejeté.** Ce sont des commandes physiques, interdites dans cette version. La vue Véhicule n'affiche que des **états**, avec légendes et filets |
| Mini-lecteur multimédia dans le dock | **Reporté.** Il exige l'accès aux sessions multimédia (consentement) ; aucun lecteur factice n'est affiché |
| Palette bleu nuit | Remplacée par le graphite et le cuivre du brief ; le bleu est réservé à l'information secondaire |
| Sélecteur de rapport P R N D | **Rejeté** : donnée non disponible sur cette voiture (boîte manuelle probable, aucune source) |

## 4. Règles (inchangées)

1. **Ne jamais inventer** une référence, une URL, une consultation ou une validation.
2. Une référence est une **inspiration**, jamais un modèle : aucun logo, icône, police propriétaire ni mise en page reconnaissable n'est repris.
3. Chaque référence a sa fiche (`references/TEMPLATE.md`) : source, date, droits, ce qu'on retient, ce qu'on rejette.
4. Les images dont les droits sont incertains restent **hors du dépôt**. C'est le cas de la capture ARUI : elle n'est pas stockée.
5. Une référence n'est « validée » qu'avec l'accord explicite de l'utilisateur, consigné dans `references/DECISIONS.md`.

## 5. Références encore utiles (à fournir par l'utilisateur)

- **Photos de la Polo réelle** : profil droit, 3/4 avant, arrière, à hauteur des roues. Elles servent à caler le dessin vectoriel (porte-à-faux, ligne de vitrage, feux) et à vérifier 3 ou 5 portes et la teinte.
- **Photo de l'écran de l'autoradio allumé**, en plein jour et de nuit : rendu réel des noirs et du cuivre, reflets.
- **Captures de l'interface du fabricant** (accueil, téléphone, réglages) : ce qui existe déjà et ce que Polo OS ne doit pas dupliquer.
