# Bilan des fils rouges

Les énoncés dans [fils rouges](./fils%20rouges/) couvrent les séances 1 à 8. Les deux fichiers qui commencent par « 5 » couvrent les séances 5 et 6. Les fichiers qui commencent par « 6 » et « 7 » mènent respectivement aux séances 7 et 8.

| Séance | Livrable |
|---|---|
| 1 — Choix technologiques | Travail trouvé dans [seance-1.md](./seance-1.md) et repris dans le [journal des choix](./docs/choix-technologiques.md). |
| 2 — SSE | POST de création, flux de diffusion, rejeu via Last-Event-ID et indicateur de connexion. Tag `v0`. |
| 3 — Conception WebSocket | [Protocole v1](./docs/protocole-messages.md) avec enveloppe, validation, erreurs et exemples. |
| 4 — WebSocket | Serveur et client, identification sur la connexion, reconnexion manuelle, heartbeat et [bilan v1](./docs/notes-v1.md). Tag `v1`. |
| 5 — Conception Socket.IO | [Contrat v2](./docs/evenements-socketio.md) avec salons, événements, accusés, présence et scénarios. |
| 6 — Socket.IO | Salons et historiques en mémoire, accusés d’envoi, présents dédupliqués, saisie temporaire, reconnexion et annonces accessibles. [Bilan v2](./docs/notes-v2.md) et tag `v2`. |
| 7 — Authentification et origine | Route de connexion, mots de passe hachés, JWT, contrôle d’origine sur les deux transports et [analyse des menaces](./docs/menaces.md). Tag `v2.5`. |
| 8 — Sécurisation et reprise | Accès aux salons, validation et quotas par compte, reprise, idempotence et note partagée à versions. Tag `v3` et [préparation multi-instance](./docs/notes-v3.md). |

Le dépôt conserve les répertoires `backend/` et `frontend/`, Express, Next.js/React et pnpm. Les hooks React tiennent le rôle des composables Vue des énoncés. Express écoute sur 3001 et Next.js sur 3000. Les commits ont été réalisés sur `main`. Les étiquettes permettent de reprendre chaque version historique.

Le fichier d’exercices commun cité en séance 6 et son script de vérification ne figurent pas dans le dépôt. Le contrat local et [scripts/check-v2.js](./scripts/check-v2.js) couvrent les exigences des PDF fournis.

## Vérifications effectuées

- v0, sur le serveur du tag. Statuts HTTP 201 et 400, deux flux de diffusion, nettoyage après fermeture et rejeu avec Last-Event-ID.
- v1, sur le serveur du tag. Identification, diffusion, validation, fermetures 1002, 1003 et 1009, suppression d’un client silencieux par heartbeat et maintien des clients sains.
- v2, via le backend et via le proxy Next.js. Contrôle automatisé d’entrée et de sortie, accès staff, accusés, isolation, historique, présence multi-onglets, saisie et reconnexion.
- v2, dans trois onglets Chromium. Diffusion isolée, annonce DOM d’un message distant, émission sans doublon ni annonce de son propre message, conservation d’un brouillon pendant l’arrêt du backend et réintégration des salons après redémarrage.
- Frontend v2. ESLint, TypeScript, compilation et erreurs de session via Next.js. Les annonces ont été contrôlées dans le DOM, avec le test audio sur lecteur d’écran encore à faire. Les interfaces historiques v0 et v1 restent à contrôler visuellement. Le refus applicatif a été vérifié via le script et l’envoi hors connexion dans le navigateur. Le scénario d’un accusé qui n’arrive jamais reste à simuler dans l’interface.
- v2.5. Refus des cinq cas de JWT, identité d’auteur imposée, origine acceptée et refusée en WebSocket et en polling. Le démarrage sans secret est refusé.
- v3. Les quatre étapes du contrôle local passent sur Express et via Next.js avec dix messages d’historique. Dans Chromium, Alice voit le salon staff et Bob ne le voit pas. Deux éditions concurrentes conservent le brouillon en conflit. Après un redémarrage du backend, l’historique est rechargé et le brouillon reste disponible. Les annonces ont été contrôlées dans le DOM.

## Version courante

Le backend garde par défaut 50 messages et une note partagée par salon. Les tests de la v2.5 couvrent les refus de JWT et d’origine. Le jeu pédagogique de la séance 8 n’étant pas fourni, [scripts/check-v3.js](./scripts/check-v3.js) couvre localement les quatre étapes du PDF.

Les commandes et la procédure de reprise sont dans [REPRISE-FILS-ROUGES.md](./REPRISE-FILS-ROUGES.md).
