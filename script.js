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

// One lightweight carousel per page. Only the current and next screenshots load initially.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-carousel]').forEach(carousel => {
  const images = [...carousel.querySelectorAll('.carousel-image')];
  const pips = [...carousel.querySelectorAll('.carousel-pips button')];
  const count = carousel.querySelector('.carousel-count');
  const interval = Number(carousel.dataset.interval) || 8000;
  let active = Math.max(0, images.findIndex(image => image.classList.contains('is-active')));
  let timer = 0;
  let busy = false;

  const updateControls = () => {
    pips.forEach((pip, index) => {
      if (index === active) pip.setAttribute('aria-current', 'true');
      else pip.removeAttribute('aria-current');
    });
    if (count) count.textContent = `${String(active + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')}`;
  };

  const loadImage = image => new Promise((resolve, reject) => {
    if (image.complete && image.naturalWidth) { resolve(); return; }
    if (image.dataset.src) {
      image.src = image.dataset.src;
      delete image.dataset.src;
    }
    if (image.complete && image.naturalWidth) { resolve(); return; }
    image.addEventListener('load', resolve, {once:true});
    image.addEventListener('error', reject, {once:true});
  });

  const show = async next => {
    if (busy || !images.length) return;
    busy = true;
    const nextIndex = (next + images.length) % images.length;
    try {
      await loadImage(images[nextIndex]);
      images[active].classList.remove('is-active');
      active = nextIndex;
      images[active].classList.add('is-active');
      updateControls();
      const following = images[(active + 1) % images.length];
      if (following.dataset.src) loadImage(following).catch(() => {});
    } catch { /* Keep the current frame visible if an image is unavailable. */ }
    busy = false;
  };

  const stopTimer = () => { clearInterval(timer); timer = 0; };
  const startTimer = () => {
    stopTimer();
    if (!reduceMotion && !document.hidden && images.length > 1) timer = setInterval(() => show(active + 1), interval);
  };

  updateControls();
  if (images.length > 1) loadImage(images[(active + 1) % images.length]).catch(() => {});
  carousel.querySelector('.carousel-prev')?.addEventListener('click', () => { show(active - 1); startTimer(); });
  carousel.querySelector('.carousel-next')?.addEventListener('click', () => { show(active + 1); startTimer(); });
  pips.forEach((pip, index) => pip.addEventListener('click', () => { show(index); startTimer(); }));
  carousel.addEventListener('mouseenter', stopTimer);
  carousel.addEventListener('mouseleave', startTimer);
  carousel.addEventListener('focusin', stopTimer);
  carousel.addEventListener('focusout', event => { if (!carousel.contains(event.relatedTarget)) startTimer(); });
  document.addEventListener('visibilitychange', () => document.hidden ? stopTimer() : startTimer());
  startTimer();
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

