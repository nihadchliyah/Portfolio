# Nihad Chliyah — Portfolio « Édition Vice City »

Salut ! Je suis **Nihad Chliyah**, développeuse **Full Stack** en alternance chez **SNCF** et en formation Développeur Full Stack chez **IT Akademy** (titre RNCP 38606, niveau 6). Je m'intéresse particulièrement à l'**IA** et à la **cybersécurité**.

Ce dépôt contient mon portfolio. Je voulais autre chose qu'un CV en ligne : une vraie expérience, inspirée des ambiances coucher de soleil, néons rose/orange et nuits violettes de Vice City. Quand on fait défiler la page, on avance dans une petite histoire en vidéo, scène par scène.

🔗 **Voir le site : [nihad-chliyah.vercel.app](https://nihad-chliyah.vercel.app/)**
💼 [LinkedIn](https://www.linkedin.com/in/nihad-chliyah-71bb99128/) · 🐙 [GitHub](https://github.com/nihadchliyah)

---

## ✨ Ce que j'ai construit

- **Défilement cinématographique** : chaque section est liée à une vidéo découpée en images WebP, que je redessine sur un `<canvas>` au rythme du scroll (*scroll-scrubbing*).
- **7 scènes** : Introduction, À propos, En route, Compétences, Missions, Parcours et Contact.
- **Roue des compétences** : on choisit une catégorie dans la roue pour afficher « l'arsenal » et le niveau de chaque techno.
- **Missions** : mes projets présentés comme des contrats, avec étoiles de difficulté et modale « briefing ».
- **Décor de secours** : si une vidéo manque, la section affiche un décor animé en CSS/SVG (soleil rayé, skyline, palmiers en parallaxe).
- **Responsive** : images allégées pour mobile et respect de `prefers-reduced-motion`.
- **Back-office** : je modifie mon profil et j'ajoute mes projets depuis une interface, sans toucher au code.

## 🛠️ Stack

**HTML, CSS et JavaScript vanilla**, sans framework, avec GSAP et ScrollTrigger pour les animations. Le contenu est stocké en JSON. J'utilise **ffmpeg** pour découper les vidéos, **Node.js** pour le serveur d'administration local (sans dépendance) et **Decap CMS** pour le back-office en ligne. Le site est hébergé sur **Vercel**.

---

## 📁 Organisation du projet

```text
.
├── index.html               # La page unique (7 scènes + modale briefing)
├── css/style.css            # Le style Vice City, la roue, le responsive
├── js/
│   ├── frames.js            # Chargement des images et rendu sur <canvas>
│   └── main.js              # Contenu, roue, modale, animations GSAP
├── data/
│   ├── content.json         # Tous mes textes, compétences, projets et liens
│   └── frames.json          # Nombre d'images par scène
├── admin/
│   ├── local.html           # Mon back-office local
│   ├── index.html           # Mon back-office en ligne (Decap CMS)
│   └── config.yml
├── scripts/
│   ├── admin-server.mjs     # Serveur local du back-office
│   ├── extract-frames.ps1   # Découpage des vidéos (Windows)
│   └── extract-frames.sh    # Découpage des vidéos (macOS / Linux / Git Bash)
├── frames/                  # Images extraites des vidéos
└── videos/                  # Vidéos sources (non versionnées, trop lourdes)
```

---

## 🚀 Lancer le projet en local

Il faut seulement [Node.js](https://nodejs.org/), aucune installation de dépendances :

```bash
npm run dev      # le site sur http://localhost:4000
npm run admin    # le back-office sur http://localhost:4000/admin/local.html
```

> Le site doit être servi en HTTP : ouvrir `index.html` directement bloque le chargement des fichiers JSON.

## ✏️ Mettre à jour mon contenu

Tout mon contenu se trouve dans [`data/content.json`](data/content.json). Pour le modifier :

- **En local** : avec `npm run admin`, j'ai des onglets Profil, Projets, Compétences, Parcours, Contact et Textes du site. Je peux ajouter, réordonner ou supprimer des éléments, puis enregistrer avec `Ctrl+S`. Il ne reste qu'à faire `git commit` et `git push`.
- **En ligne** : sur `/admin/`, je me connecte avec GitHub (Decap CMS). Chaque enregistrement crée un commit et Vercel redéploie le site tout seul.

<details>
<summary>Activer le back-office en ligne (configuration à faire une fois)</summary>

1. Créer une application OAuth GitHub : *Settings* → *Developer settings* → *OAuth Apps* → *New OAuth App*
   - *Homepage URL* : l'adresse du site
   - *Authorization callback URL* : `https://api.netlify.com/auth/done`
2. Créer un site Netlify gratuit relié au dépôt, puis *Site configuration* → *Access & security* → *OAuth* → *Install provider* → **GitHub**, avec le *Client ID* et le *Client Secret*.
3. Dans [`admin/config.yml`](admin/config.yml), décommenter `site_domain:` et y mettre le domaine `xxx.netlify.app` de ce site.
4. Ouvrir `https://mon-site/admin/` → **Se connecter avec GitHub**.

</details>

## 🎬 Ajouter ou remplacer une scène vidéo

Je dépose le clip MP4 (1280×720, 8 à 10 s) dans `videos/` sous le nom de la scène (`hero`, `about`, `walk`, `skills`, `missions`, `parcours` ou `contact`), puis :

```powershell
winget install Gyan.FFmpeg                                          # une seule fois
powershell -ExecutionPolicy Bypass -File scripts\extract-frames.ps1
```

Le script découpe chaque vidéo en images WebP (24 images/s, version desktop en 1280 px et mobile en 720 px). Il masque aussi le filigrane de la scène d'intro et met à jour `data/frames.json`. Je committe ensuite `frames/` et `data/frames.json`.

## 🌐 Déploiement

Le site est déployé sur **Vercel** depuis la branche `main` (Framework Preset : `Other`, sans commande de build). Chaque `git push` sur `main` met le site en ligne automatiquement.

---

© 2026 Nihad Chliyah
