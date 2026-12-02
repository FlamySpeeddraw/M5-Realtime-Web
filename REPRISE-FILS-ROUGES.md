# Reprendre après l’ajout d’un fil rouge

Dernière séance traitée — **8**, version Socket.IO `v3`. Les fichiers PDF nommés « 6 » et « 7 » correspondent aux séances 7 et 8. Le [bilan](./RESUME-FILS-ROUGES.md) retrace les versions.

## Démarrer depuis la racine

```powershell
pnpm -C backend install --frozen-lockfile
pnpm -C frontend install --frozen-lockfile
$env:JWT_SECRET = (node -p "require('node:crypto').randomBytes(32).toString('hex')")
pnpm -C backend dev
```

Dans un autre terminal, lancer `pnpm -C frontend dev` puis ouvrir http://localhost:3000. Les comptes de démonstration et les variables sont décrits dans [Authentification](./docs/authentification.md).

## Vérifier

Démarrer le backend avec `$env:HISTORY_SIZE = "10"` pour tester explicitement un trou dans l’historique.

```powershell
$env:STAGE = "4"
$env:HISTORY_SIZE = "10"
node scripts/check-v3.js
$env:SOCKET_URL = "http://localhost:3000"
node scripts/check-v3.js
Remove-Item Env:SOCKET_URL
pnpm -C frontend lint
pnpm -C frontend exec tsc --noEmit
```

Le premier lancement cible le backend, le deuxième passe par Next.js. Les scripts correspondent à leur version Git. Pour la v2.5, utiliser `scripts/check-v25.js` au tag `v2.5` avec le même JWT_SECRET que le serveur. Pour la v2, utiliser `scripts/check-v2.js` au tag `v2`.

## Repères

- [backend/auth.js](./backend/auth.js), [access.js](./backend/access.js) et [protocol.js](./backend/protocol.js) gèrent l’identité, l’autorisation et les événements entrants.
- [backend/index.js](./backend/index.js) gère les connexions, l’historique, les accusés et la note partagée.
- [Contrat Socket.IO](./docs/evenements-socketio.md), [analyse des menaces](./docs/menaces.md) et [préparation multi-instance](./docs/notes-v3.md) décrivent les décisions et l’état du projet.
