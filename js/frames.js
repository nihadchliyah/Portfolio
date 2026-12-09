/**
 * Gestionnaire de séquences d'images WebP & rendu sur <canvas>
 * - Préchargement progressif : 30 premières images d'abord, le reste en arrière-plan
 * - Sélection automatique de la résolution mobile (960px) si disponible
 * - Bascule propre vers le mode sans vidéo (CSS/SVG) si ./frames est vide
 */
(function (global) {
  'use strict';

  const INITIAL_PRELOAD_TARGET = 30;
  const BACKGROUND_CONCURRENCY = 6;

  function padFrame(index) {
    return String(index + 1).padStart(4, '0') + '.webp';
  }

  function createFrameManager(options) {
    const canvas = options.canvas;
    const ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;
    const onProgress = typeof options.onProgress === 'function' ? options.onProgress : function () {};
    const onReady = typeof options.onReady === 'function' ? options.onReady : function () {};
    const reducedMotion = Boolean(options.reducedMotion);

    const state = {
      hasVideo: false,
      isMobile: global.innerWidth <= 768,
      scenes: {},
      cache: new Map(), // key: `${scene}:${index}` -> HTMLImageElement
      lastDrawnKey: null,
      currentScene: 'hero',
      currentProgress: 0,
      width: 0,
      height: 0
    };

    function resizeCanvas() {
      if (!canvas) return;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      state.width = global.innerWidth;
      state.height = global.innerHeight;
      canvas.width = Math.max(1, Math.floor(state.width * dpr));
      canvas.height = Math.max(1, Math.floor(state.height * dpr));
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (state.hasVideo) {
        state.lastDrawnKey = null;
        drawSceneProgress(state.currentScene, state.currentProgress);
      }
    }

    function getSceneMeta(sceneKey) {
      const entry = state.scenes[sceneKey];
      if (!entry) return null;
      const useMobile = state.isMobile && entry.mobileCount > 0 && entry.mobilePath;
      return {
        count: useMobile ? entry.mobileCount : entry.count,
        basePath: useMobile ? entry.mobilePath : entry.path
      };
    }

    function loadSingleFrame(sceneKey, frameIndex) {
      const key = `${sceneKey}:${frameIndex}`;
      if (state.cache.has(key)) {
        return Promise.resolve(state.cache.get(key));
      }

      const meta = getSceneMeta(sceneKey);
      if (!meta || frameIndex < 0 || frameIndex >= meta.count) {
        return Promise.resolve(null);
      }

      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = function () {
          state.cache.set(key, img);
          resolve(img);
        };
        img.onerror = function () {
          resolve(null);
        };
        img.src = `${meta.basePath}/${padFrame(frameIndex)}`;
      });
    }

    function findNearestLoaded(sceneKey, targetIndex) {
      const exact = state.cache.get(`${sceneKey}:${targetIndex}`);
      if (exact) return exact;

      const meta = getSceneMeta(sceneKey);
      if (!meta) return null;

      for (let offset = 1; offset < meta.count; offset += 1) {
        const before = targetIndex - offset;
        if (before >= 0 && state.cache.has(`${sceneKey}:${before}`)) {
          return state.cache.get(`${sceneKey}:${before}`);
        }
        const after = targetIndex + offset;
        if (after < meta.count && state.cache.has(`${sceneKey}:${after}`)) {
          return state.cache.get(`${sceneKey}:${after}`);
        }
      }
      return null;
    }

    function drawCoverImage(img) {
      if (!ctx || !img || !img.naturalWidth || !img.naturalHeight) return;
      const cw = state.width || global.innerWidth;
      const ch = state.height || global.innerHeight;
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const viewRatio = cw / ch;

      let drawW;
      let drawH;
      let offsetX = 0;
      let offsetY = 0;

      if (viewRatio > imgRatio) {
        drawW = cw;
        drawH = cw / imgRatio;
        offsetY = (ch - drawH) * 0.5;
      } else {
        drawH = ch;
        drawW = ch * imgRatio;
        offsetX = (cw - drawW) * 0.5;
      }

      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    }

    function drawSceneProgress(sceneKey, progress) {
      if (!state.hasVideo || !ctx) return;

      const meta = getSceneMeta(sceneKey);
      if (!meta || meta.count <= 0) return;

      state.currentScene = sceneKey;
      state.currentProgress = progress;

      const clamped = Math.max(0, Math.min(1, progress));
      const frameIndex = reducedMotion
        ? 0
        : Math.min(meta.count - 1, Math.floor(clamped * (meta.count - 1)));
      const key = `${sceneKey}:${frameIndex}`;

      if (key === state.lastDrawnKey) return;

      const img = findNearestLoaded(sceneKey, frameIndex);
      if (img) {
        drawCoverImage(img);
        state.lastDrawnKey = key;
      } else {
        loadSingleFrame(sceneKey, frameIndex).then((loaded) => {
          if (loaded && state.currentScene === sceneKey) {
            drawCoverImage(loaded);
            state.lastDrawnKey = key;
          }
        });
      }
    }

    async function preloadQueue(tasks, concurrency) {
      let cursor = 0;
      async function worker() {
        while (cursor < tasks.length) {
          const item = tasks[cursor];
          cursor += 1;
          await loadSingleFrame(item.scene, item.index);
        }
      }
      const workers = [];
      for (let i = 0; i < Math.min(concurrency, tasks.length); i += 1) {
        workers.push(worker());
      }
      await Promise.all(workers);
    }

    async function init() {
      resizeCanvas();
      global.addEventListener('resize', resizeCanvas);

      let manifest = null;
      try {
        const response = await fetch('data/frames.json', { cache: 'no-cache' });
        if (response.ok) {
          manifest = await response.json();
        }
      } catch (err) {
        manifest = null;
      }

      state.scenes = (manifest && manifest.scenes) || {};

      const allTasks = [];
      const sceneOrder = Object.keys(state.scenes);
      for (const sceneKey of sceneOrder) {
        const meta = getSceneMeta(sceneKey);
        if (!meta || meta.count <= 0) continue;

        if (reducedMotion) {
          allTasks.push({ scene: sceneKey, index: 0 });
        } else {
          for (let i = 0; i < meta.count; i += 1) {
            allTasks.push({ scene: sceneKey, index: i });
          }
        }
      }

      if (allTasks.length === 0) {
        state.hasVideo = false;
        onProgress(100);
        onReady({ hasVideo: false, totalFrames: 0 });
        return;
      }

      state.hasVideo = true;

      // Préchargement prioritaire des 30 premières images
      const initialBatch = allTasks.slice(0, INITIAL_PRELOAD_TARGET);
      const remainingBatch = allTasks.slice(INITIAL_PRELOAD_TARGET);

      let loadedCount = 0;
      await Promise.all(
        initialBatch.map((task) =>
          loadSingleFrame(task.scene, task.index).then(() => {
            loadedCount += 1;
            const pct = Math.round((loadedCount / initialBatch.length) * 100);
            onProgress(pct);
          })
        )
      );

      drawSceneProgress('hero', 0);
      onReady({ hasVideo: true, totalFrames: allTasks.length });

      // Préchargement progressif du reste en arrière-plan
      if (remainingBatch.length > 0) {
        preloadQueue(remainingBatch, BACKGROUND_CONCURRENCY);
      }
    }

    return {
      init,
      drawSceneProgress,
      hasVideo: function () {
        return state.hasVideo;
      }
    };
  }

  global.ViceFrameManager = {
    create: createFrameManager
  };
})(window);
