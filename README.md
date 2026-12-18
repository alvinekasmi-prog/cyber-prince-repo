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
- Les données restent sur l'appareil (localStorage / IndexedDB). Le partage entre appareils demande Firebase (`CLOUD.push()`).
- La génération IA de documents ne fonctionne que dans l'environnement Claude ; ailleurs, la rédaction se fait à la main.

## Firebase (partage entre appareils)
La configuration du projet `cyberprinceapp` est dans `public/firebase-config.js`.
1. Console Firebase > **Authentication** > Méthode de connexion : activer **Anonyme** et **E-mail/Mot de passe**. Onglet Utilisateurs > Ajouter un utilisateur : e-mail + mot de passe de l'administrateur.
2. **Firestore Database** (mode production) > Règles : collez `firestore.rules`, en remplaçant `REMPLACER@VOTRE-EMAIL.com` par l'e-mail admin, puis Publier.
3. **Storage** > Règles : collez `storage.rules` (même remplacement), puis Publier.
4. Authentication > Paramètres > **Domaines autorisés** : ajoutez l'adresse de votre site (Netlify ou GitHub Pages).
5. Ouvrez le site, onglet admin (triple-clic sur le logo) : e-mail, mot de passe Firebase, puis code local. Les produits et actualités s'envoient dans le cloud.
Sécurité : un client ne voit que ses commandes, fichiers et documents ; seul l'administrateur voit tout. Le paiement « Payé » ne peut être écrit que par l'administrateur.
Cette version cloud ne fonctionne pas dans la page publiée sur claude.ai (connexions externes bloquées) : utilisez Netlify, GitHub Pages, l'APK ou l'EXE.

## Liens de l'application (dépôt alvinekasmi-prog/cyber-prince-repo)
- Site : https://alvinekasmi-prog.github.io/cyber-prince-repo/  (Settings > Pages > Source : **GitHub Actions**)
- APK Android : https://github.com/alvinekasmi-prog/cyber-prince-repo/releases/download/android-latest/CyberPrince.apk
- Installateur Windows : https://github.com/alvinekasmi-prog/cyber-prince-repo/releases/download/windows-latest/CyberPrince-Setup.exe
Ces liens ne fonctionnent qu'après le premier passage réussi des workflows (onglet Actions) et si le dépôt est public.
Pour changer les liens affichés dans l'application sans toucher au code : modifier `public/links.json` directement sur GitHub (crayon > Commit).

## Si une compilation échoue
Les workflows créent eux-mêmes le dossier `www`, la configuration Capacitor et `electron/main.js`. Il suffit que le dépôt contienne `package.json`, le dossier `public` (ou `index.html` à la racine) et `.github/workflows`.
