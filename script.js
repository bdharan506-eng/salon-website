'use strict';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('header');
function updateHeader() {
  header.classList.toggle('scrolled', scrollY > 24);
}
function syncScrollOffset() {
  const height = Math.ceil(header.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--scroll-offset', `${height + 16}px`);
  return height;
}

const spyIds = ['home', 'services', 'about', 'gallery', 'reviews', 'booking', 'contact'];
const spyTargets = document.getElementById('home')
  ? spyIds
      .map(id => {
        const el = document.getElementById(id);
        const links = id === 'services'
          ? [...document.querySelectorAll('.nav-dropdown-trigger, .mobile-dropdown-trigger')]
          : [...document.querySelectorAll(
              `.desktop-nav a[href="#${id}"], .mobile-menu nav a[href="#${id}"], .header-cta[href="#${id}"], .mobile-book a[href="#${id}"]`
            )];
        return el && links.length ? { id, el, links } : null;
      })
      .filter(Boolean)
  : [];

let currentActiveSpy = '';
let scrollSpyFrame = 0;

function applyScrollSpy(activeId) {
  if (activeId === currentActiveSpy) return;
  currentActiveSpy = activeId;
  for (const target of spyTargets) {
    const active = target.id === activeId;
    for (const link of target.links) {
      link.classList.toggle('is-active', active);
      if (link.tagName === 'A') {
        if (active) link.setAttribute('aria-current', 'location');
        else if (link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
      }
    }
  }
}

function updateScrollSpy() {
  scrollSpyFrame = 0;
  if (!spyTargets.length) return;
  const headerHeight = syncScrollOffset();
  const probeY = headerHeight + 24;
  const atBottom = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 4;
  const contactTarget = spyTargets.find(t => t.id === 'contact');

  if (atBottom && contactTarget) {
    applyScrollSpy('contact');
    return;
  }

  let activeId = spyTargets[0].id;
  for (const target of spyTargets) {
    if (target.el.getBoundingClientRect().top <= probeY) {
      activeId = target.id;
    }
  }
  applyScrollSpy(activeId);
}

function scheduleScrollSpy() {
  if (!scrollSpyFrame) scrollSpyFrame = requestAnimationFrame(updateScrollSpy);
}

addEventListener('scroll', () => {
  updateHeader();
  scheduleScrollSpy();
}, { passive: true });
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => {
    syncScrollOffset();
    scheduleScrollSpy();
  }).observe(header);
}
addEventListener('resize', () => {
  syncScrollOffset();
  scheduleScrollSpy();
}, { passive: true });
addEventListener('hashchange', scheduleScrollSpy);
addEventListener('load', updateScrollSpy);
updateHeader();
updateScrollSpy();

const menu = document.querySelector('.mobile-menu');
const story = document.querySelector('.story-modal');
const hamburgerBtn = document.querySelector('.hamburger');
const storyLink = document.querySelector('.story-link');
const storyAnchor = document.querySelector('a[href="#studio-story"]');
if (hamburgerBtn && menu) hamburgerBtn.addEventListener('click', () => menu.showModal());
if (storyLink && story) storyLink.addEventListener('click', () => story.showModal());
if (storyAnchor && story) {
  storyAnchor.addEventListener('click', event => {
    event.preventDefault();
    story.showModal();
  });
}
for (const dialog of [menu, story].filter(Boolean)) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}
const navDropdown = document.querySelector('.nav-dropdown');
const navDropdownTrigger = navDropdown?.querySelector('.nav-dropdown-trigger');
const navDropdownPanel = navDropdown?.querySelector('.nav-dropdown-panel');
let navDropdownCloseTimer = 0;

function setDesktopDropdown(open, returnFocus = false) {
  if (!navDropdownTrigger || !navDropdownPanel) return;
  clearTimeout(navDropdownCloseTimer);
  navDropdownPanel.hidden = !open;
  navDropdownTrigger.setAttribute('aria-expanded', String(open));
  if (!open && returnFocus) navDropdownTrigger.focus();
}

