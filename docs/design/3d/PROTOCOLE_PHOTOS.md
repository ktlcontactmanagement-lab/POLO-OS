# Protocole photo — Polo 9N de l'utilisateur (modèle 3D v2)

*But : refaire le modèle 3D à partir de **ta** Polo (3 portes, noire). Même chaîne que la v1, mais avec plus de vues et de meilleures photos. Durée : environ 10 minutes pour l'essentiel.*

## 1. Avant de commencer

- **Lumière** : ciel couvert, ou voiture entièrement à l'ombre. Pas de soleil direct : sur un noir brillant, il fait des taches blanches et des ombres dures. Ni nuit, ni pluie.
- **Voiture** : propre et sèche (sur du noir, la poussière se voit). Roues droites (volant centré). Portes, hayon et vitres fermés. Rétroviseurs dépliés. Rien sur le toit.
- **Endroit** : dégagé, par exemple un parking vide. Aucune voiture ni aucun objet collé à la silhouette. Il faut pouvoir tourner autour à 6-8 m.
- **Toi** : vêtements sombres de préférence (ton reflet se verra moins dans la peinture).

## 2. Réglages du téléphone

- Appareil photo standard, mode **Photo**. Pas de mode Portrait, pas de filtre, **flash coupé**.
- **Zoom ×2** si le téléphone l'a : il déforme moins la voiture. Sinon ×1, en reculant. **Pas de ×0,5** (grand angle). Garde le même zoom pour toutes les photos d'un même tour.
- **Résolution par défaut** (souvent 12 MP) : elle suffit. Le générateur travaille sur des images de 518 px, et le mode 50 MP est souvent plus bruité. Garde le 50 MP pour les gros plans (§3.3) si tu veux.
- Téléphone **à l'horizontale** (paysage) et droit (horizon de niveau).
- **Voiture entière dans l'image**, au centre, avec une petite marge tout autour. Touche la carrosserie à l'écran pour faire la mise au point dessus.

## 3. Les photos

### 3.1 Tour 1, debout, téléphone à hauteur des yeux (indispensable, 8 photos)

Fais le tour de la voiture à distance constante. Pour la face, l'arrière et les profils, place-toi bien dans l'axe.

| # | Vue | Où te placer |
|---|---|---|
| 1 | Face | Devant, dans l'axe du logo |
| 2 | 3/4 avant droit | Entre la face et le côté droit (45°) |
| 3 | Profil droit | Face au milieu de la voiture, côté droit |
| 4 | 3/4 arrière droit | 45° |
| 5 | Arrière | Dans l'axe du hayon |
| 6 | 3/4 arrière gauche | 45° |
| 7 | Profil gauche | Face au milieu de la voiture, côté gauche |
| 8 | 3/4 avant gauche | 45° |

*Côté droit = côté passager.*

### 3.2 Tour 2, accroupi, téléphone à environ 1 m du sol (recommandé, 8 photos)

Mêmes 8 positions. Cette hauteur montre mieux les bas de caisse, les jantes et les boucliers.

### 3.3 Gros plans (utiles pour la texture)

Phare avant, calandre, feu arrière, une roue (jante et pneu), rétroviseur, poignée de porte, hayon (zone du logo).

### 3.4 Bonus : orbite complète (si tu as 10 minutes de plus)

Fais un tour complet, debout, à environ 5 m. Prends une photo à chaque pas (environ 1 m), soit à peu près 40 photos, et garde le décor dans le cadre. Ce tour sert à retrouver la position de chaque prise de vue et à **contrôler les proportions** du modèle. La reconstruction directe d'un noir brillant par photogrammétrie échoue souvent ; ce n'est pas le but.

### 3.5 Bonus : code peinture

Il est sur l'étiquette de données du véhicule, souvent dans le coffre près de la roue de secours, et dans le carnet d'entretien. Il dit si le noir est uni, métallisé ou nacré, ce qui change le rendu des reflets. **Cache le numéro de série (VIN)** : seul le code peinture compte.

## 4. Envoi

- **Le plus sûr** : un dossier Google Drive (par exemple « POLO-OS photos ») avec les **fichiers originaux**, puis tu me donnes le nom du dossier. Je le lis en qualité d'origine.
- En pièce jointe dans la conversation : possible, mais rien ne garantit que je récupère les fichiers originaux.
- Évite les messageries (WhatsApp, Messenger…) : elles recompressent les images.

## 5. Confidentialité

- **Plaque** : tu n'as rien à faire. Je la masque dans tout ce que je stocke.
- **Position GPS** : les photos de téléphone la contiennent souvent (métadonnées EXIF). Les originaux restent chez toi. Je retire ces métadonnées de toutes les copies.
- **Dépôt** : il ne reçoit que des copies réduites, **détourées** (fond et décor supprimés), sans EXIF, plaque masquée. Rien n'est publié.

## 6. Ce que je fais ensuite

1. Tri des photos, puis détourage automatique propre (aucune retouche peinte à la main).
2. Génération TRELLIS multi-vues. Le quota GPU gratuit permet environ 3 essais par jour, donc les entrées sont vérifiées avant envoi.
3. **Contrôle de fidélité** : le rendu du modèle est superposé à tes photos, sous les mêmes angles. Tu reçois cette comparaison.
4. Rendu en **noir réel**, détaché du fond par la lumière cuivre, à côté de la variante graphite. Les deux restent dans l'intégration déjà validée : vidéo de démarrage et Accueil.
5. Retour vers toi pour validation **avant** toute intégration dans l'application.
