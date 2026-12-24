/* ==========================================================================
   itsliventsev · blog.js — раздел «its — медиа» (blog.html).
   - логотип: слово после «its» перебирается буквами
     (liventsev → новости → игры → кино → сериалы → аниме → медиа);
   - мобильное меню;
   - клик по рубрике в шапке показывает ленту;
   - форма «прислать своё» собирает письмо mailto из полей;
   - появление карточек при прокрутке (IntersectionObserver).
   Без JS страница целая: логотип показывает «liventsev», все карточки видны.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  if (!body || !body.classList.contains('med-page')) return;

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ── конфиг раздела: ключи localStorage в одном месте ── */
  var CONFIG = {
    robotsOkKey: 'itsliventsev-robots-ok'
  };

  /* тост-подтверждение действий: «Ссылка на раздел скопирована» и т.п. */
  var toastEl = null;
  var toastTimer = 0;
  var showToast = function (text) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'med-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  };

  /* ── логотип: перебор слов буквами ── */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-med-logo]'), function (logo) {
    var words = String(logo.getAttribute('data-med-words') || '').split('|').map(function (w) { return w.trim(); }).filter(Boolean);
    var tones = String(logo.getAttribute('data-med-tones') || '').split('|').map(function (t) { return t.trim(); });
    var slot = logo.querySelector('.med-logo-slot');
    if (words.length < 2 || !slot) return;

    slot.textContent = '';
    var nodes = words.map(function (word) {
      var el = doc.createElement('span');
      el.className = 'med-logo-word';
      for (var i = 0; i < word.length; i += 1) {
        var letter = doc.createElement('span');
        letter.className = 'med-letter';
        letter.textContent = word.charAt(i);
        el.appendChild(letter);
      }
      slot.appendChild(el);
      return el;
    });

    var index = 0;
    var busy = false;
    nodes[0].classList.add('is-active');
    if (tones[0]) logo.setAttribute('data-med-tone', tones[0]);
    if (reduceMotion) return;

    function step() {
      if (busy || doc.hidden) return;
      busy = true;
      var current = nodes[index];
      var nextIndex = (index + 1) % nodes.length;
      var upcoming = nodes[nextIndex];
      if (tones[nextIndex]) logo.setAttribute('data-med-tone', tones[nextIndex]);
      current.classList.add('is-leaving');
      window.setTimeout(function () {
        current.classList.remove('is-active', 'is-leaving');
        index = nextIndex;
        upcoming.classList.add('is-active', 'is-entering');
        window.setTimeout(function () {
          upcoming.classList.remove('is-entering');
          busy = false;
        }, 700);
      }, 380);
    }
    window.setInterval(step, 3100);
  });

  /* ── мобильное меню ── */
  var menuOpen = doc.querySelector('[data-med-menu-open]');
  var mobile = doc.querySelector('[data-med-mobile]');
  if (menuOpen && mobile) {
    var setMenu = function (open) {
      if (open) mobile.removeAttribute('hidden'); else mobile.setAttribute('hidden', '');
      menuOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuOpen.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      if (open) {
        var firstItem = mobile.querySelector('a, button');
        if (firstItem) firstItem.focus();
      }
    };
    menuOpen.addEventListener('click', function () { setMenu(mobile.hasAttribute('hidden')); });
    mobile.addEventListener('click', function (event) { if (event.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobile.hasAttribute('hidden')) { setMenu(false); menuOpen.focus(); }
    });
    doc.addEventListener('click', function (event) {
      if (mobile.hasAttribute('hidden')) return;
      if (menuOpen.contains(event.target) || mobile.contains(event.target)) return;
      setMenu(false);
    });
  }

  /* ── рубрика в шапке или в облаке тегов — прокрутка к ленте; фильтр применяет catalog.js ── */
  Array.prototype.forEach.call(doc.querySelectorAll('.med-nav [data-catalog-filter], .med-tagcloud [data-catalog-filter]'), function (button) {
    button.addEventListener('click', function () {
      var feed = doc.getElementById('feed');
      if (feed && feed.scrollIntoView) feed.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ── форма «прислать своё»: собирает письмо, ничего не отправляет само ── */
  var form = doc.querySelector('[data-med-submit]');
  var state = doc.querySelector('[data-med-submit-state]');
  if (form) {
    var linkField = form.elements['link'];
    if (linkField) {
      linkField.addEventListener('input', function () { linkField.removeAttribute('aria-invalid'); });
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var read = function (name) {
        var field = form.elements[name];
        return field && typeof field.value === 'string' ? field.value.trim() : '';
      };
      var kind = read('kind') || 'Материал';
      var topic = read('topic');
      var text = read('body');
      var author = read('name');
      var link = read('link');
      if (!topic && !text) {
        if (state) state.textContent = 'Заполните тему и пару слов по сути — иначе письмо получится пустым.';
        var topicField = form.elements['topic'];
        if (topicField && topicField.focus) topicField.focus();
        return;
      }
      if (link && !/^https?:\/\/\S+$/i.test(link)) {
        if (state) state.textContent = 'Ссылка должна начинаться с http:// или https:// — проверьте поле.';
        if (linkField) { linkField.setAttribute('aria-invalid', 'true'); linkField.focus(); }
        return;
      }
      var subject = 'Материал для its · ' + (topic || kind);
      var lines = ['Тип материала: ' + kind];
      if (topic) lines.push('Тема: ' + topic);
      if (text) lines.push('', text);
      lines.push('', 'Автор: ' + (author || 'не указан'));
      if (link) lines.push('Ссылка: ' + link);
      var mailto = 'mailto:livencev01@ya.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      if (state) state.textContent = 'Письмо собрано — открываем почтовый клиент. Если он не открылся, напишите на livencev01@ya.ru.';
      window.location.href = mailto;
    });
  }

  /* ── плашка «Тут используют роботов»: закрывается и запоминается в браузере ── */
  var robotsOk = doc.querySelector('[data-med-robots-ok]');
  function updateBannerOffset() {
    var banner = doc.querySelector('[data-med-robots]');
    var height = banner && !root.classList.contains('med-robots-dismissed') ? Math.round(banner.getBoundingClientRect().height) : 0;
    root.style.setProperty('--med-banner-h', height + 'px');
  }
  if (robotsOk) {
    robotsOk.addEventListener('click', function () {
      root.classList.add('med-robots-dismissed');
      try { window.localStorage.setItem(CONFIG.robotsOkKey, '1'); } catch (e) {}
      updateBannerOffset();
    });
  }
  updateBannerOffset();
  window.addEventListener('resize', updateBannerOffset);

  /* ── «Мне повезёт»: открывает случайный материал из текущей выборки ленты ── */
  var lucky = doc.querySelector('[data-med-lucky]');
  if (lucky) {
    lucky.addEventListener('click', function () {
      var pool = [];
      Array.prototype.forEach.call(doc.querySelectorAll('[data-catalog-tags]'), function (card) {
        if (card.hidden) return;
        var link = card.querySelector('a[href^="/media/"]');
        if (link) pool.push(link.getAttribute('href'));
      });
      if (!pool.length) return;
      window.location.href = pool[Math.floor(Math.random() * pool.length)];
    });
  }

  /* ── страница материала: рубрика-ссылка, содержание, прогресс чтения, «поделиться», похожие ── */
  var article = doc.querySelector('article.med-art');
  var prose = article ? article.querySelector('.med-prose') : null;

  /* бейдж рубрики в шапке статьи ведёт в ленту с включённым фильтром */
  if (article) {
    Array.prototype.forEach.call(article.querySelectorAll('.med-badges .med-badge--tone'), function (badge) {
      var tag = (badge.textContent || '').trim();
      if (!tag) return;
      var link = doc.createElement('a');
      link.className = badge.className;
      link.href = '/its.html?tag=' + encodeURIComponent(tag) + '#feed';
      link.textContent = tag;
      badge.parentNode.replaceChild(link, badge);
    });
  }

  /* содержание: по h2 статьи, если их хотя бы два */
  if (prose) {
    var heads = Array.prototype.slice.call(prose.querySelectorAll('h2'));
    if (heads.length >= 2) {
      var toc = doc.createElement('nav');
      toc.className = 'med-toc';
      toc.setAttribute('aria-label', 'Содержание');
      var tocTitle = doc.createElement('p');
      tocTitle.className = 'med-toc-title';
      tocTitle.textContent = 'Содержание';
      var tocList = doc.createElement('ol');
      heads.forEach(function (heading, index) {
        if (!heading.id) heading.id = 'section-' + (index + 1);
        var item = doc.createElement('li');
        var anchor = doc.createElement('a');
        anchor.href = '#' + heading.id;
        anchor.textContent = heading.textContent;
        item.appendChild(anchor);
        tocList.appendChild(item);
      });
      toc.appendChild(tocTitle);
      toc.appendChild(tocList);
      prose.parentNode.insertBefore(toc, prose);

      /* подсветка текущего раздела в содержании при прокрутке */
      var tocLinks = Array.prototype.slice.call(tocList.querySelectorAll('a'));
      var markToc = function (id) {
        tocLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + id;
          a.classList.toggle('is-current', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      };
      var tocTick = function () {
        var activeId = heads[0].id;
        heads.forEach(function (heading) {
          if (heading.getBoundingClientRect().top <= 140) activeId = heading.id;
        });
        markToc(activeId);
      };
      window.addEventListener('scroll', tocTick, { passive: true });
      tocTick();
    }

    /* якорные ссылки у заголовков: прямую ссылку на раздел можно скопировать */
    heads.forEach(function (heading, index) {
      if (!heading.id) heading.id = 'section-' + (index + 1);
      if (heading.querySelector('.med-anchor')) return;
      var headingAnchor = doc.createElement('a');
      headingAnchor.className = 'med-anchor';
      headingAnchor.href = '#' + heading.id;
      headingAnchor.setAttribute('aria-label', 'Ссылка на раздел «' + heading.textContent.trim() + '»');
      headingAnchor.textContent = '#';
      headingAnchor.addEventListener('click', function () {
        var sectionUrl = headingAnchor.href;
        var notify = function () { showToast('Ссылка на раздел скопирована'); };
        var skip = function () { showToast('Скопируйте ссылку из адресной строки'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(sectionUrl).then(notify, skip);
        } else { skip(); }
      });
      heading.appendChild(headingAnchor);
    });
  }

  /* прогресс чтения: тонкая полоса сверху, считается по высоте статьи */
  if (article) {
    var progress = doc.createElement('div');
    progress.className = 'med-progress';
    progress.setAttribute('aria-hidden', 'true');
    var progressBar = doc.createElement('i');
    progress.appendChild(progressBar);
    doc.body.appendChild(progress);
    var updateProgress = function () {
      var rect = article.getBoundingClientRect();
      var total = rect.height - window.innerHeight;
      var done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : (rect.top < 0 ? 1 : 0);
      progressBar.style.transform = 'scaleX(' + done.toFixed(3) + ')';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

  /* «поделиться»: скопировать ссылку и быстрые ссылки в Telegram и VK */
  if (article) {
    var foot = article.querySelector('.med-art-foot');
    if (foot) {
      var share = doc.createElement('div');
      share.className = 'med-share';
      var shareTitle = doc.createElement('span');
      shareTitle.className = 'med-share-title';
      shareTitle.textContent = 'Поделиться';
      share.appendChild(shareTitle);

      var shareUrl = location.href.split('#')[0];
      var copyBtn = doc.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'med-share-btn';
      copyBtn.textContent = 'Скопировать ссылку';
      var shareState = doc.createElement('span');
      shareState.className = 'med-share-state';
      shareState.setAttribute('role', 'status');
      shareState.setAttribute('aria-live', 'polite');
      copyBtn.addEventListener('click', function () {
        var done = function () {
          shareState.textContent = 'Ссылка скопирована';
          window.setTimeout(function () { shareState.textContent = ''; }, 2500);
        };
        var fail = function () { shareState.textContent = 'Не удалось скопировать — скопируйте из адресной строки'; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(done, fail);
        } else { fail(); }
      });
      share.appendChild(copyBtn);

      if (navigator.share) {
        var nativeShare = doc.createElement('button');
        nativeShare.type = 'button';
        nativeShare.className = 'med-share-btn';
        nativeShare.textContent = 'Поделиться…';
        nativeShare.addEventListener('click', function () {
          navigator.share({ title: doc.title, url: shareUrl }).catch(function () {});
        });
        share.appendChild(nativeShare);
      }

      [['Telegram', 'https://t.me/share/url?url=' + encodeURIComponent(shareUrl) + '&text=' + encodeURIComponent(doc.title)],
       ['VK', 'https://vk.com/share.php?url=' + encodeURIComponent(shareUrl)],
       ['OK', 'https://connect.ok.ru/offer?url=' + encodeURIComponent(shareUrl) + '&title=' + encodeURIComponent(doc.title)]].forEach(function (entry) {
        var link = doc.createElement('a');
        link.className = 'med-share-btn';
        link.href = entry[1];
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = entry[0];
        share.appendChild(link);
      });
      share.appendChild(shareState);
      foot.parentNode.insertBefore(share, foot);

      /* сообщить об ошибке или опечатке: письмо с темой и ссылкой на материал */
      var artHeading = article.querySelector('.med-art-title');
      var artTitle = artHeading ? artHeading.textContent.trim() : doc.title;
      var typo = doc.createElement('p');
      typo.className = 'med-typo';
      var typoText = doc.createElement('span');
      typoText.textContent = 'Заметили ошибку или опечатку? ';
      var typoLink = doc.createElement('a');
      typoLink.href = 'mailto:livencev01@ya.ru?subject=' + encodeURIComponent('Опечатка в материале «' + artTitle + '»') + '&body=' + encodeURIComponent('\n\nСсылка: ' + shareUrl);
      typoLink.textContent = 'Напишите нам';
      typo.appendChild(typoText);
      typo.appendChild(typoLink);
      foot.parentNode.insertBefore(typo, foot);
    }
  }

  /* похожие материалы: из media/posts.json по общей рубрике, затем самые свежие */
  if (article && typeof window.fetch === 'function') {
    var TONES = { 'кино': 'orange', 'сериалы': 'cyan', 'игры': 'violet', 'аниме': 'pink', 'технологии': 'blue', 'интернет': 'mint' };
    var here = decodeURIComponent(location.pathname).split('/').pop();
    window.fetch('/media/posts.json').then(function (response) { return response.ok ? response.json() : []; }).then(function (posts) {
      if (!Array.isArray(posts) || !posts.length) return;
      var current = null;
      posts.forEach(function (p) { if (p.file === here) current = p; });
      var tags = (current && current.tags) || [];
      if (!tags.length) {
        var toneNode = article.querySelector('.med-badges .med-badge--tone');
        if (toneNode) tags = [(toneNode.textContent || '').trim()];
      }
      var rest = posts.filter(function (p) { return p.file !== here && p.status !== 'draft'; });
      var same = rest.filter(function (p) {
        return (p.tags || []).some(function (t) { return tags.indexOf(t) !== -1; });
      });
      var others = rest.filter(function (p) { return same.indexOf(p) === -1; });
      var picks = same.concat(others).slice(0, 3);
      if (!picks.length) return;

      var section = doc.createElement('section');
      section.className = 'med-related';
      section.setAttribute('aria-labelledby', 'med-related-title');
      var title = doc.createElement('h2');
      title.className = 'med-related-title';
      title.id = 'med-related-title';
      title.textContent = 'Читайте также';
      var list = doc.createElement('div');
      list.className = 'med-related-list';
      picks.forEach(function (p) {
        var card = doc.createElement('a');
        var tag = (p.tags && p.tags[0]) || '';
        card.className = 'med-related-item' + (TONES[tag] ? ' med-tone--' + TONES[tag] : '');
        card.href = '/media/' + p.file;
        var kicker = doc.createElement('span');
        kicker.className = 'med-related-kicker';
        kicker.textContent = tag || 'медиа';
        var name = doc.createElement('span');
        name.className = 'med-related-name';
        name.textContent = p.title;
        var text = doc.createElement('span');
        text.className = 'med-related-text';
        text.textContent = p.excerpt || '';
        var meta = doc.createElement('span');
        meta.className = 'med-related-meta';
        meta.textContent = (p.date || '').split('-').reverse().join('.') + (p.readtime ? ' · ' + p.readtime : '');
        card.appendChild(kicker); card.appendChild(name); card.appendChild(text); card.appendChild(meta);
        list.appendChild(card);
      });
      section.appendChild(title);
      section.appendChild(list);
      article.parentNode.insertBefore(section, article.nextSibling);

      /* соседние материалы: предыдущий и следующий по порядку ленты */
      var currentIndex = posts.indexOf(current);
      if (currentIndex !== -1) {
        var prevPost = posts[currentIndex - 1] || null;
        var nextPost = posts[currentIndex + 1] || null;
        if (prevPost || nextPost) {
          var pager = doc.createElement('nav');
          pager.className = 'med-pager';
          pager.setAttribute('aria-label', 'Соседние материалы');
          if (prevPost) {
            var prevLink = doc.createElement('a');
            prevLink.className = 'med-pager-link';
            prevLink.href = '/media/' + prevPost.file;
            var prevCap = doc.createElement('span'); prevCap.className = 'med-pager-cap'; prevCap.textContent = '← Предыдущий';
            var prevName = doc.createElement('span'); prevName.className = 'med-pager-name'; prevName.textContent = prevPost.title;
            prevLink.appendChild(prevCap); prevLink.appendChild(prevName);
            pager.appendChild(prevLink);
          }
          if (nextPost) {
            var nextLink = doc.createElement('a');
            nextLink.className = 'med-pager-link med-pager-link--next';
            nextLink.href = '/media/' + nextPost.file;
            var nextCap = doc.createElement('span'); nextCap.className = 'med-pager-cap'; nextCap.textContent = 'Следующий →';
            var nextName = doc.createElement('span'); nextName.className = 'med-pager-name'; nextName.textContent = nextPost.title;
            nextLink.appendChild(nextCap); nextLink.appendChild(nextName);
            pager.appendChild(nextLink);
          }
          article.parentNode.insertBefore(pager, section);
        }
      }
    }).catch(function () {});
  }

  /* счётчики материалов в чипах рубрик: «Кино 2», «все 13» */
  if (!article) {
    var countCards = Array.prototype.slice.call(doc.querySelectorAll('[data-catalog-tags]'));
    Array.prototype.forEach.call(doc.querySelectorAll('.med-bar [data-catalog-filter]'), function (chip) {
      var chipTag = (chip.dataset.catalogFilter || 'all').trim().toLowerCase();
      if (chipTag === 'saved') return;
      var chipCount = chipTag === 'all'
        ? countCards.length
        : countCards.filter(function (card) {
          return (' ' + (card.dataset.catalogTags || '').toLowerCase() + ' ').indexOf(' ' + chipTag + ' ') !== -1;
        }).length;
      if (!chipCount) return;
      var countNode = doc.createElement('span');
      countNode.className = 'med-chip-n';
      countNode.setAttribute('aria-hidden', 'true');
      countNode.textContent = String(chipCount);
      chip.appendChild(countNode);
    });
  }

  /* «прочитано»: помечаем открытый материал и подсвечиваем его карточку в ленте */
  var READ_KEY = 'itsliventsev-read';
  function readStored() {
    try {
      var raw = window.localStorage.getItem(READ_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  var currentFile = decodeURIComponent(location.pathname).split('/').pop();
  if (article) {
    if (/\.html$/.test(currentFile)) {
      var seenFiles = readStored();
      if (seenFiles.indexOf(currentFile) === -1) {
        seenFiles.push(currentFile);
        try { window.localStorage.setItem(READ_KEY, JSON.stringify(seenFiles.slice(-60))); } catch (e) {}
      }
    }
  } else {
    var readFiles = readStored();
    if (readFiles.length) {
      Array.prototype.forEach.call(doc.querySelectorAll('a[href^="/media/"]'), function (link) {
        var file = link.getAttribute('href').split('/').pop();
        if (readFiles.indexOf(file) === -1) return;
        var card = link.closest ? link.closest('article') : null;
        if (!card || card.classList.contains('is-read')) return;
        card.classList.add('is-read');
        var meta = card.querySelector('.med-meta');
        if (meta && !meta.querySelector('.med-read-mark')) {
          var mark = doc.createElement('span');
          mark.className = 'med-read-mark';
          mark.textContent = 'прочитано';
          meta.appendChild(mark);
        }
      });
    }
  }

  /* «сохранено» (читать позже): кнопка в статье, метка и чип «Сохранённые» в ленте */
  var SAVED_KEY = 'itsliventsev-saved';
  function savedStored() {
    try {
      var raw = window.localStorage.getItem(SAVED_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveStored(list) {
    try { window.localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(-60))); } catch (e) {}
  }
  if (article) {
    if (/\.html$/.test(currentFile)) {
      var savedList = savedStored();
      var saveBtn = doc.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'med-btn med-btn--ghost med-btn--sm med-save-btn';
      var syncSave = function () {
        var on = savedList.indexOf(currentFile) !== -1;
        saveBtn.textContent = on ? '★ Сохранено' : '☆ Сохранить на потом';
        saveBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      };
      syncSave();
      saveBtn.addEventListener('click', function () {
        var idx = savedList.indexOf(currentFile);
        if (idx === -1) savedList.push(currentFile); else savedList.splice(idx, 1);
        saveStored(savedList);
        syncSave();
      });
      var artFoot = article.querySelector('.med-art-foot');
      if (artFoot) artFoot.appendChild(saveBtn);
    }
  } else {
    var savedFiles = savedStored();
    var savedChip = doc.querySelector('[data-catalog-filter="saved"]');
    if (savedChip) {
      savedChip.hidden = savedFiles.length === 0;
      if (savedFiles.length) {
        var savedCount = doc.createElement('span');
        savedCount.className = 'med-chip-n';
        savedCount.setAttribute('aria-hidden', 'true');
        savedCount.textContent = String(savedFiles.length);
        savedChip.appendChild(savedCount);
      }
    }
    if (savedFiles.length) {
      Array.prototype.forEach.call(doc.querySelectorAll('a[href^="/media/"]'), function (link) {
        var file = link.getAttribute('href').split('/').pop();
        if (savedFiles.indexOf(file) === -1) return;
        var card = link.closest ? link.closest('article') : null;
        if (!card || card.classList.contains('is-saved')) return;
        card.classList.add('is-saved');
        card.dataset.catalogTags = (card.dataset.catalogTags || '') + ' saved';
        var meta = card.querySelector('.med-meta');
        if (meta && !meta.querySelector('.med-save-mark')) {
          var saveMark = doc.createElement('span');
          saveMark.className = 'med-save-mark';
          saveMark.textContent = 'сохранено';
          meta.appendChild(saveMark);
        }
      });
    }
  }

  /* размер текста статьи: компактный / обычный / крупный */
  if (article && prose) {
    var SIZE_KEY = 'itsliventsev-textsize';
    var currentSize = 'md';
    try {
      var storedSize = window.localStorage.getItem(SIZE_KEY);
      if (storedSize === 'sm' || storedSize === 'md' || storedSize === 'lg') currentSize = storedSize;
    } catch (e) {}
    var sizeCtl = doc.createElement('span');
    sizeCtl.className = 'med-fontctl';
    sizeCtl.setAttribute('role', 'group');
    sizeCtl.setAttribute('aria-label', 'Размер текста');
    var sizeSmall = doc.createElement('button');
    sizeSmall.type = 'button';
    sizeSmall.className = 'med-fontctl-btn';
    sizeSmall.textContent = 'A−';
    sizeSmall.setAttribute('aria-label', 'Мельче');
    var sizeLarge = doc.createElement('button');
    sizeLarge.type = 'button';
    sizeLarge.className = 'med-fontctl-btn';
    sizeLarge.textContent = 'A+';
    sizeLarge.setAttribute('aria-label', 'Крупнее');
    var applySize = function (size) {
      currentSize = size;
      article.classList.remove('is-font-sm', 'is-font-lg');
      if (size === 'sm') article.classList.add('is-font-sm');
      if (size === 'lg') article.classList.add('is-font-lg');
      sizeSmall.setAttribute('aria-pressed', size === 'sm' ? 'true' : 'false');
      sizeLarge.setAttribute('aria-pressed', size === 'lg' ? 'true' : 'false');
      try { window.localStorage.setItem(SIZE_KEY, size); } catch (e) {}
    };
    sizeSmall.addEventListener('click', function () { applySize(currentSize === 'lg' ? 'md' : 'sm'); });
    sizeLarge.addEventListener('click', function () { applySize(currentSize === 'sm' ? 'md' : 'lg'); });
    sizeCtl.appendChild(sizeSmall);
    sizeCtl.appendChild(sizeLarge);
    var artMeta = article.querySelector('.med-art-meta');
    if (artMeta) artMeta.appendChild(sizeCtl);
    applySize(currentSize);
  }

  /* кнопка «наверх»: появляется после прокрутки */
  var topBtn = doc.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'med-top';
  topBtn.setAttribute('aria-label', 'Наверх');
  topBtn.textContent = '↑ Наверх';
  doc.body.appendChild(topBtn);
  topBtn.addEventListener('click', function () {
    if (window.scrollTo) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    else window.scrollTo(0, 0);
  });
  var toggleTop = function () {
    var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
    topBtn.classList.toggle('is-on', y > 600);
  };
  window.addEventListener('scroll', toggleTop, { passive: true });
  toggleTop();

  /* ── появление при прокрутке ── */
  var revealNodes = Array.prototype.slice.call(doc.querySelectorAll('.med-reveal'));
  if (revealNodes.length && !reduceMotion && 'IntersectionObserver' in window) {
    root.classList.add('med-js');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealNodes.forEach(function (node) { observer.observe(node); });
  }

  /* ── дата обновления в подвале ── */
  var updated = doc.querySelector('time[data-footer-updated]');
  var lastModified = new Date(doc.lastModified);
  if (updated && !isNaN(lastModified.getTime())) {
    var pad = function (value) { return String(value).padStart(2, '0'); };
    updated.dateTime = lastModified.getFullYear() + '-' + pad(lastModified.getMonth() + 1) + '-' + pad(lastModified.getDate());
    updated.textContent = 'Обновлено ' + lastModified.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
})();
