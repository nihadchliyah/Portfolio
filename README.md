# Portfolio Nihad Chliyah — Édition Vice City

Portfolio one-page en **HTML / CSS / JavaScript vanilla** (sans framework), inspiré de l'esthétique coucher de soleil, néons rose/orange et nuit violette des bandes-annonces de style Vice City, avec défilement cinématographique image par image sur `<canvas>` (*scroll-scrubbing*).

> **Mode sans vidéo intégré** : si le dossier `./frames/` est vide (ou sans vidéos extraites), le site bascule automatiquement sur un décor CSS/SVG animé (coucher de soleil, soleil rayé, skyline, palmiers en parallaxe et transitions jour → coucher de soleil → nuit).

---

## Arborescence du projet

```text
.
├── index.html               # Structure one-page (7 scènes collantes + modale briefing)
├── package.json             # Scripts npm (aucune dépendance) : npm run admin, npm run dev
├── admin/
│   ├── local.html           # Back-office local (+ local.css, local.js)
│   ├── index.html           # Back-office en ligne (Decap CMS)
│   └── config.yml           # Configuration de Decap CMS
├── css/
│   └── style.css            # Esthétique Vice City, dégradés, roue des compétences, responsive
├── js/
│   ├── frames.js            # Préchargement progressif des images WebP et rendu <canvas>
│   └── main.js              # Contenu (content.json), roue, modale, curseur, GSAP + ScrollTrigger
├── data/
│   ├── content.json         # Tous les textes, compétences, missions et liens (modifiable sans code)
│   └── frames.json          # Nombre d'images par scène (écrit par le script d'extraction)
├── scripts/
│   ├── admin-server.mjs     # Serveur local : site + enregistrement de content.json
│   ├── extract-frames.sh    # Extraction ffmpeg (macOS, Linux, Git Bash)
│   └── extract-frames.ps1   # Extraction ffmpeg (Windows PowerShell)
├── frames/                  # Images extraites : frames/<scene>/0001.webp et frames/<scene>/mobile/
└── videos/                  # Vidéos sources MP4 (non versionnées, voir .gitignore)
```

---

## 1. Les scènes vidéo

Chaque section du site est associée à une vidéo (attribut `data-video-scene` dans `index.html`).
Les vidéos sources sont des clips MP4 de 8 à 10 secondes en 1280×720, placés dans `./videos/` :

| Fichier | Section | Scène |
| :-- | :-- | :-- |
| `videos/hero.mp4` | Introduction | Vue aérienne de la plage, arrivée sur le toit |
| `videos/about.mp4` | À propos | Tir sur les bouteilles depuis la voiture |
| `videos/walk.mp4` | En route | Marche vers la voiture, panneaux vides |
| `videos/skills.mp4` | Compétences | Coffre de la voiture rempli de matériel tech |
| `videos/missions.mp4` | Missions | Bureau de développeuse, de nuit |
| `videos/parcours.mp4` | Parcours | Stand de tir sur le toit, de nuit |
| `videos/contact.mp4` | Contact | Départ en voiture dans la rue néon |

Les vidéos ne sont pas versionnées (trop lourdes) : seules les images extraites dans `./frames/` le sont.
Si une vidéo manque, la section correspondante affiche le décor animé en CSS/SVG.

---

## 2. Extraire les images (`ffmpeg`)

Prérequis : `ffmpeg` compilé avec `libwebp`.

**Windows (PowerShell)**

```powershell
winget install Gyan.FFmpeg
powershell -ExecutionPolicy Bypass -File scripts\extract-frames.ps1
```

**macOS, Linux ou Git Bash**

```bash
bash scripts/extract-frames.sh
```

Le script :
1. extrait chaque vidéo `./videos/<scene>.mp4` en WebP à **24 images/s**, **qualité 72** :
   - desktop (`1280px` de large) dans `./frames/<scene>/0001.webp…`
   - mobile (`720px` de large) dans `./frames/<scene>/mobile/0001.webp…`
2. masque le filigrane CapCut de la scène `hero` (filtre `delogo`, coordonnées réglables en haut du script) ;
3. écrit `./data/frames.json` avec le nombre d'images de chaque scène.

Pour ajouter ou remplacer une scène : déposez la vidéo dans `./videos/` avec le bon nom, relancez le script, puis committez `frames/` et `data/frames.json`.

---

## 3. Tester en local

Le site doit être servi en HTTP (ouvrir `index.html` directement bloque le chargement des fichiers JSON).
À la racine du projet :

