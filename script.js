// Populate navbar monogram path from loader clipPaths
const combinedMonogramPath = [...document.querySelectorAll('#loader clipPath path')]
  .map((p) => p.getAttribute('d'))
  .join('');

document.querySelectorAll('.logo').forEach((el) => {
  el.setAttribute('d', combinedMonogramPath);
});

// Loader reveal + monogram fly-to-header transition
const loader = document.getElementById('loader');
const prefersReducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
const startTime = performance.now();
let gone = false;

function reveal() {
  if (gone) return;
  gone = true;

  const loaderSvg = loader.querySelector('svg');
  const navMark = document.querySelector('.mark');

  if (!prefersReducedMotion) {
    loader.querySelectorAll('.pen').forEach((p) => {
      p.style.animation = 'none';
      p.style.strokeDashoffset = 0;
    });

    const fromRect = loaderSvg.getBoundingClientRect();
    const toRect = navMark.getBoundingClientRect();
    const clone = loaderSvg.cloneNode(false);

    clone.innerHTML = `<path fill="currentColor" d="${navMark.firstElementChild.getAttribute('d')}"/>`;
    clone.style.cssText = `position:fixed;left:${fromRect.left}px;top:${fromRect.top}px;width:${fromRect.width}px;height:${fromRect.height}px;z-index:10000;color:#d7ba89;transform-origin:0 0`;
    document.body.append(clone);

    loaderSvg.style.visibility = 'hidden';
    navMark.style.visibility = 'hidden';

    clone.animate(
      [
        {},
        {
          transform: `translate(${toRect.left - fromRect.left}px,${toRect.top - fromRect.top}px) scale(${toRect.width / fromRect.width})`,
          color: '#192a51',
        },
      ],
      {
        duration: 1200,
        delay: 200,
        easing: 'cubic-bezier(.76,0,.24,1)',
        fill: 'forwards',
      }
    ).onfinish = () => {
      navMark.style.visibility = '';
      clone.remove();
    };
  }

  loader.classList.add('done');
  document.body.classList.add('ready');
}

const scheduleReveal = () => {
  setTimeout(reveal, Math.max(0, 2900 - (performance.now() - startTime)));
};

addEventListener('load', scheduleReveal);
setTimeout(reveal, 6000);

// Scroll-collapsing header behavior & automatic dark-section text contrast (transparent header stays colorless)
const siteHeader = document.getElementById('site-header');
const darkSections = document.querySelectorAll('.xp .brew, .xp .brew-to-bites, .xp .food, .xp .table, .end');
const COMPACT_THRESHOLD = 40;
let btbBloomCoversHeader = false;

function updateHeaderState() {
  if (!siteHeader) return;
  siteHeader.classList.toggle('compact', window.scrollY > COMPACT_THRESHOLD);

  const probeY = siteHeader.getBoundingClientRect().height * 0.5;
  let overDark = false;
  for (const el of darkSections) {
    const r = el.getBoundingClientRect();
    if (r.top <= probeY && r.bottom >= probeY) {
      if (el.classList.contains('brew-to-bites') && btbBloomCoversHeader) {
        overDark = false;
      } else {
        overDark = true;
      }
      break;
    }
  }
  siteHeader.classList.toggle('on-dark', overDark);
}

