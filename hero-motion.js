// Draws the hero mesh strand by strand on load.
// The inline script in index.html adds .hero-motion to <html>, which hides the
// static image. Removing the class shows it again, so any failure is harmless.
const root = document.documentElement;
const reveal = () => root.classList.remove('hero-motion');

async function load() {
  const [{ animate, stagger, svg }, text] = await Promise.all([
    import('/vendor/anime-5.1.0.esm.min.js'),
    fetch('/mesh-transparent.svg').then(r => {
      if (!r.ok) throw new Error(`mesh ${r.status}`);
      return r.text();
    })
  ]);
  return { animate, stagger, svg, text };
}

async function run() {
  const { animate, stagger, svg, text } = await load();
  // The inline script gives up after a timeout; don't redraw a visible image.
  if (!root.classList.contains('hero-motion')) return;

  const mesh = document.importNode(
    new DOMParser().parseFromString(text, 'image/svg+xml').documentElement, true);
  mesh.setAttribute('aria-hidden', 'true');
  const strands = mesh.querySelectorAll('path[stroke^="url"]');
  const ribs = mesh.querySelectorAll('path:not([stroke^="url"])');
  if (!strands.length) throw new Error('mesh has no strands');

  const image = document.querySelector('.hero-art img');
  image.replaceWith(mesh);
  try {
    animate(svg.createDrawable(strands), {
      draw: ['0 0', '0 1'],
      duration: 1400,
      delay: stagger(18),
      ease: 'inOutQuad'
    });
    animate(ribs, { opacity: [0, 0.18], duration: 900, delay: 1300, ease: 'outQuad' });
  } catch (error) {
    mesh.replaceWith(image);
    throw error;
  }
}

if (root.classList.contains('hero-motion')) {
  run().catch(error => console.warn('Hero animation skipped:', error)).finally(reveal);
}
