/**
 * CS 自学指南 · 互动课通用脚本
 */
(function () {
  const STORAGE_KEY = 'csdiy-lessons-progress';

  function getProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveProgress(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function markLessonComplete(lessonId) {
    const p = getProgress();
    p[lessonId] = { completed: true, at: Date.now() };
    saveProgress(p);
    updateRoadmapOnPage();
  }

  function isLessonComplete(lessonId) {
    return !!getProgress()[lessonId]?.completed;
  }

  function updateRoadmapOnPage() {
    document.querySelectorAll('[data-lesson-id]').forEach((el) => {
      const id = el.dataset.lessonId;
      if (isLessonComplete(id)) {
        el.classList.add('done');
        el.classList.remove('current');
      }
    });
  }

  // Reveal toggles
  document.querySelectorAll('[data-reveal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.reveal);
      if (!target) return;
      const show = !target.classList.contains('show');
      target.classList.toggle('show', show);
      btn.textContent = show ? btn.dataset.hideText || '收起' : btn.dataset.showText || '展开';
    });
  });

  // Single-choice quiz
  document.querySelectorAll('.quiz').forEach((quiz) => {
    const options = quiz.querySelectorAll('.quiz-option');
    const feedback = quiz.querySelector('.quiz-feedback');
    const answer = parseInt(quiz.dataset.answer, 10);
    let answered = false;

    options.forEach((opt, idx) => {
      opt.addEventListener('click', () => {
        if (answered) return;
        options.forEach((o) => o.classList.remove('selected'));
        opt.classList.add('selected');

        const submit = quiz.querySelector('.quiz-submit');
        if (submit) submit.disabled = false;
        quiz.dataset.selected = String(idx);
      });
    });

    const submitBtn = quiz.querySelector('.quiz-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        if (answered) return;
        const selected = parseInt(quiz.dataset.selected, 10);
        if (Number.isNaN(selected)) return;
        answered = true;

        options.forEach((opt, idx) => {
          if (idx === answer) opt.classList.add('correct');
          else if (idx === selected) opt.classList.add('wrong');
        });

        const ok = selected === answer;
        feedback.classList.add('show', ok ? 'ok' : 'err');
        feedback.textContent = ok
          ? feedback.dataset.ok || '回答正确！'
          : feedback.dataset.err || '再想想，可以回顾上文。';
        submitBtn.disabled = true;
        quiz.dispatchEvent(new CustomEvent('quiz-done', { detail: { correct: ok } }));
      });
    }
  });

  // Matching game
  function initMatch(container) {
    let activeTerm = null;
    let activeDef = null;
    const pairs = JSON.parse(container.dataset.pairs || '[]');
    let matched = 0;

    container.querySelectorAll('.match-term').forEach((term) => {
      term.addEventListener('click', () => {
        if (term.classList.contains('matched')) return;
        container.querySelectorAll('.match-term').forEach((t) => t.classList.remove('active'));
        term.classList.add('active');
        activeTerm = term.dataset.id;
        tryMatch();
      });
    });

    container.querySelectorAll('.match-def').forEach((def) => {
      def.addEventListener('click', () => {
        if (def.classList.contains('matched')) return;
        container.querySelectorAll('.match-def').forEach((d) => d.classList.remove('active'));
        def.classList.add('active');
        activeDef = def.dataset.id;
        tryMatch();
      });
    });

    function tryMatch() {
      if (!activeTerm || !activeDef) return;
      const pair = pairs.find((p) => p[0] === activeTerm && p[1] === activeDef);
      const termEl = container.querySelector(`.match-term[data-id="${activeTerm}"]`);
      const defEl = container.querySelector(`.match-def[data-id="${activeDef}"]`);

      if (pair) {
        termEl.classList.add('matched');
        defEl.classList.add('matched');
        termEl.classList.remove('active');
        defEl.classList.remove('active');
        matched++;
        if (matched === pairs.length) {
          container.dispatchEvent(new CustomEvent('match-complete'));
        }
      } else {
        termEl.classList.add('wrong');
        defEl.classList.add('wrong');
        setTimeout(() => {
          termEl.classList.remove('active', 'wrong');
          defEl.classList.remove('active', 'wrong');
        }, 600);
      }
      activeTerm = null;
      activeDef = null;
    }
  }

  document.querySelectorAll('[data-match]').forEach(initMatch);

  // Checklist + lesson progress
  const lessonId = document.body.dataset.lessonId;
  const checklist = document.getElementById('lesson-checklist');
  const progressFill = document.getElementById('lesson-progress-fill');
  const progressPct = document.getElementById('lesson-progress-pct');
  const completeBtn = document.getElementById('complete-lesson');

  function updateLessonProgress() {
    if (!checklist) return;
    const items = checklist.querySelectorAll('input[type="checkbox"]');
    const checked = checklist.querySelectorAll('input[type="checkbox"]:checked').length;
    const pct = items.length ? Math.round((checked / items.length) * 100) : 0;
    if (progressFill) progressFill.style.width = pct + '%';
    if (progressPct) progressPct.textContent = pct + '%';
    if (completeBtn) completeBtn.disabled = pct < 100;

    if (lessonId) {
      const p = getProgress();
      p[lessonId] = p[lessonId] || {};
      p[lessonId].checklist = Array.from(items).map((c) => c.checked);
      saveProgress(p);
    }
  }

  if (checklist && lessonId) {
    const saved = getProgress()[lessonId]?.checklist;
    const items = checklist.querySelectorAll('input[type="checkbox"]');
    items.forEach((cb, i) => {
      if (saved && saved[i] !== undefined) cb.checked = saved[i];
      cb.addEventListener('change', updateLessonProgress);
    });
    updateLessonProgress();
  }

  if (completeBtn && lessonId) {
    completeBtn.addEventListener('click', () => {
      markLessonComplete(lessonId);
      completeBtn.textContent = '✓ 本节已完成';
      completeBtn.disabled = true;
      completeBtn.classList.remove('btn-primary');
      completeBtn.classList.add('btn-secondary');
    });

    if (isLessonComplete(lessonId)) {
      completeBtn.textContent = '✓ 本节已完成';
      completeBtn.disabled = true;
      completeBtn.classList.remove('btn-primary');
      completeBtn.classList.add('btn-secondary');
    }
  }

  updateRoadmapOnPage();

  window.CSDiyLessons = { getProgress, markLessonComplete, isLessonComplete };
})();
