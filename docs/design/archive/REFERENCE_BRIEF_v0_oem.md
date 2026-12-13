# Brief de recherche de références UX/UI — OEM Premium

**Statut : aucune référence n'a encore été collectée ni validée.** Ce document décrit ce qu'il faut chercher et comment le consigner. Les dossiers de `references/` sont vides à dessein.

## 1. Direction retenue (définitive)

**A — OEM Premium** : l'interface doit donner l'impression d'avoir été conçue par un constructeur automobile haut de gamme, sobre et durable. Pas d'esthétique futuriste, « gaming », cyberpunk ou tableau de bord de course.

## 2. Ce que l'on cherche

| Thème | Questions à éclairer |
|---|---|
| Hiérarchie | Comment les systèmes d'origine rendent-ils une seule information dominante par zone ? |
| Typographie | Graisses, tailles et chiffres utilisés pour la vitesse, l'heure, les valeurs secondaires. |
| Couleur | Fonds sombres, nombre d'accents, couleurs d'état ; mode nuit. |
| Densité | Combien d'éléments par écran sur un écran de 7 à 10 pouces ? |
| Navigation | Rail latéral, barre inférieure, accueil à tuiles : avantages en conduite. |
| États | Représentation d'une source absente, d'une connexion en cours, d'une alerte. |
| Mouvement | Durées et natures des transitions acceptables en voiture. |
| Accessibilité | Taille des cibles, contraste en plein soleil. |

## 3. Écrans concernés

Un dossier par écran dans `references/` : `boot`, `home`, `dashboard`, `trips`, `diagnostics`, `settings`, `alerts`, `components`.

## 4. Sources acceptables

- Captures **faites par l'utilisateur** sur des véhicules ou systèmes réels (en notant le modèle et l'année).
- Pages publiques des constructeurs, guides d'interface publiés (en conservant l'URL et la date de consultation).
- Recommandations publiques d'ergonomie automobile (par exemple les lignes directrices de conception pour la voiture publiées par les plateformes mobiles), citées avec leur URL.

## 5. Règles

1. **Ne jamais inventer** une référence, une URL ou une validation.
2. Une référence est une **inspiration**, jamais un modèle à copier : aucun élément protégé (logo, icône, police propriétaire, mise en page reconnaissable) n'est repris.
3. Chaque fichier ajouté est accompagné de sa fiche (`references/TEMPLATE.md`) : source, date, licence ou statut de droits, ce qu'on en retient, ce qu'on rejette.
4. Une référence n'est « validée » que lorsque l'utilisateur l'a explicitement approuvée ; la décision est consignée dans `references/DECISIONS.md` avec sa date.
5. Les images dont le statut de droits est incertain restent **hors du dépôt public** (dossier local ou privé).

## 6. Résultat attendu de la phase

- 3 à 6 références annotées par écran principal (accueil, conduite, diagnostic).
- Une décision par sujet ouvert : palette finale, police finale, logo, style d'icônes.
- Mise à jour de `src/ui/theme/tokens.ts` et de `DESIGN_SYSTEM.md`.
