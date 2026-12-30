/**
 * Hail homepage behaviour, shared by the standalone pages and the WordPress plugin.
 *
 *  1. Helpers            4. Canvas drawing
 *  2. Header and menu    5. Hero pieces and the pod's journey
 *  3. Taste builder      6. Scroll scenes (GSAP, skipped for reduced motion)
 */
(() => {
  /* ---------- 1. Helpers ---------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const isSmall = (width = innerWidth) => width <= 900;
  /** Repeatable pseudo-random number, so the pieces keep their places on every visit. */
  const random = (i, k) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const page = document.documentElement;
  const rtl = page.dir === 'rtl';
  const side = rtl ? 1 : -1;

  const hero = $('.hero');
  const journey = $('.journey');
  const steps = $$('.journey .step');

  // The four journey pictures can be replaced in the editor, so read them from the page.
  // Use src, not currentSrc: the browser may have picked a small thumbnail for the hidden image.
  const sources = JSON.parse($('#data').textContent).img;
  $$('.journey .step img').forEach((img, i) => {
    sources[['pod', 'open', 'bean', 'cup'][i]] = img.src;
  });
  const sprites = {};
  for (const name of ['pod', 'pod2', 'open', 'bean', 'bean2', 'seeds', 'cup']) {
    sprites[name] = new Image();
    sprites[name].src = sources[name];
  }

  /* ---------- 2. Header and menu ---------- */
  const header = $('.top');
  const headerNav = $('.top nav');
  const menu = $('.menu');

  const creamSections = $$('#story, #about');
  const place = $('.place');
  let placeOpening = 0; // 0: the arch on cream, 1: the photo fills the view
  const updateHeader = () => {
    const line = header.getBoundingClientRect().top + 42; // middle of the bar
    const isUnder = (section) => {
      const box = section.getBoundingClientRect();
      return box.top <= line && box.bottom > line;
    };
    const onCream =
      creamSections.some(isUnder) || (page.classList.contains('motion') && placeOpening < 0.7 && isUnder(place));
    header.classList.toggle('past', scrollY > hero.offsetHeight - 90);
    header.classList.toggle('light', onCream);
  };
  addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  // The compact bar is only as wide as its logo and links. Phones keep the full width.
  const fitHeader = () => {
    const GAP = 28;
    const PADDING = 24;
    const LOGO_SPACE = 28; // a little extra air between the logo and the links
    const widthOf = (el) => el.getBoundingClientRect().width;
    const logo = $('.mark', header);
    const logoWidth = (widthOf(logo) * 30) / parseFloat(getComputedStyle(logo).fontSize);
    const links = $$('.links a', header).map(widthOf).filter(Boolean);
    const others = [menu, $('.book', header)].map((el) => (el ? widthOf(el) : 0)).filter(Boolean);
    const items = [...links, ...others];
    const width = logoWidth + LOGO_SPACE + items.reduce((sum, w) => sum + w + GAP, 0) + PADDING * 2;
    if (innerWidth > 600) headerNav.style.setProperty('--bar', `${Math.ceil(width)}px`);
    else headerNav.style.removeProperty('--bar');
  };
  addEventListener('resize', fitHeader);
  fitHeader();
  document.fonts.ready.then(fitHeader);

  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    $('summary', menu).focus();
  });
  addEventListener('click', (e) => {
    if (menu.open && (!menu.contains(e.target) || e.target.closest('.menu a'))) menu.open = false;
  });

  // Mark the section being read in the navigation.
  const sectionWatcher = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target, isIntersecting }) =>
        $$(`.top a[href="#${target.id}"]:not(.mark)`).forEach((link) =>
          isIntersecting ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current'),
        ),
      ),
    { rootMargin: '-45% 0px -54% 0px' },
  );
  $$('main > section[id], main > [id]').forEach((section) => sectionWatcher.observe(section));

  /* ---------- 3. Taste builder ---------- */
  const slip = $('#slip');
  if (slip) {
    const text = JSON.parse(slip.dataset.t);
    const stage = $('.cupstage');
    const slider = $('#hl');
    const status = $('#status');
    const POD_COUNT = 9;

    slip.style.setProperty('--pod', `url("${sources.pod}")`);
    const pods = Array.from({ length: POD_COUNT }, (_, i) => {
      const pod = new Image();
      pod.src = sources[i % 3 === 2 ? 'open' : i % 2 ? 'pod2' : 'pod'];
      pod.alt = '';
      pod.style.setProperty('--a', `${(i * 360) / POD_COUNT}deg`);
      pod.style.setProperty('--s', `${((i * 67) % 80) - 40}deg`);
      $('.ring').append(pod);
      return pod;
    });

    const read = () => ({ type: +slip.t.value, hail: +slider.value, sugar: +slip.s.value });
    const orderLine = ({ type, hail, sugar }) =>
      [text.types[type - 1], text.rl[hail - 1], text.rs[sugar - 1]].join(' · ');

    const drawCup = () => {
      const { type, hail, sugar } = read();
      const radius = stage.clientWidth * 0.44;
      stage.dataset.t = type;
      pods.forEach((pod, i) => {
        const shown = i % 3 < hail;
        pod.style.setProperty('--r', `${shown ? radius : radius * 0.35}px`);
        pod.style.opacity = shown ? 1 : 0;
      });
      $('.cup').style.rotate = `${((sugar - 1) * 24 + (type - 1) * 40) * side}deg`;
    };
    const updateOrder = () => {
      const order = read();
      const level = text.levels[order.hail - 1];
      $('#hlo').value = level;
      slider.setAttribute('aria-valuetext', level);
      slider.style.setProperty('--v', (order.hail - 1) / 2);
      $('#result').textContent = orderLine(order);
      status.textContent = '';
      drawCup();
    };
    slip.addEventListener('input', updateOrder);
    addEventListener('resize', drawCup); // Only the drawing: a resize must not clear the "copied" message.
    updateOrder();

    const copyText = async (value) => {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {
        // Older browsers and http:// pages: select the order so it can also be copied by hand.
        const range = document.createRange();
        range.selectNodeContents($('#result'));
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        try {
          return document.execCommand('copy');
        } catch {
          return false;
        }
      }
    };
    slip.addEventListener('submit', async (e) => {
      e.preventDefault();
      const copied = await copyText(`${text.brand}: ${orderLine(read())}`);
      status.textContent = copied ? text.copied : text.fail;
    });
  }

  /* ---------- 4. Canvas drawing ---------- */
  const getCanvas = (parent, className) => {
    let canvas = $('canvas', parent);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = className;
      canvas.setAttribute('aria-hidden', 'true');
      parent.append(canvas);
    }
    return canvas;
  };
  /** Match the canvas to its box and clear it. Returns [context, width, height] in CSS pixels. */
  const prepare = (canvas) => {
    const density = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * density) || canvas.height !== Math.round(h * density)) {
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return [ctx, w, h];
  };
  const drawSprite = (ctx, name, x, y, size, rotation = 0, alpha = 1) => {
    const img = sprites[name];
    if (!img.naturalWidth || alpha <= 0.01) return;
    const k = size / Math.max(img.naturalWidth, img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  };

  /* ---------- 5a. Hero: the burst continues out of the photograph ---------- */
  const heroCanvas = getCanvas(hero, 'dust');
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      pointer.targetX = e.clientX / innerWidth - 0.5;
      pointer.targetY = e.clientY / innerHeight - 0.5;
    },
    { passive: true },
  );
  const pieces = Array.from({ length: 15 }, (_, i) => ({
    sprite: ['pod', 'bean', 'pod2', 'seeds', 'open', 'bean2'][i % 6],
    x: random(i, 1),
    y: mix(0.14, 1, random(i, 2)), // stay clear of the navigation
    depth: 0.35 + random(i, 3) * 0.95,
    angle: random(i, 4) * 6.3,
    speed: 0.25 + random(i, 5) * 0.6,
  }));
  let heroProgress = 0;

  function drawHero(time) {
    const [ctx, w, h] = prepare(heroCanvas);
    const small = isSmall(w);
    const originX = rtl ? 0.2 : 0.8;
    const originY = small ? 0.3 : 0.55;
    pieces.forEach((p, i) => {
      if (small && i % 2) return;
      const spread = 1 + heroProgress * 2.4 * p.depth;
      const x = originX + (mix(rtl ? 0 : 0.45, rtl ? 0.55 : 1, p.x) - originX) * spread;
      const y = originY + (p.y * (small ? 0.52 : 1) - originY) * spread;
      const bob = Math.sin(time * 0.0006 * p.speed + i) * 14 * p.depth;
      drawSprite(
        ctx,
        p.sprite,
        x * w - pointer.x * 70 * p.depth,
        y * h + bob - pointer.y * 50 * p.depth,
        (small ? 34 : 58) * p.depth * spread ** 0.7,
        p.angle + time * 0.00018 * p.speed * (i % 2 ? 1 : -1) + heroProgress * 2 * p.speed,
        (p.depth > 1 ? 0.95 : 0.8) * (1 - heroProgress * 0.7),
      );
    });
  }

  /* ---------- 5b. The journey: pod, opening, coffee, cup ---------- */
  const journeyCanvas = getCanvas($('.stage', journey), 'pods');
  let journeyProgress = 0;

  function drawJourney(time) {
    const [ctx, w, h] = prepare(journeyCanvas);
    const small = isSmall(w);
    const q = journeyProgress * 4; // 0 to 4: one unit per step
    const cx = small ? w * 0.5 : w * (rtl ? 0.3 : 0.7);
    const cy = small ? h * 0.38 : h * 0.52;
    const R = small ? Math.min(w * 0.78, h * 0.44) : Math.min(w * 0.42, h * 0.72);
    const during = (from, to) => ease(clamp((q - from) / (to - from)));
    const float = Math.sin(time * 0.0011) * R * 0.018;

    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
    glow.addColorStop(0, `rgba(${q < 2.2 ? '82,112,45' : '150,92,40'},.42)`);
    glow.addColorStop(1, 'rgba(10,20,14,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    // Fade only the glow at the edges, so there is no seam with the neighbouring sections.
    const edges = ctx.createLinearGradient(0, 0, 0, h);
    edges.addColorStop(0, '#000');
    edges.addColorStop(0.16, 'transparent');
    edges.addColorStop(0.9, 'transparent');
    edges.addColorStop(1, '#000');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = edges;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';

    const open = during(0.85, 1.2);
    const meet = during(1.75, 2.25);
    const sink = during(2.7, 3.2);
    const gone = during(2.95, 3.2);

    // Small companions drifting around the main piece, always below the header and inside the screen.
    const reach = R * 0.1; // half a companion plus its floating
    const headerBottom = header.offsetTop + headerNav.offsetTop + headerNav.offsetHeight;
    const orbitX = Math.min(R * 0.88, cx - reach, w - cx - reach);
    const orbitY = Math.min(R * 0.7, cy - reach - headerBottom - 14, h - cy - reach);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + journeyProgress * 3;
      const d = 0.86 + 0.14 * random(i, 7);
      const sprite = i % 2 && q > 1.7 ? 'bean2' : 'pod2';
      const alpha = 0.5 * during(0.1, 0.6) * (1 - sink);
      drawSprite(
        ctx,
        sprite,
        cx + Math.cos(a) * d * orbitX,
        cy + Math.sin(a) * d * orbitY + float * 2,
        R * 0.11,
        a * 2,
        alpha,
      );
    }

    // Seeds burst out of the opened pod.
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + 0.3;
      const d = R * 0.5 * during(0.95, 1.6) * (1 - during(1.7, 2.2));
      const alpha = open * (1 - during(1.7, 2.15));
      drawSprite(
        ctx,
        'seeds',
        cx + Math.cos(a) * d,
        cy + Math.sin(a) * d * 0.85,
        R * 0.12,
        a + journeyProgress * 6,
        alpha,
      );
    }

    const cup = during(2.75, 3.3);
    drawSprite(ctx, 'cup', cx, cy + (1 - cup) * R * 0.5, R * mix(0.7, 0.98, cup), (1 - cup) * -0.7, cup);

    // The pod opens, meets the bean, and both sink into the cup.
    const podX = cx - side * R * 0.24 * meet * (1 - sink);
    const podY = cy + float - R * 0.08 * meet * (1 - sink);
    const podSize = R * mix(mix(0.9, 1, open), 0.56, meet) * mix(1, 0.16, sink);
    const podAngle = -0.35 + journeyProgress * 2.2;
    drawSprite(ctx, 'pod', podX, podY, podSize, podAngle, (1 - open) * (1 - gone));
    drawSprite(ctx, 'open', podX, podY, podSize, podAngle, open * (1 - gone));
    drawSprite(
      ctx,
      'bean',
      cx + side * mix(R * 1.4, R * 0.25, meet) * (1 - sink),
      cy + R * 0.12 * meet * (1 - sink) - float,
      R * 0.52 * mix(1, 0.18, sink),
      0.5 - journeyProgress * 2.4,
      meet * (1 - gone),
    );

    if (q > 3.1) drawSteam(ctx, cx, cy, R, time, during(3.1, 3.5));

    steps.forEach((step, i) => {
      const distance = q - i - 0.45;
      const resting = (i === steps.length - 1 && distance > 0) || (i === 0 && distance < 0);
      const opacity = resting ? 1 : clamp(1.9 - Math.abs(distance) * 3.6);
      step.style.setProperty('--o', opacity);
      step.style.setProperty('--y', `${opacity === 1 ? 0 : clamp(-distance * 90, -70, 70)}px`);
      step.style.visibility = opacity < 0.02 ? 'hidden' : 'visible';
    });
    journey.style.setProperty('--j', journeyProgress.toFixed(4));
  }

  function drawSteam(ctx, cx, cy, R, time, strength) {
    for (let i = 0; i < 5; i++) {
      const rise = (time * 0.00012 + i * 0.2) % 1;
      const x = cx + Math.sin(rise * 5 + i * 2 + time * 0.0004) * R * 0.1;
      const y = cy - rise * R * 0.62;
      const r = R * (0.07 + rise * 0.17);
      const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
      puff.addColorStop(0, `rgba(255,246,228,${0.15 * strength * Math.sin(rise * Math.PI)})`);
      puff.addColorStop(1, 'rgba(255,246,228,0)');
      ctx.fillStyle = puff;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  /* ---------- 6. Scroll scenes ---------- */
  if (!window.gsap || !window.ScrollTrigger) return; // The page stays complete without motion.
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    page.classList.add('motion');

    // Draw a canvas only while its section is on screen.
    const visible = { hero: scrollY < hero.offsetHeight, journey: false };
    const draw = (seconds) => {
      const time = seconds * 1000;
      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;
      if (visible.hero) drawHero(time);
      if (visible.journey) drawJourney(time);
    };
    gsap.ticker.add(draw);

    ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      onUpdate: ({ progress }) => {
        heroProgress = progress;
        hero.style.setProperty('--p', progress);
      },
      onToggle: ({ isActive }) => (visible.hero = isActive || scrollY < 5),
    });

    const rail = document.createElement('div');
    rail.className = 'rail';
    rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML = '<i></i>'.repeat(steps.length);
    $('.stage', journey).append(rail);
    const journeyState = { v: 0 };
    gsap.to(journeyState, {
      v: 1,
      ease: 'none',
      onUpdate: () => (journeyProgress = journeyState.v),
      scrollTrigger: { trigger: journey, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
    });
    ScrollTrigger.create({
      trigger: journey,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: ({ isActive }) => (visible.journey = isActive),
    });

    // The place: an arch that opens to the full view, then the words arrive.
    const placeStage = $('.place .stage');
    const placeLines = $$('.ptext h2 span, .ptext p');
    const placeState = { v: 0 };
    const drawPlace = () => {
      const opening = ease(clamp(placeState.v / 0.6));
      const small = isSmall();
      const set = (name, value) => placeStage.style.setProperty(name, value);
      set('--t', `${mix(small ? 15 : 17, 0, opening)}%`);
      set('--i', `${mix(small ? 11 : 33, 0, opening)}%`);
      set('--b', `${mix(small ? 17 : 11, 0, opening)}%`);
      set('--rad', `${mix(50, 0, opening)}vw`);
      set('--q', opening);
      placeOpening = opening;
      updateHeader();
      placeLines.forEach((line, i) => {
        const shown = ease(clamp((placeState.v - 0.5 - i * 0.08) / 0.16));
        line.style.setProperty('--o', shown);
        line.style.setProperty('--y', `${(1 - shown) * 50}px`);
      });
    };
    gsap.to(placeState, {
      v: 1,
      ease: 'none',
      onUpdate: drawPlace,
      scrollTrigger: { trigger: '.place', start: 'top top', end: 'bottom bottom', scrub: 0.4 },
    });
    drawPlace(); // First frame, so the arch has the right width before it is reached.
    addEventListener('resize', drawPlace);

    gsap.to('.story h2 span', {
      '--p': 1,
      ease: 'none',
      scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true },
    });

    // The door sign swings when it arrives, and in the wind of fast scrolling.
    const hang = $('.hang');
    const swing = { angle: 0, velocity: 0, lastScroll: scrollY, active: false, pending: 0 };
    const FRAME = 1000 / 60;
    const updateSwing = (_, delta) => {
      if (!swing.active) return;
      const wind = clamp((scrollY - swing.lastScroll) / 60, -1, 1);
      swing.lastScroll = scrollY;
      swing.velocity += wind * 0.05;
      // Fixed steps give the same swing on 60 Hz and 120 Hz screens.
      for (swing.pending += Math.min(delta, 100); swing.pending >= FRAME; swing.pending -= FRAME) {
        swing.velocity += -swing.angle * 0.012 - swing.velocity * 0.022;
        swing.angle += swing.velocity;
      }
      hang.style.setProperty('--swing', `${swing.angle.toFixed(3)}deg`);
    };
    const push = () => (swing.velocity += Math.random() < 0.5 ? -0.7 : 0.7);
    gsap.ticker.add(updateSwing);
    hang.addEventListener('pointerenter', push);
    ScrollTrigger.create({
      trigger: hang,
      start: 'top 85%',
      end: 'bottom top',
      onToggle: ({ isActive }) => {
        swing.active = isActive;
        swing.lastScroll = scrollY;
        if (isActive) swing.velocity = 0.8;
      },
    });

    // Blocks that rise into view once.
    const reveals = $$('.mhead, .dhead, .slip, .about-us .intro-text, .rooms figure, .story .def, .vcopy');
    const revealer = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          target.classList.add('in');
          revealer.unobserve(target);
        }),
      { threshold: 0.12 },
    );
    reveals.forEach((el) => {
      el.classList.add('rv');
      revealer.observe(el);
    });

    document.fonts.ready.then(() => ScrollTrigger.refresh());

    return () => {
      page.classList.remove('motion');
      gsap.ticker.remove(draw);
      gsap.ticker.remove(updateSwing);
      removeEventListener('resize', drawPlace);
      hang.removeEventListener('pointerenter', push);
      revealer.disconnect();
      rail.remove();
      reveals.forEach((el) => el.classList.remove('rv', 'in'));
      hero.style.removeProperty('--p');
      placeStage.removeAttribute('style');
      steps.forEach((step) => step.removeAttribute('style'));
    };
  });
})();
