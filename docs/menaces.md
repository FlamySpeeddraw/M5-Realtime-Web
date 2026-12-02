# Menaces et mesures

| Menace et point d’entrée | Famille | Gravité | Mesure et preuve | Échéance |
|---|---|---|---|---|
| Anonyme usurpant Alice au handshake | Identité | Haute | JWT signé, test de signature et d’identité | 7 |
| Client rejouant un jeton expiré | Identité | Haute | Date d’expiration vérifiée et déconnexion programmée | 7 |
| Client indiquant un auteur arbitraire dans un message | Identité | Haute | Auteur issu du compte authentifié, contrôle de régression | 7 |
| Site tiers ouvrant une connexion au chat | Origine | Haute | Liste fermée des origines, contrôle des deux transports | 7 |
| Anonyme cherchant les comptes via la réponse HTTP | Identité | Moyenne | Même réponse 401 pour un compte inconnu et un mauvais mot de passe | 7 |
| Utilisateur ordinaire visant le salon staff | Autorisation | Haute | Refus côté serveur déjà présent, décision unique et catalogue filtré en séance 8 | 8 |
| Client émettant hors de son salon | Autorisation | Haute | Appartenance vérifiée en v2 ; réutiliser cette règle sur tous les événements concernés | 8 |
| Client envoyant une charge inattendue | Entrées | Haute | Taille de trame déjà limitée ; appliquer des schémas stricts et utiliser uniquement leurs résultats | 8 |
| Client multipliant les événements et les onglets | Saturation | Haute | Seau par compte et plafond de connexions ; vérifier les limites depuis plusieurs sockets | 8 |
| Client hors ligne pendant une diffusion | Fiabilité | Haute | Demander la suite du dernier numéro connu par salon, réinitialiser si le serveur ou la fenêtre change | 8 |
| Client renvoyant après la perte d’un accusé | Fiabilité | Haute | Conserver un clientId par envoi et retrouver l’accusé sur le serveur | 8 |
| Deux membres écrivant sur la même note | Fiabilité | Haute | Comparer la version attendue, conserver le brouillon en cas de conflit | 8 |
| Message contenant du HTML actif | Contenu | Haute | React affiche le texte échappé ; vérifier le rendu sous forme de texte | 6 |
| Saturation par un historique illimité | Saturation | Moyenne | Fenêtre d’historique bornée et vérifiable dans l’accusé de jonction | 6 |
| Répartiteur envoyant un client vers une autre instance | Fiabilité | Haute | Partager diffusion et état entre instances | 9 |
| Attaquant volumétrique visant HTTP et le réseau | Saturation | Haute | À traiter dans l’infrastructure de déploiement, hors du serveur pédagogique | Hors périmètre |

Les salons general, tech et random sont publics pour les comptes authentifiés. Le salon staff exige le rôle staff issu du catalogue serveur. Les choix de reprise et d’idempotence ci-dessus se vérifient en coupant une connexion pendant une diffusion puis en renvoyant un même envoi.
