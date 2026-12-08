# Corrections de sécurité — décembre 2026

## Conservation des données

Ces correctifs ne nécessitent aucune migration de données, aucun effacement, aucune
réinitialisation de compte ni modification de montant. Aucun test n’utilise Aiven :
les tests HTTP remplacent intégralement la base par des réponses simulées. Ne pas
exécuter `db:init` ou `users:upsert-admin` pour installer ces corrections sur une base
existante. Les migrations additives des zones, partenaires et publications sont
séparées de ce durcissement et restent prévues au démarrage.

## Accès serveur

- Les clients accèdent uniquement à leur espace personnel via `/api/client-space/me`,
  aux messages qui leur sont destinés et à la création de leurs propres réclamations.
- Clients/contrats : lecture admin, manager, cashier, technician ; écriture admin/manager.
- Factures/paiements : admin, manager, cashier.
- Documents : admin, manager, technician.
- Dashboard financier : admin, manager, cashier. Kits : lecture personnel uniquement.
- Les autres modules conservent leurs contrôles de rôles existants, dont utilisateurs
  et rapport global réservés à l’admin.
- À chaque requête authentifiée, le compte, son activation, son rôle et son lien client
  sont relus dans la base. Désactivation, suppression et changement de rôle prennent
  effet à la requête suivante. La signature JWT est limitée à HS256.
- La création publique du premier administrateur est fermée. Les demandes de comptes
  clients et leur approbation par l’administrateur restent disponibles.

## Navigateur et API

- Les réponses API portent `Cache-Control: no-store`. Le nouveau service worker
  supprime les anciens caches, ignore les API, requêtes authentifiées et domaines externes.
  Le cache hors ligne ne contient que les ressources publiques de l’application.
- La déconnexion efface le jeton et recharge la page pour vider les données en mémoire.
- Les impressions passent par DOMPurify avec suppression des éléments actifs ; une CSP
  interdit les scripts et ressources tierces. Les styles, tableaux et logos sont conservés.
- Les erreurs internes sont masquées côté client (pas de SQL ou détail de connexion).
- CORS utilise une liste d’origines autorisées. CORS complète les permissions serveur,
  il ne les remplace pas.
- Connexion : 30 échecs par IP et par tranche de 15 minutes ; succès non comptés.
  Formulaires publics : 30 envois par IP en 15 minutes. Compteurs en mémoire par instance,
  donc réinitialisés au redémarrage : passer à un stockage partagé si plusieurs instances.

## Points de configuration avant déploiement

- Node >= 22.13.0. `npm ci`, puis `npm run frontend:build` et `npm start`.
  `npm run dev` utilise le mode watch intégré de Node.
- Garder la clé JWT existante si elle est forte ; en production elle doit comporter
  au moins 32 caractères et ne pas être la valeur par défaut. La modifier déconnecte
  les sessions, sans supprimer les comptes ni leurs données.
- TLS MySQL vérifie désormais le certificat. Avec Aiven, si sa CA n’est pas reconnue
  par Node, renseigner `DB_SSL_CA` avec le certificat CA fourni par Aiven (PEM,
  sauts de ligne réels ou `\n`). Ne pas rétablir `rejectUnauthorized: false`.
  L’absence d’une CA nécessaire provoque un refus de connexion, pas une altération des données.
- Les domaines publics actuels et les deux noms d’API connus sont autorisés par défaut.
  Si le frontend utilise un autre domaine, le renseigner dans `CORS_ORIGINS` (origines
  exactes séparées par des virgules). Ne jamais y mettre `*`.
- Render est détecté par `RENDER=true` : un proxy de confiance. Si l’infrastructure
  diffère, adapter `TRUST_PROXY_HOPS` au nombre réel de proxies ; ne pas faire confiance
  à tous les proxies.
- Déployer backend ET frontend. Recharger les navigateurs pour activer le nouveau
  service worker et purger leurs anciennes copies. Les anciennes copies déjà exportées
  ou récupérées hors du site ne peuvent pas être effacées par ce correctif.

## Vérifications

`npm test` inclut des scénarios anonymes, client, admin, cashier, compte désactivé,
compte supprimé, JWT avec ancien rôle/client, isolation du client, restrictions CORS,
limitation des connexions, cache et impressions malveillantes. Les tests HTTP ouvrent
un port localhost mais n’établissent aucune connexion vers une base réelle.

Après déploiement, vérifier : connexion admin/client, factures et reçus du client,
création de réclamation, impressions, listes administratives, refus 401 des routes
privées sans jeton, chargement des offres publiques et certificat HTTPS.

Il s’agit d’un durcissement ciblé, pas d’une certification ni d’une preuve d’absence
de compromission passée. Les jetons restent dans le stockage local du navigateur ;
une stratégie de cookies HttpOnly avec protection CSRF peut faire l’objet d’un
chantier distinct. Les limites par IP ne remplacent pas une protection DDoS de plateforme.
