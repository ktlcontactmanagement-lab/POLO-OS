# Éléments à vérifier sur le véhicule

Liste consolidée de tout ce qui n'a **pas pu être vérifié sans la voiture**. Chaque ligne indique pourquoi elle compte. Cocher et compléter au fur et à mesure ; ne rien supposer.

Procédures détaillées : `hardware/HEAD_UNIT_VERIFICATION.md` (autoradio) et `hardware/OBD_STUDY.md` § 5 (OBD).

## Sécurité d'abord

- [ ] **Caméra de recul fonctionnelle** avec Polo OS fermé, ouvert, et pendant son démarrage. *Bloquant : si un essai échoue, désinstaller Polo OS.*
- [ ] Aucun câble (adaptateur OBD, USB) ne gêne les pédales, le volant ou un airbag.
- [ ] Aucune manipulation de l'écran en conduisant pendant les essais (passager ou véhicule à l'arrêt).

## Autoradio

- [ ] Modèle exact et numéro de build : ____________
- [ ] Version d'Android : ____  · Version MCU : ____________
- [ ] Version de la WebView : ____  (≥ 87 requis)
- [ ] Résolution réelle de l'écran : ____ × ____  · Densité : ____
- [ ] Taille d'interface la plus lisible (0,9 / 1 / 1,1 / 1,25) : ____
- [ ] Lisibilité de jour (reflets) et de nuit (éblouissement), thèmes sombre et clair.
- [ ] Précision tactile sur les boutons de 64 px (bords de l'écran compris).
- [ ] Comportement à la coupure du contact : veille ou arrêt complet ? Polo OS survit-il ?
- [ ] Délai de démarrage de l'autoradio : ____ s
- [ ] Option de lancement automatique d'application : oui / non, emplacement : ____________
- [ ] Ports USB disponibles : ____ (emplacement : ____________)
- [ ] Le bouton « Navigation » de Polo OS ouvre-t-il l'application de navigation installée ? (non testé à ce jour)
- [ ] Export des trajets : le fichier apparaît-il dans `Documents/PoloOS/` et peut-il être copié sur une clé USB ?
- [ ] L'import d'un fichier depuis le sélecteur de fichiers de l'autoradio fonctionne-t-il ?

## Localisation

- [ ] GPS intégré présent : oui / non
- [ ] Délai de première position : ____ s · Précision typique : ____ m
- [ ] Vitesse GPS cohérente avec le compteur (écart à ____ km/h : ____)
- [ ] Trajet test enregistré : distance cohérente avec le compteur kilométrique partiel.
- [ ] Coupure du contact pendant un trajet : trajet repris ou clos proprement à la relance.

## OBD-II

- [ ] Emplacement de la prise OBD : ____________
- [ ] Adaptateur utilisé : ____________ (USB / Bluetooth)
- [ ] Protocole détecté (affiché par Polo OS) : ____________  · Forçage nécessaire : non / 3 / 4 / 5
- [ ] Standard OBD déclaré (PID 1C) : ____________
- [ ] PID pris en charge (liste affichée dans *Diagnostic › Véhicule*) : ____________
- [ ] Régime moteur cohérent avec le compte-tours.
- [ ] Température moteur cohérente avec l'indicateur du tableau de bord après mise en température.
- [ ] Vitesse calculateur cohérente avec le compteur et la vitesse GPS.
- [ ] Témoin moteur (MIL) : allumé / éteint — cohérent avec l'affichage Polo OS.
- [ ] Défauts mémorisés lus : ____________ · Défauts en attente : ____________
- [ ] Tension à la prise OBD moteur arrêté : ____ V · moteur tournant : ____ V
- [ ] Contact coupé : état « Véhicule injoignable », puis reconnexion automatique au contact suivant.
- [ ] Consommation de l'adaptateur contact coupé (à mesurer ou débrancher après usage).

## Alimentation (seulement si un calculateur supplémentaire est envisagé un jour)

- [ ] Circuit « après contact » disponible et identifié (porte-fusible), sans dérivation improvisée.
- [ ] Chute de tension au démarrage mesurée : ____ V minimum.
- [ ] Emplacement possible à l'abri de la chaleur et des vibrations.
