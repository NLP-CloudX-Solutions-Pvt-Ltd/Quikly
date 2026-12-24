(function () {
  'use strict';

  /* ---------- Sticky Navbar & Mobile Menu ---------- */
  const navbar = document.getElementById('navbar');
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');

  function updateNavbarScroll() {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 10);
  }

  window.addEventListener('scroll', updateNavbarScroll, { passive: true });
  updateNavbarScroll();

  function setMobileMenu(open) {
    if (!hamburgerBtn || !mobileMenu) return;
    hamburgerBtn.setAttribute('aria-expanded', String(open));
    mobileMenu.hidden = !open;
  }

  if (hamburgerBtn && mobileMenu) {
    hamburgerBtn.addEventListener('click', function () {
      const isOpen = hamburgerBtn.getAttribute('aria-expanded') === 'true';
      setMobileMenu(!isOpen);
    });

    mobileMenu.querySelectorAll('a, button').forEach(function (el) {
      el.addEventListener('click', function () {
        setMobileMenu(false);
      });
    });
  }

  /* ---------- Interactive Financial Return Calculator ---------- */
  const initialInput = document.getElementById('initialInvestment');
  const monthlyInput = document.getElementById('monthlyContribution');
  const yearsInput = document.getElementById('timeHorizon');
  const returnInput = document.getElementById('annualReturn');

  const initialValOut = document.getElementById('initialInvestmentVal');
  const monthlyValOut = document.getElementById('monthlyContributionVal');
  const yearsValOut = document.getElementById('timeHorizonVal');
  const returnValOut = document.getElementById('annualReturnVal');

  const projectedTotalEl = document.getElementById('projectedTotal');
  const calcTimelineNoteEl = document.getElementById('calcTimelineNote');
  const totalInvestedEl = document.getElementById('totalInvested');
  const estimatedGainsEl = document.getElementById('estimatedGains');
  const investedPctLabel = document.getElementById('investedPctLabel');
  const gainsPctLabel = document.getElementById('gainsPctLabel');
  const progressPrincipal = document.getElementById('progressPrincipal');
  const progressGains = document.getElementById('progressGains');
  const canvas = document.getElementById('growthChart');

  const currencyFmt = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  });

  function updateSliderTrack(input) {
    const min = parseFloat(input.min);
    const max = parseFloat(input.max);
    const val = parseFloat(input.value);
    const pct = ((val - min) / (max - min)) * 100;
    input.style.setProperty('--progress', pct.toFixed(2) + '%');
  }

  function computeProjection(principal, monthly, years, annualPct) {
    const monthlyRate = annualPct / 100 / 12;
    const totalMonths = years * 12;
    const series = [{ year: 0, invested: principal, total: principal }];

    let balance = principal;
    let invested = principal;

    for (let month = 1; month <= totalMonths; month += 1) {
      balance = balance * (1 + monthlyRate) + monthly;
      invested += monthly;
      if (month % 12 === 0) {
        series.push({
          year: month / 12,
          invested: invested,
          total: balance
        });
      }
    }

    return {
      totalValue: balance,
      totalInvested: invested,
      estimatedGains: Math.max(0, balance - invested),
      series: series
    };
  }

  function drawChart(series) {
    if (!canvas || !canvas.parentElement) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(240, rect.width - 20);
    const height = Math.max(140, rect.height - 20);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);

    const padLeft = 10;
    const padRight = 10;
    const padTop = 14;
    const padBottom = 24;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxVal = Math.max(1, series[series.length - 1].total);
    const steps = series.length - 1;

    const getX = function (idx) {
      return padLeft + (steps === 0 ? plotW : (idx / steps) * plotW);
    };
    const getY = function (val) {
      return padTop + plotH - (val / maxVal) * plotH;
    };

    // Horizontal grid lines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 3; g += 1) {
      const y = padTop + (g / 3) * plotH;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
    }

    // Total Value area fill (Emerald)
    ctx.beginPath();
    ctx.moveTo(getX(0), padTop + plotH);
    series.forEach(function (pt, idx) {
      ctx.lineTo(getX(idx), getY(pt.total));
    });
    ctx.lineTo(getX(steps), padTop + plotH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
    grad.addColorStop(0, 'rgba(16, 185, 129, 0.35)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0.04)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Principal area fill (Navy)
    ctx.beginPath();
    ctx.moveTo(getX(0), padTop + plotH);
    series.forEach(function (pt, idx) {
      ctx.lineTo(getX(idx), getY(pt.invested));
    });
    ctx.lineTo(getX(steps), padTop + plotH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(10, 25, 47, 0.14)';
    ctx.fill();

    // Total Value line
    ctx.beginPath();
    series.forEach(function (pt, idx) {
      if (idx === 0) ctx.moveTo(getX(idx), getY(pt.total));
      else ctx.lineTo(getX(idx), getY(pt.total));
    });
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Principal line
    ctx.beginPath();
    series.forEach(function (pt, idx) {
      if (idx === 0) ctx.moveTo(getX(idx), getY(pt.invested));
      else ctx.lineTo(getX(idx), getY(pt.invested));
    });
    ctx.strokeStyle = '#0A192F';
    ctx.lineWidth = 2;
    ctx.stroke();

    // X-axis labels
    ctx.fillStyle = '#64748B';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Year 0', padLeft, height - 6);
    ctx.textAlign = 'right';
    ctx.fillText('Year ' + series[series.length - 1].year, padLeft + plotW, height - 6);
  }

  let latestSeries = [];

  function updateCalculator() {
    if (!initialInput || !monthlyInput || !yearsInput || !returnInput) return;

    const initial = parseFloat(initialInput.value);
    const monthly = parseFloat(monthlyInput.value);
    const years = parseInt(yearsInput.value, 10);
    const annualPct = parseFloat(returnInput.value);

    [initialInput, monthlyInput, yearsInput, returnInput].forEach(updateSliderTrack);

    initialValOut.textContent = currencyFmt.format(initial);
    monthlyValOut.textContent = currencyFmt.format(monthly);
    yearsValOut.textContent = years + (years === 1 ? ' Year' : ' Years');
    returnValOut.textContent = annualPct.toFixed(1) + '%';

    const result = computeProjection(initial, monthly, years, annualPct);
    latestSeries = result.series;

    projectedTotalEl.textContent = currencyFmt.format(result.totalValue);
    calcTimelineNoteEl.textContent =
      'Estimated portfolio value after ' + years + (years === 1 ? ' year' : ' years');
    totalInvestedEl.textContent = currencyFmt.format(result.totalInvested);
    estimatedGainsEl.textContent = currencyFmt.format(result.estimatedGains);

    const investedShare = Math.round((result.totalInvested / Math.max(1, result.totalValue)) * 100);
    const gainsShare = 100 - investedShare;

    investedPctLabel.textContent = 'Principal: ' + investedShare + '%';
    gainsPctLabel.textContent = 'Gains: ' + gainsShare + '%';
    progressPrincipal.style.width = investedShare + '%';
    progressGains.style.width = gainsShare + '%';

    drawChart(latestSeries);
  }

  [initialInput, monthlyInput, yearsInput, returnInput].forEach(function (input) {
    if (input) {
      input.addEventListener('input', updateCalculator);
    }
  });

  window.addEventListener('resize', function () {
    if (latestSeries.length > 0) {
      drawChart(latestSeries);
    }
  });

  updateCalculator();

  /* ---------- Interactive FAQ Accordion ---------- */
  const faqTriggers = document.querySelectorAll('.faq-trigger');

  faqTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      const item = trigger.closest('.faq-item');

      // Collapse other open items for clean scannability
      faqTriggers.forEach(function (other) {
        if (other !== trigger) {
          other.setAttribute('aria-expanded', 'false');
          const otherId = other.getAttribute('aria-controls');
          const otherPanel = otherId ? document.getElementById(otherId) : null;
          if (otherPanel) otherPanel.hidden = true;
          const otherItem = other.closest('.faq-item');
          if (otherItem) otherItem.classList.remove('open');
        }
      });

      trigger.setAttribute('aria-expanded', String(!isExpanded));
      if (panel) panel.hidden = isExpanded;
      if (item) item.classList.toggle('open', !isExpanded);
    });
  });

  /* ---------- CTA / Auth Modal ---------- */
  const authModal = document.getElementById('authModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalTabs = document.querySelectorAll('[data-modal-tab]');
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtext = document.getElementById('modalSubtext');
  const nameFieldGroup = document.getElementById('nameFieldGroup');
  const fullNameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('emailInput');
  const passwordInput = document.getElementById('passwordInput');
  const modalSubmitBtn = document.getElementById('modalSubmitBtn');
  const authForm = document.getElementById('authForm');
  const formError = document.getElementById('formError');
  const modalSuccess = document.getElementById('modalSuccess');
  const successHeading = document.getElementById('successHeading');
  const successText = document.getElementById('successText');
  const successDoneBtn = document.getElementById('successDoneBtn');

  let currentMode = 'signup';
  let lastFocusedTrigger = null;

  function setModalMode(mode) {
    currentMode = mode === 'login' ? 'login' : 'signup';

    modalTabs.forEach(function (tab) {
      const active = tab.getAttribute('data-modal-tab') === currentMode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    if (authForm) authForm.hidden = false;
    if (modalSuccess) modalSuccess.hidden = true;
    if (formError) {
      formError.hidden = true;
      formError.textContent = '';
    }

    if (currentMode === 'login') {
      modalTitle.textContent = 'Welcome Back';
      modalSubtext.textContent = 'Sign in to access your Quantify portfolio.';
      nameFieldGroup.hidden = true;
      modalSubmitBtn.textContent = 'Log In';
    } else {
      modalTitle.textContent = 'Create Your Quantify Account';
      modalSubtext.textContent = 'Start with a personalized portfolio preview in under 3 minutes.';
      nameFieldGroup.hidden = false;
      modalSubmitBtn.textContent = 'Open Free Account';
    }
  }

  function openModal(mode, triggerEl) {
    if (!authModal) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    setModalMode(mode);
    authModal.hidden = false;
    document.body.style.overflow = 'hidden';
    const focusTarget = currentMode === 'signup' ? fullNameInput : emailInput;
    if (focusTarget) focusTarget.focus();
  }

  function closeModal() {
    if (!authModal) return;
    authModal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  }

  document.querySelectorAll('[data-open-modal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(btn.getAttribute('data-open-modal'), btn);
    });
  });

  modalTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      setModalMode(tab.getAttribute('data-modal-tab'));
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }

  if (successDoneBtn) {
    successDoneBtn.addEventListener('click', closeModal);
  }

  if (authModal) {
    authModal.addEventListener('click', function (e) {
      if (e.target === authModal) closeModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && authModal && !authModal.hidden) {
      closeModal();
    }
  });

  if (authForm) {
    authForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = fullNameInput ? fullNameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const password = passwordInput ? passwordInput.value : '';

      if (currentMode === 'signup' && name.length < 2) {
        formError.textContent = 'Please enter your full name.';
        formError.hidden = false;
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        formError.textContent = 'Please enter a valid email address.';
        formError.hidden = false;
        return;
      }

      if (password.length < 8) {
        formError.textContent = 'Password must be at least 8 characters.';
        formError.hidden = false;
        return;
      }

      formError.hidden = true;
      authForm.hidden = true;
      modalSuccess.hidden = false;

      if (currentMode === 'login') {
        successHeading.textContent = 'Two-Factor Verification Sent';
        successText.textContent = 'A secure sign-in verification link has been sent to ' + email + '.';
      } else {
        successHeading.textContent = 'Welcome to Quantify';
        successText.textContent = 'Check ' + email + ' to verify your email and complete your portfolio setup.';
      }

      authForm.reset();
    });
  }
})();
