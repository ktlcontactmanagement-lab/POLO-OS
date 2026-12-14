# Sources consultées

*Recherches web effectuées en décembre 2026. Il s'agit surtout de pages de vendeurs, de manuels tiers et de forums : ce sont des **pistes**, pas des preuves. Aucune n'a été vérifiée sur le véhicule ou l'autoradio réels.*

## Autoradio Junsun V1

Les manuels et annonces publics ne concordent pas : Android 12, 13 ou 14 selon les variantes ; le seul processeur cité (octo-cœur 1,6 GHz) provient d'une variante pour Porsche et ne s'applique pas forcément au V1 C ; la prise en charge CarPlay/Android Auto sans fil dépend de la variante.

- [Junsun V1 AI Voice Wireless CarPlay Android Auto Radio (manuals.plus)](https://manuals.plus/ae/1005006158116325)
- [Junsun V1/V1PRO Series (manuals.plus)](https://manuals.plus/ae/1005006808712339)
- [Junsun V1 Series Car Radio (manuals.plus)](https://manuals.plus/ae/1005006887979800)
- [Junsun V1 Series Car Radio for Porsche (manuals.plus)](https://manuals.plus/ae/1005008784285793)
- [Junsun V1 Pro Series (manuals.plus)](https://manuals.plus/ae/1005003490953241)
- [Junsun V1 Car Radio (manuals.plus)](https://manuals.plus/ae/1005009938397046)

**Conclusion retenue** : modèle exact, version d'Android, processeur, mémoire et résolution sont **à identifier sur l'appareil** (`hardware/HEAD_UNIT_VERIFICATION.md`).

## Protocole OBD de la Polo 9N 2003 1.2

Aucune source faisant autorité ne confirme le protocole de ce moteur.

- [Klavkarr — compatibilité Polo IV 9N](https://klavkarr.com/compatible/volkswagen-poloiv-9n-60000174) : indique ISO 9141 pour la Polo IV 9N 1.2 16v de 2003 (page commerciale : piste, pas preuve).
- [Ross-Tech Wiki — VW Polo (9N)](https://wiki.ross-tech.com/wiki/index.php/VW_Polo_(9N)) : Polo 9N couverte de 2002 à 2009 ; les calculateurs sur ligne K peuvent dialoguer en KWP-2000 ou en KWP-1281 (protocole constructeur, hors OBD-II générique).
- [Ross-Tech Wiki — Diagnostic Procedures](https://wiki.ross-tech.com/wiki/index.php/Diagnostic_Procedures)
- [2CarPros — « OBD not communicating with ECU? »](https://2carpros.com/questions/obd-not-communicating-with-ecu) : propriétaire d'une Polo 9N 1.2 de 2003 dont plusieurs adaptateurs n'ont pas réussi à joindre le calculateur (question restée sans réponse).

**Conclusion retenue** : ligne K probable (ISO 9141-2 ou ISO 14230 KWP2000). Polo OS tente la détection automatique puis permet de forcer `ATSP3`, `ATSP4` ou `ATSP5` (`hardware/OBD_STUDY.md`).

## Autoradios Android et adaptateurs OBD Bluetooth

Sources anecdotiques (forums, blogs, FAQ de vendeurs), mais convergentes : les piles Bluetooth de nombreux autoradios Android ne gèrent pas correctement le profil série (SPP) des adaptateurs OBD ; un adaptateur **USB** est souvent la solution la plus fiable.

- [CarTechStudio — Best OBD App for Android Head Unit](https://cartechstudio.com/blogs/in-vehicle-apps/best-obd-app-for-android-head-unit)
- [Hybrid Assistant — billet d'août 2019](https://hybridassistant.blogspot.com/2019/08) : suggère un adaptateur USB type OBDLink SX.
- [Torque forum — TP on Joying head unit](https://torque-bhp.com/community/main-forum/tp-on-joying-head-unit/)
- [Torque forum — Torque on Parrot Asteroid with USB adapter](https://torque-bhp.com/community/main-forum/torque-on-parrot-asteroid-with-usb-adapter/)
- [PriusChat — Problem chinese head unit and OBD dongle](https://www.priuschat.com/threads/problem-chinese-head-unit-and-obd-dongle.171645)
- [XDA — Android headunit bluetooth issue](https://forum.xda-developers.com/t/android-headunit-bluetooth-issue.3900311/post-85694177)
- [OBD2 Australia — The scanner would not connect to my phone](https://obd2australia.tawk.help/article/the-scanner-would-not-connect-to-my-phone)

## Adaptateurs OBD USB (prix relevés, indicatifs)

- **OBDLink SX USB** — protocoles annoncés par le fabricant : ISO 9141-2, ISO 14230-4 (KWP2000), CAN, J1850. Prix : 49,95 $ sur le site officiel (affiché en rupture au moment de la recherche), 59,95 £ chez un revendeur britannique.
  [OBDLink SX (fabricant)](https://www.obdlink.com/products/obdlink-sx/) · [Achat OBDLink SX USB](https://www.obdlink.com/sxusb/buy/) · [ScanTool — OBDLink SX](https://scantool.net/obdlink-sx/) · [Gendan (UK)](https://m.gendan.co.uk/product_OBDLINKSX.html)
- **vLinker FS USB** — annonces : « compatible protocoles OBD2 standard », sans liste explicite de ISO 9141 / KWP2000 → **à confirmer** avant achat. Prix : 62,38 $ (Newegg), 45,84 $ (eBay).
  [eBay — vLinker FS USB](https://www.ebay.com/itm/286209741237) · [Newegg](https://www.newegg.com/p/0FB-0ACC-000X5)

## Raspberry Pi 5 (4 Go), prix en euros relevés

Écart important selon les revendeurs et les dates (carte seule) : environ 88 € à 140 €, voire plus.

- [Bürklin](https://www.buerklin.com/en/p/raspberry-pi/single-board-computer/raspberry-pi-5-4gb/64S4710) (~88 € TTC)
- [RS Online Irlande](https://ie.rs-online.com/web/p/raspberry-pi/0219253) (~111 € TTC)
- [PriceSpy Irlande](https://pricespy.ie/product.php?p=12270295) (~102 €)
- [Olimex](https://www.olimex.com/Products/RaspberryPi/RPi5-4GB/) (~113 €, en rupture)
- [Klarna DE (comparateur)](https://www.klarna.com/de/shopping/pl/cl10012/3208761346/Single-Board-Computer/Raspberry-Pi-5-4GB/) (~139 €)

## Polo 9N : dimensions et calculateurs (recherches du 13/12/2026)

**Dimensions** (concordantes) : longueur 3 897 mm, largeur 1 650 mm, hauteur 1 465 mm, empattement 2 460 mm. Ce sont les seules cotes utilisées pour le dessin vectoriel de la maquette ; porte-à-faux, garde au sol et vitrages y sont **estimés**.

- [auto-data.net — Volkswagen Polo IV (9N) 1.2i 12V 64 hp](https://www.auto-data.net/en/volkswagen-polo-iv-9n-1.2-i-12v-64hp-8440)
- [CarsGuide — Volkswagen Polo 2005 dimensions](https://www.carsguide.com.au/volkswagen/polo/car-dimensions/2005)
- [Wikipedia — Volkswagen Polo Mk4](https://wikipedia.com/wiki/Volkswagen_Polo_Mk4)
- [carsized — Volkswagen Polo 2001 5-door hatchback](https://www.carsized.com/en/cars/volkswagen-polo-2001-5-door-hatchback/)
- [Volkswagen Newsroom — Vehicle data Polo 4](https://www.volkswagen-newsroom.com/en/vehicle-data-polo-4-profile-19152)

**Calculateurs et états des ouvrants** : le wiki Ross-Tech liste les adresses de la Polo 9N (notamment 09 Électronique centrale, 19 Passerelle CAN, 46 Système confort). Les pages consultées ne publient que du codage (« 4 portes », lève-vitres, déverrouillage du hayon), aucun bloc de mesure d'état des portes ; conclusion dans `design/PROJECT_AUDIT.md` §5.3.

- [Ross-Tech Wiki — VW Polo (9N)](https://wiki.ross-tech.com/wiki/index.php/VW_Polo_(9N))
- [Ross-Tech Wiki — VW Polo (9N) Central Electronics](https://wiki.ross-tech.com/wiki/index.php/VW_Polo_(9N)_Central_Electronics)
- [Ross-Tech Wiki — VW Polo (9N) Comfort System](https://wiki.ross-tech.com/wiki/index.php/VW_Polo_(9N)_Comfort_System)

## Modèle 3D de la Polo 9N (14/12/2026)

Photos (domaine public, Rudolf Stricker, 2007) et outils utilisés pour l'ébauche du modèle 3D ; détail dans `design/3d/README.md`.

- [Commons — Volkswagen Polo front.jpg](https://commons.wikimedia.org/wiki/File:Volkswagen_Polo_front.jpg), [side.jpg](https://commons.wikimedia.org/wiki/File:Volkswagen_Polo_side.jpg), [rear.jpg](https://commons.wikimedia.org/wiki/File:Volkswagen_Polo_rear.jpg)
- [Commons — Category:Volkswagen Polo IV](https://commons.wikimedia.org/wiki/Category:Volkswagen_Polo_IV) : autres candidates examinées, phase 2 (2005+) écartée
- [TRELLIS (Microsoft) — dépôt GitHub](https://github.com/microsoft/TRELLIS), licence MIT ; [Space Hugging Face trellis-community/TRELLIS](https://huggingface.co/spaces/trellis-community/TRELLIS) (code de l'application lu pour connaître l'API : mode multi-images, algorithmes « stochastic » et « multidiffusion »)
- [TripoSR — dépôt GitHub](https://github.com/VAST-AI-Research/TripoSR) et [poids stabilityai/TripoSR](https://huggingface.co/stabilityai/TripoSR), licence MIT (repli local essayé)
- Hunyuan3D (Tencent) écarté : sa licence exclut le territoire de l'Union européenne (fiches des Spaces `tencent/Hunyuan3D-2` et `-2mv`)

## Référence visuelle

- [Dribbble — « HMI conceptual design », ARUI](https://dribbble.com/shots/26694722-HMI-conceptual-design) : page non lisible automatiquement (réponse vide) ; étudiée uniquement d'après une capture fournie par l'utilisateur. Fiche : `design/references/home/2026-12-13-arui-hmi-conceptual-design.md`.

## Normes et formats utilisés dans le code

Connaissances générales, non issues des recherches ci-dessus : SAE J1979 / ISO 15031-5 (modes et PID OBD-II), SAE J2012 (codes défaut), jeu de commandes ELM327, NMEA 0183 (trames RMC/GGA), GPX 1.1 (Topografix), IndexedDB (W3C). Les tables PID de `src/modules/obd/pids.ts` ne reprennent que des PID génériques normalisés et des libellés de défauts génériques ; aucune donnée propriétaire constructeur.
