document.addEventListener('DOMContentLoaded', () => {
  // ==============================
  // 1. 無限ループ＆指なぞりスライドショー
  // ==============================
  const track = document.getElementById('sliderTrack');
  if (track && track.children.length > 0) {
    const originalSlides = Array.from(track.children);

    const fragmentBefore = document.createDocumentFragment();
    originalSlides.forEach(slide => fragmentBefore.appendChild(slide.cloneNode(true)));
    track.insertBefore(fragmentBefore, track.firstChild);

    for (let i = 0; i < 2; i++) {
      originalSlides.forEach(slide => track.appendChild(slide.cloneNode(true)));
    }

    let singleSetWidth = 0;
    let scrollPosition = 0;
    const speed = 0.8;
    let isDragging = false;
    let startX = 0;
    let startScrollPosition = 0;

    const calcWidth = () => { singleSetWidth = track.scrollWidth / 4; };
    const wrapPos = () => {
      if (singleSetWidth <= 0) return;
      while (scrollPosition >= singleSetWidth) scrollPosition -= singleSetWidth;
      while (scrollPosition < 0) scrollPosition += singleSetWidth;
    };
    const applyPos = () => {
      track.style.transform = `translateX(-${singleSetWidth + scrollPosition}px)`;
    };

    track.addEventListener('pointerdown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startScrollPosition = scrollPosition;
      track.classList.add('is-dragging');
      track.setPointerCapture(e.pointerId);
    });

    track.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      scrollPosition = startScrollPosition - (e.clientX - startX);
      wrapPos();
      applyPos();
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      track.classList.remove('is-dragging');
      if (e && track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
    };

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    const loopSlider = () => {
      if (!isDragging && singleSetWidth > 0) {
        scrollPosition += speed;
        wrapPos();
        applyPos();
      }
      requestAnimationFrame(loopSlider);
    };

    calcWidth();
    applyPos();
    window.addEventListener('load', () => { calcWidth(); applyPos(); });
    window.addEventListener('resize', () => { calcWidth(); wrapPos(); applyPos(); });
    requestAnimationFrame(loopSlider);
  }

  // ==============================
  // 2. スクロールでふわっと表示
  // ==============================
  const fadeElements = document.querySelectorAll('.fade-in');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('is-visible');
    });
  }, { threshold: 0.1 });
  fadeElements.forEach(el => observer.observe(el));

  // ==============================
  // 3. パスワード認証＆ページめくり演出（キャラカード＆個別項目両対応）
  // ==============================
  const modal = document.getElementById('passwordModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const form = document.getElementById('passwordForm');
  const input = document.getElementById('passwordInput');
  const errorMsg = document.getElementById('modalError');
  const secretCards = document.querySelectorAll('.secret-target');
  const inlineSecrets = document.querySelectorAll('.js-inline-secret');

  let activeCard = null;
  let activeInlineBtn = null;

  function openPasswordModal() {
    input.value = '';
    errorMsg.textContent = '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => input.focus(), 100);
  }

  // ★個別項目（好きな傾向など）の鍵ボタン処理
  inlineSecrets.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('is-revealed')) return;
      activeCard = null;
      activeInlineBtn = btn;
      openPasswordModal();
    });
  });

  // キャラカード全体の鍵処理
  function handleCardActivate(card) {
    if (card.dataset.isFlipping === 'true') return;
    if (card.dataset.unlocked === 'true') {
      flipCardToMode(card, !card.classList.contains('is-unlocked'));
      return;
    }
    activeInlineBtn = null;
    activeCard = card;
    openPasswordModal();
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

    let touchStartX = 0, touchStartY = 0, handledByTouch = false;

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
      if (handledByTouch) { handledByTouch = false; return; }
      const sel = window.getSelection();
      if (sel && sel.toString().length > 0) return;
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
        requestAnimationFrame(() => card.classList.remove('is-flipping-in-ready'));
      });
      setTimeout(() => { card.dataset.isFlipping = 'false'; }, 450);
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
    }
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    activeCard = null;
    activeInlineBtn = null;
  }

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = input.value.trim();

      // ★個別項目（好きな傾向）のパスワード判定
      if (activeInlineBtn) {
        if (entered === activeInlineBtn.dataset.password) {
          activeInlineBtn.textContent = activeInlineBtn.dataset.secretText;
          activeInlineBtn.classList.add('is-revealed');
          closeModal();
        } else {
          errorMsg.textContent = 'パスワードが違います。';
          input.value = '';
          input.focus();
        }
        return;
      }

      // キャラカードのパスワード判定
      if (activeCard) {
        if (entered === activeCard.dataset.password) {
          const target = activeCard;
          target.dataset.unlocked = 'true';
          closeModal();
          flipCardToMode(target, true);
        } else {
          errorMsg.textContent = 'パスワードが違います。';
          input.value = '';
          input.focus();
        }
      }
    });
  }


  // ==============================
  // 4. カーソル周辺がぐにゃっと波打つ弾性ドット背景（タルト配色）
  // ==============================
  const canvas = document.getElementById('bgGridCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = 0, height = 0, cols = 0, rows = 0, points = [];
    const spacing = 36;    // ドット同士の間隔（px）
    const radius = 190;    // カーソルの影響が届く範囲（px）
    const strength = 34;   // ぐにゃっと押し広げられる強さ
    const spring = 0.08;   // 元の位置に戻るバネの強さ
    const friction = 0.82; // プルプル揺れる余韻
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
          points.push({ baseX, baseY, x: baseX, y: baseY, vx: 0, vy: 0, wave: 0 });
        }
      }
    }

    window.addEventListener('mousemove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    window.addEventListener('mouseleave', () => { pointer.x = -9999; pointer.y = -9999; });
    window.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) { pointer.x = e.touches[0].clientX; pointer.y = e.touches[0].clientY; }
    }, { passive: true });
    window.addEventListener('touchend', () => { pointer.x = -9999; pointer.y = -9999; });

    function animateGrid() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const dx = p.baseX - pointer.x;
        const dy = p.baseY - pointer.y;
        const dist = Math.hypot(dx, dy);
        let targetX = p.baseX, targetY = p.baseY;
        let targetWave = 0;

        if (dist < radius && dist > 0) {
          targetWave = Math.sin((1 - dist / radius) * Math.PI);
          const angle = Math.atan2(dy, dx);
          targetX += Math.cos(angle) * targetWave * strength;
          targetY += Math.sin(angle) * targetWave * strength;
        }

        p.vx = (p.vx + (targetX - p.x) * spring) * friction;
        p.vy = (p.vy + (targetY - p.y) * spring) * friction;
        p.x += p.vx;
        p.y += p.vy;
        p.wave += (targetWave - p.wave) * 0.15;

        // ドットの大きさ（通常2.4px → カーソル付近で最大5.2pxにぷっくり拡大）
        const dotRadius = 2.4 + p.wave * 2.8;

        ctx.beginPath();
        ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2);
        // 通常時はキャメルベージュ、カーソル付近ではマルーン色（紅海老茶）に近づく
        if (p.wave > 0.05) {
          ctx.fillStyle = `rgba(129, 50, 47, ${0.28 + p.wave * 0.35})`;
        } else {
          ctx.fillStyle = 'rgba(186, 138, 102, 0.42)';
        }
        ctx.fill();
      }

      requestAnimationFrame(animateGrid);
    }

    initGrid();
    animateGrid();
    window.addEventListener('resize', initGrid);
  }

  // ==============================
  // 5. スクロール連動で白い帯が定期的に通過
  // ==============================
  window.addEventListener('scroll', () => {
    const moveY = (window.scrollY * 0.7) % 620;
    document.body.style.setProperty('--scroll-band-y', moveY + 'px');
  }, { passive: true });

  // ==============================
  // 6. ココフォリア部屋スクショの拡大表示（ライトボックス）
  // ==============================
  const lightbox = document.getElementById('roomLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
  const roomCards = document.querySelectorAll('.room-card');

  if (lightbox && roomCards.length > 0) {
    roomCards.forEach(card => {
      const thumbImg = card.querySelector('.room-thumb img');
      const titleEl = card.querySelector('.room-info h3');
      if (!thumbImg) return;

      thumbImg.addEventListener('click', () => {
        lightboxImg.src = thumbImg.src;
        lightboxImg.alt = thumbImg.alt;
        lightboxCaption.textContent = titleEl ? titleEl.textContent : '';
        lightbox.classList.add('is-open');
        lightbox.setAttribute('aria-hidden', 'false');
      });
    });

    const closeLightbox = () => {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
    };

    if (lightboxCloseBtn) lightboxCloseBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) closeLightbox();
    });
  }

});