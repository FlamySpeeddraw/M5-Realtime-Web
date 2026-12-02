# Protocole WebSocket v1

Une discussion en mémoire côté clients, accessible sur `ws://localhost:3001/ws` en local. La v0 séparait le POST de création et le flux de diffusion et de rattrapage. En v1, la même connexion transporte tous les échanges. Aucun historique ni rejeu côté serveur.

Chaque trame applicative est un objet texte JSON `{v:1,type,payload}`. Le sous-objet payload est obligatoire. Les champs supplémentaires sont ignorés. Une évolution compatible peut ajouter un champ facultatif. Un changement incompatible exige une nouvelle version. Le serveur fixe un maximum de 16 Kio par message.

| Type | Sens et cible | Charge utile |
|---|---|---|
| hello | Client vers serveur, une fois | `author`, chaîne de 1 à 40 caractères après trim |
| welcome | Serveur vers client identifié | `author` normalisé |
| send | Client identifié vers serveur | `text`, chaîne de 1 à 2000 caractères après trim |
| message | Serveur vers tous les clients identifiés, y compris l’émetteur | `id` entier croissant par processus, `author`, `text`, `at` en ISO 8601 UTC |
| error | Serveur vers l’émetteur | `code` et `message`, chaînes |

L’identité réside dans la connexion. Le serveur ignore toute tentative de définir l’auteur, le numéro ou la date d’un message dans send.

| Cas | Réponse |
|---|---|
| JSON illisible ou valeur autre qu’un objet | BAD_JSON, poursuivre |
| Enveloppe ou champ invalide | INVALID_PAYLOAD, poursuivre |
| Version inconnue | BAD_VERSION puis fermeture 1002 |
| Type inconnu ou réservé au serveur | UNKNOWN_TYPE, poursuivre |
| send avant hello | HELLO_REQUIRED, poursuivre |
| second hello | ALREADY_IDENTIFIED, poursuivre |
| Binaire | UNSUPPORTED_DATA puis fermeture 1003 |
| Dépassement de 16 Kio | fermeture 1009 par ws |

Le serveur envoie un ping de protocole toutes les 15 secondes et termine une connexion qui ne répond pas avant le tour suivant. Le navigateur répond automatiquement. Le client affiche le code de fermeture après une coupure et permet une reconnexion manuelle.

## Exemples

```jsonl
{"v":1,"type":"hello","payload":{"author":"Alice"}}
{"v":1,"type":"welcome","payload":{"author":"Alice"}}
{"v":1,"type":"send","payload":{"text":"Salut"}}
{"v":1,"type":"message","payload":{"id":1,"author":"Alice","text":"Salut","at":"2026-11-04T08:00:00.000Z"}}
{"v":1,"type":"error","payload":{"code":"HELLO_REQUIRED","message":"Identifiez-vous."}}
```

Un send avant hello reçoit HELLO_REQUIRED. Un hello avec un auteur vide reçoit INVALID_PAYLOAD. Un hello avec v égal à 2 reçoit BAD_VERSION puis une fermeture 1002.
