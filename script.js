const menuToggle = document.querySelector('.menu-toggle');
const tabList = document.querySelector('.tabs');

menuToggle?.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(expanded));
  tabList?.classList.toggle('open', expanded);
});

document.querySelectorAll('.tabs a').forEach(link => link.addEventListener('click', () => {
  tabList?.classList.remove('open');
  menuToggle?.setAttribute('aria-expanded', 'false');
}));

// Ambient monochrome dust: animated on motion-friendly devices, still on reduced motion.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const particleSurfaces = document.querySelectorAll('.particle-surface');
particleSurfaces.forEach(surface => {
  const canvas = document.createElement('canvas');
  canvas.className = 'particle-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  surface.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let particles = [];
  let raf = 0;
  let width = 0;
  let height = 0;

  const resize = () => {
    const bounds = surface.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const amount = Math.min(160, Math.max(48, Math.round(width * height / 1550)));
    particles = Array.from({length: amount}, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.7 + .65,
      alpha: Math.random() * .32 + .26,
      speed: Math.random() * .27 + .06,
      phase: Math.random() * Math.PI * 2,
      glow: Math.random() > .73
    }));
  };

  const draw = () => {
    raf = 0;
    ctx.clearRect(0, 0, width, height);
    const time = performance.now() / 1000;
    particles.forEach(p => {
      if (!reduceMotion) p.y -= p.speed;
      if (p.y < -3) { p.y = height + 3; p.x = Math.random() * width; }
      const alpha = p.alpha * (reduceMotion ? 1 : .7 + Math.sin(time * 1.4 + p.phase) * .3);
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.shadowColor = p.glow ? `rgba(255,255,255,${alpha})` : 'transparent';
      ctx.shadowBlur = p.glow ? 12 : 0;
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 65) {
          ctx.strokeStyle = `rgba(245,245,250,${(1 - distance / 65) * .09})`;
          ctx.lineWidth = .55;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    if (!reduceMotion && !document.hidden) raf = requestAnimationFrame(draw);
  };

  const start = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  resize();
  start();
  new ResizeObserver(() => { resize(); if (reduceMotion) draw(); }).observe(surface);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
});

const releaseList = document.querySelector('#releaseList');
if (releaseList) {
  // Add releases newest-first. Each archive must exist inside downloads/.
  const releases = [];
  const archiveList = document.querySelector('#archiveList');
  const archiveToggle = document.querySelector('#archiveToggle');
  const archiveCount = document.querySelector('#archiveCount');
  const note = document.querySelector('#downloadNote');
  const downloadButton = document.querySelector('#downloadButton');

  if (!releases.length) {
    releaseList.innerHTML = '<p class="release-empty">Загруженных версий пока нет.</p>';
    if (archiveCount) archiveCount.textContent = '0 версий';
    if (archiveToggle) archiveToggle.disabled = true;
    downloadButton?.removeAttribute('href');
    downloadButton?.setAttribute('aria-disabled', 'true');
    downloadButton?.classList.add('is-disabled');
    if (note) note.textContent = 'Добавь архив мода в папку downloads, чтобы включить загрузку.';
  } else {
    let selected = releases.find(release => release.latest) || releases[0];
    const renderRelease = (release, container) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'release-card';
      row.setAttribute('aria-pressed', String(release === selected));
      const badge = release.latest ? '<i>ПОСЛЕДНЯЯ</i>' : '';
      row.innerHTML = `<span class="release-icon">JAR</span><span class="release-main"><b>PixelVisual v${release.version} ${badge}</b><small>${release.game}</small></span><span class="release-meta">${release.date}<em>↗</em></span>`;
      row.addEventListener('click', () => {
        selected = release;
        document.querySelectorAll('.release-card').forEach(card => card.setAttribute('aria-pressed', String(card === row)));
        downloadButton.href = release.file;
        downloadButton.download = '';
        downloadButton.classList.remove('is-disabled');
        downloadButton.setAttribute('aria-disabled', 'false');
        if (note) note.textContent = `Выбрана версия ${release.version}.`;
      });
      container.append(row);
    };
    releases.filter(release => release.latest).forEach(release => renderRelease(release, releaseList));
    const oldReleases = releases.filter(release => !release.latest);
    oldReleases.forEach(release => renderRelease(release, archiveList));
    if (archiveCount) archiveCount.textContent = `${oldReleases.length} старых версий`;
    if (selected.file) {
      downloadButton.href = selected.file;
      downloadButton.download = '';
      downloadButton.classList.remove('is-disabled');
      downloadButton.setAttribute('aria-disabled', 'false');
    }
    archiveToggle?.addEventListener('click', () => {
      const expanded = archiveToggle.getAttribute('aria-expanded') !== 'true';
      archiveToggle.setAttribute('aria-expanded', String(expanded));
      archiveList.hidden = !expanded;
      archiveToggle.querySelector('span').textContent = expanded ? '▾' : '▸';
    });
  }
}

