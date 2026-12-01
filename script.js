const menuToggle = document.querySelector('.menu-toggle');
const tabList = document.querySelector('.tabs');

// A gentle pointer response gives the pixel landscape a little depth on desktop.
const heroVisual = document.querySelector('.hero-visual');
if (heroVisual && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  heroVisual.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = heroVisual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    heroVisual.style.setProperty('--pointer-x', `${x * 8}px`);
    heroVisual.style.setProperty('--pointer-y', `${y * 6}px`);
  });
  heroVisual.addEventListener('pointerleave', () => {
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

