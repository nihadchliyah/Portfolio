/**
 * Portfolio Nihad Chliyah — Contrôleur principal
 * - Hydratation depuis data/content.json
 * - Écran de chargement & mode sans vidéo
 * - Roue de compétences ("L'Arsenal"), modale briefing de mission, stats animées
 * - GSAP + ScrollTrigger (scrubbing vidéo, parallaxe SVG, transitions atmosphériques)
 */
(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let appContent = null;
  let lastTriggerButton = null;
  let activeCategoryIndex = 0;

  /* ------------------------------------------------------------------------
     Utilitaires DOM
     ------------------------------------------------------------------------ */
  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $all(selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
  }

  function getByPath(obj, path) {
    return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
  }

  function createStarsMarkup(difficulty, maxStars) {
    const total = maxStars || 5;
    let html = '';
    for (let i = 1; i <= total; i += 1) {
      const filledClass = i <= difficulty ? 'is-filled' : '';
      html += `<span class="mission-stars__star ${filledClass}" aria-hidden="true">★</span>`;
    }
    return html;
  }

  /* ------------------------------------------------------------------------
     Hydratation depuis data/content.json
     ------------------------------------------------------------------------ */
  function applyContent(data) {
    appContent = data;

    if (data.meta) {
      document.title = data.meta.title || document.title;
      const metaDesc = $('meta[name="description"]');
      if (metaDesc && data.meta.description) {
        metaDesc.setAttribute('content', data.meta.description);
      }
    }

    $all('[data-content]').forEach((el) => {
      const val = getByPath(data, el.dataset.content);
      if (typeof val === 'string') {
        el.textContent = val;
      }
    });

    const scenes = data.scenes || {};

    // 1. Hero
    if (scenes.hero) {
      $('#hero-title').textContent = scenes.hero.title;
      $('#hero-badge-text').textContent = scenes.hero.badge || '';
      $('#hero-badge').hidden = !scenes.hero.badge;
      $('#hero-subtitle').textContent = scenes.hero.subtitle;
      $('#hero-tagline').textContent = scenes.hero.tagline;
    }

    // 2. About
    if (scenes.about) {
      $('#about-title').textContent = scenes.about.title;
      $('#about-subtitle').textContent = scenes.about.subtitle;
      $('#about-headline').textContent = scenes.about.headline;

      const paraWrap = $('#about-paragraphs');
      paraWrap.innerHTML = '';
      (scenes.about.paragraphs || []).forEach((text) => {
        const p = document.createElement('p');
        p.textContent = text;
        paraWrap.appendChild(p);
      });

      const badgesWrap = $('#about-badges');
      badgesWrap.innerHTML = '';
      (scenes.about.badges || []).forEach((badge) => {
        const card = document.createElement('div');
        card.className = 'about-badge-item';
        card.innerHTML = `
          <span class="about-badge-item__label"></span>
          <strong class="about-badge-item__value"></strong>
        `;
        card.querySelector('.about-badge-item__label').textContent = badge.label;
        card.querySelector('.about-badge-item__value').textContent = badge.value;
        badgesWrap.appendChild(card);
      });
    }

    // 3. Skills (L'Arsenal)
    if (scenes.skills) {
      $('#skills-title').textContent = scenes.skills.title;
      $('#skills-subtitle').textContent = scenes.skills.subtitle;
      $('#skills-instruction').textContent = scenes.skills.instruction;
      renderWeaponWheel(scenes.skills.categories || []);
    }

    // 4. Missions
    if (scenes.missions) {
      $('#missions-title').textContent = scenes.missions.title;
      $('#missions-subtitle').textContent = scenes.missions.subtitle;
      renderMissions(scenes.missions);
    }

    // 5. Parcours
    if (scenes.parcours) {
      $('#parcours-title').textContent = scenes.parcours.title;
      $('#parcours-subtitle').textContent = scenes.parcours.subtitle;
      renderParcours(scenes.parcours);
    }

    // 6. Contact
    if (scenes.contact) {
      $('#contact-title').textContent = scenes.contact.title;
      $('#contact-subtitle').textContent = scenes.contact.subtitle;
      $('#contact-lead').textContent = scenes.contact.lead;
      renderContactLinks(scenes.contact.links || []);
    }
  }

  /* ------------------------------------------------------------------------
     Skills : Roue des armes & jauges
     ------------------------------------------------------------------------ */
  function renderWeaponWheel(categories) {
    const wheelButtons = $('#wheel-buttons');
    wheelButtons.innerHTML = '';

    categories.forEach((cat, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wheel-slot wheel-slot--${idx % 4}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      btn.setAttribute('aria-controls', 'arsenal-panel');
      btn.dataset.categoryIndex = String(idx);
      btn.innerHTML = `
        <span class="wheel-slot__code"></span>
        <span class="wheel-slot__label"></span>
      `;
      btn.querySelector('.wheel-slot__code').textContent = cat.code;
      btn.querySelector('.wheel-slot__label').textContent = cat.shortName || cat.name;

      btn.addEventListener('click', () => selectSkillCategory(idx));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          selectSkillCategory((idx + 1) % categories.length, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          selectSkillCategory((idx - 1 + categories.length) % categories.length, true);
        }
      });

      wheelButtons.appendChild(btn);
    });

    if (categories.length > 0) {
      selectSkillCategory(0);
    }
  }

  function selectSkillCategory(index, moveFocus) {
    const categories = (appContent && appContent.scenes && appContent.scenes.skills && appContent.scenes.skills.categories) || [];
    const cat = categories[index];
    if (!cat) return;

    activeCategoryIndex = index;

    $all('.wheel-slot').forEach((btn, idx) => {
      const active = idx === index;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active && moveFocus) {
        btn.focus();
      }
    });

    $('#wheel-center-code').textContent = cat.code;
    $('#wheel-center-name').textContent = cat.name;
    $('#wheel-center-count').textContent = `${cat.items.length} éléments`;

    $('#arsenal-cat-code').textContent = cat.code;
    $('#arsenal-cat-name').textContent = cat.name;
    $('#arsenal-cat-total').textContent = `${cat.items.length} ITEMS`;
    $('#arsenal-cat-desc').textContent = cat.description || '';

    const grid = $('#skills-grid');
    grid.innerHTML = '';

    cat.items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'skill-item';
      card.innerHTML = `
        <div class="skill-item__top">
          <span class="skill-item__name"></span>
          <span class="skill-item__lvl"></span>
        </div>
        <div class="skill-item__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${item.level}" aria-label="${item.name}">
          <div class="skill-item__bar" style="width: ${reducedMotion ? item.level : 0}%"></div>
        </div>
      `;
      card.querySelector('.skill-item__name').textContent = item.name;
      card.querySelector('.skill-item__lvl').textContent = `${item.level}%`;
      grid.appendChild(card);

      if (!reducedMotion) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const bar = card.querySelector('.skill-item__bar');
            if (bar) bar.style.width = `${item.level}%`;
          });
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Missions & Panneau Briefing
     ------------------------------------------------------------------------ */
  function renderMissions(missionsData) {
    const grid = $('#missions-grid');
    grid.innerHTML = '';

    (missionsData.items || []).forEach((mission) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'mission-card';
      card.setAttribute('aria-label', `Ouvrir le briefing de ${mission.title}`);
      card.innerHTML = `
        <div class="mission-card__top">
          <span class="mission-card__code"></span>
          <span class="mission-stars" aria-label="Difficulté ${mission.difficulty} sur 5">
            ${createStarsMarkup(mission.difficulty, 5)}
          </span>
        </div>
        <div>
          <h3 class="mission-card__title"></h3>
          <p class="mission-card__stack"></p>
        </div>
        <p class="mission-card__summary"></p>
        <span class="mission-card__cta"></span>
      `;

      card.querySelector('.mission-card__code').textContent = mission.code;
      card.querySelector('.mission-card__title').textContent = mission.title;
      card.querySelector('.mission-card__stack').textContent = mission.stack;
      card.querySelector('.mission-card__summary').textContent = mission.summary;
      card.querySelector('.mission-card__cta').textContent = missionsData.ctaLabel || 'OUVRIR LE BRIEFING';

      card.addEventListener('click', () => openMissionModal(mission, card));
      grid.appendChild(card);
    });
  }

  function openMissionModal(mission, triggerEl) {
    lastTriggerButton = triggerEl || document.activeElement;
    const modal = $('#mission-modal');
    const missionsData = (appContent && appContent.scenes && appContent.scenes.missions) || {};

    $('#modal-mission-code').textContent = mission.code;
    $('#modal-mission-title').textContent = mission.title;
    $('#modal-mission-stack').textContent = mission.stack;
    $('#modal-mission-stars').innerHTML = createStarsMarkup(mission.difficulty, 5);
    $('#modal-mission-stars').setAttribute('aria-label', `Difficulté ${mission.difficulty} sur 5`);
    $('#modal-mission-briefing').textContent = mission.briefing;

    const list = $('#modal-mission-objectives');
    list.innerHTML = '';
    (mission.objectives || []).forEach((obj) => {
      const li = document.createElement('li');
      li.textContent = obj;
      list.appendChild(li);
    });

    const githubLink = $('#modal-mission-github');
    githubLink.href = mission.github || '#';
    githubLink.textContent = missionsData.modalActionLabel || 'VOIR SUR GITHUB';
    // Pas de bouton GitHub pour un projet dont le dépôt est privé.
    githubLink.style.display = mission.github ? '' : 'none';

    $('#modal-close-action').textContent = missionsData.modalCloseLabel || 'FERMER LE BRIEFING';

    modal.hidden = false;
    document.body.classList.add('modal-open');
    $('#modal-close-btn').focus();
  }

  function closeMissionModal() {
    const modal = $('#mission-modal');
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastTriggerButton && typeof lastTriggerButton.focus === 'function') {
      lastTriggerButton.focus();
    }
  }

  function setupModalEvents() {
    $all('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', closeMissionModal);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeMissionModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Parcours (Stats animées + Frise)
     ------------------------------------------------------------------------ */
  function renderParcours(parcoursData) {
    const statsGrid = $('#stats-grid');
    statsGrid.innerHTML = '';

    (parcoursData.stats || []).forEach((stat) => {
      const card = document.createElement('div');
      card.className = 'stat-card';
      card.innerHTML = `
        <span class="stat-card__value" data-target="${stat.value}" data-suffix="${stat.suffix || ''}">0${stat.suffix || ''}</span>
        <span class="stat-card__label"></span>
      `;
      card.querySelector('.stat-card__label').textContent = stat.label;
      statsGrid.appendChild(card);
    });

    const timeline = $('#parcours-timeline');
    timeline.innerHTML = '';

    (parcoursData.timeline || []).forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'timeline__item';
      li.innerHTML = `
        <span class="timeline__period"></span>
        <h3 class="timeline__role"></h3>
        <p class="timeline__place"></p>
        <p class="timeline__details"></p>
      `;
      li.querySelector('.timeline__period').textContent = entry.period;
      li.querySelector('.timeline__role').textContent = entry.role;
      li.querySelector('.timeline__place').textContent = entry.place;
      li.querySelector('.timeline__details').textContent = entry.details;
      timeline.appendChild(li);
    });

    if (reducedMotion) {
      animateStatCounters(true);
    }
  }

  let countersAnimated = false;
  function animateStatCounters(instant) {
    if (countersAnimated && !instant) return;
    countersAnimated = true;

    $all('.stat-card__value').forEach((el) => {
      const target = Number(el.dataset.target || 0);
      const suffix = el.dataset.suffix || '';
      if (instant || reducedMotion) {
        el.textContent = `${target}${suffix}`;
        return;
      }

      const counter = { val: 0 };
      if (window.gsap) {
        window.gsap.to(counter, {
          val: target,
          duration: 1.4,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = `${Math.round(counter.val)}${suffix}`;
          }
        });
      } else {
        el.textContent = `${target}${suffix}`;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Contact
     ------------------------------------------------------------------------ */
  function renderContactLinks(links) {
    const container = $('#contact-links');
    container.innerHTML = '';

    links.forEach((link, idx) => {
      const a = document.createElement('a');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = `neon-btn ${idx % 2 === 0 ? 'neon-btn--pink' : 'neon-btn--orange'}`;
      a.innerHTML = `
        <span class="neon-btn__label"></span>
        <span class="neon-btn__sub"></span>
      `;
      a.querySelector('.neon-btn__label').textContent = link.label;
      a.querySelector('.neon-btn__sub').textContent = link.sublabel || '';
      container.appendChild(a);
    });
  }

  /* ------------------------------------------------------------------------
     Curseur personnalisé
     ------------------------------------------------------------------------ */
  function setupCustomCursor() {
    if (reducedMotion) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    const cursor = $('#custom-cursor');
    if (!cursor) return;

    document.body.classList.add('has-custom-cursor');

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let currentX = mouseX;
    let currentY = mouseY;

    window.addEventListener(
      'mousemove',
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
      },
      { passive: true }
    );

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest('a, button, .mission-card, .wheel-slot')) {
        cursor.classList.add('is-hovering');
      }
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('a, button, .mission-card, .wheel-slot')) {
        cursor.classList.remove('is-hovering');
      }
    });

    function tick() {
      currentX += (mouseX - currentX) * 0.22;
      currentY += (mouseY - currentY) * 0.22;
      cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     HUD & transitions d'atmosphère
     ------------------------------------------------------------------------ */
  function setActiveScene(sceneEl) {
    if (!sceneEl) return;
    const sceneKey = sceneEl.dataset.scene;
    const atmosphere = sceneEl.dataset.atmosphere || 'day';
    document.body.setAttribute('data-atmosphere', atmosphere);

    const navLabel =
      appContent &&
      appContent.scenes &&
      appContent.scenes[sceneKey] &&
      appContent.scenes[sceneKey].navLabel;

    if (navLabel) {
      $('#hud-section-label').textContent = navLabel;
    }

    $all('.hud__dot').forEach((dot) => {
      dot.classList.toggle('is-active', dot.dataset.nav === sceneKey);
    });
  }

  /* ------------------------------------------------------------------------
     Animations GSAP + ScrollTrigger (scrubbing vidéo + parallaxe SVG)
     ------------------------------------------------------------------------ */
  function setupScrollAnimations(frameManager) {
    const scenes = $all('.scene');
    const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

    if (hasGsap && !reducedMotion) {
      window.gsap.registerPlugin(window.ScrollTrigger);

      // Parallaxe du décor Vice City en mode sans vidéo
      if (!frameManager.hasVideo()) {
        window.gsap.to('#parallax-skyline', {
          yPercent: -16,
          ease: 'none',
          scrollTrigger: {
            trigger: '#main-content',
            start: 'top top',
            end: 'bottom bottom',
            scrub: true
          }
        });

        window.gsap.to('#parallax-palms', {
          yPercent: -28,
          ease: 'none',
          scrollTrigger: {
            trigger: '#main-content',
            start: 'top top',
            end: 'bottom bottom',
            scrub: true
          }
        });

        window.gsap.to('#vice-sun', {
          yPercent: 26,
          scale: 0.9,
          ease: 'none',
          scrollTrigger: {
            trigger: '#main-content',
            start: 'top top',
            end: 'bottom bottom',
            scrub: true
          }
        });
      }

      scenes.forEach((sceneEl) => {
        const videoScene = sceneEl.dataset.videoScene || 'hero';

        window.ScrollTrigger.create({
          trigger: sceneEl,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveScene(sceneEl),
          onEnterBack: () => setActiveScene(sceneEl)
        });

        // Scrubbing vidéo image par image
        if (frameManager.hasVideo()) {
          window.ScrollTrigger.create({
            trigger: sceneEl,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            onUpdate: (self) => {
              frameManager.drawSceneProgress(videoScene, self.progress);
            }
          });
        }

        // Animations d'entrée des titres et blocs
        const animItems = $all('[data-anim]', sceneEl);
        if (animItems.length > 0 && sceneEl.id !== 'scene-hero') {
          window.gsap.from(animItems, {
            y: 34,
            opacity: 0,
            duration: 0.85,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sceneEl,
              start: 'top 72%',
              once: true
            }
          });
        }

        if (sceneEl.id === 'scene-parcours') {
          window.ScrollTrigger.create({
            trigger: sceneEl,
            start: 'top 65%',
            once: true,
            onEnter: () => animateStatCounters(false)
          });
        }
      });

      // Entrée douce du Hero au démarrage
      window.gsap.from('#scene-hero [data-anim]', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        delay: 0.15,
        ease: 'power3.out'
      });
    } else {
      // Fallback léger si GSAP absent ou prefers-reduced-motion actif
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveScene(entry.target);
              if (frameManager.hasVideo()) {
                frameManager.drawSceneProgress(entry.target.dataset.videoScene || 'hero', 0);
              }
              if (entry.target.id === 'scene-parcours') {
                animateStatCounters(true);
              }
            }
          });
        },
        { threshold: 0.35 }
      );
      scenes.forEach((s) => observer.observe(s));
    }
  }

  /* ------------------------------------------------------------------------
     Écran de chargement & démarrage
     ------------------------------------------------------------------------ */
  function setLoaderProgress(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const bar = $('#loader-bar');
    const label = $('#loader-percent');
    if (bar) bar.style.width = `${clamped}%`;
    if (label) label.textContent = `${clamped} %`;
  }

  function finishLoader() {
    const loader = $('#loader');
    setLoaderProgress(100);
    document.body.classList.remove('is-loading');
    if (loader) {
      loader.classList.add('is-done');
    }
  }

  async function bootstrap() {
    setupCustomCursor();
    setupModalEvents();
    setLoaderProgress(42);

    try {
      const res = await fetch('data/content.json', { cache: 'no-cache' });
      if (res.ok) {
        const contentData = await res.json();
        applyContent(contentData);
      }
    } catch (err) {
      // Le HTML contient déjà les valeurs par défaut en cas d'indisponibilité réseau
    }

    const frameManager = window.ViceFrameManager.create({
      canvas: $('#video-canvas'),
      reducedMotion,
      onProgress: (pct) => {
        setLoaderProgress(Math.max(42, pct));
      },
      onReady: (info) => {
        if (info.hasVideo) {
          document.body.classList.add('has-video');
        } else {
          const badge = $('#mode-badge');
          if (badge) badge.hidden = false;
        }
      }
    });

    await frameManager.init();

    // Petite pause visuelle pour laisser apprécier l'écran de chargement (0ms si reduced-motion)
    const finishDelay = reducedMotion ? 0 : 380;
    setTimeout(() => {
      finishLoader();
      setupScrollAnimations(frameManager);
      setActiveScene($('#scene-hero'));
    }, finishDelay);
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