if (navDropdown && navDropdownTrigger && navDropdownPanel) {
  navDropdown.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') setDesktopDropdown(true);
  });
  navDropdown.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') {
      navDropdownCloseTimer = setTimeout(() => setDesktopDropdown(false), 110);
    }
  });
  navDropdownTrigger.addEventListener('click', () => {
    setDesktopDropdown(navDropdownPanel.hidden);
  });
  navDropdown.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !navDropdownPanel.hidden) {
      event.preventDefault();
      setDesktopDropdown(false, true);
    }
  });
  navDropdown.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!navDropdown.contains(document.activeElement)) setDesktopDropdown(false);
    }, 0);
  });
  document.addEventListener('click', event => {
    if (!navDropdownPanel.hidden && !navDropdown.contains(event.target)) {
      setDesktopDropdown(false);
    }
  });
}

const mobileDropdownTrigger = document.querySelector('.mobile-dropdown-trigger');
const mobileDropdownList = document.querySelector('.mobile-dropdown-list');
function setMobileDropdown(open) {
  if (!mobileDropdownTrigger || !mobileDropdownList) return;
  mobileDropdownList.hidden = !open;
  mobileDropdownTrigger.setAttribute('aria-expanded', String(open));
}
if (mobileDropdownTrigger && mobileDropdownList) {
  mobileDropdownTrigger.addEventListener('click', () => {
    setMobileDropdown(mobileDropdownList.hidden);
  });
}

if (menu) {
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => menu.close()));
  menu.addEventListener('close', () => setMobileDropdown(false));
  matchMedia('(min-width: 1024px)').addEventListener('change', event => {
    if (event.matches && menu.open) menu.close();
  });
}
if (story) story.addEventListener('close', () => story.querySelector('video').pause());

const count = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    count.unobserve(target);
    if (reducedMotion.matches) continue;
    const value = Number(target.dataset.count);
    const decimals = Number.isInteger(value) ? 0 : 1;
    const suffix = target.dataset.suffix || '';
    const formatter = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: decimals, maximumFractionDigits: decimals,
    });
    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / 1750, 1);
      const current = progress < 1 ? value * (1 - (1 - progress) ** 3) : value;
      target.textContent = formatter.format(current) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
});
document.querySelectorAll('[data-count]').forEach(stat => count.observe(stat));

