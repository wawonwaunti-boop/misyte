document.addEventListener('DOMContentLoaded', () => {
  // ==============================
  // 1. 無限ループ＆指なぞりスクロール対応スライドショー
  // ==============================
  const track = document.getElementById('sliderTrack');
  const originalSlides = Array.from(track.children);

  const fragmentBefore = document.createDocumentFragment();
  originalSlides.forEach(slide => {
    fragmentBefore.appendChild(slide.cloneNode(true));
  });
  track.insertBefore(fragmentBefore, track.firstChild);

  for (let i = 0; i < 2; i++) {
    originalSlides.forEach(slide => {
      track.appendChild(slide.cloneNode(true));
    });
  }

  let singleSetWidth = 0;
  let scrollPosition = 0;
  const speed = 0.8;
  let isDragging = false;
  let startX = 0;
  let startScrollPosition = 0;

  function calcSingleSetWidth() {
    singleSetWidth = track.scrollWidth / 4;
  }

  function wrapPosition() {
    if (singleSetWidth <= 0) return;
    while (scrollPosition >= singleSetWidth) {
      scrollPosition -= singleSetWidth;
    }
    while (scrollPosition < 0) {
      scrollPosition += singleSetWidth;
    }
  }

  function applyTransform() {
    const visualOffset = singleSetWidth + scrollPosition;
    track.style.transform = `translateX(-${visualOffset}px)`;
  }

  track.addEventListener('pointerdown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startScrollPosition = scrollPosition;
    track.classList.add('is-dragging');
    track.setPointerCapture(e.pointerId);
  });

  track.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startX;
    scrollPosition = startScrollPosition - deltaX;
    wrapPosition();
    applyTransform();
  });

  function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    track.classList.remove('is-dragging');
    if (e && track.hasPointerCapture(e.pointerId)) {
      track.releasePointerCapture(e.pointerId);
    }
  }

  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  function loopSlider() {
    if (!isDragging && singleSetWidth > 0) {
      scrollPosition += speed;
      wrapPosition();
      applyTransform();
    }
    requestAnimationFrame(loopSlider);
  }

  window.addEventListener('load', () => {
    calcSingleSetWidth();
    applyTransform();
    requestAnimationFrame(loopSlider);
  });

  window.addEventListener('resize', () => {
    calcSingleSetWidth();
    wrapPosition();
    applyTransform();
  });

  // ==============================
  // 2. スクロールでふわっと表示する処理
  // ==============================
  const fadeElements = document.querySelectorAll('.fade-in');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  }, {
    threshold: 0.15
  });

  fadeElements.forEach(el => observer.observe(el));

  // ==============================
  // 3. パスワード認証＆ページめくり演出処理（スマホタップ完全対応）
  // ==============================
  const modal = document.getElementById('passwordModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const form = document.getElementById('passwordForm');
  const input = document.getElementById('passwordInput');
  const errorMsg = document.getElementById('modalError');
  const secretCards = document.querySelectorAll('.secret-target');

  let activeCard = null;

  function handleCardActivate(card) {
    if (card.dataset.isFlipping === 'true') return;

    if (card.dataset.unlocked === 'true') {
      const isCurrentlyTrue = card.classList.contains('is-unlocked');
      flipCardToMode(card, !isCurrentlyTrue);
      return;
    }

    activeCard = card;
    input.value = '';
    errorMsg.textContent = '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => input.focus(), 100);
  }

  secretCards.forEach(card => {
    const imgEl = card.querySelector('.js-chara-img');
    const miniEl = card.querySelector('.js-mini-img');
    const catchEl = card.querySelector('.js-chara-catch');
    const nameEl = card.querySelector('.js-chara-name');
    const subnameEl = card.querySelector('.js-chara-subname');
    const descEl = card.querySelector('.js-chara-desc');

    card.dataset.normalImage = imgEl ? imgEl.src : '';
    card.dataset.normalMini = miniEl ? miniEl.src : '';
    card.dataset.normalCatch = catchEl ? catchEl.textContent : '';
    card.dataset.normalName = nameEl ? nameEl.textContent : '';
    card.dataset.normalSubname = subnameEl ? subnameEl.textContent : '';
    card.dataset.normalDesc = descEl ? descEl.innerHTML : '';

    let touchStartX = 0;
    let touchStartY = 0;
    let handledByTouch = false;

    card.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    card.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1) {
        const dx = Math.abs(e.changedTouches[0].clientX - touchStartX);
        const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
        if (dx < 10 && dy < 10) {
          handledByTouch = true;
          handleCardActivate(card);
        }
      }
    });

    card.addEventListener('click', () => {
      if (handledByTouch) {
        handledByTouch = false;
        return;
      }
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;

      handleCardActivate(card);
    });
  });

  function flipCardToMode(card, showTrueForm) {
    if (card.dataset.isFlipping === 'true') return;
    card.dataset.isFlipping = 'true';

    card.classList.add('is-flipping-out');

    setTimeout(() => {
      applyCardData(card, showTrueForm);

      card.classList.remove('is-flipping-out');
      card.classList.add('is-flipping-in-ready');

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          card.classList.remove('is-flipping-in-ready');
        });
      });

      setTimeout(() => {
        card.dataset.isFlipping = 'false';
      }, 450);
    }, 350);
  }

  function applyCardData(card, showTrueForm) {
    const imgEl = card.querySelector('.js-chara-img');
    const miniEl = card.querySelector('.js-mini-img');
    const catchEl = card.querySelector('.js-chara-catch');
    const nameEl = card.querySelector('.js-chara-name');
    const subnameEl = card.querySelector('.js-chara-subname');
    const descEl = card.querySelector('.js-chara-desc');
    const normalProfile = card.querySelector('.js-normal-profile');
    const trueProfile = card.querySelector('.js-true-profile');
    const badge = card.querySelector('.secret-badge');

    if (showTrueForm) {
      card.classList.add('is-unlocked');
      if (imgEl && card.dataset.trueImage) imgEl.src = card.dataset.trueImage;
      if (miniEl && card.dataset.trueMini) miniEl.src = card.dataset.trueMini;
      if (catchEl && card.dataset.trueCatch) catchEl.textContent = card.dataset.trueCatch;
      if (nameEl && card.dataset.trueName) nameEl.textContent = card.dataset.trueName;
      if (subnameEl && card.dataset.trueSubname) subnameEl.textContent = card.dataset.trueSubname;
      if (descEl && card.dataset.trueDesc) descEl.textContent = card.dataset.trueDesc;
      if (normalProfile) normalProfile.hidden = true;
      if (trueProfile) trueProfile.hidden = false;
      if (badge) badge.textContent = '🔓 TRUE FORM（タップで戻す）';
    } else {
      card.classList.remove('is-unlocked');
      if (imgEl) imgEl.src = card.dataset.normalImage;
      if (miniEl) miniEl.src = card.dataset.normalMini;
      if (catchEl) catchEl.textContent = card.dataset.normalCatch;
      if (nameEl) nameEl.textContent = card.dataset.normalName;
      if (subnameEl) subnameEl.textContent = card.dataset.normalSubname;
      if (descEl) descEl.innerHTML = card.dataset.normalDesc;
      if (normalProfile) normalProfile.hidden = false;
      if (trueProfile) trueProfile.hidden = true;
      if (badge) badge.textContent = '🔓 UNLOCKED（タップで真の姿へ）';
    }
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    activeCard = null;
  }

  closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeCard) return;

    const entered = input.value.trim();
    const correctPassword = activeCard.dataset.password;
    const targetCard = activeCard;

    if (entered === correctPassword) {
      targetCard.dataset.unlocked = 'true';
      closeModal();
      flipCardToMode(targetCard, true);
    } else {
      errorMsg.textContent = 'パスワードが違います。';
      input.value = '';
      input.focus();
    }
  });

  // ==============================
  // 4. カーソル周辺がぐにゃっと歪む弾性グリッド背景
  // ==============================
  const canvas = document.getElementById('bgGridCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let points = [];

    const spacing = 42;
    const radius = 200;
    const strength = 38;
    const spring = 0.08;
    const friction = 0.82;

    const pointer = { x: -9999, y: -9999 };

    function initGrid() {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / spacing) + 4;
      rows = Math.ceil(height / spacing) + 4;
      points = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const baseX = (c - 1) * spacing;
          const baseY = (r - 1) * spacing;
          points.push({
            baseX,
            baseY,
            x: baseX,
            y: baseY,
            vx: 0,
            vy: 0
          });
        }
      }
    }
    window.addEventListener('mousemove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }, { passive: true });
    window.addEventListener('mouseleave', () => {
      pointer.x = -9999;
      pointer.y = -9999;
    });
    window.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        pointer.x = e.touches[0].clientX;
        pointer.y = e.touches[0].clientY;
      }
    }, { passive: true });
    window.addEventListener('touchend', () => {
      pointer.x = -9999;
      pointer.y = -9999;
    });
    function animateGrid() {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const dx = p.baseX - pointer.x;
        const dy = p.baseY - pointer.y;
        const dist = Math.hypot(dx, dy);
        let targetX = p.baseX;
        let targetY = p.baseY;
        if (dist < radius && dist > 0) {
          const wave = Math.sin((1 - dist / radius) * Math.PI);
          const angle = Math.atan2(dy, dx);
          targetX += Math.cos(angle) * wave * strength;
          targetY += Math.sin(angle) * wave * strength;
        }
        p.vx += (targetX - p.x) * spring;
        p.vy += (targetY - p.y) * spring;
        p.vx *= friction;
        p.vy *= friction;
        p.x += p.vx;
        p.y += p.vy;
      }
      // 変更前：ctx.strokeStyle = 'rgba(58, 123, 213, 0.16)';
      // 変更後（パステルラベンダーピンクのグリッド線）：
      ctx.strokeStyle = 'rgba(216, 167, 202, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const startIdx = r * cols;
        ctx.moveTo(points[startIdx].x, points[startIdx].y);
        for (let c = 1; c < cols - 1; c++) {
          const curr = points[startIdx + c];
          const next = points[startIdx + c + 1];
          const midX = (curr.x + next.x) / 2;
          const midY = (curr.y + next.y) / 2;
          ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
        }
      }
      for (let c = 0; c < cols; c++) {
        ctx.moveTo(points[c].x, points[c].y);
        for (let r = 1; r < rows - 1; r++) {
          const curr = points[r * cols + c];
          const next = points[(r + 1) * cols + c];
          const midX = (curr.x + next.x) / 2;
          const midY = (curr.y + next.y) / 2;
          ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
        }
      }
      ctx.stroke();
      requestAnimationFrame(animateGrid);
    }
    initGrid();
    animateGrid();
    window.addEventListener('resize', initGrid);
  }
});

