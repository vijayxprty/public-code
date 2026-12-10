(() => {
  'use strict';

  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width: 700px)');
  const precisePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const scenes = new Map();
  const entries = [...document.querySelectorAll('[data-motion-reveal], [data-motion-stagger]')];
  const ambientScenes = new Map();
  let frame = 0;
  let observer;

  function sceneFor(element) {
    if (!scenes.has(element)) scenes.set(element, { element, layers: [], progress: false });
    return scenes.get(element);
  }

  for (const layer of document.querySelectorAll('[data-motion-parallax]')) {
    const speed = Number(layer.dataset.motionParallax);
    if (!Number.isFinite(speed) || speed === 0) continue;
    const anchor = layer.parentElement.closest('[data-motion-scene]') || layer.parentElement;
    sceneFor(anchor).layers.push({ layer, speed: Math.max(-.4, Math.min(.4, speed)) });
  }

  for (const element of document.querySelectorAll('[data-motion-progress]')) sceneFor(element).progress = true;
  for (const group of document.querySelectorAll('[data-motion-stagger]')) {
    [...group.children].forEach((child, index) => child.style.setProperty('--motion-index', Math.min(index, 8)));
  }

  function updateAmbient(scene) {
    const available = !reduced.matches;
    const playing = available && scene.visible && !scene.userPaused && !document.hidden;
    const changed = scene.element.hasAttribute('data-ambient-active') !== playing ||
      scene.element.hasAttribute('data-ambient-paused') !== scene.userPaused;
    scene.button.hidden = !available;
    scene.button.textContent = scene.userPaused ? scene.playLabel : scene.pauseLabel;
    scene.element.toggleAttribute('data-ambient-active', playing);
    scene.element.toggleAttribute('data-ambient-paused', scene.userPaused);
    if (changed) scene.element.dispatchEvent(new CustomEvent('ambientstatechange', { detail: { playing, paused: scene.userPaused } }));
  }

  for (const element of document.querySelectorAll('[data-ambient]')) {
    const button = element.querySelector('[data-ambient-toggle]');
    if (!button) continue;
    const scene = {
      element, button, visible: false, userPaused: false,
      pauseLabel: button.dataset.pauseLabel || button.textContent.trim() || 'Pause animation',
      playLabel: button.dataset.playLabel || 'Resume animation',
    };
    ambientScenes.set(element, scene);
    button.addEventListener('click', () => {
      scene.userPaused = !scene.userPaused;
      updateAmbient(scene);
    });
  }

  function updateAmbientScenes() {
    for (const scene of ambientScenes.values()) updateAmbient(scene);
  }

  if (ambientScenes.size) {
    if ('IntersectionObserver' in window) {
      const ambientObserver = new IntersectionObserver((changes) => {
        for (const change of changes) {
          const scene = ambientScenes.get(change.target);
          scene.visible = change.isIntersecting && change.intersectionRatio > 0;
          updateAmbient(scene);
        }
      });
      for (const scene of ambientScenes.values()) ambientObserver.observe(scene.element);
    } else {
      for (const scene of ambientScenes.values()) scene.visible = true;
    }
    document.addEventListener('visibilitychange', updateAmbientScenes);
    reduced.addEventListener?.('change', updateAmbientScenes);
    updateAmbientScenes();
  }

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  function syncScroll() {
    frame = 0;
    if (reduced.matches) return;
    const height = window.innerHeight;
    const multiplier = compact.matches ? .62 : 1;
    const layout = [];
    for (const scene of scenes.values()) {
      const box = scene.element.getBoundingClientRect();
      if (!box.height || box.bottom < -160 || box.top > height + 160) continue;
      layout.push({ scene, box });
    }
    for (const { scene, box } of layout) {
      const distance = height / 2 - (box.top + box.height / 2);
      const limit = Math.min(185, box.height * .29) * multiplier;
      for (const { layer, speed } of scene.layers) {
        const y = clamp(distance * speed * multiplier, -limit, limit);
        layer.style.setProperty('--motion-y', `${y.toFixed(1)}px`);
      }
      if (scene.progress) {
        const progress = clamp((height - box.top) / (height + box.height), 0, 1);
        scene.element.style.setProperty('--motion-progress', progress.toFixed(3));
      }
    }
  }

  function queueScroll() {
    if (!frame && !reduced.matches) frame = window.requestAnimationFrame(syncScroll);
  }

  function enableMotion() {
    root.toggleAttribute('data-motion-ready', !reduced.matches);
    observer?.disconnect();
    if (reduced.matches) {
      for (const entry of entries) entry.removeAttribute('data-motion-pending');
      for (const scene of scenes.values()) {
        scene.element.style.removeProperty('--motion-progress');
        for (const { layer } of scene.layers) layer.style.removeProperty('--motion-y');
      }
      return;
    }
    if ('IntersectionObserver' in window && !observer) {
      observer = new IntersectionObserver((changes) => {
        for (const change of changes) {
          if (!change.isIntersecting) continue;
          change.target.removeAttribute('data-motion-pending');
          observer.unobserve(change.target);
        }
      }, { threshold: .035, rootMargin: '0px 0px -6% 0px' });
      for (const entry of entries) {
        if (entry.getBoundingClientRect().top < window.innerHeight - 24) continue;
        entry.setAttribute('data-motion-pending', '');
        observer.observe(entry);
      }
    }
    queueScroll();
  }

  for (const target of document.querySelectorAll('[data-motion-hover="tilt"]')) {
    let pointerFrame = 0;
    let position;
    target.addEventListener('pointermove', (event) => {
      if (reduced.matches || !precisePointer.matches || event.pointerType === 'touch') return;
      position = { x: event.clientX, y: event.clientY };
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        pointerFrame = 0;
        const box = target.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const x = clamp((position.x - box.left) / box.width, 0, 1) - .5;
        const y = clamp((position.y - box.top) / box.height, 0, 1) - .5;
        target.style.setProperty('--motion-rx', `${(-y * 17).toFixed(1)}deg`);
        target.style.setProperty('--motion-ry', `${(x * 17).toFixed(1)}deg`);
      });
    }, { passive: true });
    target.addEventListener('pointerleave', () => {
      if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      target.style.removeProperty('--motion-rx');
      target.style.removeProperty('--motion-ry');
    });
  }

  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll, { passive: true });
  window.addEventListener('load', queueScroll, { once: true });
  reduced.addEventListener?.('change', enableMotion);
  enableMotion();
})();
