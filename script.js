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
    const spacing = 46;    // ドットが大きくなった分、間隔を少し広げてバランス調整
    const radius = 210;    // カーソルの影響が届く範囲（px）
    const strength = 38;   // ぐにゃっと押し広げられる強さ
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

        // ドットの大きさ（通常5.5px → カーソル付近で最大10.5pxの大きめ水玉に拡大）
        const dotRadius = 5.5 + p.wave * 5.0;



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

  // ==============================
  // 8. ミニキャラをページ全体のいろんな場所にランダム配置
  // ==============================
  const miniCharas = document.querySelectorAll('.mini-chara');

  if (miniCharas.length > 0) {
    // まずすべてのミニキャラをカード枠内から出して、ページ全体（body）直下へ移動する
    miniCharas.forEach(mini => {
      document.body.appendChild(mini);
    });

    function scatterMiniCharas() {
      const pageWidth = document.documentElement.clientWidth;
      // ページ全体の高さ（ヘッダーやスライドショーより下〜フッターの手前まで）
      const docHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
      const minTop = 320; // ヘッダーやスライドショーと被らない開始位置
      const maxTop = Math.max(minTop + 200, docHeight - 220);

      // 配置済みの座標を記録して、ミニキャラ同士が重なりすぎないようにする
      const placedPositions = [];

      miniCharas.forEach((mini) => {
        const miniWidth = pageWidth <= 768 ? 95 : 150;
        let randomX = 0;
        let randomY = 0;
        let attempts = 0;

        // 他のミニキャラと近すぎない位置を最大15回まで探す
        do {
          // 縦位置：ページの上から下までの間でランダム
          randomY = minTop + Math.random() * (maxTop - minTop);

          if (pageWidth > 1060) {
            // PC（画面が広いとき）：中央のカード（幅960px）の「左側余白」か「右側余白」のどちらかにランダム配置
            const sideMargin = (pageWidth - 960) / 2;
            const isLeft = Math.random() < 0.5;
            if (isLeft) {
              randomX = Math.max(10, Math.random() * Math.max(10, sideMargin - miniWidth * 0.6));
            } else {
              const rightStart = pageWidth - sideMargin - miniWidth * 0.4;
              randomX = Math.min(pageWidth - miniWidth - 10, rightStart + Math.random() * Math.max(10, sideMargin - miniWidth * 0.6));
            }
          } else {
            // タブレット・スマホ（画面が狭いとき）：左端（0〜20px）か右端（画面幅 - ミニキャラ幅 - 20px）のどちらかにランダム配置
            const isLeft = Math.random() < 0.5;
            if (isLeft) {
              randomX = Math.random() * 15;
            } else {
              randomX = pageWidth - miniWidth - (Math.random() * 15);
            }
          }

          attempts++;
        } while (
          attempts < 15 &&
          placedPositions.some(pos => Math.hypot(pos.x - randomX, pos.y - randomY) < 160)
        );

        placedPositions.push({ x: randomX, y: randomY });

        // 計算した位置とランダムな跳ねタイミングを適用
        mini.style.left = `${Math.round(randomX)}px`;
        mini.style.top = `${Math.round(randomY)}px`;
        mini.style.right = 'auto';
        mini.style.bottom = 'auto';
        mini.style.margin = '0';
        mini.style.animationDelay = `${(Math.random() * 1.5).toFixed(2)}s`;
      });
    }

    // 画像がすべて読み込まれてページの高さが確定してから散りばめる
    window.addEventListener('load', scatterMiniCharas);
    // 画面サイズが変わったときも再配置
    window.addEventListener('resize', scatterMiniCharas);
  }
  // ==============================
  // 9. ミニキャラにカーソル合わせ・タップでセリフ吹き出し表示（なちょ強調対応）
  // ==============================
  const speechMinis = document.querySelectorAll('.mini-chara[data-speech]');

  if (speechMinis.length > 0) {
    const bubble = document.createElement('div');
    bubble.className = 'mini-speech-bubble';
    document.body.appendChild(bubble);

    let hideTimer = null;

    function showMiniSpeech(mini) {
      const rawText = mini.dataset.speech;
      if (!rawText) return;

      if (mini.dataset.shout === 'true') {
        bubble.classList.add('is-shout');
      } else {
        bubble.classList.remove('is-shout');
      }

      const lines = rawText.split('｜').map(s => s.trim()).filter(Boolean);
      const chosenLine = lines[Math.floor(Math.random() * lines.length)];
      bubble.textContent = chosenLine;

      const rect = mini.getBoundingClientRect();
      const centerX = rect.left + window.scrollX + rect.width / 2;
      const topY = rect.top + window.scrollY;
      const clampedX = Math.max(110, Math.min(document.documentElement.clientWidth - 110, centerX));

      bubble.style.left = clampedX + 'px';
      bubble.style.top = topY + 'px';
      bubble.classList.add('is-show');

      if (hideTimer) clearTimeout(hideTimer);
    }

    function hideMiniSpeech() {
      bubble.classList.remove('is-show');
    }

    speechMinis.forEach(mini => {
      mini.addEventListener('mouseenter', () => showMiniSpeech(mini));
      mini.addEventListener('mouseleave', hideMiniSpeech);

      mini.addEventListener('click', (e) => {
        e.stopPropagation();
        showMiniSpeech(mini);
        hideTimer = setTimeout(hideMiniSpeech, 2500);
      });
    });
  }
  // ==============================
  // 10. 画像の右クリック保存・ドラッグ保存をブロック
  // ==============================
  document.addEventListener('contextmenu', (e) => {
    if (e.target.tagName === 'IMG') {
      e.preventDefault();
    }
  });

  document.addEventListener('dragstart', (e) => {
    if (e.target.tagName === 'IMG') {
      e.preventDefault();
    }
  });

});