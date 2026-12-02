# Menaces et mesures

| Menace et point d’entrée | Famille | Gravité | Mesure et preuve | Échéance |
|---|---|---|---|---|
| Anonyme usurpant Alice au handshake | Identité | Haute | JWT signé, test de signature et d’identité | 7 |
| Client rejouant un jeton expiré | Identité | Haute | Date d’expiration vérifiée et déconnexion programmée | 7 |
| Client indiquant un auteur arbitraire dans un message | Identité | Haute | Auteur issu du compte authentifié, contrôle de régression | 7 |
| Site tiers ouvrant une connexion au chat | Origine | Haute | Liste fermée des origines, contrôle des deux transports | 7 |
| Anonyme cherchant les comptes via la réponse HTTP | Identité | Moyenne | Même réponse 401 pour un compte inconnu et un mauvais mot de passe | 7 |
| Utilisateur ordinaire visant le salon staff | Autorisation | Haute | Décision unique et catalogue filtré. Étape 1, Bob ne reçoit pas le salon dans le catalogue et sa jonction est refusée | 8 |
| Client émettant hors de son salon | Autorisation | Haute | Appartenance contrôlée. Étapes 1 et 4, envoi et édition hors salon refusés | 8 |
| Client envoyant une charge inattendue | Entrées | Haute | Trame bornée et schémas stricts. Étape 2, refus des champs inconnus, objets invalides et événements inconnus | 8 |
| Client multipliant les événements et les onglets | Saturation | Haute | Seau par compte et plafond de connexions. Étape 2, quota partagé sur plusieurs sockets et refus du cinquième onglet | 8 |
| Client hors ligne pendant une diffusion | Fiabilité | Haute | Curseur par salon et génération par processus. Étape 3, reprise ordonnée et retour à un snapshot après un trou ou un changement de génération | 8 |
| Client renvoyant après la perte d’un accusé | Fiabilité | Haute | clientId stable et accusé conservé dix minutes. Étape 3, accusé identique et message présent une seule fois dans la reprise | 8 |
| Deux membres écrivant sur la même note | Fiabilité | Haute | Version vérifiée et brouillon conservé. Étape 4, diffusion au second client et refus de son écriture obsolète avec la version courante | 8 |
| Message contenant du HTML actif | Contenu | Haute | React affiche le texte échappé ; vérifier le rendu sous forme de texte | 6 |
| Saturation par un historique illimité | Saturation | Moyenne | Fenêtre d’historique bornée et vérifiable dans l’accusé de jonction | 6 |
| Répartiteur envoyant un client vers une autre instance | Fiabilité | Haute | Partager diffusion et état entre instances | 9 |
| Attaquant volumétrique visant HTTP et le réseau | Saturation | Haute | À traiter dans l’infrastructure de déploiement, hors du serveur pédagogique | Hors périmètre |

Les salons general, tech et random sont accessibles aux comptes authentifiés. Le salon staff exige le rôle staff issu du catalogue serveur. Les étapes 1 à 4 renvoient à [check-v3.js](../scripts/check-v3.js). Les refus de jetons et d’origines sont couverts par [check-v25.js](../scripts/check-v25.js) au tag v2.5. Le détail de l’état à mutualiser figure dans [notes-v3.md](./notes-v3.md). Le stockage durable et la protection volumétrique du déploiement restent à traiter.
