(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const header = $('.masthead');
  const menu = $('#menu');
  const nav = $('#site-nav');
  const links = all('a', nav);
  const sections = links.map(link => $(link.hash));
  const smallScreen = matchMedia('(max-width:51rem)');

  document.documentElement.classList.add('enhanced');
  menu.hidden = false;

  function toggleMenu(open) {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    toggleMenu(open);
    if (open) links[0].focus({preventScroll: true});
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  smallScreen.addEventListener('change', () => toggleMenu(false));

  // Keep the active section in sync with manual scrolling and short final sections.
  let frame = 0;
  function trackSection() {
    frame = 0;
    const marker = header.offsetHeight + Math.min(164, innerHeight * .24);
    let active = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= marker) active = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = sections.length - 1;
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleTracking() {
    if (!frame) frame = requestAnimationFrame(trackSection);
  }
  ['scroll', 'resize', 'pageshow'].forEach(type => addEventListener(type, scheduleTracking, {passive: true}));
  trackSection();

  const projects = all('.project');
  const filter = $('#language-filter');
  const shortcuts = all('[data-language]');
  const status = $('.result-status');
  $('.filters').hidden = false;
  function showProjects(language) {
    filter.value = language;
    let count = 0;
    projects.forEach(project => {
      project.hidden = !!language && !project.dataset.stack.split(' ').includes(language);
      if (!project.hidden) count++;
    });
    shortcuts.forEach(link => {
      if (link.dataset.language === language) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    status.hidden = !language;
    $('span', status).textContent = language ? count + (count === 1 ? ' project' : ' projects') + ' using ' + language : '';
    scheduleTracking();
  }
  filter.addEventListener('change', () => showProjects(filter.value));
  shortcuts.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    showProjects(link.dataset.language);
    $('#project-heading').focus({preventScroll: true});
  }));
  $('button', status).addEventListener('click', () => {
    showProjects('');
    filter.focus({preventScroll: true});
  });
  all('a[href="#projects"]:not([data-language])').forEach(link => {
    link.addEventListener('click', () => showProjects(''));
  });
  function handleAnchor() {
    // Keep links to project IDs from the previous portfolio usable.
    if (location.hash === '#work') {
      history.replaceState(null, '', '#projects');
      $('#projects').scrollIntoView();
    }
    const target = projects.find(card => '#' + card.id === location.hash);
    if (target && target.hidden) {
      showProjects('');
      target.scrollIntoView();
    }
  }
  addEventListener('hashchange', handleAnchor);
  showProjects('');
  handleAnchor();

  // The source content lives in native details elements for offline and no-script use.
  const modal = $('#case-study');
  const content = $('#case-body');
  if (typeof modal.showModal === 'function') {
    function openProject(project, playVideo = false) {
      content.replaceChildren($('.information', project).cloneNode(true));
      $('h3', content).id = 'case-title';
      modal.showModal();
      modal.scrollTop = 0;
      if (playVideo) {
        const video = $('video', content);
        video.scrollIntoView({block:'nearest', behavior:'instant'});
        video.play().catch(() => video.focus({preventScroll:true}));
      }
    }
    const demo = $('#play-demo');
    demo.setAttribute('aria-haspopup', 'dialog');
    demo.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openProject($('#nomad'), true);
    });
    projects.forEach(project => {
      const control = $('summary', project);
      control.setAttribute('aria-haspopup', 'dialog');
      control.addEventListener('click', event => {
        event.preventDefault();
        openProject(project);
      });
    });
    $('.dismiss', modal).addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
      if (event.target === modal) modal.close();
    });
    modal.addEventListener('close', () => {
      $('video', content)?.pause();
      content.replaceChildren();
    });
  }

  const copy = $('#copy-email');
  const email = $('.contact-actions a span');
  const message = $('.copy-status');
  let confirmationTimer;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    clearTimeout(confirmationTimer);
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      message.textContent = 'Email copied';
    } catch {
      const range = new Range();
      range.selectNodeContents(email);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      message.textContent = 'Email selected. Copy it with your device’s copy command.';
    }
    confirmationTimer = setTimeout(() => { message.textContent = ''; }, 3500);
  });
})();
