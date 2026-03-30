(function () {
  const body = document.body;
  const header = document.querySelector('.site-header');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const mobilePanel = document.querySelector('[data-mobile-panel]');
  const revealTargets = document.querySelectorAll('[data-reveal]');
  const counters = document.querySelectorAll('[data-counter]');
  const tabGroups = document.querySelectorAll('[data-tabs]');
  const fakeContactForms = document.querySelectorAll('[data-contact-form]');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setHeaderState = function () {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  };

  const setMobileNavCurrentPage = function () {
    const panel = document.querySelector('[data-mobile-panel]');
    if (!panel) return;
    const here = window.location.pathname.replace(/\/$/, '') || '/';
    panel.querySelectorAll('a[href]').forEach(function (link) {
      const raw = link.getAttribute('href');
      if (!raw || raw.startsWith('http')) return;
      try {
        const resolved = new URL(raw, window.location.href).pathname.replace(/\/$/, '') || '/';
        if (resolved === here) {
          link.setAttribute('aria-current', 'page');
        }
      } catch (e) {
        /* ignore */
      }
    });
  };

  const initDesktopNavDropdowns = function () {
    const linksWrap = document.querySelector('.nav-links');
    if (!linksWrap) return;

    const createDropdown = function (targetHref, items) {
      const target = linksWrap.querySelector('a[href="' + targetHref + '"]');
      if (!target || target.closest('.nav-item--has-menu')) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'nav-item nav-item--has-menu';

      const menu = document.createElement('div');
      menu.className = 'nav-dropdown';
      menu.setAttribute('role', 'menu');

      items.forEach(function (item) {
        const link = document.createElement('a');
        link.href = item.href;
        link.textContent = item.label;
        link.setAttribute('role', 'menuitem');
        menu.appendChild(link);
      });

      target.parentNode.insertBefore(wrapper, target);
      wrapper.appendChild(target);
      wrapper.appendChild(menu);
    };

    createDropdown('/vps', [
      { label: 'VPS Hosting', href: '/vps' },
      { label: 'RDP Hosting', href: '/rdp' },
      { label: 'WHMCS VPS', href: '/whmcs-vps' }
    ]);

    createDropdown('/games', [
      { label: 'All Game Servers', href: '/games' },
      { label: 'FiveM Hosting', href: '/fivem' },
      { label: 'Minecraft Hosting', href: '/minecraft' },
      { label: 'SAMP Hosting', href: '/samp' },
      { label: 'MTA Hosting', href: '/mta' }
    ]);
  };

  setHeaderState();
  setMobileNavCurrentPage();
  initDesktopNavDropdowns();
  window.addEventListener('scroll', setHeaderState, { passive: true });

  if (menuToggle && mobilePanel) {
    menuToggle.addEventListener('click', function () {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mobilePanel.hidden = expanded;
      body.classList.toggle('menu-open', !expanded);
    });

    mobilePanel.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        menuToggle.setAttribute('aria-expanded', 'false');
        mobilePanel.hidden = true;
        body.classList.remove('menu-open');
      });
    });
  }

  if (!prefersReducedMotion && revealTargets.length) {
    const observer = new IntersectionObserver(function (entries, revealObserver) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealTargets.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }

  const animateCounter = function (element) {
    const target = Number(element.dataset.counter || 0);
    const suffix = element.dataset.counterSuffix || '';
    const duration = 1400;
    const start = performance.now();

    const step = function (now) {
      const progress = Math.min((now - start) / duration, 1);
      const value = Math.floor(progress * target);
      element.textContent = value.toLocaleString() + suffix;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        element.textContent = target.toLocaleString() + suffix;
      }
    };

    requestAnimationFrame(step);
  };

  if (counters.length) {
    const counterObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.45 });

    counters.forEach(function (counter) {
      counterObserver.observe(counter);
    });
  }

  tabGroups.forEach(function (group) {
    const buttons = group.querySelectorAll('[data-tab-button]');
    const panels = group.querySelectorAll('[data-tab-panel]');

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        const target = button.dataset.tabButton;
        buttons.forEach(function (item) {
          item.classList.toggle('is-active', item === button);
        });
        panels.forEach(function (panel) {
          panel.classList.toggle('is-active', panel.dataset.tabPanel === target);
        });
      });
    });
  });


  fakeContactForms.forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const result = form.querySelector('[data-form-result]');
      if (!result) return;
      result.textContent = 'Thanks for reaching out. This demo form is ready to connect to your preferred external support workflow.';
      result.classList.add('is-visible');
    });
  });

  // Fixed vertical page label on the right (like "HOST1TOP" on the homepage)
  (function initVerticalPageLabel() {
    if (document.querySelector('.page-vertical-label')) return;

    const getFileName = function () {
      const p = window.location.pathname.replace(/\/$/, '');
      const parts = p.split('/');
      return parts[parts.length - 1] || 'index.html';
    };

    const file = getFileName();
    const map = {
      'index.html': 'HOST1TOP',
      'vps.html': 'VPS',
      'games.html': 'GAMES',
      'web-hosting.html': 'WEBHOST',
      'antiddos.html': 'DDOS',
      'status.html': 'STATUS',
      'support.html': 'CONTACT',
      'uptime.html': 'UPTIME',
      'kb.html': 'KB',
      'tos.html': 'TOS',
      'privacy.html': 'PRIV',
      'minecraft.html': 'MINE',
      'fivem.html': 'FIVEM',
      'samp.html': 'SAMP',
      'rdp.html': 'RDP',
      'discord-bots.html': 'BOTS',
      'sla.html': 'SLA',
      'compliance.html': 'COMP',
      'whmcs-vps.html': 'WHMCS',
      'mta.html': 'MTA'
    };

    const fromMap = map[file];
    const baseFromTitle = function () {
      const head = String(document.title || '').split('|')[0].trim();
      const cleaned = head.replace(/^Host1Top\s*/i, '').replace(/[^a-z0-9]/gi, '').toUpperCase();
      return cleaned || 'HOST1TOP';
    };

    const text = (fromMap || baseFromTitle()).slice(0, 10);
    const label = document.createElement('div');
    label.className = 'page-vertical-label';
    label.setAttribute('aria-hidden', 'true');
    label.innerHTML = text.split('').map(function (ch) {
      return '<span>' + ch + '</span>';
    }).join('');
    body.appendChild(label);
  })();

  document.addEventListener('click', function (event) {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const target = document.querySelector(anchor.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  });
})();
