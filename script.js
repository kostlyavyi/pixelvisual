const pageFiles = { 'index.html': 'index', 'about.html': 'about', 'install.html': 'install', 'download.html': 'download', 'menu.html': 'menu' };
const pageNames = Object.keys(pageFiles);
const pathName = window.location.pathname;
const initialFile = pageNames.find(file => pathName.endsWith(`/${file}`)) || 'index.html';
const siteRoot = pathName.endsWith('.html') ? pathName.slice(0, pathName.lastIndexOf('/') + 1) : pathName.endsWith('/') ? pathName : `${pathName}/`;
let activePage = pageFiles[initialFile];
let pageCleanup = () => {};
let navigationToken = 0;
const pageDocuments = new Map();

function loadPageDocument(page) {
  const file = `${page}.html`;
  if (!pageDocuments.has(file)) {
    const request = fetch(new URL(file, `${location.origin}${siteRoot}`), { cache: 'no-cache' })
      .then(response => {
        if (!response.ok) throw new Error(`Page request failed: ${response.status}`);
        return response.text();
      })
      .catch(error => {
        pageDocuments.delete(file);
        throw error;
      });
    pageDocuments.set(file, request);
  }
  return pageDocuments.get(file);
}

// Keep the real page content for direct legacy links, then normalize the address.
history.replaceState({ pixelVisualPage: activePage }, '', siteRoot);

function mountPage() {
  pageCleanup();
  const cleanups = [];
  const menuToggle = document.querySelector('.menu-toggle');
  const tabList = document.querySelector('.tabs');

  menuToggle?.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(expanded));
    tabList?.classList.toggle('open', expanded);
  });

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
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', reject, { once: true });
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
    const onVisibility = () => document.hidden ? stopTimer() : startTimer();

    updateControls();
    if (images.length > 1) loadImage(images[(active + 1) % images.length]).catch(() => {});
    carousel.querySelector('.carousel-prev')?.addEventListener('click', () => { show(active - 1); startTimer(); });
    carousel.querySelector('.carousel-next')?.addEventListener('click', () => { show(active + 1); startTimer(); });
    pips.forEach((pip, index) => pip.addEventListener('click', () => { show(index); startTimer(); }));
    carousel.addEventListener('mouseenter', stopTimer);
    carousel.addEventListener('mouseleave', startTimer);
    carousel.addEventListener('focusin', stopTimer);
    carousel.addEventListener('focusout', event => { if (!carousel.contains(event.relatedTarget)) startTimer(); });
    document.addEventListener('visibilitychange', onVisibility);
    startTimer();
    cleanups.push(() => { stopTimer(); document.removeEventListener('visibilitychange', onVisibility); });
  });

  const releaseList = document.querySelector('#releaseList');
  if (releaseList) {
    const releases = [
      { version: '1.3', minecraft: '1.21.4', file: 'downloads/Pixel-1.3.jar' },
      { version: '1.2', minecraft: '1.21.4', file: 'https://github.com/kostlyavyi/pixelvisual/releases/download/minecraft-1.21.4/Pixel-1.2.jar' },
      { version: '1.1', minecraft: '1.21.4', file: 'https://github.com/kostlyavyi/pixelvisual/releases/download/minecraft-1.21.4/Pixel-1.1.jar' },
      { version: '1.0', minecraft: '1.21.4', file: 'https://github.com/kostlyavyi/pixelvisual/releases/download/minecraft-1.21.4/Pixel-1.0.jar' }
    ];
    const archiveList = document.querySelector('#archiveList');
    const archiveToggle = document.querySelector('#archiveToggle');
    const archiveCount = document.querySelector('#archiveCount');
    const note = document.querySelector('#downloadNote');
    const downloadButton = document.querySelector('#downloadButton');
    const versionStamp = document.querySelector('#versionsStamp');
    const versionButtons = [...document.querySelectorAll('[data-minecraft-version]')];
    let selectedMinecraft = '1.21.4';
    let selectedRelease = null;

    const setDownload = release => {
      selectedRelease = release;
      document.querySelectorAll('.release-card').forEach(card => card.setAttribute('aria-pressed', String(card.dataset.release === release?.version)));
      if (!release) {
        downloadButton?.removeAttribute('href');
        downloadButton?.removeAttribute('download');
        downloadButton?.setAttribute('aria-disabled', 'true');
        downloadButton?.classList.add('is-disabled');
        return;
      }
      downloadButton.href = release.file;
      downloadButton.download = '';
      downloadButton.classList.remove('is-disabled');
      downloadButton.setAttribute('aria-disabled', 'false');
      if (note) note.textContent = `Выбрана PixelVisual ${release.version} для Minecraft Java Edition ${release.minecraft} · Fabric.`;
    };

    const renderRelease = (release, container, latest) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'release-card';
      row.dataset.release = release.version;
      row.setAttribute('aria-pressed', String(release === selectedRelease));
      const icon = document.createElement('span');
      icon.className = 'release-icon';
      icon.textContent = 'JAR';
      const main = document.createElement('span');
      main.className = 'release-main';
      const name = document.createElement('b');
      name.textContent = `PixelVisual ${release.version}${latest ? ' · ПОСЛЕДНЯЯ' : ''}`;
      const details = document.createElement('small');
      details.textContent = `Minecraft ${release.minecraft} · Fabric`;
      main.append(name, details);
      const meta = document.createElement('span');
      meta.className = 'release-meta';
      meta.textContent = latest ? 'АКТУАЛЬНАЯ' : 'АРХИВ';
      const arrow = document.createElement('em');
      arrow.textContent = '↗';
      meta.append(arrow);
      row.append(icon, main, meta);
      row.addEventListener('click', () => setDownload(release));
      container.append(row);
    };

    const renderMinecraftVersion = () => {
      const available = releases
        .filter(release => release.minecraft === selectedMinecraft)
        .sort((a, b) => Number(b.version) - Number(a.version));
      const [latest, ...older] = available;
      releaseList.replaceChildren();
      archiveList.replaceChildren();
      archiveList.hidden = true;
      archiveToggle?.setAttribute('aria-expanded', 'false');
      if (archiveToggle?.querySelector('span')) archiveToggle.querySelector('span').textContent = '▸';
      versionButtons.forEach(button => {
        const active = button.dataset.minecraftVersion === selectedMinecraft;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle('active', active);
      });
      if (versionStamp) versionStamp.textContent = `JAVA ${selectedMinecraft} · FABRIC`;
      if (!latest) {
        releaseList.innerHTML = '<p class="release-empty">Сборка для Minecraft 1.21.11 пока готовится. Уже доступны версии для Minecraft 1.21.4.</p>';
        if (archiveCount) archiveCount.textContent = '0 версий';
        if (archiveToggle) archiveToggle.disabled = true;
        setDownload(null);
        if (note) note.textContent = 'Следи за обновлениями: сборка PixelVisual для Minecraft 1.21.11 появится отдельным релизом.';
        return;
      }
      renderRelease(latest, releaseList, true);
      older.forEach(release => renderRelease(release, archiveList, false));
      if (archiveCount) archiveCount.textContent = `${older.length} ${older.length === 1 ? 'старая версия' : 'старых версий'}`;
      if (archiveToggle) archiveToggle.disabled = older.length === 0;
      setDownload(latest);
    };

    versionButtons.forEach(button => button.addEventListener('click', () => {
      selectedMinecraft = button.dataset.minecraftVersion;
      renderMinecraftVersion();
    }));
    archiveToggle?.addEventListener('click', () => {
      const expanded = archiveToggle.getAttribute('aria-expanded') !== 'true';
      archiveToggle.setAttribute('aria-expanded', String(expanded));
      archiveList.hidden = !expanded;
      archiveToggle.querySelector('span').textContent = expanded ? '▾' : '▸';
    });
    renderMinecraftVersion();
  }

  pageCleanup = () => cleanups.forEach(cleanup => cleanup());
}

