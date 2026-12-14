'use strict';
(() => {
  const track = document.querySelector('#theme');
  const speech = document.querySelector('#hero-voice');
  const button = document.querySelector('#sound');
  const slider = document.querySelector('#level');
  const panel = document.querySelector('#audio-panel');
  let desired = true, level = 34, waiting = false, duck = false;
  let request = 0, fade, hideTimer;
  try {
    desired = localStorage.getItem('midblitz-sound') !== 'off';
    const saved = Number(localStorage.getItem('midblitz-volume'));
    if (saved > 0 && saved <= 100) level = saved;
  } catch {}
  function save() {
    try {
      localStorage.setItem('midblitz-sound', desired ? 'on' : 'off');
      localStorage.setItem('midblitz-volume', String(level));
    } catch {}
  }
  function update() {
    const on = desired && !track.paused && !track.error;
    const label = on ? 'Выключить музыку' : 'Включить музыку';
    button.classList.toggle('on', on);
    button.setAttribute('aria-label', label);
    button.title = label + ' · First Light Particles';
    slider.value = desired ? level : 0;
    slider.setAttribute('aria-valuetext', slider.value + '%');
    slider.style.setProperty('--amount', slider.value + '%');
  }
  function volume(smooth = false) {
    cancelAnimationFrame(fade);
    const target = level / 100 * (duck ? .22 : 1);
    if (!smooth || document.hidden) { track.volume = target; return; }
    const start = performance.now(), initial = track.volume;
    function tick(t) {
      const k = Math.min(1, Math.max(0, (t - start) / 300));
      track.volume = initial + (target - initial) * k;
      if (k < 1) fade = requestAnimationFrame(tick);
    }
    fade = requestAnimationFrame(tick);
  }
  function stop() {
    request++;
    waiting = false;
    track.pause();
    update();
  }
  async function start(manual = false) {
    if (!desired || document.hidden) return;
    const token = ++request;
    waiting = false;
    if (track.error) track.load();
    volume();
    try {
      await track.play();
    } catch (error) {
      if (token !== request) return;
      waiting = error.name === 'NotAllowedError';
      if (manual) {
        notify(waiting ? 'Браузер заблокировал звук. Проверьте разрешения сайта.' :
          'Музыка не загрузилась. Нажмите на значок звука ещё раз.');
      }
    }
    update();
  }
  function unlock(event) {
    if (!waiting || !desired || panel.contains(event.target) || !event.isTrusted ||
        event.altKey || event.ctrlKey || event.metaKey || event.key === 'Escape') return;
    start();
  }
  // An intentional mute persists. Browser policy blocking initial playback does not count as a mute.
  document.addEventListener('click',unlock,true);
  document.addEventListener('keydown',unlock,true);
  function showVolume() {
    if (!matchMedia('(max-width:1000px)').matches) return;
    panel.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(()=>panel.classList.remove('show'),3000);
  }
  document.addEventListener('pointerdown', event=>{
    if (!panel.contains(event.target)) panel.classList.remove('show');
  });
  button.onclick = () => {
    desired = track.paused || !desired;
    if (desired) start(true);
    else stop();
    save();
    showVolume();
  };
  slider.addEventListener('input',()=>{
    showVolume();
    const amount = Number(slider.value);
    desired = amount > 0;
    if (desired) {
      level = amount;
      volume();
      if (track.paused) start(true);
    } else stop();
    update();
    save();
  });
  for (const event of ['play','playing','pause','error']) track.addEventListener(event,update);
  for (const event of ['playing','pause','ended','error']) speech.addEventListener(event,()=>{
    duck = !speech.paused && !speech.ended && !speech.error;
    volume(true);
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) stop();
    else if (desired) start();
  });
  addEventListener('pagehide',stop);
  addEventListener('pageshow',e=>{ if(e.persisted && desired) start(); });
  update();
  if (desired) start();
})();
