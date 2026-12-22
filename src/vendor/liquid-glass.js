/* Aurel Liquid Glass. The reference strength of 100% maps to a 64px SVG scale. */
(() => {
  'use strict';

  const REFRACTION_SCALE = 64;
  const selector = '.aurel-glass';
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const instances = new WeakMap();
  const chromium = navigator.userAgentData?.brands.some(({ brand }) => brand === 'Chromium') ||
    /\b(?:HeadlessChrome|Chrome|Chromium|Edg)\//.test(navigator.userAgent);
  const lensSupported = chromium && CSS.supports('backdrop-filter', 'blur(1px) url(#aurel-glass)');
  const blurSupported = CSS.supports('backdrop-filter', 'blur(1px)') ||
    CSS.supports('-webkit-backdrop-filter', 'blur(1px)');
  const solidPreference = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)');
  let nextId = 0;
  let definitions;

  function displacementMap(width, height, radius, bevel) {
    const canvas = document.createElement('canvas');
    const density = Math.min(.5, 220 / Math.max(width, height));
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    const context = canvas.getContext('2d');
    const map = context.createImageData(canvas.width, canvas.height);
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const straightX = halfWidth - radius;
    const straightY = halfHeight - radius;

    for (let row = 0; row < canvas.height; row++) {
      const y = (row + .5) * height / canvas.height - halfHeight;
      for (let column = 0; column < canvas.width; column++) {
        const x = (column + .5) * width / canvas.width - halfWidth;
        const cornerX = Math.abs(x) - straightX;
        const cornerY = Math.abs(y) - straightY;
        const outerX = Math.max(cornerX, 0);
        const outerY = Math.max(cornerY, 0);
        const distance = Math.hypot(outerX, outerY);
        const depth = radius - distance - Math.min(Math.max(cornerX, cornerY), 0);
        const offset = (row * canvas.width + column) * 4;
        let normalX = 0;
        let normalY = 0;
        if (distance > 0) {
          normalX = Math.sign(x) * outerX / distance;
          normalY = Math.sign(y) * outerY / distance;
        } else if (cornerX > cornerY) {
          normalX = Math.sign(x);
        } else {
          normalY = Math.sign(y);
        }
        const bend = Math.max(0, 1 - Math.max(depth, 0) / bevel);
        const intensity = 110 * bend * bend;
        map.data[offset] = 128 - normalX * intensity;
        map.data[offset + 1] = 128 - normalY * intensity;
        map.data[offset + 3] = 255;
      }
    }
    context.putImageData(map, 0, 0);
    return canvas.toDataURL('image/png');
  }

  function svgElement(name, attributes = {}) {
    const element = document.createElementNS(svgNamespace, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  function lensDefinitions() {
    if (!definitions) {
      const svg = svgElement('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
      svg.style.position = 'absolute';
      definitions = svgElement('defs');
      svg.append(definitions);
      document.body.append(svg);
    }
    return definitions;
  }

  function clamp(value, limit) {
    return Math.max(limit[0], Math.min(value, limit[1]));
  }

  function highlight(element, clientX, clientY) {
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height) return;
    element.style.setProperty('--aurel-glass-x', `${clamp((clientX - box.left) * 100 / box.width, [0, 100]).toFixed(1)}%`);
    element.style.setProperty('--aurel-glass-y', `${clamp((clientY - box.top) * 100 / box.height, [0, 100]).toFixed(1)}%`);
  }

  function clearHighlight(element) {
    element.style.removeProperty('--aurel-glass-x');
    element.style.removeProperty('--aurel-glass-y');
  }

  function setAmbient(element, value) {
    const level = clamp(value, [0, 1]).toFixed(3);
    if (element.style.getPropertyValue('--aurel-glass-ambient') !== level) {
      element.style.setProperty('--aurel-glass-ambient', level);
    }
  }

  function createLens(element) {
    if (!lensSupported) return () => {};
    const id = `aurel-refraction-${++nextId}`;
    const filter = svgElement('filter', { id, x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' });
    const map = svgElement('feImage', { preserveAspectRatio: 'none', result: 'bevel' });
    const displacement = svgElement('feDisplacementMap', {
      in: 'SourceGraphic', in2: 'bevel', scale: REFRACTION_SCALE, xChannelSelector: 'R', yChannelSelector: 'G',
    });
    filter.append(map, displacement);
    lensDefinitions().append(filter);
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.borderBoxSize?.[0]?.inlineSize ?? element.offsetWidth;
      const height = entry.borderBoxSize?.[0]?.blockSize ?? element.offsetHeight;
      if (width < 1 || height < 1) return;
      const halfShortSide = Math.min(width, height) / 2;
      const corner = getComputedStyle(element).borderTopLeftRadius.split(' ')[0];
      const scaledCorner = corner.endsWith('%') ? parseFloat(corner) * halfShortSide * .02 : parseFloat(corner);
      const radius = Math.min(scaledCorner || 0, halfShortSide);
      const isPanel = element.classList.contains('aurel-glass--panel');
      const bevel = Math.min(halfShortSide, isPanel ? 24 : 13);
      map.setAttribute('width', width);
      map.setAttribute('height', height);
      map.setAttribute('href', displacementMap(width, height, radius, bevel));
      element.style.setProperty('--aurel-glass-lens', `url(#${id})`);
      element.setAttribute('data-liquid-lens', '');
    });
    observer.observe(element, { box: 'border-box' });
    return () => {
      observer.disconnect();
      filter.remove();
      element.removeAttribute('data-liquid-lens');
      element.style.removeProperty('--aurel-glass-lens');
    };
  }

  function mount(element) {
    const existing = instances.get(element);
    if (existing) return existing;
    const removeLens = createLens(element);
    const press = event => highlight(element, event.clientX, event.clientY);
    const clear = () => clearHighlight(element);
    element.addEventListener('pointerdown', press);
    element.addEventListener('pointerleave', clear);
    element.addEventListener('pointercancel', clear);
    const dispose = () => {
      if (instances.get(element) !== dispose) return;
      element.removeEventListener('pointerdown', press);
      element.removeEventListener('pointerleave', clear);
      element.removeEventListener('pointercancel', clear);
      clear();
      removeLens();
      instances.delete(element);
    };
    instances.set(element, dispose);
    return dispose;
  }

  function mountAll(root = document) {
    const disposers = Array.from(root.querySelectorAll(selector), mount);
    return () => disposers.forEach(dispose => dispose());
  }

  // Sample a thumbnail of the active film. The video is bundled with the page.
  function createVideoSampler(video, targets, { objectY = () => .5, amount = 1 } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 18;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const ambient = new WeakMap();
    let last = -Infinity;
    let available = true;
    return (time = performance.now()) => {
      if (!available || !context || solidPreference.matches || video.readyState < 2 || time - last < 125) return;
      const film = video.getBoundingClientRect();
      if (!film.width || !film.height) return;
      last = time;
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const samples = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const scale = Math.max(film.width / video.videoWidth, film.height / video.videoHeight);
        const [width, height] = [video.videoWidth * scale, video.videoHeight * scale];
        const top = film.top + (film.height - height) * objectY();
        const left = film.left + (film.width - width) / 2;
        for (const target of targets) {
          const bounds = target.getBoundingClientRect();
          if (!bounds.width || !bounds.height) continue;
          let level = 0;
          for (const y of [.16, .5, .84]) {
            for (const x of [.15, .5, .85]) {
              const row = clamp(Math.floor((bounds.top + bounds.height * y - top) * canvas.height / height), [0, canvas.height - 1]);
              const column = clamp(Math.floor((bounds.left + bounds.width * x - left) * canvas.width / width), [0, canvas.width - 1]);
              const i = (row * canvas.width + column) * 4;
              level += (samples[i] * .213 + samples[i + 1] * .715 + samples[i + 2] * .072) / 2295;
            }
          }
          const previous = ambient.get(target) ?? level;
          const next = previous + (level * amount - previous) * .32;
          ambient.set(target, next);
          setAmbient(target, next);
        }
      } catch {
        available = false;
      }
    };
  }

  window.AurelGlass = Object.freeze({
    mount, mountAll, setAmbient, highlight, clearHighlight, createVideoSampler, lensSupported, blurSupported,
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountAll(), { once: true });
  } else {
    mountAll();
  }
})();