```bash
npm run dev        # → http://localhost:4000 (aucune installation nécessaire)
```

Ou avec n'importe quel serveur statique : `npx serve .` (`http://localhost:3000`).

---

## 4. Back-office : modifier le profil et les projets

Tout le contenu se trouve dans `data/content.json`. Deux interfaces permettent de le modifier sans toucher au code.

### Back-office local (sur votre PC)

```bash
npm run admin      # ouvre http://localhost:4000/admin/local.html
```

- Onglets **Profil**, **Projets**, **Compétences**, **Parcours**, **Contact** et **Textes du site**.
- Ajouter, dupliquer, réordonner (↑ ↓) ou supprimer un élément ; les identifiants sont générés automatiquement à partir du titre.
- **Enregistrer** (ou `Ctrl+S`) réécrit `data/content.json`. La version précédente est conservée dans `data/content.backup.json` (non versionnée).
- **Voir le site ↗** ouvre le portfolio : rechargez-le pour voir vos modifications.
- Pour mettre le site en ligne à jour :
  ```bash
  git add data/content.json
  git commit -m "content: ajout du projet X"
  git push
  ```

Le serveur n'écoute que sur votre machine (`127.0.0.1`). Ouverte sans lui (par exemple sur le site en ligne), la page `admin/local.html` passe en lecture seule. Le bouton **Télécharger** permet alors de récupérer le fichier modifié.

### Back-office en ligne (Decap CMS, depuis n'importe où)

`/admin/` affiche [Decap CMS](https://decapcms.org/). On s'y connecte avec GitHub et chaque enregistrement crée un commit, ce qui redéploie le site automatiquement. Mise en place (une seule fois) :

1. **Publier le dépôt sur GitHub**, puis renseigner `repo: compte/depot` (et la branche de production) dans [`admin/config.yml`](admin/config.yml).
2. **Créer une application OAuth GitHub** : GitHub → *Settings* → *Developer settings* → *OAuth Apps* → *New OAuth App*
   - *Homepage URL* : l'adresse du site
   - *Authorization callback URL* : `https://api.netlify.com/auth/done`
3. **Activer le fournisseur OAuth sur Netlify** (gratuit) : créez un site Netlify relié au dépôt, puis *Site configuration* → *Access & security* → *OAuth* → *Install provider* → **GitHub**, avec le *Client ID* et le *Client Secret* de l'étape 2.
4. **Si le site est hébergé sur Vercel ou GitHub Pages** (et non sur Netlify), décommentez `site_domain: votre-site.netlify.app` dans `admin/config.yml` avec le domaine du site Netlify de l'étape 3.
5. Ouvrez `https://votre-site/admin/`, puis cliquez sur **Se connecter avec GitHub**.

Pour essayer Decap CMS en local sans GitHub : lancez `npx decap-server` dans un terminal et `npm run dev` dans un autre, puis ouvrez `http://localhost:4000/admin/`.

> Decap CMS réécrit `content.json` avec sa propre mise en forme. Le premier enregistrement depuis `/admin/` peut donc produire un diff plus large que la modification elle-même. Le contenu, lui, reste identique.

---

## 5. Déployer sur Vercel (ou GitHub Pages)

### Sur Vercel
1. Poussez le dépôt sur GitHub (ou utilisez la CLI Vercel).
2. Depuis la racine du projet :
   ```bash
   npx vercel
   ```
   Ou connectez le dépôt depuis [vercel.com](https://vercel.com) :
   - **Framework Preset** : `Other`
   - **Build Command** : *(laisser vide)*
   - **Output Directory** : `.`
3. Pour la production :
   ```bash
   npx vercel --prod
   ```

### Sur GitHub Pages
1. Dans les paramètres du dépôt GitHub → **Pages**.
2. Source : **Deploy from a branch** → sélectionnez `main` et le dossier `/ (root)`.
3. Enregistrez : le portfolio est accessible sur `https://<utilisateur>.github.io/<repo>/`.

---

## Personnalisation rapide

Modifiez uniquement [`data/content.json`](data/content.json), à la main ou via le back-office (section 4), pour mettre à jour :
- Les textes de présentation (`about`)
- Les catégories et niveaux de l'arsenal (`skills`)
- Les projets, étoiles de difficulté et liens GitHub (`missions`)
- Les chiffres clés et la frise (`parcours`)
- Les liens sociaux et la citation finale (`contact` / `meta`)
