document.addEventListener('DOMContentLoaded', () => {
  // ==============================
  // 1. 無限ループ＆指なぞりスクロール対応スライドショー
  // ==============================
  const track = document.getElementById('sliderTrack');
  const originalSlides = Array.from(track.children);

  // 逆方向（左へ戻す）なぞりにも対応できるよう、前後（前1セット＋後ろ2セット＝計3セット）に複製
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
  const speed = 0.8; // 自動で流れる速さ
  let isDragging = false;
  let startX = 0;
  let startScrollPosition = 0;

  function calcSingleSetWidth() {
    // 複製を含めて全体が4セット分あるため4で割る
    singleSetWidth = track.scrollWidth / 4;
  }

  // scrollPosition を常に [0, singleSetWidth) の範囲にループ補正する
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
    // 先頭に1セット分複製を置いているので、基準位置を -singleSetWidth ずらす
    const visualOffset = singleSetWidth + scrollPosition;
    track.style.transform = `translateX(-${visualOffset}px)`;
  }

  // 指・マウスで押し始めたとき
  track.addEventListener('pointerdown', (e) => {
    isDragging = true;
    startX = e.clientX;
    startScrollPosition = scrollPosition;
    track.classList.add('is-dragging');
    track.setPointerCapture(e.pointerId);
  });

  // 指・マウスでなぞっているとき
  track.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startX;
    // 左になぞる（deltaXがマイナス）と先へ進む、右になぞる（プラス）と戻る
    scrollPosition = startScrollPosition - deltaX;
    wrapPosition();
    applyTransform();
  });

  // 指・マウスを離したとき（またはキャンセルされたとき）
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
});