const servicesSection = document.querySelector('.services');
if (servicesSection) {
const carouselWrap = servicesSection.querySelector('.carousel-wrap');
const carousel = carouselWrap.querySelector('.service-window');
const serviceSlides = [...carousel.querySelectorAll('.service-slide')];
const servicesPrevBtn = servicesSection.querySelector('[aria-label="Previous service"]');
const servicesNextBtn = servicesSection.querySelector('[aria-label="Next service"]');
const servicesPauseBtn = servicesSection.querySelector('.services-pause');
const desktopServices = matchMedia('(min-width: 1024px)');
const SERVICE_AUTOPLAY_MS = 2000;
let activeService = 0;
let servicesTimer = 0;
let servicesInView = false;
let servicesPaused = reducedMotion.matches;
let servicesHovering = false;
let servicesTouching = false;
let servicesKeyboardFocused = false;

function getCoverflowPos(index, active, total) {
  const offset = (index - active + total) % total;
  if (offset === 0) return 'active';
  if (offset === 1) return 'next';
  if (offset === total - 1) return 'prev';
  return 'hidden-right';
}

function renderCoverflow(direction = 0) {
  const total = serviceSlides.length;
  const nextPositions = serviceSlides.map((_, index) => getCoverflowPos(index, activeService, total));

  if (direction !== 0 && !reducedMotion.matches) {
    const enterSlot = direction > 0 ? 'next' : 'prev';
    const stageOff = direction > 0 ? 'hidden-right' : 'hidden-left';
    const enterIndex = nextPositions.indexOf(enterSlot);
    const enterSlide = serviceSlides[enterIndex];
    const currentPos = enterSlide.dataset.pos;
    if (currentPos !== 'prev' && currentPos !== 'active' && currentPos !== 'next') {
      enterSlide.style.transition = 'none';
      enterSlide.dataset.pos = stageOff;
      void enterSlide.offsetWidth;
      enterSlide.style.transition = '';
    }
  }

  serviceSlides.forEach((slide, index) => {
    const nextPos = nextPositions[index];
    if (direction !== 0 && nextPos === 'hidden-right') {
      const prevPos = slide.dataset.pos;
      if (prevPos === 'prev' || prevPos === 'hidden-left') {
        slide.dataset.pos = 'hidden-left';
      } else {
        slide.dataset.pos = 'hidden-right';
      }
    } else {
      slide.dataset.pos = nextPos;
    }
    const hidden = slide.dataset.pos !== 'prev' && slide.dataset.pos !== 'active' && slide.dataset.pos !== 'next';
    slide.setAttribute('aria-hidden', String(hidden));
  });
}

function nearestMobileSlideIndex() {
  let closest = 0;
  let minDiff = Infinity;
  const current = carousel.scrollLeft;
  serviceSlides.forEach((slide, index) => {
    const diff = Math.abs(slide.offsetLeft - current);
    if (diff < minDiff) {
      minDiff = diff;
      closest = index;
    }
  });
  return closest;
}

function updateServicesPauseButton() {
  servicesPauseBtn.textContent = servicesPaused ? 'Play' : 'Pause';
  servicesPauseBtn.setAttribute('aria-pressed', String(servicesPaused));
  servicesPauseBtn.setAttribute(
    'aria-label',
    servicesPaused ? 'Play services autoplay' : 'Pause services autoplay'
  );
}

function clearServicesTimer() {
  if (!servicesTimer) return;
  clearTimeout(servicesTimer);
  servicesTimer = 0;
}

function scheduleServicesAutoplay() {
  clearServicesTimer();
  if (
    servicesPaused ||
    !servicesInView ||
    document.hidden ||
    servicesHovering ||
    servicesTouching ||
    servicesKeyboardFocused ||
    drag
  ) {
    return;
  }
  servicesTimer = setTimeout(() => {
    servicesTimer = 0;
    moveCarousel(1);
    scheduleServicesAutoplay();
  }, SERVICE_AUTOPLAY_MS);
}

function syncServicesMode() {
  if (desktopServices.matches) {
    carouselWrap.classList.add('is-coverflow');
    carousel.scrollLeft = 0;
    renderCoverflow(0);
  } else {
    carouselWrap.classList.remove('is-coverflow');
    serviceSlides.forEach(slide => {
      slide.style.transition = '';
      slide.removeAttribute('data-pos');
      slide.removeAttribute('aria-hidden');
    });
    if (activeService > 0) {
      carousel.scrollTo({ left: serviceSlides[activeService].offsetLeft, behavior: 'instant' });
    }
  }
  scheduleServicesAutoplay();
}

function stepCoverflow(direction) {
  const total = serviceSlides.length;
  activeService = (activeService + direction + total) % total;
  renderCoverflow(direction);
}

function moveCarousel(direction) {
  if (desktopServices.matches) {
    stepCoverflow(direction);
    return;
  }
  const step = serviceSlides[1].offsetLeft - serviceSlides[0].offsetLeft;
  const end = carousel.scrollWidth - carousel.clientWidth;
  const current = carousel.scrollLeft;
  const atEdge = direction === 1 ? current >= end - 2 : current <= 2;
  const next = atEdge ? (direction === 1 ? 0 : end) : current + direction * step;
  activeService = atEdge ? (direction === 1 ? 0 : serviceSlides.length - 1) : Math.min(serviceSlides.length - 1, Math.max(0, nearestMobileSlideIndex() + direction));
  carousel.scrollTo({ left: next, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

servicesPrevBtn.addEventListener('click', () => {
  moveCarousel(-1);
  scheduleServicesAutoplay();
});
servicesNextBtn.addEventListener('click', () => {
  moveCarousel(1);
  scheduleServicesAutoplay();
});
servicesPauseBtn.addEventListener('click', () => {
  servicesPaused = !servicesPaused;
  updateServicesPauseButton();
  scheduleServicesAutoplay();
});

serviceSlides.forEach(slide => {
  slide.addEventListener('click', () => {
    if (!desktopServices.matches) return;
    if (slide.dataset.pos === 'prev') {
      stepCoverflow(-1);
      scheduleServicesAutoplay();
    } else if (slide.dataset.pos === 'next') {
      stepCoverflow(1);
      scheduleServicesAutoplay();
    }
  });
});

for (const el of [carouselWrap, servicesPrevBtn, servicesNextBtn]) {
  el.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    servicesHovering = true;
    scheduleServicesAutoplay();
  });
  el.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    servicesHovering = false;
    scheduleServicesAutoplay();
  });
}

