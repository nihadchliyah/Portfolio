# Portfolio Nihad Chliyah — Édition Vice City

Portfolio one-page en **HTML / CSS / JavaScript vanilla** (sans framework), inspiré de l'esthétique coucher de soleil, néons rose/orange et nuit violette des bandes-annonces de style Vice City, avec défilement cinématographique image par image sur `<canvas>` (*scroll-scrubbing*).

> **Mode sans vidéo intégré** : si le dossier `./frames/` est vide (ou sans vidéos extraites), le site bascule automatiquement sur un décor CSS/SVG animé (coucher de soleil, soleil rayé, skyline, palmiers en parallaxe et transitions jour → coucher de soleil → nuit).

---

## Arborescence du projet

```text
.
├── index.html               # Structure one-page (6 scènes collantes + modale briefing)
├── css/
│   └── style.css            # Esthétique Vice City, dégradés, roue des armes, responsive
├── js/
│   ├── frames.js            # Préchargement progressif WebP (30 premières + arrière-plan) & <canvas>
│   └── main.js              # Hydratation content.json, roue, modale, curseur, GSAP + ScrollTrigger
├── data/
│   ├── content.json         # Tous les textes, compétences, missions et liens (éditable sans code)
│   └── frames.json          # Manifeste généré automatiquement par scripts/extract-frames.sh
├── scripts/
│   └── extract-frames.sh    # Extraction ffmpeg vers ./frames/<scene>/0001.webp
├── videos/                  # À créer : hero.mp4, about.mp4, skills.mp4, contact.mp4
└── frames/                  # Généré par le script d'extraction
```

---

## 1. Générer / préparer les vidéos sources

Placez 4 vidéos MP4 (H.264, idéalement 4 à 8 secondes chacune, 1920×1080, 24 ou 30 fps) dans le dossier `./videos/` :

- `videos/hero.mp4` — Ouverture Vice City (route côtière au coucher du soleil, palmiers)
- `videos/about.mp4` — Ambiance conduite / cockpit / skyline dorée
- `videos/skills.mp4` — Ambiance néons / cyber / atelier nocturne
- `videos/contact.mp4` — Nuit néon rose & violette

Astuces pour générer ces clips :
- **Générateurs vidéo IA** (Runway, Luma Dream Machine, Kling, Sora, Veo) avec des prompts orientés *Miami sunset retro neon drive, palm silhouettes, cinematic tracking shot, no text*.
- **Banques libres de droits** (Pexels, Pixabay) étalonnées avec des tons magenta/orange, ou rendu **Blender / Unreal** en boucle fluide.

---

## 2. Lancer l'extraction des images (`ffmpeg`)

Prérequis : `ffmpeg` (compilé avec `libwebp`) et un shell Bash (macOS, Linux, ou Git Bash / WSL sous Windows).

```bash
chmod +x scripts/extract-frames.sh
bash scripts/extract-frames.sh
```

Ce script :
1. Extrait chaque vidéo de `./videos/<scene>.mp4` en WebP à **24 images/s**, **qualité 75** :
   - Version desktop (`1920px` de large) dans `./frames/<scene>/0001.webp…`
   - Version mobile (`960px` de large) dans `./frames/<scene>/mobile/0001.webp…`
2. Génère `./data/frames.json` avec le nombre exact d'images par scène.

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
