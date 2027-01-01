# Téléchargement Windows de JOJO AI

- Page et manuel : `/windows` (ou `/windows/index.html`).
- Installateur : `/downloads/JOJO-AI-Setup.exe`, empreinte : `/downloads/JOJO-AI-Setup.exe.sha256`.

L'installateur dépasse la limite GitHub de 100 Mo : il est stocké en deux parties dans
`downloads-src/windows/`. `npm run build` le recompose et vérifie son SHA-256 (script `prebuild`).

## Mise à jour du serveur

```bash
cd /var/www/cashpay-all/jo-ai
git pull --ff-only origin codex/android-appview-webview
npm ci --ignore-scripts
npm run build
pm2 startOrRestart deploy/ecosystem.config.cjs --update-env
curl -fsSI http://127.0.0.1:8095/downloads/JOJO-AI-Setup.exe
```

L'accueil (`index.html`, lu directement par Nginx) affiche les liens dès le `git pull` ;
ils ne répondent qu'après la compilation et le redémarrage.

## Nouvelle version

Découper le nouvel exécutable (`split -b 52M -d -a 1`), mettre à jour `manifest.json`
(version, taille, empreinte, parties), puis la version et la taille dans `index.html`,
`showcase/main.js` et `public/windows/index.html`.