for (const event of ['focusin', 'focusout']) {
  servicesSection.addEventListener(event, () => {
    setTimeout(() => {
      servicesKeyboardFocused = Boolean(servicesSection.querySelector(':focus-visible'));
      scheduleServicesAutoplay();
    }, 0);
  });
}

carousel.addEventListener('touchstart', () => {
  servicesTouching = true;
  scheduleServicesAutoplay();
}, { passive: true });
for (const event of ['touchend', 'touchcancel']) {
  carousel.addEventListener(event, () => {
    servicesTouching = false;
    activeService = nearestMobileSlideIndex();
    scheduleServicesAutoplay();
  }, { passive: true });
}

let scrollSettleTimer = 0;
carousel.addEventListener('scroll', () => {
  if (desktopServices.matches) return;
  clearTimeout(scrollSettleTimer);
  scrollSettleTimer = setTimeout(() => {
    activeService = nearestMobileSlideIndex();
  }, 150);
}, { passive: true });

document.addEventListener('visibilitychange', scheduleServicesAutoplay);
reducedMotion.addEventListener('change', () => {
  servicesPaused = reducedMotion.matches;
  updateServicesPauseButton();
  scheduleServicesAutoplay();
});

const servicesObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    servicesInView = entry.isIntersecting && entry.intersectionRatio >= 0.4;
    scheduleServicesAutoplay();
  }
}, { threshold: [0, 0.4] });
servicesObserver.observe(carouselWrap);

desktopServices.addEventListener('change', syncServicesMode);
updateServicesPauseButton();
syncServicesMode();

let drag;
carousel.addEventListener('pointerdown', event => {
  if (desktopServices.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
  drag = { x: event.clientX, left: carousel.scrollLeft };
  carousel.classList.add('is-dragging');
  carousel.setPointerCapture(event.pointerId);
  scheduleServicesAutoplay();
});
carousel.addEventListener('pointermove', event => {
  if (!drag) return;
  drag.target = drag.left + drag.x - event.clientX;
  if (drag.frame) return;
  drag.frame = requestAnimationFrame(() => {
    carousel.scrollLeft = drag.target;
    drag.frame = 0;
  });
});
carousel.addEventListener('lostpointercapture', () => {
  if (drag?.frame) {
    cancelAnimationFrame(drag.frame);
    carousel.scrollLeft = drag.target;
  }
  drag = undefined;
  carousel.classList.remove('is-dragging');
  activeService = nearestMobileSlideIndex();
  scheduleServicesAutoplay();
});
}

