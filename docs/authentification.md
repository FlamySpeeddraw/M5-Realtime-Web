# Authentification v2.5

Le frontend passe par le proxy Next.js. `POST /api/login` reçoit un JSON avec `username` et `password`. Un succès 200 renvoie `{ user, token, expiresAt }`, où expiresAt est en millisecondes. Les codes 400, 413 et 415 signalent respectivement un corps invalide, trop grand ou de type non accepté. Un compte inconnu et un mauvais mot de passe donnent le même 401. Une origine interdite reçoit un 403.

Les comptes de démonstration sont alice (staff), bob et carol. Pour cet exercice, leur mot de passe se construit en ajoutant 123 au nom. Le serveur stocke un condensat scrypt et un sel individuel par compte.

Le jeton HS256 contient sub, iat et exp. Le rôle vient du catalogue serveur. JWT_SECRET doit être aléatoire, fourni par l’environnement et contenir au moins 32 octets. Le jeton expire au bout d’une heure. En mémoire côté client, il disparaît au rechargement. Socket.IO le transmet via auth.token à chaque tentative. AUTH_INVALID et AUTH_EXPIRED renvoient à la connexion, tandis que les erreurs de transport ont un nombre borné de tentatives.

ALLOWED_ORIGINS accepte une liste d’origines exactes séparées par des virgules. Par défaut, localhost et 127.0.0.1 sur le port 3000 sont permis. allowRequest valide la prise de contact du long polling et de WebSocket. La configuration CORS s’applique aux requêtes HTTP du navigateur. Les clients sans Origin sont permis et doivent présenter un JWT. Un client natif peut aussi choisir son en-tête Origin, d’où la nécessité de vérifier le jeton indépendamment.

Lancer `node scripts/check-v25.js` avec le même JWT_SECRET que le backend. Pour contrôler le long polling directement, appeler `curl.exe -i -H "Origin: https://example.invalid" "http://localhost:3001/socket.io/?EIO=4&transport=polling"` et attendre un 403. La même requête avec l’origine locale autorisée ouvre la connexion de transport avec un 200.
