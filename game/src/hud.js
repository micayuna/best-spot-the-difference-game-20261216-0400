// hud.js — the slim top bar: big LEFT counter, timer, score, combo, progress bar
// and the control buttons (hint, zoom lens, mode, level map, pause, restart, mute).
export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function buildHud(root, handlers) {
  root.innerHTML = `
    <div class="brand"><b>☀ SUNRISE SAFARI</b><span>SPOT THE DIFFERENCE</span></div>
    <div class="chip left"><small>LEFT TO FIND</small><b id="hudLeft">7</b></div>
    <div class="chip" id="hudTimeChip"><small id="hudTimeLabel">TIME</small><b id="hudTime">2:30</b></div>
    <div class="chip"><small>SCORE</small><b id="hudScore">0</b></div>
    <div class="chip"><small>COMBO</small><b id="hudCombo">×1</b></div>
    <div id="progressWrap"><small id="hudLevel">LEVEL 1 · SAVANNA SUNRISE</small>
      <div id="progressBar"><div id="progressFill"></div></div></div>
    <button id="btnHint" title="Hint (H)">💡 Hint ×3</button>
    <button id="btnZoom" title="Zoom lens (Z)">🔍 Zoom</button>
    <button id="btnMode" title="Timed / Relax mode">⏱ Timed</button>
    <button id="btnDaily" title="Daily challenge">📅 Daily</button>
    <button id="btnMap" title="Level map">★ Map</button>
    <button id="btnPause" title="Pause (P)">❚❚</button>
    <button id="btnRestart" title="Restart level (R)">↻</button>
    <button id="btnMute" title="Sound on/off">♪</button>`;
  const el = (id) => root.querySelector(`#${id}`);
  el('btnHint').addEventListener('click', handlers.onHint);
  el('btnZoom').addEventListener('click', handlers.onZoom);
  el('btnMode').addEventListener('click', handlers.onMode);
  el('btnDaily').addEventListener('click', handlers.onDaily);
  el('btnMap').addEventListener('click', handlers.onMap);
  el('btnPause').addEventListener('click', handlers.onPause);
  el('btnRestart').addEventListener('click', handlers.onRestart);
  el('btnMute').addEventListener('click', handlers.onMute);
  return {
    update(state) {
      el('hudLeft').textContent = String(state.left);
      el('hudTime').textContent = state.mode === 'relax' ? '∞' : formatTime(state.timeLeft);
      el('hudTimeLabel').textContent = state.mode === 'relax' ? 'RELAX' : 'TIME';
      el('hudTimeChip').classList.toggle('warn', state.mode === 'timed' && state.timeLeft <= 20 && !state.over);
      el('hudScore').textContent = String(state.score);
      el('hudCombo').textContent = `×${Math.max(1, state.combo)}`;
      el('hudLevel').textContent =
        `${state.daily ? 'DAILY · ' : ''}LV${state.levelIndex + 1} ${state.sceneName.toUpperCase()} ${state.found}/${state.total}`;
      el('progressFill').style.width = `${state.total ? (state.found / state.total) * 100 : 0}%`;
      el('btnHint').textContent = `💡 Hint ×${state.hintsLeft}`;
      el('btnHint').disabled = state.hintsLeft <= 0 || state.over;
      el('btnZoom').classList.toggle('on', state.zoomOn);
      el('btnMode').textContent = state.mode === 'timed' ? '⏱ Timed' : '🌿 Relax';
      el('btnPause').textContent = state.paused ? '▶' : '❚❚';
      el('btnMute').textContent = state.muted ? '♪̸' : '♪';
    },
  };
}
