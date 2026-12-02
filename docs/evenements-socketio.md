# Contrat Socket.IO v2

Socket.IO porte les noms d’événements, la sérialisation, le heartbeat et la reconnexion. L’enveloppe et la version par trame disparaissent. Le middleware remplace hello/welcome et conserve l’identité de démonstration dans socket.data. Les accusés répondent aux demandes précises et connect_error signale un refus de connexion. La validation métier reste côté serveur.

Socket.IO utilise l’espace de noms par défaut et des rooms chat:<salon>, avec un middleware commun et un seul jeu de gestionnaires. Les salons general, tech, random sont ouverts à tous les comptes de démonstration et staff exige le rôle correspondant dans le catalogue serveur. Aucune création dynamique ni room technique. L’entrée est explicite et un salon vide renvoie un historique vide. Les appartenances disparaissent à la coupure et le client redemande le salon actif après connect.

| Événement | Sens et cible | Données | Accusé |
|---|---|---|---|
| Connexion | Client → middleware | auth.userId, identifiant du catalogue | connect ou connect_error |
| room:join | Client → serveur | { room } | { messages, present } |
| room:leave | Client → serveur | { room } | {} |
| message:send | Client → serveur | { room, text } | { message } |
| message:new | Serveur → room, émetteur inclus | Message | Aucun |
| presence:update | Serveur → room | { room, present } | Aucun |
| typing:start | Client → serveur, volatil | { room } | Aucun |
| typing:update | Serveur → room, onglet émetteur exclu, volatil | { room, userId } | Aucun |

Les objets serveur Message contiennent id (UUID), num (compteur du processus), salon, auteur (identifiant), text et date (millisecondes Unix). Le serveur conserve 50 messages par salon. present est un tableau dédupliqué d’identifiants. Le texte nettoyé doit compter 1 à 2000 caractères. room est un identifiant exact du catalogue. Les autres champs sont ignorés.

Les accusés sont { ok: true, data } ou { ok: false, code, message }. INVALID_PAYLOAD indique des champs invalides, ROOM_NOT_FOUND un salon inconnu, FORBIDDEN un rôle insuffisant et NOT_JOINED une appartenance manquante. Les signaux de saisie invalides sont ignorés. Le client attend 3 secondes, garde le brouillon lors d’un échec et permet une nouvelle tentative manuelle. Un succès garantit l’enregistrement en mémoire et l’émission, sans garantie de réception par tous. Réessayer après expiration peut dupliquer un message déjà accepté. Le client déduplique l’accusé et la diffusion par id.

La présence est calculée par utilisateur à partir des sockets du salon. Le serveur lit les appartenances dans disconnecting, puis recalcule après leur suppression. La diffusion d’une liste complète coûte O(n) par destinataire. La saisie émet au plus toutes les 2 secondes, et un signal expire localement après 3 secondes. Une sortie du dernier onglet retire immédiatement l’indicateur associé.

## Scénarios

1. Alice se connecte avec son ID, émet room:join et reçoit l’historique et la liste incluant Bob. Bob reçoit presence:update. Alice émet message:send. Le salon reçoit message:new et Alice reçoit le message dans l’accusé.
2. Bob perd le réseau. Après expiration du heartbeat, disconnecting permet d’identifier ses salons et Alice reçoit leur état actualisé. Bob voit la coupure puis, au rétablissement, redemande son salon. Si un autre onglet Bob reste ouvert, son ID reste présent.
3. Un texte vide reçoit INVALID_PAYLOAD. Un texte valide vers un salon autorisé mais pas rejoint reçoit NOT_JOINED. Les deux refus laissent l’historique intact.

Les événements de note et de reprise pourront être ajoutés séparément. Le support commun 03-exercices-application-enonce.md n’est pas fourni. Les noms et formats ci-dessus font référence pour ce dépôt.

Le contrat HTTP et le handshake authentifié sont décrits dans [Authentification](./authentification.md).
