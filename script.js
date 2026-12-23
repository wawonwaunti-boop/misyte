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
  // 3. パスワード認証＆ページめくり演出処理
  // ==============================
  const modal = document.getElementById('passwordModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const form = document.getElementById('passwordForm');
  const input = document.getElementById('passwordInput');
  const errorMsg = document.getElementById('modalError');
  const secretCards = document.querySelectorAll('.secret-target');

  let activeCard = null;

  // 各カードの元のデータ（表の姿）を保存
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
    card.dataset.normalDesc = descEl ? descEl.textContent : '';

    // カードがクリックされたときの動作
    card.addEventListener('click', () => {
      if (window.getSelection().toString().length > 0) return;
      if (card.dataset.isFlipping === 'true') return; // めくり中は重複クリック防止

      // すでに解除済みのキャラなら、ページをめくって表と真を切り替える
      if (card.dataset.unlocked === 'true') {
        const isCurrentlyTrue = card.classList.contains('is-unlocked');
        flipCardToMode(card, !isCurrentlyTrue);
        return;
      }

      // 未解除ならパスワードモーダルを開く
      activeCard = card;
      input.value = '';
      errorMsg.textContent = '';
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      setTimeout(() => input.focus(), 50);
    });
  });

  // ★ページがめくられる演出付きで中身を切り替える関数
  function flipCardToMode(card, showTrueForm) {
    if (card.dataset.isFlipping === 'true') return;
    card.dataset.isFlipping = 'true';

    // 1. まず90度回転してページを閉じる（0.35秒）
    card.classList.add('is-flipping-out');

    setTimeout(() => {
      // 2. 真横（見えない瞬間）に中身を表⇔真へ書き換える
      applyCardData(card, showTrueForm);

      // 3. 反対側（-90度）へ瞬時にセットし、次のフレームで0度へ開く
      card.classList.remove('is-flipping-out');
      card.classList.add('is-flipping-in-ready');

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          card.classList.remove('is-flipping-in-ready');
        });
      });

      // アニメーション完了後にロック解除
      setTimeout(() => {
        card.dataset.isFlipping = 'false';
      }, 450);
    }, 350);
  }

  // カード内の画像とテキストを実際に書き換える処理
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
      if (badge) badge.textContent = '🔓 TRUE FORM（クリックで戻す）';
    } else {
      card.classList.remove('is-unlocked');
      if (imgEl) imgEl.src = card.dataset.normalImage;
      if (miniEl) miniEl.src = card.dataset.normalMini;
      if (catchEl) catchEl.textContent = card.dataset.normalCatch;
      if (nameEl) nameEl.textContent = card.dataset.normalName;
      if (subnameEl) subnameEl.textContent = card.dataset.normalSubname;
      if (descEl) descEl.textContent = card.dataset.normalDesc;
      if (normalProfile) normalProfile.hidden = false;
      if (trueProfile) trueProfile.hidden = true;
      if (badge) badge.textContent = '🔓 UNLOCKED（クリックで真の姿へ）';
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

  // 送信（パスワード判定）
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeCard) return;

    const entered = input.value.trim();
    const correctPassword = activeCard.dataset.password;
    const targetCard = activeCard;

    if (entered === correctPassword) {
      targetCard.dataset.unlocked = 'true';
      closeModal();
      // モーダルが閉じるのと同時にページをめくって真の姿を開示する
      flipCardToMode(targetCard, true);
    } else {
      errorMsg.textContent = 'パスワードが違います。';
      input.value = '';
      input.focus();
    }
  });
});
