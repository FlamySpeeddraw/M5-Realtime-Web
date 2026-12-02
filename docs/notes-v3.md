# État local et préparation de la séance 9

| État v3 | Avec deux instances | Au redémarrage | Besoin |
|---|---|---|---|
| Connexions Socket.IO et appartenance | Chaque socket appartient à son processus et le polling doit retrouver ce processus | Sockets interrompus ; le client rejoint son salon | Garder les connexions locales et relayer la diffusion entre instances |
| Présence | Une instance ne voit que ses membres et peut compter le même compte indépendamment | Présence à reconstruire depuis les nouvelles connexions | Agrégation distribuée et déduplication par compte |
| Saisie | Le signal n’atteint que les sockets locaux | Signal éphémère perdu | Diffuser entre instances, sans persistance |
| Historiques et numéros par salon | Historiques et séquences divergent ; le même numéro peut désigner deux messages | Messages et compteurs perdus, nouvelle génération | Stocker l’historique, allouer les numéros atomiquement par salon |
| Génération de reprise | La bascule déclenche un snapshot local incomplet | Nouvel identifiant, le client recharge l’historique | Associer la génération à l’historique partagé |
| Notes et versions | Éditions concurrentes divergent entre instances | Retour à une note vide avec une nouvelle version | État durable et mise à jour atomique conditionnée par version |
| Seaux par utilisateur | Le compte peut consommer un seau par instance | Quota réinitialisé | Débit global dans un état distribué à expiration |
| ClientId récents et accusés | Le même envoi peut être publié par deux instances | Registre perdu ; une opération passée n’est plus reconnue | Déduplication atomique avec publication durable et expiration |
| Compte de connexions | Quatre connexions possibles par instance | Compteurs reconstruits avec les sockets | Réservation distribuée, expiration des réservations orphelines |
| Comptes, clés et règles | Des versions différentes donnent des décisions incohérentes | Relus depuis le code et l’environnement | Distribuer la même configuration et la même clé à chaque instance |

Un client reconnecté à une nouvelle instance ouvre une nouvelle socket et demande à rejoindre son salon. Pour le rattrapage, cette instance doit lire le même historique et la même génération que la précédente. Le remplacement de la note par version reste optimiste et porte sur tout le texte. Une fusion fine nécessiterait un autre modèle, par exemple un CRDT.
