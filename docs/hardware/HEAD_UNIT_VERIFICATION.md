# Vérification de l'autoradio — procédure non destructive

Objectif : identifier précisément l'autoradio et ses capacités **sans rien modifier**. Aucune étape ne démonte l'appareil, ne flashe de firmware ni ne modifie de réglage constructeur.

> **Règle** : les menus « usine » / « constructeur » (souvent protégés par un code) ne sont **consultés qu'en lecture**. On n'y change rien : ils pilotent notamment la caméra de recul, le boîtier CAN et l'orientation de l'écran.

## 1. Identification (menus Android, lecture seule)

| À relever | Où | Résultat |
|---|---|---|
| Marque / modèle affiché | Paramètres › À propos (ou « Informations sur l'appareil ») | |
| Version d'Android | idem | |
| Numéro de build / version système | idem | |
| Version MCU | Souvent dans À propos ou dans les réglages « voiture » | |
| Processeur, RAM, stockage annoncés | idem (photo de l'écran recommandée) | |
| Version d'« Android System WebView » (ou de Chrome si c'est lui qui fournit la WebView) | Paramètres › Applications › afficher les applications système | |
| Play Store disponible ? | Liste des applications | |
| Options pour les développeurs / débogage USB ou sans fil disponibles ? | À propos › appuyer 7 fois sur « Numéro de build » (réversible) | |

## 2. Installation de l'APK de test

1. Copier l'APK de Polo OS (`polo-os-0.2.0-debug.apk` ou plus récent) sur une clé USB. La version 0.2.0 ajoute Réglages › Tests autoradio, qui affiche la fiche de l'appareil (Android, écran, WebView, GPS déclaré) : `design/POC_PLAN.md`.
2. Autoriser l'installation depuis le gestionnaire de fichiers (« sources inconnues ») — réglage réversible.
3. Ouvrir l'APK depuis le gestionnaire de fichiers et installer.
4. Désinstallation à tout moment : Paramètres › Applications › Polo OS › Désinstaller. **Attention** : la désinstallation efface l'historique local des trajets ; exporter d'abord si nécessaire.

## 3. Relevés automatiques dans Polo OS

Ouvrir *Diagnostic › Système*. Polo OS y affiche ce que la WebView expose :

| Élément | Remarque |
|---|---|
| Version d'Android, modèle | Issus de l'identifiant du navigateur ; peuvent être génériques ou faux sur certains autoradios — croiser avec §1. |
| Version de la WebView | **Doit être ≥ 87** (ADR-004). Légèrement en dessous, Polo OS le signale ; beaucoup plus ancienne, l'application peut rester sur un **écran noir** : c'est alors le symptôme à noter (avec la version relevée au §1). |
| Résolution CSS, densité, résolution physique | Pour ajuster *Réglages › Affichage › Taille de l'interface*. |
| Cœurs processeur, mémoire | La mémoire exposée par le navigateur est arrondie et plafonnée : indicative seulement. |
| Stockage disponible, stockage persistant accordé | |
| API disponibles | Géolocalisation, IndexedDB, Web Serial (absent sur Android : normal). |

Faire une **photo de l'écran** *Diagnostic › Système* et la joindre à `VEHICLE_CHECKLIST.md`.

## 4. Caméra de recul (à refaire après chaque installation)

Véhicule à l'arrêt, frein à main serré, zone dégagée, moteur tournant ou contact mis selon le câblage.

| Essai | Attendu | Résultat |
|---|---|---|
| Marche arrière, Polo OS **fermé** | Image de la caméra immédiate | |
| Marche arrière, Polo OS **ouvert au premier plan** | Image de la caméra immédiate, par-dessus Polo OS | |
| Retour au point mort | Retour à l'écran précédent (Polo OS) | |
| Marche arrière pendant l'écran de démarrage de Polo OS | Image de la caméra | |
| Marche arrière juste après la mise du contact (autoradio en cours de démarrage) | Noter le délai d'apparition (comportement d'origine, indépendant de Polo OS) | |

Si un essai échoue avec Polo OS ouvert : **désinstaller Polo OS** et le signaler ; ne pas utiliser le véhicule en marche arrière en se fiant à l'écran tant que ce n'est pas résolu.

## 5. Alimentation, veille et démarrage

| Essai | À noter |
|---|---|
| Contact coupé puis remis après 10 s, 5 min, 1 h | L'autoradio redémarre-t-il complètement ou sort-il de veille ? Polo OS est-il encore ouvert ? |
| Durée entre la mise du contact et l'écran d'accueil de l'autoradio | |
| Option de lancement automatique d'une application au démarrage | Existe-t-elle ? Où ? (ne pas activer sans avoir validé la caméra) |
| Trajet en cours lors de la coupure du contact | À la relance, Polo OS doit indiquer le trajet comme repris ou clos proprement (jamais de données inventées). |

## 6. Localisation

| Essai | À noter |
|---|---|
| Polo OS › *Accueil* › Localisation après autorisation | « Connecté » ? Délai avant première position ? |
| Précision affichée à l'arrêt, ciel dégagé | |
| Comportement en roulant (vitesse GPS cohérente avec le compteur) | Observé par un passager. |

## 7. Connectique

| À relever | Résultat |
|---|---|
| Nombre et emplacement des ports USB (câbles déportés ?) | |
| Port USB disponible pour un adaptateur OBD / un GPS | |
| Bluetooth : l'autoradio permet-il d'appairer un appareil qui n'est pas un téléphone ? | |
