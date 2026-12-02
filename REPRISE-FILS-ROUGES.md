# Reprendre après l’ajout d’un fil rouge

Dernière séance traitée dans ce dépôt — **6**, version Socket.IO `v2`. En arrivant, lire le [bilan](./RESUME-FILS-ROUGES.md), puis la section « Point de départ » du nouvel énoncé. Utiliser le numéro de séance dans le PDF quand le nom du fichier est ambigu.

## Démarrer depuis la racine

```powershell
pnpm -C backend install --frozen-lockfile
pnpm -C frontend install --frozen-lockfile
```

Dans deux terminaux, lancer `pnpm -C backend dev` puis `pnpm -C frontend dev`. Ouvrir http://localhost:3000. Les accès de démonstration sont définis dans [frontend/app/lib/users.ts](./frontend/app/lib/users.ts).

```powershell
$env:STAGE = "3"
node scripts/check-v2.js
$env:SOCKET_URL = "http://localhost:3000"
node scripts/check-v2.js
pnpm -C frontend lint
pnpm -C frontend exec tsc --noEmit
```

Le premier contrôle cible Express sur 3001 et le second passe par Next.js. Pour relancer le premier dans le même terminal, retirer `SOCKET_URL` de l’environnement.

## Repères dans le code

- [backend/index.js](./backend/index.js) — middleware Socket.IO, accès aux salons, historique, accusés et présence.
- [shared/catalog.json](./shared/catalog.json) — comptes de démonstration et salons utilisés des deux côtés.
- [frontend/app/lib/use-socket.ts](./frontend/app/lib/use-socket.ts), [use-room.ts](./frontend/app/lib/use-room.ts) et [use-typing.ts](./frontend/app/lib/use-typing.ts) — cycle de connexion, salon actif et saisie.
- [docs/evenements-socketio.md](./docs/evenements-socketio.md) et [docs/notes-v2.md](./docs/notes-v2.md) — contrat de départ et sujets à traiter en séance 7.

## Traiter le prochain énoncé

1. Vérifier `git status --short`, `git log -12 --oneline` et `git tag --list`. Conserver les changements locaux existants.
2. Lire les nouveaux PDF de [fils rouges](./fils%20rouges/) dans l’ordre des séances. Relever les livrables, dépendances, vérifications et tags demandés.
3. Vérifier ce qui est déjà livré dans le code, la documentation et l’historique. Passer les étapes complètes.
4. Mettre en œuvre chaque étape dans le monorepo. Faire des commits ciblés au fur et à mesure, en suivant les points de commit de l’énoncé.
5. Exécuter les contrôles de la séance et ceux qui couvrent les fonctionnalités conservées. Poser le tag demandé sur le commit validé.
6. Actualiser le bilan, le dernier numéro de séance de cette fiche et les commandes de démarrage ou de contrôle qui ont changé.