const form = document.querySelector('#booking form');
if (form) {
  const nameInput = form.elements.name;
  const placeSelect = form.elements.place;
  const serviceSelect = form.elements.service;
  const dateInput = form.elements.date;
  const dateBtn = document.querySelector('#booking-date-btn');
  const dateLabel = dateBtn.querySelector('.date-label');
  const calendar = document.querySelector('#booking-calendar');
  const calTitle = calendar.querySelector('.cal-title');
  const calGrid = calendar.querySelector('.cal-grid');
  const prevMonthBtn = calendar.querySelector('[data-cal="-1"]');
  const nextMonthBtn = calendar.querySelector('[data-cal="1"]');
  const timeSelect = form.elements.time;
  const phoneInput = form.elements.phone;
  const status = form.querySelector('.form-status');
  const timezone = 'Asia/Kolkata';

  const errorEls = {
    name: document.querySelector('#err-name'),
    place: document.querySelector('#err-place'),
    service: document.querySelector('#err-service'),
    date: document.querySelector('#err-date'),
    time: document.querySelector('#err-time'),
    phone: document.querySelector('#err-phone'),
  };
  const fieldControls = {
    name: nameInput,
    place: placeSelect,
    service: serviceSelect,
    date: dateBtn,
    time: timeSelect,
    phone: phoneInput,
  };

  function getIstNow() {
    const parts = new Intl.DateTimeFormat('en-IN', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const get = type => Number(parts.find(part => part.type === type).value);
    const year = get('year');
    const month = get('month');
    const day = get('day');
    const hour = get('hour') % 24;
    const minute = get('minute');
    return {
      year,
      month,
      day,
      iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      minutes: hour * 60 + minute,
    };
  }

  function toIso(year, month, day) {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function parseIso(iso) {
    const [year, month, day] = iso.split('-').map(Number);
    return { year, month, day };
  }

  function dayOfWeek(year, month, day) {
    return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  }

  function isValidSalonDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    const ist = getIstNow();
    if (iso < ist.iso) return false;
    const { year, month, day } = parseIso(iso);
    return dayOfWeek(year, month, day) !== 0;
  }

  function formatDisplayDate(iso) {
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: timezone,
    }).format(new Date(`${iso}T00:00:00+05:30`));
  }

  function formatWhatsappDate(iso) {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'long',
      timeZone: timezone,
    }).format(new Date(`${iso}T00:00:00+05:30`));
  }

  function setFieldError(key, message) {
    errorEls[key].textContent = message;
    if (message) fieldControls[key].setAttribute('aria-invalid', 'true');
    else fieldControls[key].removeAttribute('aria-invalid');
  }

  function clearAllErrors() {
    for (const key of Object.keys(errorEls)) setFieldError(key, '');
  }

  function updateTimeSlots() {
    const ist = getIstNow();
    const isToday = dateInput.value === ist.iso;
    let availableCount = 0;
    for (const option of timeSelect.options) {
      if (!option.value) continue;
      const mins = Number(option.dataset.minutes);
      const disabled = isToday && mins <= ist.minutes;
      option.disabled = disabled;
      if (!disabled) availableCount += 1;
    }
    const selectedOption = timeSelect.selectedOptions[0];
    if (selectedOption && selectedOption.disabled) {
      timeSelect.value = '';
    }
    if (isToday && availableCount === 0) {
      setFieldError('time', 'Today’s slots have ended. Please choose another date.');
    } else if (errorEls.time.textContent === 'Today’s slots have ended. Please choose another date.') {
      setFieldError('time', '');
    }
  }

  const initialIst = getIstNow();
  let viewYear = initialIst.year;
  let viewMonth = initialIst.month;
  let focusedIso = '';

  function renderCalendar(focusTargetIso = '') {
    const ist = getIstNow();
    const minMonthIndex = ist.year * 12 + (ist.month - 1);
    const viewMonthIndex = viewYear * 12 + (viewMonth - 1);
    if (viewMonthIndex < minMonthIndex) {
      viewYear = ist.year;
      viewMonth = ist.month;
    }
    prevMonthBtn.disabled = viewYear === ist.year && viewMonth === ist.month;

    calTitle.textContent = new Intl.DateTimeFormat('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: timezone,
    }).format(new Date(Date.UTC(viewYear, viewMonth - 1, 1)));

    const firstWeekday = dayOfWeek(viewYear, viewMonth, 1);
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    const cells = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      const spacer = document.createElement('span');
      spacer.setAttribute('aria-hidden', 'true');
      cells.push(spacer);
    }

    let firstEnabledIso = '';
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toIso(viewYear, viewMonth, day);
      const weekday = dayOfWeek(viewYear, viewMonth, day);
      const isPast = iso < ist.iso;
      const isSunday = weekday === 0;
      const disabled = isPast || isSunday;
      if (!disabled && !firstEnabledIso) firstEnabledIso = iso;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      btn.textContent = String(day);
      btn.dataset.iso = iso;
      btn.setAttribute('aria-label', formatDisplayDate(iso));
      if (iso === ist.iso) btn.classList.add('is-today');
      if (iso === dateInput.value) {
        btn.classList.add('is-selected');
        btn.setAttribute('aria-selected', 'true');
      } else {
        btn.setAttribute('aria-selected', 'false');
      }
      if (disabled) {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
      }
      cells.push(btn);
    }

    calGrid.replaceChildren(...cells);

    const activeTarget = focusTargetIso || (dateInput.value && dateInput.value.startsWith(`${viewYear}-${String(viewMonth).padStart(2, '0')}`) ? dateInput.value : firstEnabledIso);
    focusedIso = activeTarget || '';
    const dayButtons = [...calGrid.querySelectorAll('.cal-day:not(:disabled)')];
    dayButtons.forEach(btn => {
      btn.tabIndex = btn.dataset.iso === focusedIso ? 0 : -1;
    });
    if (focusTargetIso) {
      const targetBtn = calGrid.querySelector(`.cal-day[data-iso="${focusTargetIso}"]`);
      if (targetBtn && !targetBtn.disabled) targetBtn.focus();
    }
  }

  function openCalendar() {
    const ist = getIstNow();
    if (dateInput.value && isValidSalonDate(dateInput.value)) {
      const parsed = parseIso(dateInput.value);
      viewYear = parsed.year;
      viewMonth = parsed.month;
    } else {
      viewYear = ist.year;
      viewMonth = ist.month;
    }
    calendar.hidden = false;
    dateBtn.setAttribute('aria-expanded', 'true');
    renderCalendar();
    const target = calGrid.querySelector('.cal-day[tabindex="0"]');
    if (target) target.focus();
  }

  function closeCalendar(returnFocus = false) {
    if (calendar.hidden) return;
    calendar.hidden = true;
    dateBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) dateBtn.focus();
  }

  function selectDate(iso) {
    if (!isValidSalonDate(iso)) return;
    dateInput.value = iso;
    dateLabel.textContent = formatDisplayDate(iso);
    dateBtn.classList.remove('is-placeholder');
    setFieldError('date', '');
    status.textContent = '';
    updateTimeSlots();
    closeCalendar(true);
  }

  function shiftMonth(delta, focusAfter = false) {
    const ist = getIstNow();
    const nextDate = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    const nextYear = nextDate.getUTCFullYear();
    const nextMonth = nextDate.getUTCMonth() + 1;
    if (nextYear * 12 + (nextMonth - 1) < ist.year * 12 + (ist.month - 1)) return;
    viewYear = nextYear;
    viewMonth = nextMonth;
    renderCalendar();
    if (focusAfter) {
      const first = calGrid.querySelector('.cal-day[tabindex="0"]');
      if (first) first.focus();
    }
  }

  function moveDayFocus(iso, offsetDays) {
    const ist = getIstNow();
    const base = parseIso(iso);
    let cursor = new Date(Date.UTC(base.year, base.month - 1, base.day));
    const step = offsetDays > 0 ? 1 : -1;
    let remaining = Math.abs(offsetDays);
    while (remaining > 0) {
      cursor.setUTCDate(cursor.getUTCDate() + step);
      const nextIso = toIso(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, cursor.getUTCDate());
      if (nextIso < ist.iso) return;
      if (cursor.getUTCDay() !== 0) remaining -= 1;
    }
    const targetIso = toIso(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, cursor.getUTCDate());
    const target = parseIso(targetIso);
    viewYear = target.year;
    viewMonth = target.month;
    renderCalendar(targetIso);
  }

  dateBtn.addEventListener('click', () => {
    if (calendar.hidden) openCalendar();
    else closeCalendar();
  });

  prevMonthBtn.addEventListener('click', () => shiftMonth(-1));
  nextMonthBtn.addEventListener('click', () => shiftMonth(1));

  calGrid.addEventListener('click', event => {
    const btn = event.target.closest('.cal-day');
    if (!btn || btn.disabled) return;
    selectDate(btn.dataset.iso);
  });

  calendar.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCalendar(true);
      return;
    }
    if (event.key === 'PageUp') {
      event.preventDefault();
      shiftMonth(-1, true);
      return;
    }
    if (event.key === 'PageDown') {
      event.preventDefault();
      shiftMonth(1, true);
      return;
    }
    const dayBtn = event.target.closest('.cal-day');
    if (!dayBtn || dayBtn.disabled) return;
    const iso = dayBtn.dataset.iso;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveDayFocus(iso, 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveDayFocus(iso, -1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveDayFocus(iso, 7);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveDayFocus(iso, -7);
    }
  });

  document.addEventListener('click', event => {
    if (!calendar.hidden && !calendar.contains(event.target) && !dateBtn.contains(event.target)) {
      closeCalendar();
    }
  });

  function isValidIndianMobile(raw) {
    const cleaned = raw.trim().replace(/[\s()-]/g, '');
    return /^(?:\+?91|0)?[6-9]\d{9}$/.test(cleaned);
  }

  function validateField(key) {
    if (key === 'name') {
      const value = nameInput.value.trim();
      const ok = value.length >= 2 && /[a-zA-Z\u0B80-\u0BFF]/.test(value);
      setFieldError('name', ok ? '' : 'Please enter your full name.');
      return ok;
    }
    if (key === 'place') {
      const ok = Boolean(placeSelect.value);
      setFieldError('place', ok ? '' : 'Please select your district.');
      return ok;
    }
    if (key === 'service') {
      const ok = Boolean(serviceSelect.value);
      setFieldError('service', ok ? '' : 'Please select a service.');
      return ok;
    }
    if (key === 'date') {
      const ok = isValidSalonDate(dateInput.value);
      setFieldError('date', ok ? '' : 'Please select an available date (Mon–Sat).');
      return ok;
    }
    if (key === 'time') {
      updateTimeSlots();
      const selected = timeSelect.selectedOptions[0];
      const ist = getIstNow();
      const isToday = dateInput.value === ist.iso;
      const mins = selected ? Number(selected.dataset.minutes) : 0;
      const ok = Boolean(timeSelect.value) && selected && !selected.disabled && (!isToday || mins > ist.minutes);
      if (!ok && !errorEls.time.textContent) {
        setFieldError('time', 'Please choose an available time slot.');
      } else if (ok) {
        setFieldError('time', '');
      }
      return ok;
    }
    if (key === 'phone') {
      const ok = isValidIndianMobile(phoneInput.value);
      setFieldError('phone', ok ? '' : 'Please enter a valid 10-digit Indian mobile number (with or without +91).');
      return ok;
    }
    return true;
  }

  nameInput.addEventListener('input', () => {
    status.textContent = '';
    if (errorEls.name.textContent) validateField('name');
  });
  placeSelect.addEventListener('change', () => {
    status.textContent = '';
    validateField('place');
  });
  serviceSelect.addEventListener('change', () => {
    status.textContent = '';
    validateField('service');
  });
  timeSelect.addEventListener('change', () => {
    status.textContent = '';
    validateField('time');
  });
  phoneInput.addEventListener('input', () => {
    status.textContent = '';
    if (errorEls.phone.textContent) validateField('phone');
  });

  function resetBookingForm() {
    form.reset();
    dateInput.value = '';
    dateLabel.textContent = 'Select Date';
    dateBtn.classList.add('is-placeholder');
    closeCalendar();
    const ist = getIstNow();
    viewYear = ist.year;
    viewMonth = ist.month;
    updateTimeSlots();
    clearAllErrors();
  }

  updateTimeSlots();

  form.addEventListener('submit', event => {
    event.preventDefault();
    status.textContent = '';
    const order = ['name', 'place', 'service', 'date', 'time', 'phone'];
    let firstInvalid = null;
    for (const key of order) {
      const valid = validateField(key);
      if (!valid && !firstInvalid) firstInvalid = fieldControls[key];
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const customerName = nameInput.value.trim();
    const customerPlace = placeSelect.value;
    const customerService = serviceSelect.value;
    const customerDate = formatWhatsappDate(dateInput.value);
    const customerTime = timeSelect.value;
    const customerPhone = phoneInput.value.trim();

    const message = [
      'Hi Studio 3D, I’d like to request an appointment.',
      `Name: ${customerName}`,
      `Place: ${customerPlace}`,
      `Service: ${customerService}`,
      `Date: ${customerDate}`,
      `Time: ${customerTime} IST`,
      `Number: ${customerPhone}`,
      'Please confirm availability. Thank you!',
    ].join('\n');

    const url = `https://wa.me/916369169010?text=${encodeURIComponent(message)}`;
    const popup = window.open(url, '_blank');
    if (popup) popup.opener = null;

    if (popup && !popup.closed) {
      resetBookingForm();
      status.textContent = 'Tap Send in WhatsApp to request your appointment.';
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open WhatsApp';
      status.replaceChildren('Pop-up blocked. ', link, ' to tap Send in WhatsApp and request your appointment.');
    }
  });
}

