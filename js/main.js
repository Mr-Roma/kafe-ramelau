/* Kafe Ramelau — landing page interactions (vanilla JS, no dependencies) */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: solid background after scrolling ---------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const toggle = $('[data-nav-toggle]');
  const menu = $('#nav-menu');

  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Active nav link follows the section in view ---------- */
  const navLinks = $$('.nav__link');
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const setActive = (id) => {
    navLinks.forEach((link) => {
      const active = link.getAttribute('href') === '#' + id;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    });
  };

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Hero: swap the featured product ---------- */
  const heroArt = $('[data-hero-art]');
  const heroUse = heroArt.querySelector('use');
  const heroName = $('[data-hero-name]');
  const heroPrice = $('[data-hero-price]');
  const heroWords = $$('[data-hero-word]');
  const thumbs = $$('.thumb');

  const swapHero = (thumb) => {
    if (thumb.classList.contains('is-active')) return;
    thumbs.forEach((t) => {
      const on = t === thumb;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });

    const apply = () => {
      heroUse.setAttribute('href', '#' + thumb.dataset.art);
      heroArt.style.setProperty('--label', thumb.dataset.label);
      heroName.textContent = thumb.dataset.name;
      heroPrice.textContent = thumb.dataset.price;
      heroWords.forEach((w) => { w.textContent = thumb.dataset.word; });
      heroArt.classList.remove('is-swapping');
    };

    if (reduceMotion) return apply();
    heroArt.classList.add('is-swapping');
    setTimeout(apply, 220);
  };

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', () => swapHero(thumb));
    thumb.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = thumbs[(i + (e.key === 'ArrowRight' ? 1 : thumbs.length - 1)) % thumbs.length];
      next.focus();
      swapHero(next);
    });
  });

  /* ---------- Coffee collection: category filter ---------- */
  const tabs = $$('.tabs__item');
  const products = $$('[data-category]');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      const filter = tab.dataset.filter;
      products.forEach((p) => {
        p.hidden = !(filter === 'all' || p.dataset.category === filter);
        p.classList.add('is-visible');
      });
      const list = $('[data-products]');
      if (list.scrollLeft) list.scrollTo({ left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Cart (count only, kept for the visit) ---------- */
  const cartBtn = $('[data-cart-button]');
  const cartCount = $('[data-cart-count]');
  const toast = $('[data-toast]');
  let count = Number(sessionStorage.getItem('kr-cart') || 0);
  let toastTimer;

  const renderCart = () => {
    cartCount.textContent = count;
    cartBtn.setAttribute('aria-label', `Cart, ${count} item${count === 1 ? '' : 's'}`);
  };

  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  };

  renderCart();

  $$('[data-add]').forEach((btn) => {
    const label = btn.textContent;
    btn.addEventListener('click', () => {
      count += 1;
      sessionStorage.setItem('kr-cart', count);
      renderCart();
      cartBtn.classList.remove('is-bumped');
      void cartBtn.offsetWidth; // restart animation
      cartBtn.classList.add('is-bumped');

      btn.textContent = 'Added';
      btn.classList.add('is-added');
      setTimeout(() => { btn.textContent = label; btn.classList.remove('is-added'); }, 1400);

      showToast(`${btn.dataset.add} added to your cart`);
    });
  });

  cartBtn.addEventListener('click', () => {
    showToast(count ? `You have ${count} item${count === 1 ? '' : 's'} in your cart` : 'Your cart is empty. Time for coffee?');
  });

  /* ---------- Contact form: validation + thank-you state ---------- */
  const form = $('[data-contact-form]');
  const thanks = $('[data-thanks]');
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  const validators = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Please tell us your name.'),
    email: (v) => (emailOk(v.trim()) ? '' : 'Please enter a valid email address.'),
    message: (v) => (v.trim().length >= 10 ? '' : 'A few more words, please (10+ characters).'),
  };

  const checkField = (input) => {
    const rule = validators[input.name];
    if (!rule) return true;
    const msg = rule(input.value);
    const field = input.closest('.field');
    field.classList.toggle('has-error', !!msg);
    field.querySelector('.field__error').textContent = msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  };

  $$('input, textarea', form).forEach((input) => {
    input.addEventListener('blur', () => { if (input.value) checkField(input); });
    input.addEventListener('input', () => { if (input.closest('.field').classList.contains('has-error')) checkField(input); });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = $$('input, textarea', form);
    const results = fields.map(checkField);
    const firstBad = fields[results.indexOf(false)];
    if (firstBad) { firstBad.focus(); return; }

    const submit = $('button[type="submit"]', form);
    const name = form.elements.name.value.trim().split(/\s+/)[0];
    submit.disabled = true;
    submit.textContent = 'Sending…';

    // No backend yet: simulate a send. Swap this for a fetch() to your form endpoint.
    setTimeout(() => {
      $('[data-thanks-title]').textContent = `Thank you, ${name}!`;
      $('[data-thanks-msg]').textContent = "Hang tight! Your message is brewing and we'll reply within one working day.";
      thanks.classList.remove('is-success');
      void thanks.offsetWidth;
      thanks.classList.add('is-success');
      thanks.focus({ preventScroll: true });
      if (window.innerWidth < 1024) thanks.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });

      form.reset();
      submit.disabled = false;
      submit.textContent = 'Send message';
    }, 900);
  });

  /* ---------- Footer subscribe ---------- */
  const sub = $('[data-subscribe-form]');
  const subMsg = $('[data-subscribe-msg]');
  sub.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = sub.querySelector('input');
    if (!emailOk(input.value.trim())) {
      subMsg.textContent = 'Please enter a valid email.';
      input.focus();
      return;
    }
    subMsg.textContent = "You're on the list. Welcome to the farm!";
    input.value = '';
  });

  /* ---------- Scroll reveal ---------- */
  const revealables = $$('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealables.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-visible');
        el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
        obs.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealables.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
      io.observe(el);
    });
  }

  /* ---------- Footer year ---------- */
  $('[data-year]').textContent = new Date().getFullYear();
})();
