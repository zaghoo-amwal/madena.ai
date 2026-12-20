// Plays each research chart once, when it scrolls into view.
// The inline head script adds .chart-motion to <html>, which hides the marks so
// they don't flash. Without this script, or on any error, charts show finished.
const root = document.documentElement;
const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// Saudi law answer grid: all models advance together, question by question.
function answerGrid({ animate }) {
  const target = document.getElementById('grids');
  if (!target) return null;
  const rows = all('.cells', target).map(row => all('.cell', row));
  const cells = rows.flat();
  return {
    target,
    prepare: () => cells.forEach(cell => { cell.style.opacity = 0; }),
    finish: () => cells.forEach(cell => cell.style.removeProperty('opacity')),
    play: () => rows.map(row => animate(row, {
      opacity: [0, 1], duration: 260, delay: (_, i) => i * 18, ease: 'outQuad'
    }))
  };
}

// Saudi law dot chart: each area's dots start together, then separate.
function dotChart({ animate }) {
  const target = document.getElementById('dots');
  if (!target) return null;
  const marks = all('line:not(.gridl)', target).map(line => {
    const y = line.getAttribute('y1');
    const from = line.getAttribute('x1');
    const to = line.getAttribute('x2');
    const dots = all('circle', target).filter(dot => dot.getAttribute('cy') === y)
      .map(dot => ({ dot, x: dot.getAttribute('cx') }));
    return { line, from, to, dots, middle: (Number(from) + Number(to)) / 2 };
  });
  const place = centred => marks.forEach(({ line, from, to, dots, middle }) => {
    line.setAttribute('x1', centred ? middle : from);
    line.setAttribute('x2', centred ? middle : to);
    dots.forEach(({ dot, x }) => dot.setAttribute('cx', centred ? middle : x));
  });
  return {
    target,
    prepare: () => place(true),
    finish: () => place(false),
    play: () => marks.flatMap(({ line, from, to, dots, middle }, row) => {
      const timing = { duration: 900, delay: 200 + row * 70, ease: 'outCubic' };
      return [
        animate(line, { x1: [middle, Number(from)], x2: [middle, Number(to)], ...timing }),
        ...dots.map(({ dot, x }) => animate(dot, { cx: [middle, Number(x)], ...timing }))
      ];
    })
  };
}

// ADGM leaderboard: score bars grow from zero.
function scoreBars({ animate }) {
  const target = document.querySelector('.ml-board');
  if (!target) return null;
  const bars = all('.ml-board-track > div', target).map(bar => ({ bar, width: bar.style.width }));
  return {
    target,
    prepare: () => bars.forEach(({ bar }) => { bar.style.width = '0%'; }),
    finish: () => bars.forEach(({ bar, width }) => { bar.style.width = width; }),
    play: () => bars.map(({ bar, width }, i) => animate(bar, {
      width: ['0%', width], duration: 1000, delay: i * 120, ease: 'outCubic'
    }))
  };
}

function schedule(chart, hidden) {
  const box = chart.target.getBoundingClientRect();
  // If loading was slow and the finished chart is already on screen, leave it.
  if (!hidden && box.top < innerHeight && box.bottom > 0) return;
  let animations = [];
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    observer.disconnect();
    animations.forEach(animation => animation.pause());
    chart.finish();
  };
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    try {
      animations = chart.play();
      Promise.all(animations.map(a => new Promise(resolve => a.then(resolve)))).then(finish);
    } catch (error) {
      console.warn('Chart animation skipped:', error);
      finish();
    }
  }, { threshold: 0.35 });
  chart.prepare();
  observer.observe(chart.target);
  addEventListener('beforeprint', finish);
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  import('/vendor/anime-5.1.0.esm.min.js')
    .then(anime => {
      const hidden = root.classList.contains('chart-motion');
      [answerGrid, dotChart, scoreBars].map(make => make(anime)).filter(Boolean)
        .forEach(chart => schedule(chart, hidden));
    })
    .catch(error => console.warn('Chart animations skipped:', error))
    .finally(() => root.classList.remove('chart-motion'));
}
