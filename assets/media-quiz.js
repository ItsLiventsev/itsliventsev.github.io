/* ==========================================================================
   itsliventsev · media-quiz.js — интерактивный квиз на странице материала.
   - клик по варианту фиксирует ответ: верный — зелёный, неверный — красный,
     сразу показывает правильный и короткую разборку;
   - показывается прогресс (счётчик вопросов и шкала);
   - в конце — итог с рейтингом и кнопкой «пройти заново»;
   - без JS контент доступен: страница несёт разборку в <noscript>,
     а кнопки не нажимаются молча (поведение вразметке скрыта).
   ========================================================================== */
(function () {
  'use strict';

  var root = document.querySelector('[data-med-quiz]');
  if (!root) return;

  var questions = Array.prototype.slice.call(root.querySelectorAll('.med-quiz-q[data-answer]'));
  if (!questions.length) return;

  var total = questions.length;
  var answered = 0;
  var correct = 0;
  var bar = root.querySelector('.med-quiz-bar i');
  var counter = root.querySelector('[data-quiz-counter]');
  var scoreCard = root.querySelector('.med-quiz-score');
  var scoreNum = root.querySelector('.med-quiz-score-num');
  var scoreTier = root.querySelector('.med-quiz-score-tier');
  var scoreNote = root.querySelector('.med-quiz-score-note');
  var bestEl = root.querySelector('[data-quiz-best]');
  var restart = root.querySelector('.med-quiz-restart');

  var tierFor = function (value) {
    var share = value / total;
    if (share === 1) return ['Безупречно', 'Ты знаешь медиа лучше редакции — давай всё заново, шутки в сторону.'];
    if (share >= 0.75) return ['Хорошо', 'Знаете тему. Остался последний рывок — повтори разбор и запиши его.'];
    if (share >= 0.5) return ['Неплохо', 'Есть база, но где-то не так помнились даты. Открой разбор после квоста — это лучшее решение.'];
    return ['Только начинаешь', 'Без обид: квизы — это точная карта незнаний. Перечитай разбор — он коротко объясняет и цифры, и даты.'];
  };

  var update = function () {
    if (bar) bar.style.width = ((answered / total) * 100).toFixed(1) + '%';
    if (counter) counter.textContent = 'Отвечено: ' + answered + ' из ' + total;
  };

  var renderScore = function () {
    var tier = tierFor(correct);
    if (scoreNum) scoreNum.textContent = correct + ' / ' + total;
    if (scoreTier) scoreTier.textContent = tier[0];
    if (scoreNote) scoreNote.textContent = tier[1];
    if (scoreCard) scoreCard.classList.add('is-shown');
    if (restart) restart.hidden = false;
    var best = 0;
    var hasBest = false;
    try {
      best = parseInt(window.localStorage.getItem('its-quiz-best') || '0', 10) || 0;
      hasBest = true;
      if (correct > best) {
        best = correct;
        window.localStorage.setItem('its-quiz-best', String(best));
      }
    } catch (error) { /* приватный режим — рекорд не нужен */ }
    if (bestEl && hasBest) {
      bestEl.textContent = 'Лучший результат: ' + best + ' / ' + total;
      bestEl.hidden = false;
    }
    if (scoreCard && !scoreCard.querySelector('.med-quiz-share')) {
      var shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'med-btn med-btn--ghost med-btn--sm med-quiz-share';
      var shareNote = document.createElement('span');
      shareNote.className = 'med-quiz-share-state';
      shareNote.setAttribute('role', 'status');
      shareNote.setAttribute('aria-live', 'polite');
      var canShare = typeof navigator.share === 'function';
      shareBtn.textContent = canShare ? 'Поделиться результатом' : 'Скопировать результат';
      shareBtn.addEventListener('click', function () {
        var text = 'Мой результат в квизе its — медиа: ' + correct + ' из ' + total + '. ' + location.href.split('#')[0];
        if (canShare) {
          navigator.share({ title: document.title, text: text }).catch(function () {});
          return;
        }
        var done = function () {
          shareNote.textContent = 'Результат скопирован';
          window.setTimeout(function () { shareNote.textContent = ''; }, 2500);
        };
        var fail = function () { shareNote.textContent = 'Не удалось скопировать — выделите текст вручную'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail);
        else fail();
      });
      scoreCard.appendChild(shareBtn);
      scoreCard.appendChild(shareNote);
    }
  };

  var answer = function (question, button, index) {
    if (question.classList.contains('is-answered')) return;
    question.classList.add('is-answered');
    var correctIndex = Number(question.getAttribute('data-answer'));
    var isRight = index === correctIndex;
    var buttons = question.querySelectorAll('.med-quiz-opt');
    Array.prototype.forEach.call(buttons, function (btn) { btn.disabled = true; });
    buttons[correctIndex].classList.add('med-quiz-opt--correct');
    if (!isRight) button.classList.add('med-quiz-opt--wrong');
    var why = question.querySelector('.med-quiz-why');
    if (why) why.classList.add('is-shown');
    answered += 1;
    if (isRight) correct += 1;
    update();
    if (answered === total) renderScore();
  };

  Array.prototype.forEach.call(questions, function (question) {
    var buttons = question.querySelectorAll('.med-quiz-opt');
    Array.prototype.forEach.call(buttons, function (button, index) {
      button.addEventListener('click', function () { answer(question, button, index); });
    });
  });

  var resetQuiz = function () {
    answered = 0;
    correct = 0;
    questions.forEach(function (question) {
      question.classList.remove('is-answered');
      Array.prototype.forEach.call(question.querySelectorAll('.med-quiz-opt'), function (btn) {
        btn.disabled = false;
        btn.classList.remove('med-quiz-opt--correct', 'med-quiz-opt--wrong');
      });
      var why = question.querySelector('.med-quiz-why');
      if (why) why.classList.remove('is-shown');
    });
    if (scoreCard) scoreCard.classList.remove('is-shown');
    if (bestEl) bestEl.hidden = true;
    if (restart) restart.hidden = true;
    update();
    if (root.scrollIntoView) root.scrollIntoView();
    var firstOpt = root.querySelector('.med-quiz-opt');
    if (firstOpt && firstOpt.focus) firstOpt.focus();
  };

  if (restart) {
    restart.addEventListener('click', resetQuiz);
  }

  update();
})();
