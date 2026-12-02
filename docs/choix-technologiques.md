| Besoin | Techno | Sens des échanges | Fréquence | Latence tolérée | Perte tolérée | Données (texte, binaire) |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| 1. Messages et accusés | Websocket | Bidirectionnel | Moyenne à élevé | Faible | Aucune | Texte |
| 2. Présence et saisie | Websocket | Bidirectionnel | Faible | Modérée | Modérée | Text |
| 3. Note partagée | Websocket | Bidirectionnel | Elevée | Quasi nulle | Quasi nulle | Texte |
| 5. Reprise après coupure | Websocket | Unidirectionnel | Faible | Faible | Faible | Texte |

### Questions:
Elles n'ont pas la même fréquence et perte tolérée, la fréquence de la présence est plus grande mais sa tolérence à la perte l'est tout autant.

Pour le besoin 3 chaque client émet au serveur qui lui même émet à tous ses clients connectés. L'utilisateur A verra d'abord la première modification puis celle de B.

La dernière date de connexion/ping réussi pour récupérer les bonnes données non lues.

Pour les différents besoins nous utiliserons une seule technologie, websocket, en effet cette techno permets de garder un core unique à entretenir tout en pouvant garantir chaque besoin. Le choix repose d'abord sur une préférence en corrélation étroite avec une bonne solution qui répond pour des fréquences et tolérences différente.

## Etape 3:
Le client envoie d'abord une requête de tentative de connexion, s'il peut se connecter alors le serveur enregistre et identifie le client avec un identifiant unique qu'il lui renvoie et qu'il va utiliser pour les différentes requêtes.

Il faut alors que les deux serveurs puissent communiquer ensemble afin de rassembler les bon échangeurs/client ensemble, il faut en tout cas qu'ils aient accès au mêmes ressources.

En ouvrant 3 comptes en simultanné et en envoyant un message sur l'un des comptes.
## Séance 2 — SSE

Démarrage depuis la racine dans deux terminaux : `pnpm -C backend dev` puis `pnpm -C frontend dev`. Express écoute sur 3001 et Next.js sur 3000. Le navigateur utilise les URL relatives via la réécriture Next.js.

Chaque onglet garde un GET ouvert. Chaque envoi coûte un POST, puis le flux pousse le message directement aux onglets, avec une latence liée au réseau et au proxy. La reconnexion EventSource transmet le dernier identifiant reçu via Last-Event-ID. Le serveur rejoue les messages disponibles avant de reprendre le flux. Après redémarrage, la mémoire et le compteur repartent de zéro. Un ancien curseur ne permet donc pas une reprise fiable entre deux processus.

## Séance 4 — WebSocket natif

Une seule connexion bidirectionnelle remplace le flux et les requêtes d’envoi. Le serveur fixe l’auteur après une introduction. La migration retire le rejeu de la v0 et la reconnexion automatique d’EventSource. Le heartbeat détecte les connexions mortes. Le port reste 3001 et le client peut configurer NEXT_PUBLIC_WS_URL.

## Séances 5 et 6 — Socket.IO

Socket.IO prend en charge les événements nommés, les salons, les accusés, le heartbeat et la reconnexion. La validation, la politique d'accès, l'historique et l’interface restent applicatifs. Le client redemande son salon à la reconnexion. Les historiques sont en mémoire et limités à 50 messages par salon.

Le transport WebSocket passe par /socket.io/ sur le frontend, puis par le proxy Next.js vers Express sur 3001. BACKEND_URL configure la destination du proxy. NEXT_PUBLIC_SOCKET_URL permet de cibler une autre URL Socket.IO lors du développement du client.

Contrôle applicatif du dépôt avec `$env:STAGE = "3"; node scripts/check-v2.js` sous PowerShell. Le script utilise le backend sur 3001 par défaut. Définir SOCKET_URL sur http://localhost:3000 vérifie aussi le proxy.