const catalogueGrid = document.querySelector('#catalogue-grid');
if (catalogueGrid) {
  const searchInput = document.querySelector('#service-search');
  const catButtons = [...document.querySelectorAll('.cat-btn')];
  const catSelect = document.querySelector('#service-category-select');
  const cards = [...catalogueGrid.querySelectorAll('.catalogue-card')];
  const emptyState = document.querySelector('#catalogue-empty');
  const resetBtn = document.querySelector('#catalogue-reset');
  const countEl = document.querySelector('#catalogue-count');
  const validCategories = new Set(catButtons.map(btn => btn.dataset.category));

  const paramCat = new URLSearchParams(location.search).get('category') || 'all';
  let activeCategory = validCategories.has(paramCat) ? paramCat : 'all';

  function applyCatalogueFilters(updateUrl = false) {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    for (const btn of catButtons) {
      const active = btn.dataset.category === activeCategory;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    if (catSelect) catSelect.value = activeCategory;

    for (const card of cards) {
      const matchesCat = activeCategory === 'all' || card.dataset.category === activeCategory;
      const text = `${card.dataset.name || ''} ${card.textContent}`.toLowerCase();
      const matchesQuery = !query || text.includes(query);
      const show = matchesCat && matchesQuery;
      card.hidden = !show;
      if (show) visibleCount += 1;
    }

    emptyState.hidden = visibleCount > 0;
    if (countEl) {
      const activeLabel = catButtons.find(btn => btn.dataset.category === activeCategory)?.textContent || 'All Services';
      countEl.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'service' : 'services'} in ${activeLabel}`;
    }

    if (updateUrl) {
      const nextUrl = activeCategory === 'all' ? 'service.html' : `service.html?category=${encodeURIComponent(activeCategory)}`;
      history.replaceState(null, '', nextUrl);
    }
  }

  for (const btn of catButtons) {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category;
      applyCatalogueFilters(true);
    });
  }

  if (catSelect) {
    catSelect.addEventListener('change', () => {
      activeCategory = validCategories.has(catSelect.value) ? catSelect.value : 'all';
      applyCatalogueFilters(true);
    });
  }

  searchInput.addEventListener('input', () => applyCatalogueFilters(false));

  resetBtn.addEventListener('click', () => {
    activeCategory = 'all';
    searchInput.value = '';
    applyCatalogueFilters(true);
    searchInput.focus();
  });

  applyCatalogueFilters(false);
}