async function navigateTo(page, { push = true } = {}) {
  if (!pageFiles[`${page}.html`] || page === activePage) return;
  const token = ++navigationToken;
  try {
    const nextHTML = await loadPageDocument(page);
    if (token !== navigationToken) return;
    const nextDocument = new DOMParser().parseFromString(nextHTML, 'text/html');
    const nextShell = nextDocument.querySelector('.page-shell');
    const currentShell = document.querySelector('.page-shell');
    if (!nextShell || !currentShell) throw new Error('Page layout is unavailable');

    // Keep the transition on compositor-friendly opacity and transform properties.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
      currentShell.classList.add('page-exit');
      await new Promise(resolve => setTimeout(resolve, 120));
      if (token !== navigationToken) return;
    }

    window.pixelVisualMenuRuntimeElement?.remove();
    window.pixelVisualMenuRuntimeElement = null;
    window.pixelVisualMenuAbort?.abort();
    nextShell.classList.add('page-enter');
    currentShell.replaceWith(nextShell);
    document.title = nextDocument.title;
    const nextDescription = nextDocument.querySelector('meta[name="description"]')?.content;
    let description = document.querySelector('meta[name="description"]');
    if (nextDescription && description) description.content = nextDescription;
    activePage = page;
    if (push) history.pushState({ pixelVisualPage: page }, '', siteRoot);
    else history.replaceState({ pixelVisualPage: page }, '', siteRoot);
    window.scrollTo({ top: 0, behavior: 'auto' });
    mountPage();
    if (!reduceMotion) {
      nextShell.addEventListener('animationend', () => nextShell.classList.remove('page-enter'), { once: true });
    }
    const menuRuntime = nextDocument.querySelector('script[src*="menu.js"]');
    if (page === 'menu' && menuRuntime) {
      const runtime = document.createElement('script');
      runtime.src = menuRuntime.getAttribute('src');
      runtime.dataset.pixelvisualRuntime = 'menu';
      window.pixelVisualMenuRuntimeElement = runtime;
      document.body.append(runtime);
    }
  } catch (error) {
    if (token === navigationToken) window.location.href = new URL(`${page}.html`, `${location.origin}${siteRoot}`);
  }
}

function warmPageDocuments() {
  pageNames.forEach(file => {
    const page = pageFiles[file];
    if (page !== activePage) loadPageDocument(page).catch(() => {});
  });
}

document.addEventListener('pointerover', event => {
  const target = event.target instanceof Element ? event.target : null;
  const link = target?.closest('a[href]');
  if (!link) return;
  const url = new URL(link.href, location.href);
  const file = url.pathname.split('/').pop();
  const page = pageFiles[file];
  if (url.origin === location.origin && page && page !== activePage) loadPageDocument(page).catch(() => {});
});

if ('requestIdleCallback' in window) window.requestIdleCallback(warmPageDocuments, { timeout: 1400 });
else window.setTimeout(warmPageDocuments, 350);

document.addEventListener('click', event => {
  const target = event.target instanceof Element ? event.target : null;
  const link = target?.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
  const url = new URL(link.href, location.href);
  const file = url.pathname.split('/').pop();
  if (url.origin !== location.origin || !pageFiles[file] || url.hash || url.search) return;
  event.preventDefault();
  navigateTo(pageFiles[file]);
});

window.addEventListener('popstate', event => {
  const page = event.state?.pixelVisualPage || 'index';
  if (page !== activePage) navigateTo(page, { push: false });
});

mountPage();
