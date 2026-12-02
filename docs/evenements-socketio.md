# Contrat Socket.IO v3

Le handshake et `POST /api/login` sont décrits dans [Authentification](./authentification.md). Depuis la v3, la réponse HTTP contient également `rooms`, le catalogue visible pour le compte. Le serveur lit les rôles dans son catalogue et refuse par défaut tout salon dépourvu de règle. Un salon inconnu et un salon réservé ont des codes distincts, car les noms des salons de démonstration sont publics.

## Événements émis par le client

| Événement | Objet validé | Succès dans data |
|---|---|---|
| room:join | room, cursor facultatif { epoch, after } | mode, epoch, messages, present, note |
| room:leave | room | Objet vide |
| typing:start | room | Diffusion éphémère, aucun accusé de succès |
| message:send | room, text, clientId | message |
| note:update | room, text, baseVersion | note |

Un accusé contient `{ ok: true, data }` ou `{ ok: false, code, message }`. La validation rejette les clés inconnues, dont author et auteur, les objets mal formés et les événements inconnus. Le texte du message, une fois nettoyé, doit être non vide. Les textes bruts sont bornés à 2 000 caractères JavaScript. Les curseurs, versions de note et identifiants client utilisent des UUID pour les valeurs concernées. after est un entier positif ou nul.

Les codes de refus sont INVALID_PAYLOAD, RATE_LIMITED, ROOM_NOT_FOUND, FORBIDDEN, NOT_JOINED, CLIENT_ID_CONFLICT, SERVER_BUSY et NOTE_CONFLICT. Un conflit de note renvoie aussi la note courante dans le champ note de l’accusé. AUTH_INVALID, AUTH_EXPIRED et CONNECTION_LIMIT sont renvoyés dans data.code lors d’un refus de connexion.

Chaque compte dispose de 4 connexions maximum et d’un seau de 40 événements qui se recharge à 10 par seconde. Le seau est débité avant validation, puis le gestionnaire vérifie l’accès et l’appartenance. Les seaux inactifs expirent et sont purgés périodiquement.

## Diffusions

- message:new contient id, num, salon, auteur, text et date. num croît par salon, id est un UUID. La diffusion inclut l’émetteur.
- presence:update contient room et present, la liste des identifiants distincts.
- typing:update contient room et userId. Le signal est volatil et exclut le socket émetteur.
- note:changed contient salon, text, version, auteur et date. La note initiale possède les trois premiers champs. Seuls les autres sockets du salon reçoivent la diffusion, le socket émetteur reçoit un accusé.
- session:expired annonce la fin de validité du jeton avant déconnexion.

## Reprise et reprises d’envoi

Le serveur fournit une génération epoch par processus. En mode resume, seuls les numéros supérieurs à after sont retournés. En mode snapshot, le client remplace sa liste par la fenêtre courante. Le mode snapshot couvre la première jonction, une ancienne génération, un curseur trop avancé ou un trou dans la fenêtre. La note courante est fournie dans les deux modes.

Le client fusionne les messages par id et les ordonne par num. Un nouvel envoi prend un clientId que le client réutilise pour renvoyer le même texte après un échec. La déduplication porte sur le compte, le salon et le clientId. Elle dure dix minutes dans le même processus, y compris si le message est sorti de l’historique. Réutiliser le même identifiant avec un contenu différent produit CLIENT_ID_CONFLICT. Le registre est limité à 30 000 entrées récentes.

La note utilise une version opaque remplacée à chaque changement. Le serveur compare la version attendue et applique l’écriture dans le même tour synchrone. Le client garde le brouillon en cas de conflit et laisse choisir la version partagée ou la republication du brouillon sur la version courante. Le serveur remplace le texte entier.
