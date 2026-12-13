# Étude localisation (GPS)

## 1. Besoin

Position, vitesse et trajets **enregistrés localement**, utilisables hors ligne, avec distinction stricte entre mesuré, estimé et simulé.

## 2. Options

| Option | Principe | Avantages | Limites | Statut dans Polo OS |
|---|---|---|---|---|
| **GPS intégré à l'autoradio** | Service de localisation Android, lu par la WebView (`navigator.geolocation`). Permission demandée à l'usage. | Aucun matériel, aucun câble. | Présence et qualité **inconnues** (antenne, position de montage). À vérifier en premier. | **Implémenté** (source « Appareil ») ; testé en navigateur avec une position injectée. |
| **Récepteur GPS USB (NMEA)** | Récepteur USB émettant des trames NMEA 0183 (RMC/GGA). | Peu coûteux, antenne positionnable, indépendant d'Android. | Android ne l'expose pas comme fournisseur de localisation : Polo OS doit le lire lui-même (transport USB série natif, le même que pour l'OBD). | Décodeur NMEA **implémenté et testé** (somme de contrôle, RMC/GGA, dates) ; transport Android à écrire. |
| **Smartphone** | Le téléphone fournit la position (application tierce, Bluetooth). | Matériel déjà possédé. | Dépend de la présence du téléphone, appairage fragile, application supplémentaire. CarPlay/Android Auto ne transmettent pas la position aux applications de l'autoradio. | Non retenu. |
| **Traceur GPS autonome** | Boîtier avec carte SIM envoyant sa position à un serveur (service commercial ou serveur auto-hébergé de type Traccar). | Suivi même véhicule éteint (antivol). | Abonnement / serveur, données hors du véhicule, question de confidentialité, installation électrique. Usage différent de Polo OS. | Hors périmètre. Aucune intégration développée ; pourrait plus tard importer des traces via un format documenté. |
| **Simulation** | Boucle fictive autour d'une origine arbitraire, suivant un cycle de conduite. | Développement et démonstration sans matériel. | Données fictives : toujours étiquetées « SIM », jamais mélangées aux mesures. | **Implémenté.** |

## 3. Recommandation

1. Vérifier le GPS intégré (voir `HEAD_UNIT_VERIFICATION.md` § Localisation) avec l'APK : *Accueil › Localisation* doit passer à « Connecté » et la précision s'affiche dans *Conduite*.
2. S'il est absent ou médiocre : récepteur USB NMEA (phase 1b du plan matériel), lu par le transport USB série natif développé pour l'OBD.

## 4. Qualité des données dans Polo OS

| Règle | Valeur |
|---|---|
| Position rejetée si précision annoncée > | 50 m |
| Saut rejeté si vitesse implicite > | 70 m/s (252 km/h) |
| Coupure de réception | > 30 s sans position : le segment qui la franchit est compté en **distance estimée**, séparée de la distance mesurée |
| Espacement des points enregistrés | 5 m minimum, et au moins un point toutes les 30 s |
| Position considérée périmée après | 15 s (chien de garde) |
| Précision NMEA | Approximation HDOP × 5 m, signalée comme telle |
| Vitesse | GPS (mesurée) et calculateur (mesurée) affichées séparément et étiquetées ; une vitesse **dérivée** de deux positions est marquée « estimée » |

## 5. Confidentialité

Les positions restent sur l'appareil (IndexedDB), ne sont jamais transmises, et peuvent être exclues de l'enregistrement (*Réglages › Trajets et confidentialité › Enregistrer le tracé GPS*). Voir `docs/SECURITY_PRIVACY.md`.
