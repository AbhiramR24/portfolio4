document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let motionEnabled = !reducedMotion;

  const fluidCanvas = document.getElementById('fluidCanvas');
  const fCtx = fluidCanvas.getContext('2d');
  let blobs = [];
  let sparkles = [];
  let pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.35, vx: 0, vy: 0 };

  function resizeFluidCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fluidCanvas.width = window.innerWidth * dpr;
    fluidCanvas.height = window.innerHeight * dpr;
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    blobs = Array.from({ length: 6 }, (_, i) => ({
      x: (window.innerWidth / 6) * i + Math.random() * 140,
      y: Math.random() * window.innerHeight,
      r: 140 + Math.random() * 160,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5
    }));

    sparkles = Array.from({ length: 90 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 1.6 + 0.4,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      alpha: Math.random() * 0.65 + 0.15
    }));
  }

  resizeFluidCanvas();
  initParticles();
  window.addEventListener('resize', resizeFluidCanvas);

  window.addEventListener('pointermove', (e) => {
    pointer.vx = e.clientX - pointer.x;
    pointer.vy = e.clientY - pointer.y;
    pointer.x = e.clientX;
    pointer.y = e.clientY;

    if (motionEnabled) {
      blobs.push({
        x: pointer.x,
        y: pointer.y,
        r: 75 + Math.min(Math.hypot(pointer.vx, pointer.vy) * 1.4, 90),
        vx: pointer.vx * 0.12,
        vy: pointer.vy * 0.12,
        life: 1
      });
      if (blobs.length > 22) blobs.shift();
    }
  });

  function renderFluid() {
    const isDark = document.documentElement.classList.contains('dark');
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
    fCtx.clearRect(0, 0, viewW, viewH);

    if (isDark) {
      sparkles.forEach((s) => {
        if (motionEnabled) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < 0) s.x = viewW;
          if (s.x > viewW) s.x = 0;
          if (s.y < 0) s.y = viewH;
          if (s.y > viewH) s.y = 0;
        }
        fCtx.fillStyle = `rgba(233, 233, 230, ${s.alpha})`;
        fCtx.beginPath();
        fCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        fCtx.fill();
      });
    } else {
      for (let i = blobs.length - 1; i >= 0; i--) {
        const b = blobs[i];
        if (motionEnabled) {
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.96;
          b.vy *= 0.96;

          if (b.life !== undefined) {
            b.life -= 0.014;
            b.r += 0.9;
            if (b.life <= 0) {
              blobs.splice(i, 1);
              continue;
            }
          } else {
            if (b.x < -100 || b.x > viewW + 100) b.vx *= -1;
            if (b.y < -100 || b.y > viewH + 100) b.vy *= -1;
          }
        }

        const alpha = b.life !== undefined ? b.life * 0.09 : 0.06;
        const grad = fCtx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        grad.addColorStop(0, `rgba(17, 17, 17, ${alpha})`);
        grad.addColorStop(0.55, `rgba(17, 17, 17, ${alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(17, 17, 17, 0)');

        fCtx.fillStyle = grad;
        fCtx.beginPath();
        fCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        fCtx.fill();
      }
    }

    requestAnimationFrame(renderFluid);
  }
  requestAnimationFrame(renderFluid);


  const cursorDot = document.getElementById('cursorDot');
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') {
      cursorDot.classList.remove('is-visible');
      return;
    }
    cursorDot.classList.add('is-visible');
    cursorDot.style.left = `${e.clientX}px`;
    cursorDot.style.top = `${e.clientY}px`;
  });

  document.addEventListener('pointerleave', () => {
    cursorDot.classList.remove('is-visible');
  });

  document.querySelectorAll('a, button, .skill-bubble, .portrait-display, .work-frame').forEach((el) => {
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') cursorDot.classList.add('is-hovering');
    });
    el.addEventListener('pointerleave', () => cursorDot.classList.remove('is-hovering'));
  });


  const siteHeader = document.getElementById('siteHeader');
  const floatingMenuWrap = document.getElementById('floatingMenuWrap');
  const floatingMenuBar = document.getElementById('floatingMenuBar');
  const menuPillBtn = document.getElementById('menuPillBtn');
  const menuPillLabel = document.getElementById('menuPillLabel');

  window.addEventListener('scroll', () => {
    const pastHome = window.scrollY > window.innerHeight * 0.65;
    siteHeader.classList.toggle('is-hidden', pastHome);
    floatingMenuWrap.classList.toggle('is-visible', pastHome);
    if (!pastHome && floatingMenuBar.classList.contains('is-open')) {
      floatingMenuBar.classList.remove('is-open');
      menuPillLabel.textContent = 'MENU';
      menuPillBtn.setAttribute('aria-expanded', 'false');
    }
  }, { passive: true });

  menuPillBtn.addEventListener('click', () => {
    const isOpen = floatingMenuBar.classList.toggle('is-open');
    menuPillLabel.textContent = isOpen ? 'CLOSE' : 'MENU';
    menuPillBtn.setAttribute('aria-expanded', String(isOpen));
  });

  document.querySelectorAll('.floating-links a').forEach((link) => {
    link.addEventListener('click', () => {
      floatingMenuBar.classList.remove('is-open');
      menuPillLabel.textContent = 'MENU';
      menuPillBtn.setAttribute('aria-expanded', 'false');
    });
  });

  const motionToggle = document.getElementById('motionToggle');
  motionToggle.addEventListener('click', () => {
    motionEnabled = !motionEnabled;
    motionToggle.setAttribute('aria-pressed', String(motionEnabled));
  });

  const themeToggle = document.getElementById('themeToggle');
  const themeTooltip = document.getElementById('themeTooltip');
  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeTooltip.textContent = isDark ? 'BACK TO PAPER' : 'ADD SOME SPARKLE';
  });


  const homeDisplay = document.querySelector('.home-display');
  const homeLine1 = document.getElementById('homeLine1');
  const homeLine2 = document.getElementById('homeLine2');
  const roles = [
    ['SOFTWARE', 'DEVELOPER'],
    ['DATA', 'ANALYST']
  ];
  let roleIndex = 0;

  setInterval(() => {
    if (!motionEnabled) return;
    homeDisplay.classList.add('is-developing');
    setTimeout(() => {
      roleIndex = (roleIndex + 1) % roles.length;
      homeLine1.textContent = roles[roleIndex][0];
      homeLine2.textContent = roles[roleIndex][1];
      homeDisplay.classList.remove('is-developing');
    }, 550);
  }, 4200);


  const statementSection = document.getElementById('statement');
  const statementText = document.getElementById('statementText');
  const statementProgressBar = document.getElementById('statementProgressBar');

  const rawWords = statementText.textContent.trim().split(/\s+/);
  statementText.innerHTML = rawWords
    .map((word) => `<span class="statement-word">${word}</span>`)
    .join(' ');
  const wordNodes = statementText.querySelectorAll('.statement-word');

  function updateStatementReveal() {
    const rect = statementSection.getBoundingClientRect();
    const totalScrollable = rect.height - window.innerHeight;
    if (totalScrollable <= 0) return;

    const progress = Math.min(1, Math.max(0, -rect.top / totalScrollable));
    const litCount = Math.floor(progress * wordNodes.length);

    wordNodes.forEach((node, idx) => {
      node.classList.toggle('is-lit', idx <= litCount);
    });
    statementProgressBar.style.width = `${progress * 100}%`;
  }

  window.addEventListener('scroll', updateStatementReveal, { passive: true });
  updateStatementReveal();


  const projects = [
    {
      number: '01 / 03',
      title: 'RETAIL CUSTOMER RETENTION',
      meta: 'BUSINESS INTELLIGENCE · POWER BI & DAX',
      desc: 'A Power BI dashboard bringing together demographic, transaction, and loyalty data to make churn patterns and customer behavior easier to explore. Built with Power Query transformations, data modeling, and custom DAX measures.',
      tags: ['Power BI', 'DAX', 'Power Query'],
      image: 'assets/projects/ikea-dashboard-1.png',
      alt: 'Retail Customer Retention Analytics dashboard',
      links: [
        { label: 'DOWNLOAD REPORT', href: 'assets/projects/retail-customer-retention-ikea.docx', download: true },
        { label: 'POWER BI FILE', href: 'assets/projects/retail-customer-retention-ikea.pbix', download: true }
      ]
    },
    {
      number: '02 / 03',
      title: 'SOCIAL MEDIA ANALYTICS',
      meta: 'SOCIAL MEDIA · STRATEGIC BRANDING',
      desc: 'An Excel-based social media intelligence solution designed to extract, clean, and analyze performance metrics for clearer brand decisions.',
      tags: ['Excel', 'Data Cleaning', 'Visualization'],
      image: 'assets/projects/myntra-analytics-preview.svg',
      alt: 'Social Media Analytics for Strategic Branding preview',
      links: [
        { label: 'DOWNLOAD EXCEL FILE', href: 'assets/projects/myntra-social-media-analytics.xlsx', download: true }
      ]
    },
    {
      number: '03 / 03',
      title: 'STUDY-2-EASY',
      meta: 'WEB APPLICATION · STUDENT RESOURCES',
      desc: 'A straightforward student resource application that helps learners find and access study notes in PDF format.',
      tags: ['HTML5', 'CSS3', 'JavaScript'],
      image: 'assets/projects/Study2Easy.png',
      alt: 'Study-2-Easy application preview',
      links: []
    }
  ];

  const workSection = document.getElementById('work');
  const workCounter = document.getElementById('workCounter');
  const workCopy = document.getElementById('workCopy');
  const workTitle = document.getElementById('workTitle');
  const workMeta = document.getElementById('workMeta');
  const workDesc = document.getElementById('workDesc');
  const workTags = document.getElementById('workTags');
  const workActions = document.getElementById('workActions');
  const workFrame = document.getElementById('workFrame');
  const workImage = document.getElementById('workImage');
  const workTabs = document.querySelectorAll('.work-tab');
  const washCanvas = document.getElementById('workWashCanvas');
  const wCtx = washCanvas.getContext('2d');

  let displayedProjectIndex = 0;
  let smokePuffs = [];
  let switchTimer = null;
  let targetProjectIndex = 0;
  let washCssW = 0;
  let washCssH = 0;

  function syncWashCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    washCssW = washCanvas.clientWidth || workFrame.clientWidth + 88;
    washCssH = washCanvas.clientHeight || workFrame.clientHeight + 88;
    washCanvas.width = washCssW * dpr;
    washCanvas.height = washCssH * dpr;
    wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  syncWashCanvas();
  window.addEventListener('resize', syncWashCanvas);


  function triggerInkWashBurst(originX = null, originY = null, count = 24) {
    if (!motionEnabled) return;
    const w = washCssW;
    const h = washCssH;

    for (let i = 0; i < count; i++) {
      const cx = originX !== null ? originX + (Math.random() - 0.5) * 90 : w * (0.15 + Math.random() * 0.7);
      const cy = originY !== null ? originY + (Math.random() - 0.5) * 90 : h * (0.15 + Math.random() * 0.7);
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 2.2;

      smokePuffs.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.35,
        r: 28 + Math.random() * 52,
        growth: 0.9 + Math.random() * 1.1,
        alpha: 0.24 + Math.random() * 0.22,
        decay: 0.0055 + Math.random() * 0.0045
      });
    }
    if (smokePuffs.length > 90) {
      smokePuffs.splice(0, smokePuffs.length - 90);
    }
  }

  function renderWash() {
    wCtx.clearRect(0, 0, washCssW, washCssH);
    const isDark = document.documentElement.classList.contains('dark');
    const rgb = isDark ? '220, 220, 215' : '24, 24, 26';

    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const p = smokePuffs[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.r += p.growth;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        smokePuffs.splice(i, 1);
        continue;
      }

      const grad = wCtx.createRadialGradient(p.x, p.y, p.r * 0.1, p.x, p.y, p.r);
      grad.addColorStop(0, `rgba(${rgb}, ${p.alpha})`);
      grad.addColorStop(0.5, `rgba(${rgb}, ${p.alpha * 0.55})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      wCtx.fillStyle = grad;
      wCtx.beginPath();
      wCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      wCtx.fill();
    }

    requestAnimationFrame(renderWash);
  }
  requestAnimationFrame(renderWash);

  function applyProjectContent(index) {
    if (index === targetProjectIndex) return;
    targetProjectIndex = index;
    clearTimeout(switchTimer);

    if (index === displayedProjectIndex) {
      workCopy.classList.remove('is-switching');
      workFrame.classList.remove('is-developing');
      return;
    }

    const project = projects[index];
    if (!project) return;

    workCopy.classList.add('is-switching');
    workFrame.classList.add('is-developing');
    triggerInkWashBurst(null, null, 28);

    switchTimer = setTimeout(() => {
      displayedProjectIndex = index;
      workCounter.textContent = project.number;
      workTitle.textContent = project.title;
      workMeta.textContent = project.meta;
      workDesc.textContent = project.desc;
      workTags.innerHTML = project.tags.map((tag) => `<span>${tag}</span>`).join('');

      if (project.links.length > 0) {
        workActions.hidden = false;
        workActions.innerHTML = project.links
          .map(
            (link) =>
              `<a href="${link.href}" class="cta-link" ${link.download ? 'download' : ''}>${link.label} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>`
          )
          .join('');
      } else {
        workActions.hidden = true;
        workActions.innerHTML = '';
      }

      workImage.src = project.image;
      workImage.alt = project.alt;

      workCopy.classList.remove('is-switching');
      workFrame.classList.remove('is-developing');
    }, 240);
  }

  function updateWorkOnScroll() {
    if (window.innerWidth <= 900) return;
    const rect = workSection.getBoundingClientRect();
    const scrollable = rect.height - window.innerHeight;
    if (scrollable <= 0) return;

    const progress = Math.min(0.9999, Math.max(0, -rect.top / scrollable));
    const total = projects.length;
    const activeIndex = Math.floor(progress * total);
    const localProgress = (progress * total) - activeIndex;

    workTabs.forEach((tab, i) => {
      const isCurrent = i === activeIndex;
      tab.classList.toggle('is-active', isCurrent);
      tab.setAttribute('aria-selected', String(isCurrent));
      const fill = tab.querySelector('.tab-fill');
      if (fill) {
        fill.style.transform = isCurrent ? `scaleX(${Math.max(0.08, localProgress)})` : 'scaleX(0)';
      }
    });

    applyProjectContent(activeIndex);
  }

  window.addEventListener('scroll', updateWorkOnScroll, { passive: true });
  updateWorkOnScroll();


  workTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const index = Number(tab.dataset.index);
      if (window.innerWidth <= 900) {
        workTabs.forEach((t, i) => {
          t.classList.toggle('is-active', i === index);
          const f = t.querySelector('.tab-fill');
          if (f) f.style.transform = i === index ? 'scaleX(1)' : 'scaleX(0)';
        });
        applyProjectContent(index);
        return;
      }

      const sectionTop = workSection.offsetTop;
      const scrollable = workSection.offsetHeight - window.innerHeight;
      const targetScroll = sectionTop + ((index + 0.15) / projects.length) * scrollable;
      window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    });
  });

  workFrame.addEventListener('pointermove', (e) => {
    if (!motionEnabled) return;
    const rect = washCanvas.getBoundingClientRect();
    triggerInkWashBurst(e.clientX - rect.left, e.clientY - rect.top, 2);
  });


  const field = document.getElementById('bubbleField');
  const skills = [
    'HTML5',
    'CSS3',
    'JavaScript',
    'Python',
    'ChatGPT',
    'Git',
    'GitHub',
    'Jupyter Notebook',
    'Google Colab',
    'MS Excel',
    'MS Office',
    'MIS',
    'Power BI',
    'MySQL',
    'Data Analytics & Interpretation',
    'Research and Analytics',
    'Generative AI Tools',
    'VS Code',
    'English Proficiency'
  ];
  const bubbles = [];
  let previousSmallScreen = window.innerWidth <= 600;

  function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
  }

  function placeBubble(size) {
    const maxX = Math.max(0, field.clientWidth - size);
    const maxY = Math.max(0, field.clientHeight - size);
    let position = { x: 0, y: 0 };

    for (let attempt = 0; attempt < 120; attempt++) {
      position = {
        x: randomBetween(0, maxX),
        y: randomBetween(0, maxY)
      };
      const fits = bubbles.every((bubble) => {
        const dx = position.x + size / 2 - (bubble.x + bubble.size / 2);
        const dy = position.y + size / 2 - (bubble.y + bubble.size / 2);
        return Math.hypot(dx, dy) >= (size + bubble.size) / 2 + 3;
      });
      if (fits) break;
    }

    return position;
  }

  function createBubbles() {
    field.replaceChildren();
    bubbles.length = 0;
    const isSmallScreen = window.innerWidth <= 600;

    skills.forEach((skill) => {
      const size = randomBetween(isSmallScreen ? 54 : 68, isSmallScreen ? 80 : 96);
      const element = document.createElement('div');
      element.className = 'skill-bubble';
      element.textContent = skill;
      element.setAttribute('role', 'listitem');
      element.setAttribute('aria-label', skill);
      element.style.width = `${size}px`;
      element.style.height = `${size}px`;

      const position = placeBubble(size);
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(35, 75);

      field.appendChild(element);
      bubbles.push({
        element,
        size,
        x: position.x,
        y: position.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed
      });
    });
  }

  function keepInBounds(bubble, width, height) {
    const maxX = Math.max(0, width - bubble.size);
    const maxY = Math.max(0, height - bubble.size);

    if (bubble.x < 0) {
      bubble.x = 0;
      bubble.vx = Math.abs(bubble.vx);
    } else if (bubble.x > maxX) {
      bubble.x = maxX;
      bubble.vx = -Math.abs(bubble.vx);
    }

    if (bubble.y < 0) {
      bubble.y = 0;
      bubble.vy = Math.abs(bubble.vy);
    } else if (bubble.y > maxY) {
      bubble.y = maxY;
      bubble.vy = -Math.abs(bubble.vy);
    }
  }

  function resolveCollisions() {
    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const a = bubbles[i];
        const b = bubbles[j];
        let dx = b.x + b.size / 2 - (a.x + a.size / 2);
        let dy = b.y + b.size / 2 - (a.y + a.size / 2);
        let distance = Math.hypot(dx, dy);
        const minDistance = (a.size + b.size) / 2;

        if (distance >= minDistance) continue;

        if (distance === 0) {
          dx = 1;
          dy = 0;
          distance = 1;
        }

        const nx = dx / distance;
        const ny = dy / distance;
        const overlap = minDistance - distance;

        a.x -= (nx * overlap) / 2;
        a.y -= (ny * overlap) / 2;
        b.x += (nx * overlap) / 2;
        b.y += (ny * overlap) / 2;

        const relativeSpeed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relativeSpeed < 0) {
          a.vx += relativeSpeed * nx;
          a.vy += relativeSpeed * ny;
          b.vx -= relativeSpeed * nx;
          b.vy -= relativeSpeed * ny;
        }
      }
    }
  }

  function drawBubbles() {
    bubbles.forEach((bubble) => {
      bubble.element.style.transform = `translate(${bubble.x}px, ${bubble.y}px)`;
    });
  }

  function animate(now) {
    const width = field.clientWidth;
    const height = field.clientHeight;
    const dt = Math.min((now - (animate.lastTime || now)) / 1000, 0.04);
    animate.lastTime = now;

    if (motionEnabled) {
      bubbles.forEach((bubble) => {
        bubble.x += bubble.vx * dt;
        bubble.y += bubble.vy * dt;
        keepInBounds(bubble, width, height);
      });

      resolveCollisions();
      bubbles.forEach((bubble) => keepInBounds(bubble, width, height));
      drawBubbles();
    }

    if (!reducedMotion) requestAnimationFrame(animate);
  }

  createBubbles();
  drawBubbles();

  if (!reducedMotion) requestAnimationFrame(animate);

  window.addEventListener('resize', () => {
    const isSmallScreen = window.innerWidth <= 600;
    if (isSmallScreen !== previousSmallScreen) {
      previousSmallScreen = isSmallScreen;
      createBubbles();
    }

    const width = field.clientWidth;
    const height = field.clientHeight;
    bubbles.forEach((bubble) => keepInBounds(bubble, width, height));
    resolveCollisions();
    bubbles.forEach((bubble) => keepInBounds(bubble, width, height));
    drawBubbles();
  });


  const portraitDisplay = document.getElementById('portraitDisplay');
  portraitDisplay.addEventListener('click', () => {
    portraitDisplay.classList.add('is-undeveloped');
    setTimeout(() => {
      portraitDisplay.classList.remove('is-undeveloped');
    }, 650);
  });


  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const emailValue = document.getElementById('emailValue');

  copyEmailBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailValue.textContent.trim());
      copyEmailBtn.textContent = 'COPIED';
      setTimeout(() => {
        copyEmailBtn.textContent = 'COPY';
      }, 2000);
    } catch {
      copyEmailBtn.textContent = 'ABVALATH@GMAIL.COM';
    }
  });

  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  const submitBtn = document.getElementById('submitBtn');

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(contactForm);
    const payload = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      message: String(formData.get('message') || '').trim()
    };

    submitBtn.disabled = true;
    formStatus.textContent = 'Sending...';

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Could not send message.');
      }

      formStatus.textContent = result.message || 'Message sent — thank you!';
      contactForm.reset();
    } catch (err) {
      formStatus.textContent = err.message || 'Something went wrong. Please try again.';
    } finally {
      submitBtn.disabled = false;
      setTimeout(() => {
        formStatus.textContent = '';
      }, 5000);
    }
  });
});