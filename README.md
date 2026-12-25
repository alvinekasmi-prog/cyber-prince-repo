# Cyber Prince Multi-Services

Application Mobile-First et Offline-First : site web, PWA, Android (APK) et Windows (EXE).

## Mise en ligne (gratuit)
1. Créez un dépôt GitHub, puis envoyez-y ce dossier (`git init`, `git add .`, `git commit`, `git push`).
2. Onglet **Actions** : les deux workflows se lancent à chaque envoi sur `main`.
3. Onglet **Releases** : récupérez `CyberPrince.apk` (tag `android-latest`) et `CyberPrince-Setup.exe` (tag `windows-latest`).
   - Lien stable APK : `https://github.com/VOTRE-COMPTE/VOTRE-DEPOT/releases/download/android-latest/CyberPrince.apk`
   - Lien stable EXE : `https://github.com/VOTRE-COMPTE/VOTRE-DEPOT/releases/download/windows-latest/CyberPrince-Setup.exe`
4. Collez ces liens dans l'application : Admin > Business > Liens de l'application.

## Site web / PWA
- Netlify : glissez le dossier `public` sur https://app.netlify.com/drop, ou connectez le dépôt (`netlify.toml` fourni).
- GitHub Pages : Settings > Pages > déployer le dossier `public`.
- Le site s'installe depuis le navigateur (Android, iPhone, PC) et fonctionne hors ligne.

## Notes
- L'APK est signé en mode « debug » : installable directement, pas publiable sur le Play Store (signature release à ajouter).
- L'EXE n'est pas signé : Windows SmartScreen peut afficher un avertissement.
- Les données restent sur l'appareil (localStorage / IndexedDB). Le partage entre appareils passe par Supabase (`CLOUD.push()`).
- La génération IA de documents ne fonctionne que dans l'environnement Claude ; ailleurs, la rédaction se fait à la main.

## Supabase (partage entre appareils et fichiers des clients)
Projet « cyber-prince » (région Francfort). Configuration publique : `public/supabase-config.js`. Schéma complet : `supabase/migrations/001_cyber_prince.sql` (déjà appliqué).
1. Supabase > **Authentication > Sign In / Providers** : activer **Allow anonymous sign-ins** (connexion invisible des clients) ; l'e-mail/mot de passe est déjà actif.
2. **Authentication > Users > Add user** : e-mail de l'administrateur + mot de passe fort (coché « Auto Confirm User »). Puis exécuter dans le SQL Editor : `insert into public.admins(user_id) select id from auth.users where email = 'alvinekasmi@gmail.com';`
3. Ouvrez le site, onglet admin (triple-clic sur le logo) : e-mail, mot de passe, puis code local.
Fichiers des clients : stockage privé `client-files` (25 Mo max par fichier). Le client envoie dans son dossier ; seul l'administrateur peut télécharger (onglet Commandes, bouton de téléchargement du fichier).
Sécurité : un client ne voit que ses commandes, fichiers et documents ; seul l'administrateur voit tout et peut écrire « Payé ». Ne jamais mettre la clé `service_role` dans le dépôt.
Les notifications push (ancien Firebase Messaging) et le serveur de paiement `backend/` (encore basé sur firebase-admin) restent à migrer : ils ne sont pas déployés.
Cette version cloud ne fonctionne pas dans la page publiée sur claude.ai (connexions externes bloquées) : utilisez GitHub Pages, l'APK ou l'EXE.

## Liens de l'application (dépôt alvinekasmi-prog/cyber-prince-repo)
- Site : https://alvinekasmi-prog.github.io/cyber-prince-repo/  (Settings > Pages > Source : **GitHub Actions**)
- APK Android : https://github.com/alvinekasmi-prog/cyber-prince-repo/releases/download/android-latest/CyberPrince.apk
- Installateur Windows : https://github.com/alvinekasmi-prog/cyber-prince-repo/releases/download/windows-latest/CyberPrince-Setup.exe
Ces liens ne fonctionnent qu'après le premier passage réussi des workflows (onglet Actions) et si le dépôt est public.
Pour changer les liens affichés dans l'application sans toucher au code : modifier `public/links.json` directement sur GitHub (crayon > Commit).

## Si une compilation échoue
Les workflows créent eux-mêmes le dossier `www`, la configuration Capacitor et `electron/main.js`. Il suffit que le dépôt contienne `package.json`, le dossier `public` (ou `index.html` à la racine) et `.github/workflows`.

## Paiements et alertes
Voir `backend/README.md` (déploiement, checklist sandbox -> production). Règles de sécurité : dans `supabase/migrations/001_cyber_prince.sql`.
