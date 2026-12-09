# Portfolio Nihad Chliyah — Édition Vice City

Portfolio one-page en **HTML / CSS / JavaScript vanilla** (sans framework), inspiré de l'esthétique coucher de soleil, néons rose/orange et nuit violette des bandes-annonces de style Vice City, avec défilement cinématographique image par image sur `<canvas>` (*scroll-scrubbing*).

> **Mode sans vidéo intégré** : si le dossier `./frames/` est vide (ou sans vidéos extraites), le site bascule automatiquement sur un décor CSS/SVG animé (coucher de soleil, soleil rayé, skyline, palmiers en parallaxe et transitions jour → coucher de soleil → nuit).

---

## Arborescence du projet

```text
.
├── index.html               # Structure one-page (7 scènes collantes + modale briefing)
├── css/
│   └── style.css            # Esthétique Vice City, dégradés, roue des compétences, responsive
├── js/
│   ├── frames.js            # Préchargement progressif des images WebP et rendu <canvas>
│   └── main.js              # Contenu (content.json), roue, modale, curseur, GSAP + ScrollTrigger
├── data/
│   ├── content.json         # Tous les textes, compétences, missions et liens (modifiable sans code)
│   └── frames.json          # Nombre d'images par scène (écrit par le script d'extraction)
├── scripts/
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

Lancez un serveur HTTP statique à la racine du projet :

```bash
npx serve .
```

Ouvrez ensuite l'URL affichée dans le terminal (par exemple `http://localhost:3000`).

---

## 4. Déployer sur Vercel (ou GitHub Pages)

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

Modifiez uniquement [`data/content.json`](data/content.json) pour mettre à jour :
- Les textes de présentation (`about`)
- Les catégories et niveaux de l'arsenal (`skills`)
- Les projets, étoiles de difficulté et liens GitHub (`missions`)
- Les chiffres clés et la frise (`parcours`)
- Les liens sociaux et la citation finale (`contact` / `meta`)