// Interactive caramel frappe hero showcase (tilt, exploded layers, extra caramel flood)
(() => {
  const stage = document.querySelector('.show');
  const cup = stage?.querySelector('.cup');
  const floatWrap = stage?.querySelector('.float');
  const flood = document.querySelector('.flood');
  if (!stage || !cup || !floatWrap || !flood) return;

  stage.onpointermove = (e) => {
    const r = stage.getBoundingClientRect();
    cup.style.setProperty('--tilt', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
  };
  stage.onpointerleave = () => cup.style.setProperty('--tilt', '0deg');

  const baseImg = floatWrap.querySelector('img');
  const src = baseImg.getAttribute('src');
  [1, 2, 3].forEach((n) => {
    const part = new Image();
    part.src = src;
    part.alt = '';
    part.className = `part p${n}`;
    floatWrap.append(part);
  });

  stage.insertAdjacentHTML(
    'beforeend',
    '<span class="tag t1">Caramel drizzle</span><span class="tag t2">Whipped cream</span><span class="tag t3">Blended cold</span><i class="ring2"></i>'
  );

  const replay = (el, cls) => {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };

  cup.setAttribute('aria-label', 'Pour extra caramel');
  let busy = false;

  cup.onclick = () => {
    if (busy) return;
    busy = true;
    stage.classList.remove('apart');
    replay(cup, 'shake');
    replay(stage, 'burst');
    setTimeout(() => replay(flood, 'go'), 350);
    setTimeout(() => {
      busy = false;
    }, 3700);
  };

  if (!prefersReducedMotion) {
    const showLayers = () => {
      if (busy || document.hidden) return;
      stage.classList.add('apart');
      setTimeout(() => {
        stage.classList.remove('apart');
        setTimeout(() => {
          replay(stage, 'snap');
          replay(stage, 'burst');
        }, 300);
      }, 2400);
    };
    setTimeout(() => {
      showLayers();
      setInterval(showLayers, 7000);
    }, 5500);
  }
})();

// Scroll-driven blue scribble transition (Hero → Story) — slowed and eased smoothly
const scribbleSection = document.querySelector('.scribble-transition');
const scWash = document.querySelector('.sc-wash');
const scMain = document.querySelector('.sc-main');
const scAccent = document.querySelector('.sc-accent');

const clamp01 = (v) => Math.min(1, Math.max(0, v));

let scribbleTarget = 0;
let scribbleCurrent = 0;
let scribbleRaf = null;

function applyScribbleProgress(raw) {
  const washP = clamp01(raw / 0.78);
  const mainP = clamp01((raw - 0.08) / 0.84);
  const accentP = clamp01((raw - 0.18) / 0.82);

  scWash.style.strokeDashoffset = (1 - washP).toFixed(4);
  scMain.style.strokeDashoffset = (1 - mainP).toFixed(4);
  scAccent.style.strokeDashoffset = (1 - accentP).toFixed(4);
}

function stepScribble() {
  const diff = scribbleTarget - scribbleCurrent;
  if (Math.abs(diff) < 0.0015) {
    scribbleCurrent = scribbleTarget;
    applyScribbleProgress(scribbleCurrent);
    scribbleRaf = null;
    return;
  }
  // Gentle damping makes fast wheel scrolls draw like ink flowing slowly off a brush
  scribbleCurrent += diff * 0.12;
  applyScribbleProgress(scribbleCurrent);
  scribbleRaf = requestAnimationFrame(stepScribble);
}

function updateScrollScribbles(immediate = false) {
  if (prefersReducedMotion || !scribbleSection || !scWash || !scMain || !scAccent) return;

  const vh = window.innerHeight;
  const rect = scribbleSection.getBoundingClientRect();
  // Spans the full visible travel from entering the bottom edge until nearly exiting the top
  const startTop = vh * 0.96;
  const endTop = -rect.height * 0.72;
  scribbleTarget = clamp01((startTop - rect.top) / Math.max(1, startTop - endTop));

  if (immediate) {
    if (scribbleRaf) {
      cancelAnimationFrame(scribbleRaf);
      scribbleRaf = null;
    }
    scribbleCurrent = scribbleTarget;
    applyScribbleProgress(scribbleCurrent);
    return;
  }

  if (!scribbleRaf) {
    scribbleRaf = requestAnimationFrame(stepScribble);
  }
}

// Experience section scroll choreography (brew shot pull, brew→bites kinetic morph, sideways food track, table scale)
const experience = document.getElementById('experience');
let xpMax = 0;
let updateExperience = () => {};

if (experience) {
  if (prefersReducedMotion) {
    experience.classList.add('still');
    const cupImgs = experience.querySelectorAll('.cupbox img');
    if (cupImgs.length >= 3) {
      cupImgs[0].classList.remove('on');
      cupImgs[2].classList.add('on');
    }
  } else {
    const q = (s) => experience.querySelector(s);
    const stb = q('.story-to-brew');
    const brew = q('.brew');
    const btb = q('.brew-to-bites');
    const btbPin = q('.btb-pin');
    const btbMistWave = q('.w-mist');
    const btbGoldWave = q('.w-gold');
    const btbR1 = q('.btb-ring.r1');
    const btbR2 = q('.btb-ring.r2');
    const btbR3 = q('.btb-ring.r3');
    const mtb = q('.menu-to-bites');
    const mtbBack = q('.mtb-back');
    const mtbMid = q('.mtb-mid');
    const mtbFront = q('.mtb-front');
    const food = q('.food');
    const track = q('.track');
    const tableBox = q('.table div');
    const cupImgs = experience.querySelectorAll('.cupbox img');
    const steps = experience.querySelectorAll('.steps span');

    const prog = (el) => {
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      if (span <= 0) return 0;
      return clamp01(-r.top / span);
    };

    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const mixRgb = (a, b, t) =>
      `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)}, ${Math.round(a[1] + (b[1] - a[1]) * t)}, ${Math.round(a[2] + (b[2] - a[2]) * t)})`;
    const NAVY = [25, 42, 81];
    const GOLD = [215, 186, 137];
    const MIST = [139, 158, 183];

    const sizeExperience = () => {
      if (!track || !food) return;
      xpMax = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
      food.style.height = `${xpMax + window.innerHeight}px`;
      updateExperience();
      updateHeaderState();
    };

    updateExperience = () => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;

      // 1) Our story (#D7BA89) → Every cup, by hand (#192A51): expanding espresso arch curtain
      if (stb) {
        const r = stb.getBoundingClientRect();
        const raw = clamp01((vh * 0.96 - r.top) / Math.max(1, vh * 0.58 + r.height * 0.65));
        const p = easeInOut(raw);
        // Width widens past 135% so rounded top corners vanish off-screen, forming a seamless solid navy edge
        const w = 22 + p * 124;
        const h = 38 + p * 112;
        stb.style.setProperty('--aw', `${w.toFixed(1)}%`);
        stb.style.setProperty('--ah', `${h.toFixed(1)}%`);
        stb.style.setProperty('--ahw', `${(w + 7).toFixed(1)}%`);
        stb.style.setProperty('--ahh', `${(h + 12).toFixed(1)}%`);
      }

      // 2) Every cup, by hand: Tamp / Lock / Pour
      const brewStep = Math.min(2, Math.floor(prog(brew) * 3));
      cupImgs.forEach((img, n) => img.classList.toggle('on', n === brewStep));
      steps.forEach((step, n) => step.classList.toggle('on', n === brewStep));

      // 3) Kinetic Brew → Bites morph WITH integrated seamless golden iris blend into Menu (#D7BA89)
      if (btb && btbPin) {
        const r = btb.getBoundingClientRect();
        const raw = clamp01((vh * 0.86 - r.top) / Math.max(1, r.height - vh * 0.14));
        const p = easeOut(raw);

        // Counter-sliding words converge around raw=0.45..0.55 and stay legible as the golden bloom expands
        const wordSlide = (raw - 0.44) * 1.9;
        const brewX = -wordSlide * 18;
        const biteX = wordSlide * 18;
        const fadeIn = clamp01(raw / 0.2);
        const fadeOut = clamp01((1 - raw) / 0.14);
        const vis = Math.min(fadeIn, fadeOut);

        btbPin.style.setProperty('--bx', `${brewX.toFixed(2)}vw`);
        btbPin.style.setProperty('--ix', `${biteX.toFixed(2)}vw`);
        btbPin.style.setProperty('--bo', vis.toFixed(3));
        btbPin.style.setProperty('--io', Math.min(clamp01((raw - 0.06) / 0.18), fadeOut).toFixed(3));

        // Integrated golden iris flood blooming out of the center "n" badge (raw 0.50 → 0.96)
        const bloomRaw = clamp01((raw - 0.50) / 0.46);
        const bloomEase = easeInOut(bloomRaw);
        const badgeBase = Math.max(58, Math.min(96, vw * 0.075));
        const diag = Math.hypot(vw, vh) * 1.12;
        const maxScale = diag / badgeBase;
        const bloomScale = bloomRaw > 0 ? bloomEase * maxScale : 0;

        btbPin.style.setProperty('--bs', bloomScale.toFixed(2));
        btbPin.style.setProperty('--bop', bloomRaw > 0 ? '1' : '0');
        btbPin.style.setProperty('--brs', bloomRaw > 0 ? (bloomScale * 1.035).toFixed(2) : '0');
        btbPin.style.setProperty('--bro', bloomRaw > 0 ? clamp01(Math.sin(bloomRaw * Math.PI) * 0.85).toFixed(3) : '0');

        // Smoothly cross-tint headline colors to deep navy (#192A51) as the golden bloom washes behind them
        const inkMix = clamp01((bloomRaw - 0.18) / 0.35);
        btbPin.style.setProperty('--brew-col', mixRgb(GOLD, NAVY, inkMix));
        btbPin.style.setProperty('--bite-col', mixRgb(MIST, NAVY, inkMix));

        // Keep header text readable (switch from gold → navy once golden bloom overtakes the top edge)
        btbBloomCoversHeader = bloomScale * badgeBase * 0.5 >= vh * 0.5 - 30;

        // Center "n" monogram drop pops & twists before melting into the golden bloom
        const badgeIn = clamp01((raw - 0.12) / 0.24);
        const badgeFadeOut = clamp01(1 - (raw - 0.50) / 0.14);
        btbPin.style.setProperty('--ns', (0.35 + easeOut(badgeIn) * 0.72).toFixed(3));
        btbPin.style.setProperty('--nr', `${(-28 + raw * 38).toFixed(1)}deg`);
        btbPin.style.setProperty('--no', Math.min(clamp01((raw - 0.1) / 0.16), badgeFadeOut).toFixed(3));

        // Expanding concentric espresso ripples
        if (btbR1) {
          btbR1.style.setProperty('--rs', (0.3 + p * 4.8).toFixed(3));
          btbR1.style.setProperty('--ro', (Math.sin(clamp01(raw / 0.78) * Math.PI) * 0.75).toFixed(3));
        }
        if (btbR2) {
          const r2p = easeOut(clamp01((raw - 0.1) / 0.72));
          btbR2.style.setProperty('--rs', (0.25 + r2p * 5.8).toFixed(3));
          btbR2.style.setProperty('--ro', (Math.sin(clamp01((raw - 0.08) / 0.72) * Math.PI) * 0.7).toFixed(3));
        }
        if (btbR3) {
          btbR3.style.setProperty('--rs', (0.6 + p * 5.4).toFixed(3));
          btbR3.style.setProperty('--ro', (Math.sin(clamp01(raw / 0.78) * Math.PI) * 0.9).toFixed(3));
        }

        // Crossed SVG ribbon waves draw smoothly across the stage
        if (btbMistWave) {
          btbMistWave.style.strokeDashoffset = (1 - clamp01(raw * 1.32)).toFixed(4);
        }
        if (btbGoldWave) {
          btbGoldWave.style.strokeDashoffset = (1 - clamp01((raw - 0.06) / 0.76)).toFixed(4);
        }
      }

        // 4) Our Menu (#D7BA89) → Now, the bites (#192A51): parallax rolling navy wave tide
      if (mtb) {
        const r = mtb.getBoundingClientRect();
        const raw = clamp01((vh * 0.96 - r.top) / Math.max(1, vh * 0.78 + r.height * 0.45));
        const p = easeOut(raw);
        const shift = (raw - 0.5) * 14; // -7% → +7% smooth counter-glide
        if (mtbBack) mtbBack.style.transform = `translate3d(${shift.toFixed(2)}%, ${(24 * (1 - p)).toFixed(1)}%, 0)`;
        if (mtbMid) mtbMid.style.transform = `translate3d(${(-shift * 1.2).toFixed(2)}%, ${(30 * (1 - p)).toFixed(1)}%, 0)`;
        if (mtbFront) mtbFront.style.transform = `translate3d(${(shift * 0.85).toFixed(2)}%, ${(18 * (1 - p)).toFixed(1)}%, 0)`;
      }

      // 5) Now, the bites: GPU-accelerated horizontal card scroll
      if (track) {
        track.style.transform = `translate3d(${(-prog(food) * xpMax).toFixed(2)}px, 0, 0)`;
      }

      // 6) Bring the whole gang: arch photo scale-in
      if (tableBox) {
        const t = clamp01(1 - tableBox.parentElement.getBoundingClientRect().top / vh);
        tableBox.style.setProperty('--s', `${(0.86 + 0.14 * t).toFixed(4)}`);
      }
    };

    window.addEventListener('resize', sizeExperience, { passive: true });
    window.addEventListener('load', sizeExperience);
    sizeExperience();
  }
}

let scrollTicking = false;
function onScroll() {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    updateHeaderState();
    updateScrollScribbles(false);
    updateExperience();
    scrollTicking = false;
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => updateScrollScribbles(true), { passive: true });
updateHeaderState();
updateScrollScribbles(true);

// Menu category pill tab filtering
(() => {
  const tabs = document.querySelectorAll('.menu-tab');
  const groups = document.querySelectorAll('.menu-group');
  if (!tabs.length || !groups.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = tab.dataset.cat;
      tabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      groups.forEach((g) => {
        const show = cat === 'all' || g.dataset.group === cat;
        g.classList.toggle('hidden', !show);
      });
    });
  });
})();

// Pre-decode below-the-fold experience photos right after load so scrolling has zero pop-in
window.addEventListener('load', () => {
  const imgs = document.querySelectorAll('.xp .cupbox img, .xp .track img, .xp .table img');
  imgs.forEach((img) => {
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  });
});

// Reveal story rows smoothly when scrolled into view
const revealRows = document.querySelectorAll('.reveal-row');
if (prefersReducedMotion || !('IntersectionObserver' in window)) {
  revealRows.forEach((row) => row.classList.add('visible'));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  revealRows.forEach((row) => observer.observe(row));
}
