# Bilan v2 et préparation de la séance 7

| Surface | Règle actuelle | Conséquence pour les autres utilisateurs |
|---|---|---|
| Identité déclarée à la connexion | Le catalogue vérifie que l’identifiant existe. La connexion Socket.IO ne reçoit aucune preuve d’identité. | Une identité usurpée peut produire des messages attribués à un autre compte et compromettre la confidentialité du salon staff. |
| Appartenance aux salons | Le serveur vérifie le rôle issu du catalogue puis l’appartenance au salon lors d’un envoi. | Une identité staff usurpée hérite du rôle correspondant. |
| Cadence des envois et connexions | Les messages ont une taille maximale. La cadence et le nombre de connexions restent illimités. | Le volume peut ralentir le processus, saturer les diffusions et évincer rapidement l’historique. |
| Rendu des données | Le texte est rendu par React comme contenu textuel. | Le HTML transmis s’affiche comme texte. Les messages indésirables restent visibles dans la discussion. |
| Origine Web | Aucun contrôle d’origine dans la v2. Le proxy de développement expose le point de connexion. | Une autre page peut initier des connexions et consommer des ressources. |
| État en mémoire | 50 messages par salon, 2 000 caractères par texte, trames limitées à 16 Kio. Les connexions et leurs appartenances occupent aussi de la mémoire. | Le redémarrage efface l’historique. Une hausse du nombre de connexions augmente les coûts de mémoire et de diffusion. |
