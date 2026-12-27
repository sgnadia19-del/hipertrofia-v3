/* ==========================================================================
   HIPERTROFIA V3 — Lógica de la PWA
   Persistencia localStorage intacta, temporizador preciso, historial,
   progreso, exportar/importar JSON y hook para Google Sheets (Apps Script).
   Iconografía vectorial monocromática estilo SF Symbols (cero emojis).
   ========================================================================== */

(function () {
  'use strict';

  const ROUTINE = window.HIPERTROFIA_V3;
  const STORAGE_KEY = 'hipertrofia_v3_state_v1';

  // ---------- Iconos vectoriales SF-style (stroke-width 1.75) ----------
  const ICONS = {
    clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>`,
    timer: `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="14" x2="15" y2="11"/><circle cx="12" cy="14" r="8"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
    checkSmall: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
    pause: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1.2"/><rect x="14" y="4" width="4" height="16" rx="1.2"/></svg>`,
    play: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.02-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>`,
    chevron: `<svg class="chevron-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
    note: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    calendarEmpty: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    searchEmpty: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`
  };

  // ---------- Estado por defecto ----------
  function getDefaultDayId() {
    const today = new Date().getDay(); // 0=Dom .. 6=Sáb
    const match = ROUTINE.days.find((d) => d.jsWeekday === today);
    return match ? match.id : ROUTINE.days[0].id;
  }

  function createEmptyDrafts() {
    const drafts = {};
    ROUTINE.days.forEach((day) => {
      drafts[day.id] = {};
      day.exercises.forEach((ex) => {
        drafts[day.id][ex.id] = Array.from({ length: ex.sets }, () => ({
          weight: '',
          reps: '',
          done: false
        }));
      });
    });
    return drafts;
  }

  function createDefaultState() {
    return {
      schemaVersion: 1,
      activeView: 'entreno',
      activeDayId: getDefaultDayId(),
      drafts: createEmptyDrafts(),
      lastWeights: {}, // { [exerciseKey]: "60" }
      history: [],
      settings: {
        sheetsUrl: '',
        sheetsAutoSync: false,
        soundEnabled: true
      }
    };
  }

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const merged = {
        ...fallback,
        ...parsed,
        settings: { ...fallback.settings, ...(parsed.settings || {}) },
        lastWeights: { ...(parsed.lastWeights || {}) },
        history: Array.isArray(parsed.history) ? parsed.history : []
      };

      const cleanDrafts = createEmptyDrafts();
      ROUTINE.days.forEach((day) => {
        day.exercises.forEach((ex) => {
          const savedSets = parsed.drafts?.[day.id]?.[ex.id];
          if (Array.isArray(savedSets)) {
            cleanDrafts[day.id][ex.id] = Array.from({ length: ex.sets }, (_, i) => ({
              weight: savedSets[i]?.weight != null ? String(savedSets[i].weight) : '',
              reps: savedSets[i]?.reps != null ? String(savedSets[i].reps) : '',
              done: Boolean(savedSets[i]?.done)
            }));
          }
        });
      });
      merged.drafts = cleanDrafts;

      if (!ROUTINE.days.some((d) => d.id === merged.activeDayId)) {
        merged.activeDayId = fallback.activeDayId;
      }
      return merged;
    } catch (err) {
      console.warn('Error leyendo localStorage, usando estado limpio:', err);
      return fallback;
    }
  }

  let state = loadState();
  let historyFilterDay = 'all';
  let progressFilterDay = 'all';
  let progressSearchQuery = '';
  let progressMetric = 'maxWeight'; // 'maxWeight' | 'volume'

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('No se pudo guardar en localStorage:', err);
      showToast('Almacenamiento lleno en el navegador.');
    }
  }

  // ---------- Utilidades numéricas y formato ----------
  function parseNum(val) {
    if (val === null || val === undefined) return NaN;
    const normalized = String(val).trim().replace(',', '.');
    if (!normalized) return NaN;
    const num = Number(normalized);
    return Number.isFinite(num) && num >= 0 ? num : NaN;
  }

  function formatWeight(num) {
    if (!Number.isFinite(num)) return '0';
    return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
  }

  function formatVolume(num) {
    if (!Number.isFinite(num) || num <= 0) return '0 kg';
    return `${Math.round(num).toLocaleString('es-ES')} kg`;
  }

  function formatDateTime(isoString) {
    try {
      const d = new Date(isoString);
      return new Intl.DateTimeFormat('es-ES', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(d);
    } catch {
      return isoString;
    }
  }

  function formatShortDate(isoString) {
    try {
      const d = new Date(isoString);
      return new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: 'short'
      }).format(d);
    } catch {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getDayById(dayId) {
    return ROUTINE.days.find((d) => d.id === dayId) || ROUTINE.days[0];
  }

  function getExerciseHistoryEntries(exKey) {
    const entries = [];
    for (let i = state.history.length - 1; i >= 0; i--) {
      const session = state.history[i];
      if (!Array.isArray(session.exercises)) continue;
      session.exercises.forEach((ex) => {
        if (ex.key === exKey && Array.isArray(ex.sets) && ex.sets.length > 0) {
          let maxWeight = 0;
          let volume = 0;
          let bestSet = null;
          let best1RM = 0;
          ex.sets.forEach((s) => {
            const w = parseNum(s.weight);
            const r = parseNum(s.reps);
            const safeW = Number.isFinite(w) ? w : 0;
            const safeR = Number.isFinite(r) ? r : 0;
            if (safeW > maxWeight) maxWeight = safeW;
            volume += safeW * safeR;
            const e1rm = safeW > 0 && safeR > 0 ? safeW * (1 + safeR / 30) : safeW;
            if (e1rm >= best1RM) {
              best1RM = e1rm;
              bestSet = { weight: safeW, reps: safeR };
            }
          });
          entries.push({
            date: session.date,
            dayId: session.dayId,
            dayTabLabel: session.dayTabLabel || session.dayTitle,
            sets: ex.sets,
            maxWeight,
            volume,
            bestSet,
            best1RM
          });
        }
      });
    }
    return entries;
  }

  function getLastRecordedWeight(exKey) {
    if (state.lastWeights[exKey]) return state.lastWeights[exKey];
    const entries = getExerciseHistoryEntries(exKey);
    if (!entries.length) return '';
    const last = entries[entries.length - 1];
    const nonZero = last.sets.find((s) => parseNum(s.weight) > 0);
    return nonZero ? formatWeight(parseNum(nonZero.weight)) : '';
  }

  // ---------- Toast ----------
  let toastTimeout = null;
  function showToast(msg, duration = 2600) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.classList.add('hidden');
    }, duration);
  }

  // ---------- Audio chime (Web Audio API, 100% offline) ----------
  let audioCtx = null;
  function unlockAudio() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch {
      // Silencioso
    }
  }

  function playRestFinishedChime() {
    if (!state.settings.soundEnabled) return;
    try {
      unlockAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.32);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.34);
      });
    } catch {
      // Ignorar
    }
  }

  function triggerHaptic(pattern = 15) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignorar
      }
    }
  }

  // ---------- Temporizador de descanso flotante (Dynamic Island) ----------
  const timer = {
    active: false,
    paused: false,
    done: false,
    totalSeconds: 90,
    remainingMs: 90000,
    endTime: 0,
    exerciseName: '',
    intervalId: null
  };

  function formatTimerMMSS(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function renderTimerUI() {
    const bar = document.getElementById('rest-timer-bar');
    const display = document.getElementById('timer-display');
    const label = document.getElementById('timer-label');
    const exName = document.getElementById('timer-exercise-name');
    const fill = document.getElementById('timer-progress-fill');
    const toggleIcon = document.getElementById('timer-toggle-icon');

    if (!timer.active) {
      bar.classList.add('hidden');
      bar.classList.remove('done');
      return;
    }

    bar.classList.remove('hidden');
    bar.classList.toggle('done', timer.done);

    display.textContent = formatTimerMMSS(timer.remainingMs);
    exName.textContent = timer.exerciseName;
    toggleIcon.innerHTML = timer.paused || timer.done ? ICONS.play : ICONS.pause;

    if (timer.done) {
      label.textContent = 'LISTO';
      fill.style.width = '100%';
    } else if (timer.paused) {
      label.textContent = 'PAUSA';
      const pct = timer.totalSeconds > 0
        ? Math.max(0, Math.min(100, (timer.remainingMs / (timer.totalSeconds * 1000)) * 100))
        : 0;
      fill.style.width = `${pct}%`;
    } else {
      label.textContent = 'DESCANSO';
      const pct = timer.totalSeconds > 0
        ? Math.max(0, Math.min(100, (timer.remainingMs / (timer.totalSeconds * 1000)) * 100))
        : 0;
      fill.style.width = `${pct}%`;
    }
  }

  function tickTimer() {
    if (!timer.active || timer.paused || timer.done) return;
    const rem = timer.endTime - Date.now();
    if (rem <= 0) {
      timer.remainingMs = 0;
      timer.done = true;
      timer.paused = true;
      clearInterval(timer.intervalId);
      timer.intervalId = null;
      renderTimerUI();
      playRestFinishedChime();
      triggerHaptic([60, 50, 80]);
      return;
    }
    timer.remainingMs = rem;
    renderTimerUI();
  }

  function startRestTimer(seconds, exerciseName) {
    unlockAudio();
    clearInterval(timer.intervalId);
    timer.active = true;
    timer.paused = false;
    timer.done = false;
    timer.totalSeconds = Math.max(15, seconds);
    timer.remainingMs = timer.totalSeconds * 1000;
    timer.endTime = Date.now() + timer.remainingMs;
    timer.exerciseName = exerciseName || '';
    renderTimerUI();
    timer.intervalId = setInterval(tickTimer, 200);
  }

  function adjustRestTimer(deltaSeconds) {
    if (!timer.active) return;
    const deltaMs = deltaSeconds * 1000;
    if (timer.done && deltaSeconds > 0) {
      timer.done = false;
      timer.paused = false;
      timer.remainingMs = deltaMs;
      timer.totalSeconds = Math.max(timer.totalSeconds, deltaSeconds);
      timer.endTime = Date.now() + timer.remainingMs;
      clearInterval(timer.intervalId);
      timer.intervalId = setInterval(tickTimer, 200);
      renderTimerUI();
      return;
    }

    const currentRem = timer.paused ? timer.remainingMs : Math.max(0, timer.endTime - Date.now());
    const nextRem = Math.max(0, currentRem + deltaMs);
    timer.remainingMs = nextRem;
    if (nextRem / 1000 > timer.totalSeconds) {
      timer.totalSeconds = Math.ceil(nextRem / 1000);
    }

    if (nextRem <= 0) {
      timer.done = true;
      timer.paused = true;
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    } else if (!timer.paused) {
      timer.endTime = Date.now() + nextRem;
    }
    renderTimerUI();
  }

  function togglePauseRestTimer() {
    if (!timer.active) return;
    if (timer.done) {
      startRestTimer(timer.totalSeconds, timer.exerciseName);
      return;
    }
    if (timer.paused) {
      timer.paused = false;
      timer.endTime = Date.now() + timer.remainingMs;
      clearInterval(timer.intervalId);
      timer.intervalId = setInterval(tickTimer, 200);
    } else {
      timer.remainingMs = Math.max(0, timer.endTime - Date.now());
      timer.paused = true;
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    renderTimerUI();
  }

  function closeRestTimer() {
    clearInterval(timer.intervalId);
    timer.intervalId = null;
    timer.active = false;
    timer.paused = false;
    timer.done = false;
    renderTimerUI();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && timer.active && !timer.paused && !timer.done) {
      tickTimer();
    }
  });

  // ---------- Render: Segmented Control de días ----------
  function countDayCompletedSets(day) {
    let done = 0;
    day.exercises.forEach((ex) => {
      const sets = state.drafts[day.id]?.[ex.id] || [];
      sets.forEach((s) => {
        if (s.done) done++;
      });
    });
    return done;
  }

  function renderDayTabs() {
    const bar = document.getElementById('day-tabs-bar');
    bar.innerHTML = ROUTINE.days
      .map((day) => {
        const isActive = day.id === state.activeDayId;
        const doneCount = countDayCompletedSets(day);
        const hasProgress = doneCount > 0;
        return `
          <button type="button"
                  class="day-tab-btn ${isActive ? 'active' : ''}"
                  data-day-id="${day.id}"
                  aria-pressed="${isActive}">
            ${hasProgress ? '<span class="day-tab-dot" aria-hidden="true"></span>' : ''}
            <span>${escapeHtml(day.tabLabel)}</span>
          </button>
        `;
      })
      .join('');
  }

  // ---------- Render: Vista ENTRENO ----------
  function renderDaySummary(day) {
    const doneSets = countDayCompletedSets(day);
    const totalSets = day.totalSets;
    const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
    const isRestToday = ROUTINE.restWeekdays.includes(new Date().getDay());

    document.getElementById('header-day-code').textContent = `${day.dayIndexLabel} · ${day.weekday}`;

    const card = document.getElementById('day-summary-card');
    card.innerHTML = `
      <span class="day-weekday">${escapeHtml(day.weekday)} · ${escapeHtml(day.dayIndexLabel)}</span>
      <h2 class="day-main-title">${escapeHtml(day.title)}</h2>
      <p class="day-focus">${escapeHtml(day.focus)}</p>
      <div class="day-meta-row">
        <span class="meta-pill">${ICONS.clock}<span>${escapeHtml(day.duration)}</span></span>
        <span class="meta-pill">${totalSets} series efectivas</span>
        ${isRestToday ? '<span class="meta-pill meta-pill-restday">Hoy: descanso (Jue/Dom)</span>' : ''}
      </div>
      <div class="progress-block">
        <div class="progress-label-row">
          <span class="progress-label">Progreso de la sesión</span>
          <span class="progress-count" id="day-progress-count">${doneSets} / ${totalSets} series (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${doneSets === totalSets ? 'complete' : ''}" id="day-progress-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;

    updateFinishButton(day, doneSets);
  }

  function updateFinishButton(day, doneSets) {
    const btn = document.getElementById('btn-finish-workout');
    const sub = document.getElementById('btn-finish-sub');
    if (!btn || !sub) return;
    sub.textContent = `${doneSets} de ${day.totalSets} series completadas`;
    btn.classList.toggle('ready-complete', doneSets === day.totalSets);
  }

  function updateProgressBarOnly() {
    const day = getDayById(state.activeDayId);
    const doneSets = countDayCompletedSets(day);
    const totalSets = day.totalSets;
    const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
    const countEl = document.getElementById('day-progress-count');
    const fillEl = document.getElementById('day-progress-fill');
    if (countEl) countEl.textContent = `${doneSets} / ${totalSets} series (${pct}%)`;
    if (fillEl) {
      fillEl.style.width = `${pct}%`;
      fillEl.classList.toggle('complete', doneSets === totalSets);
    }
    updateFinishButton(day, doneSets);
    renderDayTabs();
  }

  function renderExercisesList(day) {
    const container = document.getElementById('exercises-list');

    container.innerHTML = day.exercises
      .map((ex) => {
        const sets = state.drafts[day.id][ex.id];
        const allDone = sets.every((s) => s.done);
        const lastWeightFallback = getLastRecordedWeight(ex.key);
        const histEntries = getExerciseHistoryEntries(ex.key);
        let refLineHtml = '';

        if (histEntries.length > 0) {
          const lastEntry = histEntries[histEntries.length - 1];
          const bestWeight = Math.max(...histEntries.map((e) => e.maxWeight));
          const repsList = lastEntry.sets.map((s) => s.reps || '–').join('·');
          const lastMax = lastEntry.maxWeight > 0 ? `${formatWeight(lastEntry.maxWeight)} kg` : 'Sin peso';
          refLineHtml = `
            <div class="exercise-last-ref">
              <span>Último: <strong>${escapeHtml(lastMax)}</strong> (${escapeHtml(repsList)})</span>
              ${bestWeight > 0 ? `<span>PR: <strong>${escapeHtml(formatWeight(bestWeight))} kg</strong></span>` : ''}
            </div>
          `;
        }

        const rowsHtml = sets
          .map((setObj, idx) => {
            const prevSetWeight = idx > 0 ? sets[idx - 1].weight : '';
            const weightPlaceholder = prevSetWeight || lastWeightFallback || 'kg';

            return `
              <div class="set-row ${setObj.done ? 'completed' : ''}" data-ex-id="${ex.id}" data-set-idx="${idx}">
                <span class="set-num">${idx + 1}</span>
                <div class="set-input-wrap">
                  <input
                    type="text"
                    inputmode="decimal"
                    autocomplete="off"
                    class="set-input weight-input"
                    data-ex-id="${ex.id}"
                    data-set-idx="${idx}"
                    value="${escapeHtml(setObj.weight)}"
                    placeholder="${escapeHtml(weightPlaceholder)}"
                    aria-label="${escapeHtml(ex.name)} serie ${idx + 1} peso en kg"
                  />
                </div>
                <div class="set-input-wrap">
                  <input
                    type="text"
                    inputmode="numeric"
                    pattern="[0-9]*"
                    autocomplete="off"
                    class="set-input reps-input"
                    data-ex-id="${ex.id}"
                    data-set-idx="${idx}"
                    value="${escapeHtml(setObj.reps)}"
                    placeholder="${escapeHtml(ex.repRange)}"
                    aria-label="${escapeHtml(ex.name)} serie ${idx + 1} repeticiones"
                  />
                </div>
                <button
                  type="button"
                  class="set-check-btn ${setObj.done ? 'checked' : ''}"
                  data-ex-id="${ex.id}"
                  data-set-idx="${idx}"
                  aria-pressed="${setObj.done}"
                  aria-label="Marcar serie ${idx + 1} de ${escapeHtml(ex.name)} como completada"
                >
                  <span class="check-circle">${ICONS.check}</span>
                </button>
              </div>
            `;
          })
          .join('');

        return `
          <article class="exercise-card ${allDone ? 'all-done' : ''}" data-card-ex-id="${ex.id}">
            <div class="exercise-header">
              <div class="exercise-title-row">
                <div class="exercise-heading-wrap">
                  <div class="exercise-index-row">
                    <span class="exercise-index">${ex.order}</span>
                    <span class="exercise-done-pill">${ICONS.checkSmall}<span>Completado</span></span>
                  </div>
                  <h3 class="exercise-name">${escapeHtml(ex.name)}</h3>
                  <div class="exercise-sub-row">
                    <span class="exercise-target">${ex.sets} × ${escapeHtml(ex.repRange)} reps</span>
                    <button
                      type="button"
                      class="rest-badge-btn"
                      data-start-rest="${ex.restSeconds}"
                      data-rest-ex-name="${escapeHtml(ex.name)}"
                      title="Iniciar temporizador de descanso"
                    >
                      ${ICONS.timer}<span>${escapeHtml(ex.restLabel)}</span>
                    </button>
                  </div>
                </div>
              </div>
              ${refLineHtml}
            </div>
            <div class="sets-table">
              <div class="sets-head" aria-hidden="true">
                <span>SERIE</span>
                <span>KG</span>
                <span>REPS</span>
                <span>OK</span>
              </div>
              ${rowsHtml}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderWorkoutView() {
    const day = getDayById(state.activeDayId);
    renderDayTabs();
    renderDaySummary(day);
    renderExercisesList(day);
  }

  // ---------- Interacción en Vista ENTRENO ----------
  function handleWeightInput(exId, setIdx, rawValue) {
    const day = getDayById(state.activeDayId);
    const ex = day.exercises.find((e) => e.id === exId);
    if (!ex) return;

    const cleaned = rawValue.replace(/[^0-9.,]/g, '');
    state.drafts[day.id][exId][setIdx].weight = cleaned;

    const parsed = parseNum(cleaned);
    if (Number.isFinite(parsed) && parsed > 0) {
      state.lastWeights[ex.key] = formatWeight(parsed);
    }
    saveState();

    const sets = state.drafts[day.id][exId];
    const card = document.querySelector(`[data-card-ex-id="${exId}"]`);
    if (card) {
      sets.forEach((s, idx) => {
        if (idx > setIdx && !s.weight) {
          const inp = card.querySelector(`.weight-input[data-set-idx="${idx}"]`);
          if (inp) {
            inp.placeholder = cleaned || getLastRecordedWeight(ex.key) || 'kg';
          }
        }
      });
    }
  }

  function handleRepsInput(exId, setIdx, rawValue) {
    const day = getDayById(state.activeDayId);
    const cleaned = rawValue.replace(/[^0-9]/g, '');
    state.drafts[day.id][exId][setIdx].reps = cleaned;
    saveState();
  }

  function handleToggleSetDone(exId, setIdx) {
    const day = getDayById(state.activeDayId);
    const ex = day.exercises.find((e) => e.id === exId);
    if (!ex) return;

    const sets = state.drafts[day.id][exId];
    const targetSet = sets[setIdx];
    const nextDone = !targetSet.done;
    targetSet.done = nextDone;

    if (nextDone && !targetSet.weight) {
      const refWeight =
        (setIdx > 0 && sets[setIdx - 1].weight) ||
        getLastRecordedWeight(ex.key) ||
        '';
      if (refWeight) {
        targetSet.weight = refWeight;
        const weightEl = document.querySelector(
          `.weight-input[data-ex-id="${exId}"][data-set-idx="${setIdx}"]`
        );
        if (weightEl) weightEl.value = refWeight;
      }
    }

    const parsedW = parseNum(targetSet.weight);
    if (Number.isFinite(parsedW) && parsedW > 0) {
      state.lastWeights[ex.key] = formatWeight(parsedW);
    }

    saveState();

    const row = document.querySelector(`.set-row[data-ex-id="${exId}"][data-set-idx="${setIdx}"]`);
    const btn = document.querySelector(`.set-check-btn[data-ex-id="${exId}"][data-set-idx="${setIdx}"]`);
    const card = document.querySelector(`[data-card-ex-id="${exId}"]`);

    if (row) row.classList.toggle('completed', nextDone);
    if (btn) {
      btn.classList.toggle('checked', nextDone);
      btn.setAttribute('aria-pressed', String(nextDone));
    }
    if (card) {
      const allDone = sets.every((s) => s.done);
      card.classList.toggle('all-done', allDone);
    }

    updateProgressBarOnly();

    if (nextDone) {
      triggerHaptic(18);
      startRestTimer(ex.restSeconds, ex.name);
    }
  }

  // ---------- Cierre de sesión ("Finalizar entrenamiento") ----------
  function computeCurrentDaySnapshot(day) {
    let completedSets = 0;
    let totalVolume = 0;
    const exercisesSnapshot = [];

    day.exercises.forEach((ex) => {
      const draftSets = state.drafts[day.id][ex.id];
      const loggedSets = [];
      draftSets.forEach((s, idx) => {
        if (s.done) {
          completedSets++;
          const w = parseNum(s.weight);
          const r = parseNum(s.reps);
          const safeW = Number.isFinite(w) ? w : 0;
          const safeR = Number.isFinite(r) ? r : 0;
          totalVolume += safeW * safeR;
          loggedSets.push({
            setNumber: idx + 1,
            weight: safeW,
            reps: safeR
          });
        }
      });
      if (loggedSets.length > 0) {
        exercisesSnapshot.push({
          id: ex.id,
          key: ex.key,
          name: ex.name,
          repRange: ex.repRange,
          sets: loggedSets
        });
      }
    });

    return {
      completedSets,
      totalSets: day.totalSets,
      totalVolume,
      exercisesSnapshot
    };
  }

  function openFinishModal() {
    const day = getDayById(state.activeDayId);
    const snap = computeCurrentDaySnapshot(day);

    document.getElementById('modal-finish-title').textContent = `Finalizar ${day.tabLabel}`;
    document.getElementById('session-note-input').value = '';

    document.getElementById('modal-finish-summary').innerHTML = `
      <div class="stat-tile">
        <span class="stat-tile-label">Series</span>
        <span class="stat-tile-value">${snap.completedSets}/${snap.totalSets}</span>
      </div>
      <div class="stat-tile">
        <span class="stat-tile-label">Ejercicios</span>
        <span class="stat-tile-value">${snap.exercisesSnapshot.length}/${day.exercises.length}</span>
      </div>
      <div class="stat-tile">
        <span class="stat-tile-label">Volumen</span>
        <span class="stat-tile-value">${Math.round(snap.totalVolume).toLocaleString('es-ES')}</span>
      </div>
    `;

    const warn = document.getElementById('modal-finish-warning');
    const confirmBtn = document.getElementById('btn-confirm-finish');
    if (snap.completedSets === 0) {
      warn.textContent = 'Aún no has marcado ninguna serie como completada en este día.';
      warn.classList.remove('hidden');
      confirmBtn.disabled = true;
      confirmBtn.style.opacity = '0.45';
    } else if (snap.completedSets < snap.totalSets) {
      warn.textContent = `Faltan ${snap.totalSets - snap.completedSets} series sin marcar. Se guardarán las ${snap.completedSets} series completadas.`;
      warn.classList.remove('hidden');
      confirmBtn.disabled = false;
      confirmBtn.style.opacity = '1';
    } else {
      warn.classList.add('hidden');
      confirmBtn.disabled = false;
      confirmBtn.style.opacity = '1';
    }

    openModal('modal-finish');
  }

  async function confirmFinishWorkout() {
    const day = getDayById(state.activeDayId);
    const snap = computeCurrentDaySnapshot(day);
    if (snap.completedSets === 0) return;

    const note = document.getElementById('session-note-input').value.trim();

    const sessionRecord = {
      id: `ses-${Date.now()}`,
      routine: ROUTINE.name,
      date: new Date().toISOString(),
      dayId: day.id,
      dayTabLabel: day.tabLabel,
      dayTitle: day.title,
      weekday: day.weekday,
      completedSets: snap.completedSets,
      plannedSets: day.totalSets,
      totalVolume: Math.round(snap.totalVolume * 100) / 100,
      note,
      exercises: snap.exercisesSnapshot
    };

    state.history.unshift(sessionRecord);

    day.exercises.forEach((ex) => {
      const sets = state.drafts[day.id][ex.id];
      let exerciseLatestWeight = '';
      sets.forEach((s) => {
        const w = parseNum(s.weight);
        if (Number.isFinite(w) && w > 0) {
          exerciseLatestWeight = formatWeight(w);
        }
      });
      if (exerciseLatestWeight) {
        state.lastWeights[ex.key] = exerciseLatestWeight;
      }

      state.drafts[day.id][ex.id] = sets.map((s) => {
        const w = parseNum(s.weight);
        const preservedWeight =
          Number.isFinite(w) && w > 0 ? formatWeight(w) : exerciseLatestWeight;
        return {
          weight: preservedWeight,
          reps: '',
          done: false
        };
      });
    });

    saveState();
    closeRestTimer();
    closeModal('modal-finish');
    renderWorkoutView();
    showToast(`${day.tabLabel} guardado (${snap.completedSets} series)`);

    if (state.settings.sheetsAutoSync && state.settings.sheetsUrl) {
      try {
        await window.enviarASheets(sessionRecord);
        showToast('Sesión sincronizada con Google Sheets');
      } catch (err) {
        console.warn('Error sincronizando con Google Sheets:', err);
        showToast('Guardado en local (error al enviar a Sheets)');
      }
    }
  }

  function clearCurrentDayChecks() {
    const day = getDayById(state.activeDayId);
    const doneCount = countDayCompletedSets(day);
    if (doneCount === 0) {
      showToast('No hay checks marcados en este día.');
      return;
    }
    if (!window.confirm(`¿Limpiar los ${doneCount} checks de ${day.tabLabel}? Los pesos se mantendrán.`)) {
      return;
    }
    day.exercises.forEach((ex) => {
      state.drafts[day.id][ex.id] = state.drafts[day.id][ex.id].map((s) => ({
        weight: s.weight,
        reps: '',
        done: false
      }));
    });
    saveState();
    closeRestTimer();
    renderWorkoutView();
    showToast('Checks limpiados');
  }

  // ---------- Render: Vista HISTORIAL ----------
  function renderHistoryView() {
    const statsStrip = document.getElementById('history-stats-strip');
    const filterRow = document.getElementById('history-filter-row');
    const list = document.getElementById('history-list');

    const totalSessions = state.history.length;
    const totalSets = state.history.reduce((acc, s) => acc + (s.completedSets || 0), 0);
    const totalVol = state.history.reduce((acc, s) => acc + (s.totalVolume || 0), 0);

    statsStrip.innerHTML = `
      <div class="stat-tile">
        <span class="stat-tile-label">Sesiones</span>
        <span class="stat-tile-value">${totalSessions}</span>
      </div>
      <div class="stat-tile">
        <span class="stat-tile-label">Series</span>
        <span class="stat-tile-value">${totalSets}</span>
      </div>
      <div class="stat-tile">
        <span class="stat-tile-label">Volumen</span>
        <span class="stat-tile-value">${totalVol >= 1000 ? `${(totalVol / 1000).toFixed(1)}t` : `${Math.round(totalVol)} kg`}</span>
      </div>
    `;

    const filterOptions = [
      { id: 'all', label: 'Todos' },
      ...ROUTINE.days.map((d) => ({ id: d.id, label: d.tabLabel }))
    ];

    filterRow.innerHTML = filterOptions
      .map(
        (opt) => `
        <button type="button"
                class="filter-pill ${historyFilterDay === opt.id ? 'active' : ''}"
                data-history-filter="${opt.id}">
          ${escapeHtml(opt.label)}
        </button>
      `
      )
      .join('');

    const filtered =
      historyFilterDay === 'all'
        ? state.history
        : state.history.filter((s) => s.dayId === historyFilterDay);

    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.calendarEmpty}</div>
          <h3 class="empty-state-title">Sin sesiones registradas</h3>
          <p class="empty-state-desc">
            Completa tus series en <strong>Entreno</strong> y pulsa <strong>Finalizar entrenamiento</strong> para guardar tu primer registro.
          </p>
        </div>
      `;
      return;
    }

    list.innerHTML = filtered
      .map((ses, idx) => {
        const exercisesHtml = (ses.exercises || [])
          .map((ex) => {
            const chips = (ex.sets || [])
              .map((s) => {
                const wTxt = s.weight > 0 ? `${formatWeight(s.weight)} kg` : 'PC';
                const rTxt = s.reps > 0 ? `${s.reps} reps` : '–';
                return `<span class="history-set-chip">S${s.setNumber}: ${escapeHtml(wTxt)} × ${escapeHtml(rTxt)}</span>`;
              })
              .join('');
            return `
              <div class="history-ex-block">
                <div class="history-ex-name">${escapeHtml(ex.name)}</div>
                <div class="history-sets-chips">${chips}</div>
              </div>
            `;
          })
          .join('');

        return `
          <details class="history-card" ${idx === 0 ? 'open' : ''}>
            <summary class="history-summary">
              <div>
                <div class="history-date">${escapeHtml(formatDateTime(ses.date))}</div>
                <h3 class="history-day-title">${escapeHtml(ses.dayTitle || ses.dayTabLabel)}</h3>
                <div class="history-meta">
                  ${ses.completedSets}/${ses.plannedSets || ses.completedSets} series · ${escapeHtml(formatVolume(ses.totalVolume || 0))}
                </div>
              </div>
              ${ICONS.chevron}
            </summary>
            <div class="history-details-body">
              ${ses.note ? `<div class="history-note">${ICONS.note}<span>${escapeHtml(ses.note)}</span></div>` : ''}
              ${exercisesHtml}
              <div class="history-card-actions">
                <button type="button" class="btn-danger-text" data-delete-session="${escapeHtml(ses.id)}">
                  Eliminar sesión
                </button>
              </div>
            </div>
          </details>
        `;
      })
      .join('');
  }

  function deleteHistorySession(sessionId) {
    if (!window.confirm('¿Eliminar esta sesión del historial? Esta acción no se puede deshacer.')) {
      return;
    }
    state.history = state.history.filter((s) => s.id !== sessionId);
    saveState();
    renderHistoryView();
    showToast('Sesión eliminada');
  }

  // ---------- Render: Vista PROGRESO ----------
  function getUniqueRoutineExercises() {
    const map = new Map();
    ROUTINE.days.forEach((day) => {
      day.exercises.forEach((ex) => {
        if (!map.has(ex.key)) {
          map.set(ex.key, {
            key: ex.key,
            name: ex.name,
            days: [day.tabLabel],
            dayIds: [day.id]
          });
        } else {
          const item = map.get(ex.key);
          if (!item.dayIds.includes(day.id)) {
            item.days.push(day.tabLabel);
            item.dayIds.push(day.id);
          }
        }
      });
    });
    return Array.from(map.values());
  }

  function renderProgressChartSVG(entries, metric) {
    const recent = entries.slice(-10);
    const values = recent.map((e) => (metric === 'maxWeight' ? e.maxWeight : e.volume));
    const labels = recent.map((e) => formatShortDate(e.date));
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values);
    const range = maxVal - minVal || 1;

    const W = 320;
    const H = 104;
    const padL = 10;
    const padR = 10;
    const padT = 18;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const points = values.map((v, i) => {
      const x = recent.length === 1 ? padL + plotW / 2 : padL + (i / (recent.length - 1)) * plotW;
      const normY = recent.length === 1 ? 0.5 : (v - minVal) / range;
      const y = padT + plotH - normY * plotH;
      return { x, y, v, label: labels[i], isMax: v === maxVal && v > 0 };
    });

    const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath =
      points.length > 1
        ? `M ${points[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} ` +
          points.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
          ` L ${points[points.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`
        : '';

    const dots = points
      .map((p, i) => {
        const isFirstOrLast = i === 0 || i === points.length - 1;
        const fill = p.isMax ? 'var(--ios-green)' : 'var(--ios-blue)';
        const valText =
          metric === 'maxWeight'
            ? `${formatWeight(p.v)}`
            : `${Math.round(p.v)}`;
        return `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.isMax ? 4.5 : 3.5}" fill="${fill}" stroke="var(--ios-surface)" stroke-width="1.75" />
          ${
            isFirstOrLast || p.isMax
              ? `<text x="${p.x.toFixed(1)}" y="${(p.y - 8).toFixed(1)}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="10" font-weight="600" fill="var(--ios-label)">${escapeHtml(valText)}</text>`
              : ''
          }
          ${
            isFirstOrLast || points.length <= 5
              ? `<text x="${p.x.toFixed(1)}" y="${(H - 5).toFixed(1)}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="9" fill="var(--ios-secondary-label)">${escapeHtml(p.label)}</text>`
              : ''
          }
        `;
      })
      .join('');

    return `
      <div class="chart-wrap">
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Evolución del ejercicio">
          <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--ios-separator)" stroke-dasharray="3 3" />
          <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="var(--ios-separator)" stroke-dasharray="3 3" />
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--ios-separator)" />
          ${areaPath ? `<path d="${areaPath}" fill="var(--ios-blue-soft)" />` : ''}
          ${points.length > 1 ? `<polyline points="${polyline}" fill="none" stroke="var(--ios-blue)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />` : ''}
          ${dots}
        </svg>
      </div>
    `;
  }

  function renderProgressView() {
    const filterRow = document.getElementById('progress-filter-row');
    const list = document.getElementById('progress-list');

    const filterOptions = [
      { id: 'all', label: 'Todos' },
      ...ROUTINE.days.map((d) => ({ id: d.id, label: d.tabLabel }))
    ];

    filterRow.innerHTML = filterOptions
      .map(
        (opt) => `
        <button type="button"
                class="filter-pill ${progressFilterDay === opt.id ? 'active' : ''}"
                data-progress-filter="${opt.id}">
          ${escapeHtml(opt.label)}
        </button>
      `
      )
      .join('');

    const query = progressSearchQuery.trim().toLowerCase();
    const allExercises = getUniqueRoutineExercises().filter((ex) => {
      const matchesDay = progressFilterDay === 'all' || ex.dayIds.includes(progressFilterDay);
      const matchesQuery = !query || ex.name.toLowerCase().includes(query);
      return matchesDay && matchesQuery;
    });

    if (allExercises.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.searchEmpty}</div>
          <h3 class="empty-state-title">Sin coincidencias</h3>
          <p class="empty-state-desc">Prueba con otro nombre o cambia el filtro de día.</p>
        </div>
      `;
      return;
    }

    const enriched = allExercises.map((ex) => ({
      ...ex,
      entries: getExerciseHistoryEntries(ex.key)
    }));

    enriched.sort((a, b) => b.entries.length - a.entries.length);

    list.innerHTML = enriched
      .map((ex) => {
        const entries = ex.entries;
        const dayTags = ex.days
          .map((d) => `<span class="progress-day-tag">${escapeHtml(d)}</span>`)
          .join('');

        if (entries.length === 0) {
          const lastW = state.lastWeights[ex.key];
          return `
            <article class="progress-card">
              <div class="progress-card-head">
                <div>
                  <h3 class="progress-ex-name">${escapeHtml(ex.name)}</h3>
                  <div class="progress-day-tags">${dayTags}</div>
                </div>
                <span class="trend-badge trend-flat">Sin datos</span>
              </div>
              <p class="progress-empty-inline">
                ${lastW ? `Peso en borrador: ${escapeHtml(lastW)} kg. ` : ''}Finaliza una sesión para ver tu mejor marca y evolución.
              </p>
            </article>
          `;
        }

        const prWeight = Math.max(...entries.map((e) => e.maxWeight));
        const bestVol = Math.max(...entries.map((e) => e.volume));
        const lastEntry = entries[entries.length - 1];
        const prevEntry = entries.length > 1 ? entries[entries.length - 2] : null;

        let trendHtml = `<span class="trend-badge trend-flat">${entries.length} ${entries.length === 1 ? 'sesión' : 'sesiones'}</span>`;
        if (prevEntry) {
          const currVal = progressMetric === 'maxWeight' ? lastEntry.maxWeight : lastEntry.volume;
          const prevVal = progressMetric === 'maxWeight' ? prevEntry.maxWeight : prevEntry.volume;
          const diff = currVal - prevVal;
          const unit = progressMetric === 'maxWeight' ? 'kg' : 'kg';
          if (diff > 0) {
            trendHtml = `<span class="trend-badge trend-up">+${formatWeight(diff)} ${unit}</span>`;
          } else if (diff < 0) {
            trendHtml = `<span class="trend-badge trend-down">${formatWeight(diff)} ${unit}</span>`;
          } else {
            trendHtml = `<span class="trend-badge trend-flat">Igual</span>`;
          }
        }

        const bestSetText = lastEntry.bestSet && lastEntry.bestSet.weight > 0
          ? `${formatWeight(lastEntry.bestSet.weight)}×${lastEntry.bestSet.reps}`
          : '–';

        return `
          <article class="progress-card">
            <div class="progress-card-head">
              <div>
                <h3 class="progress-ex-name">${escapeHtml(ex.name)}</h3>
                <div class="progress-day-tags">${dayTags}</div>
              </div>
              ${trendHtml}
            </div>
            <div class="progress-kpis">
              <div class="kpi-box">
                <span class="kpi-label">Peso máx</span>
                <span class="kpi-val">${formatWeight(prWeight)} kg</span>
                <span class="kpi-sub">Últ: ${bestSetText}</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">Últ. vol.</span>
                <span class="kpi-val">${Math.round(lastEntry.volume).toLocaleString('es-ES')}</span>
                <span class="kpi-sub">kg totales</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">Mejor vol.</span>
                <span class="kpi-val">${Math.round(bestVol).toLocaleString('es-ES')}</span>
                <span class="kpi-sub">${entries.length} reg.</span>
              </div>
            </div>
            ${renderProgressChartSVG(entries, progressMetric)}
          </article>
        `;
      })
      .join('');
  }

  // ---------- Navegación entre vistas ----------
  function switchView(viewName) {
    state.activeView = viewName;
    saveState();

    document.querySelectorAll('.app-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });

    document.querySelectorAll('.tab-item').forEach((btn) => {
      const isAct = btn.dataset.view === viewName;
      btn.classList.toggle('active', isAct);
      if (isAct) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const dayTabsWrap = document.getElementById('day-tabs-wrap');
    const dayCode = document.getElementById('header-day-code');
    if (viewName === 'entreno') {
      dayTabsWrap.classList.remove('hidden');
      renderWorkoutView();
    } else {
      dayTabsWrap.classList.add('hidden');
      dayCode.textContent = viewName === 'historial' ? 'REGISTRO' : 'ESTADÍSTICAS';
      if (viewName === 'historial') renderHistoryView();
      if (viewName === 'progreso') renderProgressView();
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ---------- Modales ----------
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function openSettingsModal() {
    document.getElementById('sheets-url-input').value = state.settings.sheetsUrl || '';
    document.getElementById('sheets-autosync-toggle').checked = Boolean(state.settings.sheetsAutoSync);
    document.getElementById('sound-toggle').checked = state.settings.soundEnabled !== false;
    document.getElementById('sheets-status-msg').textContent = '';
    openModal('modal-settings');
  }

  // ---------- Exportar / Importar Backup JSON ----------
  function exportBackupJSON() {
    const payload = {
      app: 'HIPERTROFIA V3',
      exportedAt: new Date().toISOString(),
      state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `hipertrofia-v3-backup-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad descargada');
  }

  function importBackupJSON(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        const importedState = parsed.state || parsed;
        if (!importedState || (!Array.isArray(importedState.history) && !importedState.drafts)) {
          throw new Error('Formato de archivo no válido');
        }
        if (!window.confirm('¿Restaurar esta copia de seguridad? Reemplazará tus datos actuales en este dispositivo.')) {
          return;
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(importedState));
        state = loadState();
        saveState();
        closeModal('modal-settings');
        switchView(state.activeView || 'entreno');
        showToast(`Backup restaurado (${state.history.length} sesiones)`);
      } catch (err) {
        console.error(err);
        showToast('El archivo JSON no es válido');
      }
    };
    reader.readAsText(file);
  }

  // ---------- Hook preparado para Google Sheets vía Apps Script ----------
  window.enviarASheets = async function enviarASheets(sesion) {
    const url = (state.settings.sheetsUrl || '').trim();
    if (!url) {
      throw new Error('Configura primero la URL de tu Web App de Google Apps Script.');
    }

    const res = await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(sesion)
    });
    return res;
  };

  // ---------- Event Listeners ----------
  function bindEvents() {
    document.querySelectorAll('.tab-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchView(btn.dataset.view);
      });
    });

    document.getElementById('day-tabs-bar').addEventListener('click', (e) => {
      const btn = e.target.closest('.day-tab-btn');
      if (!btn) return;
      state.activeDayId = btn.dataset.dayId;
      saveState();
      renderWorkoutView();
    });

    const exercisesList = document.getElementById('exercises-list');
    exercisesList.addEventListener('input', (e) => {
      const target = e.target;
      if (target.classList.contains('weight-input')) {
        handleWeightInput(target.dataset.exId, Number(target.dataset.setIdx), target.value);
      } else if (target.classList.contains('reps-input')) {
        handleRepsInput(target.dataset.exId, Number(target.dataset.setIdx), target.value);
      }
    });

    exercisesList.addEventListener('click', (e) => {
      const checkBtn = e.target.closest('.set-check-btn');
      if (checkBtn) {
        handleToggleSetDone(checkBtn.dataset.exId, Number(checkBtn.dataset.setIdx));
        return;
      }
      const restBtn = e.target.closest('.rest-badge-btn');
      if (restBtn) {
        const secs = Number(restBtn.dataset.startRest) || 90;
        startRestTimer(secs, restBtn.dataset.restExName || 'Descanso');
        triggerHaptic(12);
      }
    });

    document.getElementById('btn-finish-workout').addEventListener('click', openFinishModal);
    document.getElementById('btn-confirm-finish').addEventListener('click', confirmFinishWorkout);
    document.getElementById('btn-clear-day').addEventListener('click', clearCurrentDayChecks);

    document.getElementById('timer-minus').addEventListener('click', () => adjustRestTimer(-15));
    document.getElementById('timer-plus').addEventListener('click', () => adjustRestTimer(15));
    document.getElementById('timer-toggle').addEventListener('click', togglePauseRestTimer);
    document.getElementById('timer-close').addEventListener('click', closeRestTimer);

    document.getElementById('history-filter-row').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-history-filter]');
      if (!pill) return;
      historyFilterDay = pill.dataset.historyFilter;
      renderHistoryView();
    });

    document.getElementById('history-list').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-session]');
      if (!delBtn) return;
      deleteHistorySession(delBtn.dataset.deleteSession);
    });

    document.getElementById('progress-filter-row').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-progress-filter]');
      if (!pill) return;
      progressFilterDay = pill.dataset.progressFilter;
      renderProgressView();
    });

    document.getElementById('progress-search').addEventListener('input', (e) => {
      progressSearchQuery = e.target.value;
      renderProgressView();
    });

    document.querySelectorAll('.metric-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        progressMetric = btn.dataset.metric;
        document.querySelectorAll('.metric-seg-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderProgressView();
      });
    });

    document.getElementById('btn-open-settings').addEventListener('click', openSettingsModal);
    document.getElementById('btn-history-backup').addEventListener('click', openSettingsModal);

    document.getElementById('btn-export-json').addEventListener('click', exportBackupJSON);
    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) importBackupJSON(file);
      e.target.value = '';
    });

    document.getElementById('btn-save-sheets').addEventListener('click', () => {
      state.settings.sheetsUrl = document.getElementById('sheets-url-input').value.trim();
      state.settings.sheetsAutoSync = document.getElementById('sheets-autosync-toggle').checked;
      saveState();
      document.getElementById('sheets-status-msg').textContent = state.settings.sheetsUrl
        ? 'Configuración de Sheets guardada.'
        : 'URL borrada.';
      showToast('Configuración guardada');
    });

    document.getElementById('sheets-autosync-toggle').addEventListener('change', (e) => {
      state.settings.sheetsAutoSync = e.target.checked;
      saveState();
    });

    document.getElementById('sound-toggle').addEventListener('change', (e) => {
      state.settings.soundEnabled = e.target.checked;
      saveState();
    });

    document.getElementById('btn-test-sheets').addEventListener('click', async () => {
      const statusEl = document.getElementById('sheets-status-msg');
      state.settings.sheetsUrl = document.getElementById('sheets-url-input').value.trim();
      saveState();
      if (!state.settings.sheetsUrl) {
        statusEl.textContent = 'Introduce primero una URL de Apps Script válida.';
        return;
      }
      if (state.history.length === 0) {
        statusEl.textContent = 'Finaliza al menos un entrenamiento para enviarlo.';
        return;
      }
      statusEl.textContent = 'Enviando última sesión...';
      try {
        await window.enviarASheets(state.history[0]);
        statusEl.textContent = 'Petición enviada a tu Apps Script.';
      } catch (err) {
        statusEl.textContent = `Error: ${err.message}`;
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });
  }

  // ---------- Service Worker (PWA offline) ----------
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('Service Worker no registrado:', err);
        });
      });
    }
  }

  // ---------- Arranque ----------
  function init() {
    bindEvents();
    switchView(state.activeView || 'entreno');
    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
