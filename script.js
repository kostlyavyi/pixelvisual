const menuToggle = document.querySelector('.menu-toggle');
const tabList = document.querySelector('.tabs');

// A gentle pointer response gives the pixel landscape a little depth on desktop.
const heroVisual = document.querySelector('.hero-visual');
if (heroVisual) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const particleCanvas = document.createElement('canvas');
  particleCanvas.className = 'particle-canvas';
  particleCanvas.setAttribute('aria-hidden', 'true');
  heroVisual.prepend(particleCanvas);
  const ctx = particleCanvas.getContext('2d');
  let particles = [];
  let frame = 0;
  let width = 0;
  let height = 0;
  const resizeParticles = () => {
    const bounds = heroVisual.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = bounds.width;
    height = bounds.height;
    particleCanvas.width = Math.round(width * ratio);
    particleCanvas.height = Math.round(height * ratio);
    particleCanvas.style.width = `${width}px`;
    particleCanvas.style.height = `${height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(220, Math.max(90, Math.round(width * height / 900)));
    particles = Array.from({length: count}, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2.5 + .9,
      alpha: Math.random() * .35 + .58,
      speed: Math.random() * .34 + .08,
      phase: Math.random() * Math.PI * 2,
      glow: Math.random() > .7
    }));
  };
  const drawParticles = () => {
    frame = 0;
    ctx.clearRect(0, 0, width, height);
    const time = performance.now() / 1000;
    particles.forEach(p => {
      p.y -= p.speed;
      if (p.y < -4) { p.y = height + 4; p.x = Math.random() * width; }
      const twinkle = p.alpha * (.65 + Math.sin(time * 1.7 + p.phase) * .35);
      ctx.beginPath();
      ctx.fillStyle = `rgba(242,242,255,${twinkle})`;
      ctx.shadowColor = p.glow ? `rgba(240,240,255,${twinkle})` : 'transparent';
      ctx.shadowBlur = p.glow ? 20 : 0;
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 82) {
          ctx.strokeStyle = `rgba(235,235,245,${(1 - distance / 82) * .18})`;
          ctx.lineWidth = .6;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    if (!reduceMotion && !document.hidden) frame = requestAnimationFrame(drawParticles);
  };
  const startParticles = () => { if (!frame) frame = requestAnimationFrame(drawParticles); };
  const stopParticles = () => { cancelAnimationFrame(frame); frame = 0; };
  resizeParticles(); startParticles();
  new ResizeObserver(() => { resizeParticles(); if (reduceMotion) drawParticles(); }).observe(heroVisual);
  document.addEventListener('visibilitychange', () => document.hidden ? stopParticles() : startParticles());
  if (!reduceMotion) heroVisual.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = heroVisual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    heroVisual.style.setProperty('--pointer-x', `${x * 8}px`);
    heroVisual.style.setProperty('--pointer-y', `${y * 6}px`);
  });
  if (!reduceMotion) heroVisual.addEventListener('pointerleave', () => {
    heroVisual.style.setProperty('--pointer-x', '0px');
    heroVisual.style.setProperty('--pointer-y', '0px');
  });
}

menuToggle?.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(expanded));
  tabList?.classList.toggle('open', expanded);
});

document.querySelectorAll('.tabs a').forEach(link => link.addEventListener('click', () => {
  tabList?.classList.remove('open');
  menuToggle?.setAttribute('aria-expanded', 'false');
}));

const releaseList = document.querySelector('#releaseList');
if (releaseList) {
  // Добавляй сюда релизы сверху вниз и клади .jar по указанному пути в папку downloads.
  const releases = [];
  const archiveList = document.querySelector('#archiveList');
  const archiveToggle = document.querySelector('#archiveToggle');
  const archiveCount = document.querySelector('#archiveCount');
  const note = document.querySelector('#downloadNote');
  const downloadButton = document.querySelector('#downloadButton');
  if (releases.length === 0) {
    releaseList.innerHTML = '<p class="release-empty">Загруженных версий пока нет.</p>';
    archiveCount.textContent = '0 версий';
    archiveToggle.disabled = true;
    downloadButton.removeAttribute('href');
    downloadButton.setAttribute('aria-disabled', 'true');
    downloadButton.classList.add('is-disabled');
    note.textContent = 'Добавь архив мода в папку downloads, чтобы включить загрузку.';
    return;
  }
  let selected = releases[0];

  function renderRelease(release, container) {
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
      note.textContent = `Выбрана версия ${release.version}.`;
    });
    container.append(row);
  }

  releases.filter(release => release.latest).forEach(release => renderRelease(release, releaseList));
  const oldReleases = releases.filter(release => !release.latest);
  oldReleases.forEach(release => renderRelease(release, archiveList));
  archiveCount.textContent = `${oldReleases.length} старых версий`;
  downloadButton.href = selected.file;
  downloadButton.download = '';
  archiveToggle.addEventListener('click', () => {
    const expanded = archiveToggle.getAttribute('aria-expanded') !== 'true';
    archiveToggle.setAttribute('aria-expanded', String(expanded));
    archiveList.hidden = !expanded;
    archiveToggle.querySelector('span').textContent = expanded ? '▾' : '▸';
  });
}

