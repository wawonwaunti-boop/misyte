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
    if (document.body.classList.contains('is-admin-mode')) return;
    if (card.dataset.isFlipping === 'true') return;
    if (card.dataset.unlocked === 'true') {
      flipCardToMode(card, !card.classList.contains('is-unlocked'));
      return;
    }
    activeInlineBtn = null;
    activeCard = card;
    card.appendChild(modal); // ★押したキャラカードの中にPW画面を移動！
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

    const badgeBtn = card.querySelector('.secret-badge');
    if (badgeBtn) {
      badgeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleCardActivate(card);
      });
    }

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
  // 8. ミニキャラをページ全体のいろんな場所にランダム配置（スマホ完全対応）
  // ==============================
  const miniCharas = document.querySelectorAll('.mini-chara');

  if (miniCharas.length > 0) {
    miniCharas.forEach(mini => {
      document.body.appendChild(mini);
    });

    function scatterMiniCharas() {
      const pageWidth = document.documentElement.clientWidth;
      const isMobile = pageWidth <= 768;
      const docHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
      const minTop = isMobile ? 260 : 320;
      const maxTop = Math.max(minTop + 200, docHeight - 180);
      const placedPositions = [];

      // スマホでは画面が狭いので、キャラ同士の最小距離を少し縮めて散らばりやすくする
      const minDistance = isMobile ? 115 : 160;

      miniCharas.forEach((mini) => {
        const miniWidth = isMobile ? 90 : 150;
        let randomX = 0;
        let randomY = 0;
        let attempts = 0;

        do {
          // 縦位置：ページの上から下までの間で完全ランダム
          randomY = minTop + Math.random() * (maxTop - minTop);

          if (pageWidth > 1060) {
            // PC（画面が広いとき）：中央のカードの左右余白にランダム配置
            const sideMargin = (pageWidth - 960) / 2;
            const isLeft = Math.random() < 0.5;
            if (isLeft) {
              randomX = Math.max(10, Math.random() * Math.max(10, sideMargin - miniWidth * 0.6));
            } else {
              const rightStart = pageWidth - sideMargin - miniWidth * 0.4;
              randomX = Math.min(pageWidth - miniWidth - 10, rightStart + Math.random() * Math.max(10, sideMargin - miniWidth * 0.6));
            }
          } else if (isMobile) {
            // ★スマホ：左端・中央寄り・右端など、画面横幅のいろんな位置（5px 〜 画面幅 - ミニキャラ幅 - 5px）から完全ランダム！
            const maxRight = Math.max(10, pageWidth - miniWidth - 5);
            randomX = 5 + Math.random() * (maxRight - 5);
          } else {
            // タブレット幅：左右の端にランダム配置
            const isLeft = Math.random() < 0.5;
            randomX = isLeft ? Math.random() * 15 : pageWidth - miniWidth - (Math.random() * 15);
          }

          attempts++;
        } while (
          attempts < 20 &&
          placedPositions.some(pos => Math.hypot(pos.x - randomX, pos.y - randomY) < minDistance)
        );

        placedPositions.push({ x: randomX, y: randomY });

        mini.style.left = Math.round(randomX) + 'px';
        mini.style.top = Math.round(randomY) + 'px';
        mini.style.right = 'auto';
        mini.style.bottom = 'auto';
        mini.style.margin = '0';
        mini.style.animationDelay = (Math.random() * 1.5).toFixed(2) + 's';
      });
    }

    window.addEventListener('load', scatterMiniCharas);
    // スマホではスクロール時にアドレスバーが出入りして resize が勝手に発火することがあるため、横幅が変わったときだけ再配置する
    let lastWidth = document.documentElement.clientWidth;
    window.addEventListener('resize', () => {
      const currentWidth = document.documentElement.clientWidth;
      if (currentWidth !== lastWidth) {
        lastWidth = currentWidth;
        scatterMiniCharas();
      }
    });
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
  // 8.5 ミニキャラと親キャラカードの紐づけ記憶
  // ==============================
  document.querySelectorAll('.chara-card').forEach((card, idx) => {
    const uid = 'chara-uid-' + idx;
    card.dataset.charaUid = uid;
    const mini = card.querySelector('.mini-chara');
    if (mini) {
      mini.dataset.ownerUid = uid;
    }
  });

  // ==============================
  // 10.5 GitHub API 自動更新エンジン
  // ==============================
  const GH_OWNER = 'wawonwaunti-boop';
  const GH_REPO = 'misyte';
  const GH_BRANCH = 'main';

  function getGithubToken() {
    let token = localStorage.getItem('misyte_gh_token');
    if (!token) {
      token = prompt('初回設定：GitHubトークン（github_pat_...）を貼り付けてください。\n※お使いのブラウザだけに保存されます。');
      if (token && token.trim()) {
        localStorage.setItem('misyte_gh_token', token.trim());
        token = token.trim();
      }
    }
    return token;
  }

  async function pushSectionToGitHub(filePath, startMarker, endMarker, newInnerHtml, statusEl) {
    const token = getGithubToken();
    if (!token) {
      alert('トークンが未入力のため保存を中止しました。');
      return;
    }

    if (statusEl) statusEl.textContent = '⏳ GitHubに送信中...';

    const host = 'api.' + 'github.' + 'com';
    const baseUrl = 'https://' + host + '/repos/' + GH_OWNER + '/' + GH_REPO + '/contents/' + filePath;

    const headers = {
      'Authorization': 'Bearer ' + token,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };

    try {
      const getRes = await fetch(baseUrl + '?ref=' + GH_BRANCH, { headers, cache: 'no-store' });
      if (!getRes.ok) {
        if (getRes.status === 401 || getRes.status === 403) {
          localStorage.removeItem('misyte_gh_token');
          throw new Error('トークンが無効または期限切れです。もう一度押して入れ直してください。');
        }
        throw new Error('ファイル取得エラー (' + getRes.status + ')');
      }

      const fileData = await getRes.json();
      const binaryStr = atob(fileData.content.replace(/\n/g, ''));
      const bytes = Uint8Array.from(binaryStr, c => c.charCodeAt(0));
      const currentHtml = new TextDecoder().decode(bytes);

      const startIdx = currentHtml.indexOf(startMarker);
      const endIdx = currentHtml.indexOf(endMarker);
      if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
        throw new Error(filePath + ' に目印コメントが見つかりません。');
      }

      const updatedHtml =
        currentHtml.slice(0, startIdx + startMarker.length) +
        '\n' + newInnerHtml + '\n    ' +
        currentHtml.slice(endIdx);

      const encodedBytes = new TextEncoder().encode(updatedHtml);
      let updatedBinary = '';
      for (let i = 0; i < encodedBytes.length; i++) {
        updatedBinary += String.fromCharCode(encodedBytes[i]);
      }

      const putRes = await fetch(baseUrl, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Update ' + filePath + ' via site admin',
          content: btoa(updatedBinary),
          sha: fileData.sha,
          branch: GH_BRANCH
        })
      });

      if (!putRes.ok) throw new Error('保存エラー (' + putRes.status + ')');
      if (statusEl) statusEl.textContent = '✅ 保存完了！約30秒〜1分で公開サイトに反映されます！';
    } catch (err) {
      console.error(err);
      if (statusEl) statusEl.textContent = '❌ エラー：' + err.message;
      alert('保存に失敗しました：\n' + err.message);
    }
  }

  function injectDirectSaveButton(outputBoxEl, onSaveClick) {
    if (!outputBoxEl || outputBoxEl.querySelector('.gh-direct-save-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'gh-direct-save-wrap';
    wrap.style.cssText = 'margin-top: 12px; padding-top: 12px; border-top: 1px dashed #ba8a66;';
    wrap.innerHTML =
      '<button type="button" class="gh-save-btn" style="width:100%; padding:12px; font-weight:bold; font-size:1rem; border-radius:10px; border:none; background:#81322f; color:#fff; cursor:pointer;">🚀 この内容でサイトに直接反映（GitHubへ自動保存）</button>' +
      '<p class="gh-save-status" style="margin:8px 0 4px; font-size:0.85rem; font-weight:bold; color:#81322f;"></p>' +
      '<button type="button" class="gh-reset-token-btn" style="background:none; border:none; color:#7a6252; font-size:0.75rem; text-decoration:underline; cursor:pointer; padding:0;">🔑 GitHubトークンを再設定する</button>';
    const statusEl = wrap.querySelector('.gh-save-status');
    wrap.querySelector('.gh-save-btn').addEventListener('click', () => onSaveClick(statusEl));
    wrap.querySelector('.gh-reset-token-btn').addEventListener('click', () => {
      localStorage.removeItem('misyte_gh_token');
      getGithubToken();
    });
    outputBoxEl.appendChild(wrap);
  }
  // ==============================
  // 11. 通過シナリオ管理者パネル（前半：編集・削除・出力）
  // ==============================
  const openAdminBtn = document.getElementById('openAdminBtn');
  const closeAdminBtn = document.getElementById('closeAdminBtn');
  const adminPanel = document.getElementById('scenarioAdminPanel');
  const genForm = document.getElementById('scenarioGenForm');
  const outputBox = document.getElementById('adminOutputBox');
  const codeOutput = document.getElementById('generatedHtmlOutput');
  const copyCodeBtn = document.getElementById('copyScenarioCodeBtn');
  const scenarioListEl = document.getElementById('scenarioList');
  const genCategorySelect = document.getElementById('genCategory');
  const genTagInput = document.getElementById('genTag');

  let editingScenarioItem = null;

  function attachScenarioAdminControls(item) {
    if (item.querySelector('.admin-item-actions')) return;
    item.style.position = 'relative';

    const bar = document.createElement('div');
    bar.className = 'admin-item-actions';
    bar.innerHTML =
      '<button type="button" class="admin-mini-btn edit-btn">✏️ 編集</button>' +
      '<button type="button" class="admin-mini-btn del-btn">🗑️ 削除</button>';

    bar.querySelector('.del-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const title = item.querySelector('.scenario-title')?.textContent || 'このシナリオ';
      if (!confirm('「' + title + '」をリストから削除しますか？')) return;
      if (editingScenarioItem === item) resetScenarioForm();
      item.remove();
      exportAllScenariosHtml();
    });

    bar.querySelector('.edit-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      editingScenarioItem = item;
      document.getElementById('genCategory').value = item.dataset.category || 'coc6';
      document.getElementById('genTag').value = item.querySelector('.hub-tag')?.textContent || '';
      document.getElementById('genDate').value = item.querySelector('.scenario-date')?.textContent || '';
      const resEl = item.querySelector('.scenario-result');
      document.getElementById('genResult').value = resEl ? resEl.textContent : '';
      document.getElementById('genIsSurvive').value = (resEl && resEl.classList.contains('survive')) ? 'true' : 'false';
      document.getElementById('genTitle').value = item.querySelector('.scenario-title')?.textContent || '';

      const detailSpans = item.querySelectorAll('.scenario-details span');
      let pcVal = '', kpVal = '';
      detailSpans.forEach(sp => {
        const strong = sp.querySelector('strong')?.textContent || '';
        const text = sp.textContent.replace(strong, '').trim();
        if (strong.startsWith('PC') || strong.startsWith('PL')) pcVal = text;
        if (strong.startsWith('KP') || strong.startsWith('備考')) kpVal = text;
      });
      document.getElementById('genPc').value = pcVal;
      document.getElementById('genKp').value = kpVal;
      document.getElementById('genMemo').value = item.querySelector('.scenario-memo')?.textContent || '';

      const submitBtn = genForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.textContent = '💾 変更を上書きしてプレビュー反映';
      adminPanel.hidden = false;
      adminPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    item.appendChild(bar);
  }

  function resetScenarioForm() {
    editingScenarioItem = null;
    if (genForm) genForm.reset();
    const submitBtn = genForm?.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'コードを生成してプレビュー追加';
  }

  function exportAllScenariosHtml() {
    if (!scenarioListEl || !codeOutput || !outputBox) return;
    const items = Array.from(scenarioListEl.querySelectorAll('.scenario-item'));
    const htmlList = items.map(item => {
      const clone = item.cloneNode(true);
      clone.querySelector('.admin-item-actions')?.remove();
      clone.removeAttribute('style');
      clone.hidden = false;
      return clone.outerHTML;
    });
    codeOutput.value = htmlList.join('\n\n');
    outputBox.hidden = false;
    injectDirectSaveButton(outputBox, (statusEl) => {
      pushSectionToGitHub('scenarios.html', '<!-- SCENARIO_LIST_START -->', '<!-- SCENARIO_LIST_END -->', codeOutput.value, statusEl);
    });
  }
  // ==============================
  // 11. 通過シナリオ管理者パネル（後半：ログイン＆追加）
  // ==============================
  if (openAdminBtn && adminPanel) {
    openAdminBtn.addEventListener('click', () => {
      const pwModal = document.getElementById('passwordModal');
      const pwInput = document.getElementById('passwordInput');
      const pwError = document.getElementById('modalError');
      const pwForm = document.getElementById('passwordForm');

      if (!pwModal || !pwForm) return;
      pwInput.value = '';
      pwError.textContent = '';
      pwModal.classList.add('is-open');
      pwModal.setAttribute('aria-hidden', 'false');
      setTimeout(() => pwInput.focus(), 100);

      const adminSubmitHandler = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (pwInput.value.trim() === openAdminBtn.dataset.password) {
          pwModal.classList.remove('is-open');
          pwModal.setAttribute('aria-hidden', 'true');
          adminPanel.hidden = false;
          document.body.classList.add('is-admin-mode');
          document.querySelectorAll('.scenario-item').forEach(attachScenarioAdminControls);
          exportAllScenariosHtml();
          pwForm.removeEventListener('submit', adminSubmitHandler, true);
        } else {
          pwError.textContent = 'パスワードが違います。';
          pwInput.value = '';
          pwInput.focus();
        }
      };

      pwForm.addEventListener('submit', adminSubmitHandler, true);
    });

    if (closeAdminBtn) {
      closeAdminBtn.addEventListener('click', () => {
        adminPanel.hidden = true;
        document.body.classList.remove('is-admin-mode');
        resetScenarioForm();
      });
    }

    if (genCategorySelect && genTagInput) {
      genCategorySelect.addEventListener('change', () => {
        const map = { coc6: 'CoC 6版', coc7: 'CoC 7版', emoklore: 'エモクロア', kp: 'KP / CoC 6版' };
        genTagInput.value = map[genCategorySelect.value] || '';
      });
    }

    const esc = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    if (genForm) {
      genForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const cat = document.getElementById('genCategory').value;
        const tag = esc(document.getElementById('genTag').value.trim());
        const date = esc(document.getElementById('genDate').value.trim());
        const result = esc(document.getElementById('genResult').value.trim());
        const isSurvive = document.getElementById('genIsSurvive').value === 'true';
        const title = esc(document.getElementById('genTitle').value.trim());
        const pc = esc(document.getElementById('genPc').value.trim());
        const kp = esc(document.getElementById('genKp').value.trim());
        const memo = esc(document.getElementById('genMemo').value.trim());

        const isKp = cat === 'kp';
        const pcLabel = isKp ? 'PL：' : 'PC：';
        const kpLabel = isKp ? '備考：' : 'KP：';

        let html = `        <article class="scenario-item" data-category="${cat}">\n`;
        html += `          <div class="scenario-meta">\n`;
        if (tag) html += `            <span class="hub-tag">${tag}</span>\n`;
        if (date) html += `            <span class="scenario-date">${date}</span>\n`;
        if (result) html += `            <span class="scenario-result${isSurvive ? ' survive' : ''}">${result}</span>\n`;
        html += `          </div>\n`;
        html += `          <h3 class="scenario-title">${title}</h3>\n`;
        if (pc || kp) {
          html += `          <div class="scenario-details">\n`;
          if (pc) {
            const pcText = pc.includes('\n') ? `\n${pc}` : pc;
            html += `            <span><strong>${pcLabel}</strong>${pcText}</span>\n`;
          }
          if (kp) html += `            <span><strong>${kpLabel}</strong>${kp}</span>\n`;
          html += `          </div>\n`;
        }
        if (memo) {
          html += `          <p class="scenario-memo">${memo}</p>\n`;
        }
        html += `        </article>`;

        const temp = document.createElement('div');
        temp.innerHTML = html.trim();
        const newEl = temp.firstElementChild;
        attachScenarioAdminControls(newEl);

        if (editingScenarioItem) {
          editingScenarioItem.replaceWith(newEl);
          resetScenarioForm();
        } else if (scenarioListEl) {
          scenarioListEl.prepend(newEl);
          genForm.reset();
        }

        exportAllScenariosHtml();
      });
    }

    if (copyCodeBtn && codeOutput) {
      copyCodeBtn.addEventListener('click', () => {
        codeOutput.select();
        navigator.clipboard.writeText(codeOutput.value).then(() => {
          const originalText = copyCodeBtn.textContent;
          copyCodeBtn.textContent = '✅ コピーしました！';
          setTimeout(() => { copyCodeBtn.textContent = originalText; }, 2000);
        });
      });
    }
  }

  // ==============================
  // 7. 通過済みシナリオのカテゴリー絞り込み
  // ==============================
  const filterBtns = document.querySelectorAll('.filter-btn');

  if (filterBtns.length > 0) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.dataset.filter;
        const currentItems = document.querySelectorAll('.scenario-item');

        currentItems.forEach(item => {
          if (filter === 'all' || item.dataset.category === filter) {
            item.hidden = false;
          } else {
            item.hidden = true;
          }
        });
      });
    });
  }
  // ==============================
  // 12. 探索者管理者パネル（前半：編集・削除・出力）
  // ==============================
  const openCharaAdminBtn = document.getElementById('openCharaAdminBtn');
  const closeCharaAdminBtn = document.getElementById('closeCharaAdminBtn');
  const charaAdminPanel = document.getElementById('charaAdminPanel');
  const charaGenForm = document.getElementById('charaGenForm');
  const cGenHasSecret = document.getElementById('cGenHasSecret');
  const cGenSecretFields = document.getElementById('cGenSecretFields');
  const charaOutputBox = document.getElementById('charaOutputBox');
  const generatedCharaOutput = document.getElementById('generatedCharaOutput');
  const copyCharaCodeBtn = document.getElementById('copyCharaCodeBtn');

  let editingCharaCard = null;

  function attachCharaAdminControls(card) {
    if (card.querySelector('.admin-item-actions')) return;
    card.style.position = 'relative';

    const bar = document.createElement('div');
    bar.className = 'admin-item-actions';
    bar.innerHTML =
      '<button type="button" class="admin-mini-btn edit-btn">✏️ 編集</button>' +
      '<button type="button" class="admin-mini-btn del-btn">🗑️ 削除</button>';

    bar.querySelector('.del-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const name = card.dataset.normalName || card.querySelector('.js-chara-name')?.textContent || 'この探索者';
      if (!confirm('「' + name + '」を削除しますか？')) return;
      if (editingCharaCard === card) resetCharaForm();
      const uid = card.dataset.charaUid;
      if (uid) {
        document.querySelector('.mini-chara[data-owner-uid="' + uid + '"]')?.remove();
      }
      card.remove();
      exportAllCharasHtml();
    });

    bar.querySelector('.edit-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      editingCharaCard = card;

      if (card.classList.contains('is-unlocked') && typeof applyCardData === 'function') {
        applyCardData(card, false);
      }

      document.getElementById('cGenReverse').value = card.classList.contains('reverse') ? 'reverse' : 'normal';
      document.getElementById('cGenImg').value = card.querySelector('.js-chara-img')?.getAttribute('src') || '';

      const uid = card.dataset.charaUid;
      const miniEl = card.querySelector('.mini-chara') || (uid ? document.querySelector('.mini-chara[data-owner-uid="' + uid + '"]') : null);
      document.getElementById('cGenMini').value = miniEl ? (miniEl.getAttribute('src') || '') : '';
      document.getElementById('cGenSpeech').value = miniEl ? (miniEl.dataset.speech || '') : '';
      const shoutChk = document.getElementById('cGenIsShout');
      if (shoutChk) shoutChk.checked = miniEl ? (miniEl.dataset.shout === 'true') : false;

      document.getElementById('cGenName').value = card.querySelector('.js-chara-name')?.textContent.trim() || '';
      document.getElementById('cGenSubname').value = card.querySelector('.js-chara-subname')?.textContent.trim() || '';
      document.getElementById('cGenCatch').value = card.querySelector('.js-chara-catch')?.textContent.trim() || '';

      const normalDds = card.querySelectorAll('.js-normal-profile dd');
      document.getElementById('cGenAge').value = normalDds[0]?.textContent.trim() || '';
      document.getElementById('cGenHeight').value = normalDds[1]?.textContent.trim() || '';
      document.getElementById('cGenBirth').value = normalDds[2]?.textContent.trim() || '';
      document.getElementById('cGenLike').value = normalDds[3]?.textContent.trim() || '';

      const descPs = Array.from(card.querySelectorAll('.js-chara-desc p')).map(p => p.textContent.trim());
      document.getElementById('cGenDesc').value = descPs.join('\n');

      const hasSecret = card.classList.contains('secret-target');
      if (cGenHasSecret && cGenSecretFields) {
        cGenHasSecret.checked = hasSecret;
        cGenSecretFields.hidden = !hasSecret;
      }
      if (hasSecret) {
        document.getElementById('cGenPassword').value = card.dataset.password || '1234';
        document.getElementById('cGenTrueImg').value = card.dataset.trueImage || '';
        document.getElementById('cGenTrueMini').value = card.dataset.trueMini || '';
        document.getElementById('cGenTrueName').value = card.dataset.trueName || '';
        document.getElementById('cGenTrueSubname').value = card.dataset.trueSubname || '';
        document.getElementById('cGenTrueCatch').value = card.dataset.trueCatch || '';
        document.getElementById('cGenTrueDesc').value = card.dataset.trueDesc || '';

        const trueDts = card.querySelectorAll('.js-true-profile dt');
        const trueDds = card.querySelectorAll('.js-true-profile dd');
        document.getElementById('cGenTrueP1Label').value = trueDts[0]?.textContent.trim() || '正体';
        document.getElementById('cGenTrueP1Val').value = trueDds[0]?.textContent.trim() || '';
        document.getElementById('cGenTrueP2Label').value = trueDts[1]?.textContent.trim() || '能力';
        document.getElementById('cGenTrueP2Val').value = trueDds[1]?.textContent.trim() || '';
        document.getElementById('cGenTrueP3Label').value = trueDts[2]?.textContent.trim() || '所属';
        document.getElementById('cGenTrueP3Val').value = trueDds[2]?.textContent.trim() || '';
        document.getElementById('cGenTrueP4Label').value = trueDts[3]?.textContent.trim() || '備考';
        document.getElementById('cGenTrueP4Val').value = trueDds[3]?.textContent.trim() || '';
      }

      const submitBtn = charaGenForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.textContent = '💾 変更を上書きしてプレビュー反映';
      charaAdminPanel.hidden = false;
      charaAdminPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    card.appendChild(bar);
  }

  function resetCharaForm() {
    editingCharaCard = null;
    if (charaGenForm) charaGenForm.reset();
    if (cGenSecretFields) cGenSecretFields.hidden = true;
    const submitBtn = charaGenForm?.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = '探索者コードを生成する';
  }

  function exportAllCharasHtml() {
    if (!generatedCharaOutput || !charaOutputBox) return;
    const cards = Array.from(document.querySelectorAll('.chara-card'));
    const codeList = cards.map(card => {
      const clone = card.cloneNode(true);
      clone.querySelector('.admin-item-actions')?.remove();
      clone.classList.remove('is-visible', 'is-unlocked', 'is-flipping-out', 'is-flipping-in-ready');
      clone.removeAttribute('style');

      if (card.dataset.normalImage) {
        const img = clone.querySelector('.js-chara-img');
        if (img) img.setAttribute('src', card.dataset.normalImage);
      }
      if (card.dataset.normalCatch) {
        const cEl = clone.querySelector('.js-chara-catch');
        if (cEl) cEl.textContent = card.dataset.normalCatch;
      }
      if (card.dataset.normalName) {
        const nEl = clone.querySelector('.js-chara-name');
        if (nEl) nEl.textContent = card.dataset.normalName;
      }
      if (card.dataset.normalSubname) {
        const sEl = clone.querySelector('.js-chara-subname');
        if (sEl) sEl.textContent = card.dataset.normalSubname;
      }
      if (card.dataset.normalDesc) {
        const dEl = clone.querySelector('.js-chara-desc');
        if (dEl) dEl.innerHTML = card.dataset.normalDesc;
      }
      const nProf = clone.querySelector('.js-normal-profile');
      const tProf = clone.querySelector('.js-true-profile');
      if (nProf) nProf.hidden = false;
      if (tProf) tProf.hidden = true;

      delete clone.dataset.charaUid;
      delete clone.dataset.normalImage;
      delete clone.dataset.normalMini;
      delete clone.dataset.normalCatch;
      delete clone.dataset.normalName;
      delete clone.dataset.normalSubname;
      delete clone.dataset.normalDesc;
      delete clone.dataset.unlocked;
      delete clone.dataset.isFlipping;

      if (!clone.querySelector('.mini-chara') && card.dataset.charaUid) {
        const mini = document.querySelector('.mini-chara[data-owner-uid="' + card.dataset.charaUid + '"]');
        if (mini) {
          const miniClone = mini.cloneNode(true);
          miniClone.removeAttribute('style');
          delete miniClone.dataset.ownerUid;
          if (card.dataset.normalMini) miniClone.setAttribute('src', card.dataset.normalMini);
          clone.appendChild(document.createTextNode('\n      '));
          clone.appendChild(miniClone);
          clone.appendChild(document.createTextNode('\n    '));
        }
      }

      const name = clone.querySelector('.js-chara-name')?.textContent.trim() || '';
      return '    <!-- キャラクター：' + name + ' -->\n    ' + clone.outerHTML;
    });

    generatedCharaOutput.value = codeList.join('\n\n');
    charaOutputBox.hidden = false;
    injectDirectSaveButton(charaOutputBox, (statusEl) => {
      pushSectionToGitHub('characters.html', '<!-- CHARA_LIST_START -->', '<!-- CHARA_LIST_END -->', generatedCharaOutput.value, statusEl);
    });
  }

  // ==============================
  // 12. 探索者管理者パネル（後半：ログイン＆追加処理）
  // ==============================
  if (openCharaAdminBtn && charaAdminPanel) {
    openCharaAdminBtn.addEventListener('click', () => {
      const pwModal = document.getElementById('passwordModal');
      const pwInput = document.getElementById('passwordInput');
      const pwError = document.getElementById('modalError');
      const pwForm = document.getElementById('passwordForm');

      if (!pwModal || !pwForm) return;
      pwInput.value = '';
      pwError.textContent = '';
      pwModal.classList.add('is-open');
      pwModal.setAttribute('aria-hidden', 'false');
      setTimeout(() => pwInput.focus(), 100);

      const charaAdminSubmit = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (pwInput.value.trim() === openCharaAdminBtn.dataset.password) {
          pwModal.classList.remove('is-open');
          pwModal.setAttribute('aria-hidden', 'true');
          charaAdminPanel.hidden = false;
          document.body.classList.add('is-admin-mode');
          document.querySelectorAll('.chara-card').forEach(attachCharaAdminControls);
          exportAllCharasHtml();
          pwForm.removeEventListener('submit', charaAdminSubmit, true);
        } else {
          pwError.textContent = 'パスワードが違います。';
          pwInput.value = '';
          pwInput.focus();
        }
      };

      pwForm.addEventListener('submit', charaAdminSubmit, true);
    });

    if (closeCharaAdminBtn) {
      closeCharaAdminBtn.addEventListener('click', () => {
        charaAdminPanel.hidden = true;
        document.body.classList.remove('is-admin-mode');
        resetCharaForm();
      });
    }

    if (cGenHasSecret && cGenSecretFields) {
      cGenHasSecret.addEventListener('change', () => {
        cGenSecretFields.hidden = !cGenHasSecret.checked;
      });
    }

    const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    if (charaGenForm) {
      charaGenForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const revMode = document.getElementById('cGenReverse').value;
        const allCards = Array.from(document.querySelectorAll('.chara-card'));
        const targetIndex = editingCharaCard ? allCards.indexOf(editingCharaCard) : allCards.length;
        const isReverse = revMode === 'reverse' || (revMode === 'auto' && targetIndex % 2 === 1);

        const img = escAttr(document.getElementById('cGenImg').value.trim());
        const mini = escAttr(document.getElementById('cGenMini').value.trim());
        const speech = escAttr(document.getElementById('cGenSpeech').value.trim());
        const name = escText(document.getElementById('cGenName').value.trim());
        const subname = escText(document.getElementById('cGenSubname').value.trim());
        const catchCopy = escText(document.getElementById('cGenCatch').value.trim());
        const age = escText(document.getElementById('cGenAge').value.trim());
        const height = escText(document.getElementById('cGenHeight').value.trim());
        const birth = escText(document.getElementById('cGenBirth').value.trim());
        const like = escText(document.getElementById('cGenLike').value.trim());
        const rawDesc = document.getElementById('cGenDesc').value.trim();

        const descLines = rawDesc.split('\n').map(l => l.trim()).filter(Boolean);
        const descHtml = descLines.length > 0
          ? descLines.map(l => '          <p>' + escText(l) + '</p>').join('\n')
          : '          <p></p>';

        const hasSecret = cGenHasSecret && cGenHasSecret.checked;
        const classes = ['chara-card'];
        if (isReverse) classes.push('reverse');
        classes.push('fade-in', 'is-visible');
        if (hasSecret) classes.push('secret-target');

        let code = '';
        if (hasSecret) {
          const pw = escAttr(document.getElementById('cGenPassword').value.trim() || '1234');
          const tImg = escAttr(document.getElementById('cGenTrueImg').value.trim() || img);
          const tMini = escAttr(document.getElementById('cGenTrueMini').value.trim() || mini);
          const tCatch = escAttr(document.getElementById('cGenTrueCatch').value.trim());
          const tName = escAttr(document.getElementById('cGenTrueName').value.trim() || name);
          const tSub = escAttr(document.getElementById('cGenTrueSubname').value.trim() || subname);
          const tDesc = escAttr(document.getElementById('cGenTrueDesc').value.trim());

          code += '    <section class="' + classes.join(' ') + '"\n';
          code += '      data-password="' + pw + '"\n';
          code += '      data-true-image="' + tImg + '"\n';
          if (tMini) code += '      data-true-mini="' + tMini + '"\n';
          code += '      data-true-catch="' + tCatch + '"\n';
          code += '      data-true-name="' + tName + '"\n';
          code += '      data-true-subname="' + tSub + '"\n';
          code += '      data-true-desc="' + tDesc + '">\n\n';
          code += '      <span class="secret-badge">🔒 CLICK TO UNLOCK</span>\n\n';
        } else {
          code += '    <section class="' + classes.join(' ') + '">\n\n';
        }

        code += '      <div class="chara-image">\n';
        code += '        <img src="' + img + '" alt="' + name + 'の立ち絵" class="js-chara-img">\n';
        code += '      </div>\n';
        code += '      <div class="chara-info">\n';
        code += '        <span class="chara-catch js-chara-catch">' + catchCopy + '</span>\n';
        code += '        <h2 class="chara-name">\n';
        code += '          <span class="js-chara-name">' + name + '</span>\n';
        code += '          <small class="js-chara-subname">' + subname + '</small>\n';
        code += '        </h2>\n\n';
        code += '        <dl class="chara-profile js-normal-profile">\n';
        code += '          <dt>年齢</dt><dd>' + age + '</dd>\n';
        code += '          <dt>身長</dt><dd>' + height + '</dd>\n';
        code += '          <dt>誕生日</dt><dd>' + birth + '</dd>\n';
        code += '          <dt>好きなもの</dt><dd>' + like + '</dd>\n';
        code += '        </dl>\n\n';

        if (hasSecret) {
          const p1L = escText(document.getElementById('cGenTrueP1Label').value.trim() || '正体');
          const p1V = escText(document.getElementById('cGenTrueP1Val').value.trim());
          const p2L = escText(document.getElementById('cGenTrueP2Label').value.trim() || '能力');
          const p2V = escText(document.getElementById('cGenTrueP2Val').value.trim());
          const p3L = escText(document.getElementById('cGenTrueP3Label').value.trim() || '所属');
          const p3V = escText(document.getElementById('cGenTrueP3Val').value.trim());
          const p4L = escText(document.getElementById('cGenTrueP4Label').value.trim() || '備考');
          const p4V = escText(document.getElementById('cGenTrueP4Val').value.trim());

          code += '        <dl class="chara-profile true-profile js-true-profile" hidden>\n';
          code += '          <dt>' + p1L + '</dt><dd>' + p1V + '</dd>\n';
          code += '          <dt>' + p2L + '</dt><dd>' + p2V + '</dd>\n';
          code += '          <dt>' + p3L + '</dt><dd>' + p3V + '</dd>\n';
          code += '          <dt>' + p4L + '</dt><dd>' + p4V + '</dd>\n';
          code += '        </dl>\n\n';
        }

        code += '        <div class="chara-desc js-chara-desc">\n' + descHtml + '\n        </div>\n';
        code += '      </div>\n';

        if (mini) {
          const isShout = document.getElementById('cGenIsShout')?.checked;
          const shoutAttr = isShout ? '\n        data-shout="true"' : '';
          const speechAttr = speech ? '\n        data-speech="' + speech + '"' : '';
          code += '\n      <img src="' + mini + '" alt="' + name + 'のミニキャラ" class="mini-chara js-mini-img"' + shoutAttr + speechAttr + '>\n';
        }

        code += '    </section>';

        const temp = document.createElement('div');
        temp.innerHTML = code.trim();
        const newCard = temp.firstElementChild;
        const newUid = 'chara-uid-' + Date.now();
        newCard.dataset.charaUid = newUid;
        const newMini = newCard.querySelector('.mini-chara');
        if (newMini) newMini.dataset.ownerUid = newUid;
        attachCharaAdminControls(newCard);

        if (editingCharaCard) {
          const oldUid = editingCharaCard.dataset.charaUid;
          if (oldUid) {
            document.querySelector('.mini-chara[data-owner-uid="' + oldUid + '"]')?.remove();
          }
          editingCharaCard.replaceWith(newCard);
          resetCharaForm();
        } else {
          const lastCard = allCards[allCards.length - 1];
          if (lastCard) {
            lastCard.insertAdjacentElement('afterend', newCard);
          }
          resetCharaForm();
        }

        exportAllCharasHtml();
      });
    }

    if (copyCharaCodeBtn && generatedCharaOutput) {
      copyCharaCodeBtn.addEventListener('click', () => {
        generatedCharaOutput.select();
        navigator.clipboard.writeText(generatedCharaOutput.value).then(() => {
          const orig = copyCharaCodeBtn.textContent;
          copyCharaCodeBtn.textContent = '✅ コピーしました！';
          setTimeout(() => { copyCharaCodeBtn.textContent = orig; }, 2000);
        });
      });
    }
  }

  // ==============================
  // 13. 管理者ボタンの認証を確実にする上書き処理
  // ==============================
  ['openAdminBtn', 'openCharaAdminBtn'].forEach(btnId => {
    const oldBtn = document.getElementById(btnId);
    if (!oldBtn) return;

    // 古いイベントをリセットするためにボタンを複製して置き換え
    const newBtn = oldBtn.cloneNode(true);
    oldBtn.parentNode.replaceChild(newBtn, oldBtn);

    newBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const pw = prompt('管理者パスワードを入力してください：');
      if (pw === null) return;

      const correctPw = newBtn.dataset.password || '1234';
      if (pw.trim() !== correctPw) {
        alert('パスワードが違います。');
        return;
      }

      document.body.classList.add('is-admin-mode');

      if (btnId === 'openAdminBtn') {
        const panel = document.getElementById('scenarioAdminPanel');
        if (panel) panel.hidden = false;
        if (typeof attachScenarioAdminControls === 'function') {
          document.querySelectorAll('.scenario-item').forEach(attachScenarioAdminControls);
        }
        if (typeof exportAllScenariosHtml === 'function') {
          exportAllScenariosHtml();
        }
      } else {
        const panel = document.getElementById('charaAdminPanel');
        if (panel) panel.hidden = false;
        if (typeof attachCharaAdminControls === 'function') {
          document.querySelectorAll('.chara-card').forEach(attachCharaAdminControls);
        }
        if (typeof exportAllCharasHtml === 'function') {
          exportAllCharasHtml();
        }
      }
    });
  });
  // ==============================
  // 14. 探索者画像のGitHub直接アップロード機能（前半）
  // ==============================
  async function uploadImageToGitHub(file, statusEl, targetInput) {
    const token = typeof getGithubToken === 'function' ? getGithubToken() : localStorage.getItem('misyte_gh_token');
    if (!token) {
      alert('先にGitHubトークンを設定してください。');
      return;
    }

    const fileName = file.name;
    if (statusEl) statusEl.textContent = '⏳ 画像をアップロード中...';

    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = reader.result.toString();
          resolve(res.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const host = 'api.' + 'github.' + 'com';
      const apiUrl = 'https://' + host + '/repos/wawonwaunti-boop/misyte/contents/' + encodeURIComponent(fileName);

      const headers = {
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      };

      // 同名ファイルが既にある場合はshaを取得して上書き対応
      let sha = undefined;
      const checkRes = await fetch(apiUrl + '?ref=main', { headers, cache: 'no-store' });
      if (checkRes.ok) {
        const existing = await checkRes.json();
        sha = existing.sha;
      }

      const bodyObj = {
        message: 'Upload image ' + fileName + ' via site admin',
        content: base64Data,
        branch: 'main'
      };
      if (sha) bodyObj.sha = sha;

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj)
      });

      if (!putRes.ok) throw new Error('アップロード失敗 (' + putRes.status + ')');

      targetInput.value = fileName;
      if (statusEl) statusEl.textContent = '✅ アップロード完了！（' + fileName + '）';
    } catch (err) {
      console.error(err);
      if (statusEl) statusEl.textContent = '❌ 失敗：' + err.message;
      alert('画像アップロードに失敗しました：\n' + err.message);
    }
  }
  // ==============================
  // 14. 探索者画像のGitHub直接アップロード機能（後半：ボタン設置）
  // ==============================
  ['cGenImg', 'cGenMini', 'cGenTrueImg', 'cGenTrueMini'].forEach(inputId => {
    const targetInput = document.getElementById(inputId);
    if (!targetInput) return;

    const box = document.createElement('div');
    box.style.cssText = 'margin-top: 6px; display: flex; flex-direction: column; gap: 4px;';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.textContent = '📁 端末から画像を選んでアップロード';
    uploadBtn.style.cssText = 'padding: 6px 10px; font-size: 0.78rem; font-weight: bold; border-radius: 6px; border: 1.5px solid #81322F; background: #fffaf8; color: #81322F; cursor: pointer; align-self: flex-start;';

    const statusSpan = document.createElement('span');
    statusSpan.style.cssText = 'font-size: 0.75rem; font-weight: bold; color: #81322F;';

    uploadBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files[0]) {
        uploadImageToGitHub(fileInput.files[0], statusSpan, targetInput);
        fileInput.value = '';
      }
    });

    box.appendChild(fileInput);
    box.appendChild(uploadBtn);
    box.appendChild(statusSpan);
    targetInput.insertAdjacentElement('afterend', box);
  });


});
