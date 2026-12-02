# Bilan des fils rouges

Les six énoncés présents dans [fils rouges](./fils%20rouges/) correspondent aux séances 1 à 6. Les deux fichiers qui commencent par « 5 » couvrent la conception en séance 5 puis l’implémentation en séance 6.

| Séance | Livrable |
|---|---|
| 1 — Choix technologiques | Travail trouvé dans [seance-1.md](./seance-1.md) et repris dans le [journal des choix](./docs/choix-technologiques.md). |
| 2 — SSE | POST de création, flux de diffusion, rejeu via Last-Event-ID et indicateur de connexion. Tag `v0`. |
| 3 — Conception WebSocket | [Protocole v1](./docs/protocole-messages.md) avec enveloppe, validation, erreurs et exemples. |
| 4 — WebSocket | Serveur et client, identification sur la connexion, reconnexion manuelle, heartbeat et [bilan v1](./docs/notes-v1.md). Tag `v1`. |
| 5 — Conception Socket.IO | [Contrat v2](./docs/evenements-socketio.md) avec salons, événements, accusés, présence et scénarios. |
| 6 — Socket.IO | Salons et historiques en mémoire, accusés d’envoi, présents dédupliqués, saisie temporaire, reconnexion et annonces accessibles. [Bilan v2](./docs/notes-v2.md) et tag `v2`. |

Le dépôt conserve les répertoires `backend/` et `frontend/`, Express, Next.js/React et pnpm. Les hooks React tiennent le rôle des composables Vue des énoncés. Express écoute sur 3001 et Next.js sur 3000. Les commits ont été réalisés sur `main`. Les étiquettes permettent de reprendre chaque version historique.

Le fichier d’exercices commun cité en séance 6 et son script de vérification ne figurent pas dans le dépôt. Le contrat local et [scripts/check-v2.js](./scripts/check-v2.js) couvrent les exigences des PDF fournis.

## Vérifications effectuées

- v0, sur le serveur du tag. Statuts HTTP 201 et 400, deux flux de diffusion, nettoyage après fermeture et rejeu avec Last-Event-ID.
- v1, sur le serveur du tag. Identification, diffusion, validation, fermetures 1002, 1003 et 1009, suppression d’un client silencieux par heartbeat et maintien des clients sains.
- v2, via le backend et via le proxy Next.js. Contrôle automatisé d’entrée et de sortie, accès staff, accusés, isolation, historique, présence multi-onglets, saisie et reconnexion.
- v2, dans trois onglets Chromium. Diffusion isolée, annonce DOM d’un message distant, émission sans doublon ni annonce de son propre message, conservation d’un brouillon pendant l’arrêt du backend et réintégration des salons après redémarrage.
- Frontend v2. ESLint, TypeScript, compilation et erreurs de session via Next.js. Les annonces ont été contrôlées dans le DOM, avec le test audio sur lecteur d’écran encore à faire. Les interfaces historiques v0 et v1 restent à contrôler visuellement. Le refus applicatif a été vérifié via le script et l’envoi hors connexion dans le navigateur. Le scénario d’un accusé qui n’arrive jamais reste à simuler dans l’interface.

## Version courante

Le catalogue partagé définit les comptes de démonstration et les quatre salons. Le backend garde jusqu’à 50 messages par salon en mémoire. La note de l’interface est locale à l’onglet. La suite annoncée par les énoncés est la séance 7 sur l’analyse des menaces et l’authentification.

Les commandes et la procédure de reprise sont dans [REPRISE-FILS-ROUGES.md](./REPRISE-FILS-ROUGES.md).
