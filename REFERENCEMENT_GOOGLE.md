# Référencement LwasivaNet

Le code est préparé pour l’adresse finale https://lwasivanet.com/ : titre et description,
adresse canonique, aperçu de partage, données structurées Organization/WebSite,
robots.txt et sitemap.xml. Les sections de l’accueil ne sont pas des pages distinctes :
le sitemap ne contient que l’accueil. Le classement et l’indexation restent décidés par Google.

## Raccorder le domaine LWS avant de publier cette configuration SEO

1. Dans le service Render qui sert réellement le **frontend**, ouvrir Settings > Custom
   Domains et ajouter `lwasivanet.com`. Contrôler le domaine `www` et sa redirection
   vers le domaine principal. Ne pas sélectionner le service API seul.
2. Dans LWS Panel > lwasivanet.com > Zone DNS, remplacer l’entrée A du site `@`
   par `216.24.57.1` (IP documentée par Render, à vérifier dans ses instructions).
3. Pour `www`, mettre un CNAME vers le nom exact du service frontend
   `<frontend>.onrender.com`, sans https ni chemin. Ne pas deviner ce nom à partir
   du fichier render.yaml : vérifier l’URL du service réellement déployé.
4. Retirer les entrées A/AAAA ou CNAME contradictoires uniquement pour `@` et `www`.
   Conserver les MX et les TXT utilisés par la messagerie. Il n’est pas nécessaire
   de remplacer les serveurs DNS LWS.
5. Dans Render, vérifier le domaine puis attendre le certificat HTTPS. Vérifier que
   https://lwasivanet.com/ affiche le site, et que www redirige vers cette adresse.
6. Si le frontend et l’API sont séparés, conserver `VITE_API_BASE_URL` pointant vers
   l’API réelle pendant le build du frontend. Tester les offres et zones publiques.
7. Publier le frontend contenant les modifications SEO, puis contrôler
   `/robots.txt`, `/sitemap.xml`, le titre, la description et le lien canonique
   dans le HTML servi. Ne pas publier la canonique vers le domaine tant qu’il
   n’affiche pas le site.

## Déclarer le site à Google

1. Ouvrir https://search.google.com/search-console et ajouter la propriété Domaine
   `lwasivanet.com` avec le compte Google du propriétaire.
2. Copier l’enregistrement TXT de vérification fourni par Google dans la zone DNS
   LWS, puis valider. Ce code doit venir de Google : aucun code fictif dans le projet.
3. Envoyer `https://lwasivanet.com/sitemap.xml` dans Sitemaps.
4. Inspecter `https://lwasivanet.com/`, tester l’URL publiée puis demander l’indexation.
5. Suivre les résultats dans Indexation et Performances. Vérifier notamment les
   recherches « LwasivaNet », « lwasivanet.com » et « Internet Goma ».

Les accès LWS, Render et Search Console ne sont pas configurés par ces fichiers.
La publication du code ne vaut ni validation de propriété ni demande d’indexation.

Sources :
- https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- https://render.com/docs/configure-other-dns
- https://aide.lws.fr/base/Noms-de-domaine/Gerer-un-nom-de-domaine/Gestion-des-zones-DNS

## Favicon

L’image fournie dans `frontend/public` est copiée sans modification dans
`frontend/public/favicon.png`. Cette adresse stable est déclarée dans le HTML
et le manifeste de l’application. Après déploiement, vérifier que
https://lwasivanet.com/favicon.png affiche bien le logo, puis demander une nouvelle
exploration de l’accueil dans Search Console. Google décide de son affichage ;
la mise à jour peut prendre plusieurs jours à plusieurs semaines.
