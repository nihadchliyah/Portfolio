/**
 * Back-office local : édite data/content.json via le serveur `npm run admin`.
 * Les formulaires sont générés à partir du contenu lui-même : un nouveau champ
 * ajouté dans content.json apparaît automatiquement ici.
 */
(() => {
  'use strict';

  const API_URL = '/api/content';
  const STATIC_URL = '../data/content.json';

  /* ------------------------------------------------------------------ */
  /* Configuration                                                       */
  /* ------------------------------------------------------------------ */

  const LABELS = {
    title: 'Titre',
    subtitle: 'Sous-titre',
    tagline: 'Accroche',
    badge: 'Badge au-dessus du nom (vide = masqué)',
    headline: 'Titre d’accroche',
    paragraphs: 'Paragraphes',
    badges: 'Badges',
    label: 'Libellé',
    value: 'Valeur',
    navLabel: 'Libellé du menu',
    atmosphere: 'Ambiance du décor',
    caption: 'Légende',
    instruction: 'Instruction',
    categories: 'Catégories',
    id: 'Identifiant',
    name: 'Nom',
    shortName: 'Nom court (roue)',
    code: 'Code',
    description: 'Description',
    items: 'Éléments',
    level: 'Niveau (%)',
    ctaLabel: 'Bouton des cartes',
    modalActionLabel: 'Bouton GitHub de la modale',
    modalCloseLabel: 'Bouton de fermeture',
    stack: 'Technologies',
    difficulty: 'Difficulté',
    summary: 'Résumé (carte)',
    briefing: 'Briefing (modale)',
    objectives: 'Objectifs',
    github: 'Lien GitHub',
    stats: 'Chiffres clés',
    suffix: 'Suffixe',
    timeline: 'Frise',
    period: 'Période',
    role: 'Poste / diplôme',
    place: 'Lieu / organisme',
    details: 'Détails',
    lead: 'Texte d’introduction',
    links: 'Liens',
    sublabel: 'Sous-libellé',
    url: 'Adresse (URL)',
    brandLogo: 'Logo (texte)',
    brandTopSmall: 'Marque — petite ligne',
    brandTopLarge: 'Marque — grande ligne',
    loadingLabel: 'Texte de chargement',
    scrollIndicator: 'Indicateur de défilement',
    footerQuote: 'Citation du pied de page',
    footerCopyright: 'Copyright',
  };

  const HINTS = {
    'meta.title': 'Titre de l’onglet du navigateur et des partages.',
    'meta.description': 'Description utilisée par Google et les réseaux sociaux.',
    'scenes.missions.items.*.id': 'Laissez vide : il sera généré à partir du titre.',
    'scenes.skills.categories.*.id': 'Laissez vide : il sera généré à partir du nom.',
    'scenes.contact.links.*.id': 'Ex. linkedin, github, mail… (vide = généré).',
    'scenes.missions.items.*.code': 'Ex. OPÉRATION 05',
    'scenes.parcours.stats.*.suffix': 'Ex. +, %, ans…',
  };

  const TEXTAREA_KEYS = new Set([
    'tagline', 'headline', 'paragraphs', 'description', 'summary', 'briefing',
    'details', 'lead', 'caption', 'instruction', 'footerQuote', 'objectives',
  ]);
  const URL_KEYS = new Set(['url', 'github']);

  const ATMOSPHERES = [
    ['day', 'Jour'],
    ['sunset', 'Coucher de soleil'],
    ['sunset-deep', 'Coucher de soleil profond'],
    ['dusk', 'Crépuscule'],
    ['night', 'Nuit'],
    ['neon-night', 'Nuit néon'],
  ];

  /** Modèles utilisés par le bouton « Ajouter » de chaque liste. */
  const TEMPLATES = {
    'scenes.about.paragraphs': '',
    'scenes.about.badges': { label: '', value: '' },
    'scenes.skills.categories': { id: '', name: '', shortName: '', code: '', description: '', items: [] },
    'scenes.skills.categories.*.items': { name: '', level: 70 },
    'scenes.missions.items': {
      id: '', code: '', title: '', stack: '', difficulty: 3,
      summary: '', briefing: '', objectives: [], github: '',
    },
    'scenes.missions.items.*.objectives': '',
    'scenes.parcours.stats': { value: 0, suffix: '', label: '' },
    'scenes.parcours.timeline': { period: '', role: '', place: '', details: '' },
    'scenes.contact.links': { id: '', label: '', sublabel: '', url: '' },
  };

  /** Libellé d'un élément pour le bouton « Ajouter … ». */
  const ITEM_NAMES = {
    'scenes.about.paragraphs': 'un paragraphe',
    'scenes.about.badges': 'un badge',
    'scenes.skills.categories': 'une catégorie',
    'scenes.skills.categories.*.items': 'une compétence',
    'scenes.missions.items': 'un projet',
    'scenes.missions.items.*.objectives': 'un objectif',
    'scenes.parcours.stats': 'un chiffre',
    'scenes.parcours.timeline': 'une étape',
    'scenes.contact.links': 'un lien',
  };

  const SCENE_NAMES = {
    hero: 'Introduction', about: 'À propos', walk: 'En route', skills: 'Compétences',
    missions: 'Missions', parcours: 'Parcours', contact: 'Contact',
  };

  /** Champs d'une scène déjà édités dans un onglet dédié (exclus de « Textes du site »). */
  const HANDLED = {
    hero: ['badge', 'title', 'subtitle', 'tagline'],
    about: ['headline', 'paragraphs', 'badges'],
    skills: ['categories'],
    missions: ['items'],
    parcours: ['stats', 'timeline'],
    contact: ['lead', 'links'],
  };

  const TABS = [
    {
      id: 'profil',
      label: 'Profil',
      sections: [
        { title: 'Introduction', hint: 'Le premier écran du site.', path: ['scenes', 'hero'], only: HANDLED.hero },
        { title: 'À propos', hint: 'Votre présentation.', path: ['scenes', 'about'], only: HANDLED.about },
      ],
    },
    {
      id: 'projets',
      label: 'Projets',
      count: (d) => d.scenes.missions.items.length,
      sections: [
        {
          title: 'Projets',
          hint: 'Chaque projet devient une carte « Mission ». Utilisez les flèches pour changer l’ordre.',
          path: ['scenes', 'missions', 'items'],
        },
      ],
    },
    {
      id: 'competences',
      label: 'Compétences',
      count: (d) => d.scenes.skills.categories.reduce((n, c) => n + (c.items || []).length, 0),
      sections: [
        { title: 'Compétences', hint: 'Chaque catégorie est une branche de la roue.', path: ['scenes', 'skills', 'categories'] },
      ],
    },
    {
      id: 'parcours',
      label: 'Parcours',
      sections: [
        { title: 'Chiffres clés', path: ['scenes', 'parcours', 'stats'] },
        { title: 'Frise', hint: 'Du plus récent au plus ancien.', path: ['scenes', 'parcours', 'timeline'] },
      ],
    },
    {
      id: 'contact',
      label: 'Contact',
      sections: [{ title: 'Contact', path: ['scenes', 'contact'], only: HANDLED.contact }],
    },
    {
      id: 'textes',
      label: 'Textes du site',
      sections: (d) => [
        { title: 'Général', hint: 'Titre, description, marque et pied de page.', path: ['meta'] },
        ...Object.keys(d.scenes).map((id) => ({
          title: `Section « ${SCENE_NAMES[id] || id} »`,
          path: ['scenes', id],
          except: HANDLED[id] || [],
        })),
      ],
    },
  ];

  /* ------------------------------------------------------------------ */
  /* État                                                                */
  /* ------------------------------------------------------------------ */

  let data = null;
  let savedSnapshot = '';
  let canSave = false;
  let saving = false;
  let currentTab = TABS[0].id;
  const openItems = new WeakSet();

  const $ = (sel) => document.querySelector(sel);
  const panel = $('#panel');
  const btnSave = $('#btn-save');
  const statusEl = $('#status');

  /* ------------------------------------------------------------------ */
  /* Utilitaires                                                         */
  /* ------------------------------------------------------------------ */

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) if (child != null) node.append(child);
    return node;
  }

  const pattern = (path) => path.map((p) => (typeof p === 'number' ? '*' : p)).join('.');
  const getAt = (path) => path.reduce((obj, key) => (obj == null ? obj : obj[key]), data);
  const clone = (v) => JSON.parse(JSON.stringify(v));

  function labelFor(key) {
    if (LABELS[key]) return LABELS[key];
    return String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
  }

  function slugify(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function blankLike(value) {
    if (Array.isArray(value)) return [];
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blankLike(v)]));
    }
    if (typeof value === 'number') return 0;
    if (typeof value === 'boolean') return false;
    return '';
  }

  function templateFor(arrayPath, arr) {
    const tpl = TEMPLATES[pattern(arrayPath)];
    if (tpl !== undefined) return clone(tpl);
    return arr.length ? blankLike(arr[0]) : '';
  }

  /* ------------------------------------------------------------------ */
  /* Statut / sauvegarde                                                 */
  /* ------------------------------------------------------------------ */

  const isDirty = () => data && JSON.stringify(data) !== savedSnapshot;

  function refreshStatus() {
    const dirty = isDirty();
    btnSave.disabled = !canSave || !dirty || saving;
    statusEl.className = 'status';
    if (saving) statusEl.textContent = 'Enregistrement…';
    else if (dirty) {
      statusEl.textContent = '● Modifications non enregistrées';
      statusEl.classList.add('status--dirty');
    } else statusEl.textContent = canSave ? 'À jour' : 'Lecture seule';
    document.title = `${dirty ? '● ' : ''}Back-office Portfolio`;
  }

  function onChange() {
    refreshStatus();
    updateTabCounts();
  }

  let toastTimer;
  function toast(message, kind = '') {
    const node = $('#toast');
    node.textContent = message;
    node.className = `toast toast--show${kind ? ` toast--${kind}` : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.className = 'toast'; }, kind === 'error' ? 6000 : 2600);
  }

  /** Complète les identifiants vides et vérifie les champs importants. */
  function prepareForSave() {
    const errors = [];

    const fillIds = (list, source) => {
      const used = new Set();
      list.forEach((item) => {
        if (!item.id) item.id = slugify(source(item)) || `element-${used.size + 1}`;
        let id = item.id;
        for (let n = 2; used.has(id); n++) id = `${item.id}-${n}`;
        item.id = id;
        used.add(id);
      });
    };
    fillIds(data.scenes.missions.items, (m) => m.title);
    fillIds(data.scenes.skills.categories, (c) => c.name);
    fillIds(data.scenes.contact.links, (l) => l.label);

    data.scenes.missions.items.forEach((m, i) => {
      if (!m.title.trim()) errors.push({ msg: `Le projet n°${i + 1} n’a pas de titre.`, tab: 'projets' });
    });
    data.scenes.skills.categories.forEach((c, i) => {
      if (!c.name.trim()) errors.push({ msg: `La catégorie n°${i + 1} n’a pas de nom.`, tab: 'competences' });
    });

    document.querySelectorAll('input[type="url"]').forEach((input) => {
      if (input.value && !input.checkValidity()) {
        errors.push({ msg: `Adresse invalide : « ${input.value} » (elle doit commencer par https:// ou mailto:).`, node: input });
      }
    });
    return errors;
  }

  async function save() {
    if (!canSave || saving || !isDirty()) return;
    const errors = prepareForSave();
    if (errors.length) {
      const first = errors[0];
      if (first.tab && first.tab !== currentTab) selectTab(first.tab);
      first.node?.focus();
      toast(first.msg + (errors.length > 1 ? ` (+${errors.length - 1} autre(s))` : ''), 'error');
      return;
    }
    saving = true;
    refreshStatus();
    try {
      const res = await fetch(API_URL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || `Erreur ${res.status}`);
      savedSnapshot = JSON.stringify(data);
      render();
      toast('Enregistré ✔ — rechargez le site pour voir le résultat.', 'ok');
    } catch (err) {
      toast(`Échec de l’enregistrement : ${err.message}`, 'error');
    } finally {
      saving = false;
      refreshStatus();
    }
  }

  function download() {
    prepareForSave();
    const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'content.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ------------------------------------------------------------------ */
  /* Champs                                                              */
  /* ------------------------------------------------------------------ */

  function renderPrimitive(holder, key, path, { inList = false } = {}) {
    const value = holder[key];
    const pat = pattern(path);
    const parentKey = inList ? path[path.length - 2] : key;
    const set = (v) => { holder[key] = v; onChange(); };
    let control;

    if (key === 'atmosphere') {
      control = el('select', { onchange: (e) => set(e.target.value) },
        ATMOSPHERES.map(([v, label]) => el('option', { value: v, selected: v === value, text: label })));
      if (!ATMOSPHERES.some(([v]) => v === value)) control.prepend(el('option', { value, selected: true, text: value }));
    } else if (key === 'difficulty') {
      control = el('select', { onchange: (e) => set(Number(e.target.value)) },
        [1, 2, 3, 4, 5].map((n) => el('option', { value: n, selected: n === value, text: `${'★'.repeat(n)}${'☆'.repeat(5 - n)}  (${n}/5)` })));
    } else if (key === 'level') {
      const range = el('input', { type: 'range', min: 0, max: 100, step: 1, value, 'aria-label': labelFor(key) });
      const num = el('input', { type: 'number', min: 0, max: 100, step: 1, value, 'aria-label': labelFor(key) });
      range.addEventListener('input', () => { num.value = range.value; set(Number(range.value)); });
      num.addEventListener('input', () => {
        const n = Math.max(0, Math.min(100, Number(num.value) || 0));
        range.value = n;
        set(n);
      });
      control = el('div', { class: 'range' }, range, num);
    } else if (typeof value === 'number') {
      control = el('input', { type: 'number', value, step: 'any', oninput: (e) => set(e.target.value === '' ? 0 : Number(e.target.value)) });
    } else if (typeof value === 'boolean') {
      control = el('input', { type: 'checkbox', checked: value, onchange: (e) => set(e.target.checked) });
    } else {
      const long = TEXTAREA_KEYS.has(parentKey) || String(value).length > 90 || pat === 'meta.description';
      const attrs = { oninput: (e) => set(e.target.value) };
      if (URL_KEYS.has(key)) {
        Object.assign(attrs, key === 'url'
          ? { type: 'url', placeholder: 'https://… ou mailto:…', pattern: '(https?://|mailto:).+' }
          : { type: 'url', placeholder: 'https://…', pattern: 'https?://.+' });
      }
      if (inList) attrs['aria-label'] = labelFor(parentKey);
      control = long
        ? el('textarea', { ...attrs, rows: Math.min(8, Math.max(3, Math.ceil(String(value).length / 80))) })
        : el('input', { type: 'text', ...attrs });
      control.value = value ?? '';
      if (URL_KEYS.has(key)) {
        control.addEventListener('blur', () => control.classList.toggle('is-invalid', !!control.value && !control.checkValidity()));
      }
    }

    if (inList) return control;

    const hint = HINTS[pat];
    const wide = control.tagName === 'TEXTAREA';
    return el('label', { class: `field${wide ? ' field--wide' : ''}` },
      el('span', { class: 'field__label', text: labelFor(key) }),
      control,
      hint ? el('span', { class: 'field__hint', text: hint }) : null);
  }

  function renderField(holder, key, path) {
    const value = holder[key];
    if (Array.isArray(value)) return renderArray(holder, key, path);
    if (value && typeof value === 'object') {
      return el('fieldset', { class: 'group' },
        el('legend', { class: 'field__label', text: labelFor(key) }),
        renderObject(value, path));
    }
    return renderPrimitive(holder, key, path);
  }

  function renderObject(obj, path, { only, except } = {}) {
    const grid = el('div', { class: 'grid' });
    // Le titre (ou le nom) en premier, l'identifiant technique en dernier.
    const rank = (k) => (['title', 'name', 'role'].includes(k) ? 0 : k === 'id' ? 2 : 1);
    const keys = (only ? only.filter((k) => k in obj) : Object.keys(obj)).sort((a, b) => rank(a) - rank(b));
    for (const key of keys) {
      if (except && except.includes(key)) continue;
      grid.append(renderField(obj, key, path.concat(key)));
    }
    return grid;
  }

  /* ------------------------------------------------------------------ */
  /* Listes                                                              */
  /* ------------------------------------------------------------------ */

  function cardTitle(item) {
    return item.title || item.name || item.role || item.label || item.period || '';
  }

  function cardSubtitle(item, path) {
    const pat = pattern(path);
    if (pat === 'scenes.missions.items') return [item.code, item.stack].filter(Boolean).join(' • ');
    if (pat === 'scenes.skills.categories') return `${item.code || ''} • ${(item.items || []).length} compétence(s)`;
    if ('level' in item) return `${item.level} %`;
    if (pat === 'scenes.parcours.stats') return `${item.value}${item.suffix || ''}`;
    if (pat === 'scenes.parcours.timeline') return [item.period, item.place].filter(Boolean).join(' • ');
    return item.sublabel || item.value || item.url || '';
  }

  function moveItem(arr, from, to) {
    if (to < 0 || to >= arr.length) return;
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);
    onChange();
    render();
  }

  function itemTools(arr, i, path, { duplicate = false } = {}) {
    const stop = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
    return [
      el('button', { type: 'button', class: 'icon-btn icon-btn--move', title: 'Monter', 'aria-label': 'Monter', disabled: i === 0, onclick: stop(() => moveItem(arr, i, i - 1)), text: '↑' }),
      el('button', { type: 'button', class: 'icon-btn icon-btn--move', title: 'Descendre', 'aria-label': 'Descendre', disabled: i === arr.length - 1, onclick: stop(() => moveItem(arr, i, i + 1)), text: '↓' }),
      duplicate
        ? el('button', {
            type: 'button', class: 'icon-btn', title: 'Dupliquer', 'aria-label': 'Dupliquer',
            onclick: stop(() => {
              const copy = clone(arr[i]);
              if ('id' in copy) copy.id = '';
              arr.splice(i + 1, 0, copy);
              openItems.add(copy);
              onChange();
              render();
            }),
            text: '⧉',
          })
        : null,
      el('button', {
        type: 'button', class: 'icon-btn icon-btn--danger', title: 'Supprimer', 'aria-label': 'Supprimer',
        onclick: stop(() => {
          const item = arr[i];
          const name = typeof item === 'object' ? cardTitle(item) : '';
          const filled = typeof item === 'object' ? JSON.stringify(item) !== JSON.stringify(blankLike(item)) : item !== '';
          if (filled && !window.confirm(`Supprimer ${name ? `« ${name} »` : 'cet élément'} ?`)) return;
          arr.splice(i, 1);
          onChange();
          render();
        }),
        text: '✕',
      }),
    ];
  }

  function renderCard(arr, i, path) {
    const item = arr[i];
    const itemPath = path.concat(i);
    const titleEl = el('span', { class: 'card__title' });
    const subEl = el('span', { class: 'card__sub' });
    const updateSummary = () => {
      const t = cardTitle(item);
      titleEl.textContent = t || 'Sans titre';
      titleEl.classList.toggle('card__title--empty', !t);
      subEl.textContent = cardSubtitle(item, path);
    };
    updateSummary();

    const card = el('details', { class: 'card', open: openItems.has(item) },
      el('summary', { class: 'card__summary' },
        el('span', { class: 'card__chevron', 'aria-hidden': 'true', text: '▸' }),
        el('span', { class: 'card__titles' }, titleEl, subEl),
        el('span', { class: 'card__tools' }, itemTools(arr, i, path, { duplicate: true }))),
      el('div', { class: 'card__body' }, renderObject(item, itemPath)));

    card.addEventListener('toggle', () => (card.open ? openItems.add(item) : openItems.delete(item)));
    card.addEventListener('input', updateSummary);
    card.addEventListener('change', updateSummary);
    return card;
  }

  function renderArray(holder, key, path, { title } = {}) {
    const arr = holder[key];
    const pat = pattern(path);
    const tpl = templateFor(path, arr);
    const ofObjects = arr.length ? typeof arr[0] === 'object' : typeof tpl === 'object';

    const list = el('div', { class: 'array__list' });
    if (!arr.length) list.append(el('p', { class: 'array__empty', text: 'Aucun élément pour le moment.' }));
    arr.forEach((_, i) => {
      list.append(ofObjects
        ? renderCard(arr, i, path)
        : el('div', { class: 'row' }, renderPrimitive(arr, i, path.concat(i), { inList: true }),
            el('span', { class: 'row__tools' }, itemTools(arr, i, path))));
    });

    const add = el('button', {
      type: 'button',
      class: 'btn btn--add',
      text: `+ Ajouter ${ITEM_NAMES[pat] || 'un élément'}`,
      onclick: () => {
        const item = templateFor(path, arr);
        if (pat === 'scenes.missions.items') item.code = `OPÉRATION ${String(arr.length + 1).padStart(2, '0')}`;
        if (pat === 'scenes.skills.categories') item.code = `CAT-${String(arr.length + 1).padStart(2, '0')}`;
        arr.push(item);
        if (typeof item === 'object') openItems.add(item);
        onChange();
        render();
        // Place le curseur dans le nouvel élément.
        const lists = panel.querySelectorAll(`[data-array="${CSS.escape(path.join('.'))}"] > .array__list`);
        const last = lists[0]?.lastElementChild;
        last?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        last?.querySelector('input:not([type=range]), textarea')?.focus({ preventScroll: true });
      },
    });

    return el('div', { class: 'array', 'data-array': path.join('.') },
      title ? null : el('div', { class: 'array__head' },
        el('span', { class: 'field__label', text: labelFor(key) }),
        el('span', { class: 'array__count', text: `${arr.length}` })),
      list,
      add);
  }

  /* ------------------------------------------------------------------ */
  /* Onglets                                                             */
  /* ------------------------------------------------------------------ */

  function renderSection(section) {
    const value = getAt(section.path);
    if (value === undefined) return null;
    const key = section.path[section.path.length - 1];
    const holder = getAt(section.path.slice(0, -1));

    let body;
    if (Array.isArray(value)) {
      body = renderArray(holder, key, section.path, { title: section.title });
    } else {
      const grid = renderObject(value, section.path, section);
      if (!grid.childElementCount) return null;
      body = el('div', { class: 'box' }, grid);
    }

    return el('section', { class: 'section' },
      el('div', { class: 'section__head' },
        el('h2', { class: 'section__title', text: section.title }),
        section.hint ? el('p', { class: 'section__hint', text: section.hint }) : null),
      body);
  }

  function render() {
    if (!data) return;
    const tab = TABS.find((t) => t.id === currentTab) || TABS[0];
    const sections = typeof tab.sections === 'function' ? tab.sections(data) : tab.sections;
    const y = window.scrollY;
    panel.replaceChildren(...sections.map(renderSection).filter(Boolean));
    window.scrollTo(0, y);
    updateTabCounts();
  }

  function renderTabs() {
    $('#tabs').replaceChildren(...TABS.map((tab) =>
      el('button', {
        type: 'button', class: 'tab', role: 'tab', id: `tab-${tab.id}`,
        'aria-selected': String(tab.id === currentTab),
        onclick: () => selectTab(tab.id),
      }, tab.label, tab.count ? el('span', { class: 'tab__count', 'data-count': tab.id }) : null)));
  }

  function updateTabCounts() {
    if (!data) return;
    TABS.forEach((tab) => {
      const node = document.querySelector(`[data-count="${tab.id}"]`);
      if (node) node.textContent = tab.count(data);
    });
  }

  function selectTab(id) {
    if (!TABS.some((t) => t.id === id)) id = TABS[0].id;
    currentTab = id;
    if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
    document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.id === `tab-${id}`)));
    panel.setAttribute('aria-labelledby', `tab-${id}`);
    render();
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------ */
  /* Démarrage                                                           */
  /* ------------------------------------------------------------------ */

  async function load() {
    try {
      const res = await fetch(API_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      data = await res.json();
      canSave = true;
    } catch {
      try {
        const res = await fetch(STATIC_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        data = await res.json();
      } catch {
        panel.replaceChildren(el('p', { class: 'loading', text: 'Impossible de charger data/content.json.' }));
        return;
      }
      const banner = $('#banner');
      banner.hidden = false;
      banner.innerHTML =
        '<strong>Lecture seule.</strong> Pour enregistrer directement, lancez <code>npm run admin</code> dans le dossier du projet. ' +
        'Sinon, modifiez puis cliquez sur « Télécharger » et remplacez <code>data/content.json</code>.';
    }
    savedSnapshot = JSON.stringify(data);
    renderTabs();
    selectTab(location.hash.slice(1) || TABS[0].id);
    refreshStatus();
  }

  btnSave.addEventListener('click', save);
  $('#btn-download').addEventListener('click', download);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      save();
    }
  });
  window.addEventListener('beforeunload', (e) => {
    if (isDirty()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  load();
})();
