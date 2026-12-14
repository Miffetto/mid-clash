(() => {
  const button = document.querySelector('#sound');
  const volume = document.querySelector('#volume');
  const frame = document.querySelector('#player');
  const key = 'midblitz.volume';
  let widget, ready = false, playing = false, paused = false, retry = true;
  let reminder, pending = false;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null && /^\d{1,3}$/.test(saved)) volume.value = saved;
  } catch {}
  const level = () => Number(volume.value);
  function paint() {
    volume.parentElement.style.setProperty('--level', level() + '%');
    volume.setAttribute('aria-valuetext',level() + '%');
    volume.title = 'Громкость ' + level() + '%';
    button.setAttribute('aria-pressed',String(playing && !!level()));
    button.classList.toggle('loaded',playing && !!level());
    button.title = playing && level() ? 'Приостановить музыку' : 'Включить музыку';
  }
  function applyVolume() {
    paint();
    try { localStorage.setItem(key,volume.value); } catch {}
    if (ready) widget.setVolume(level());
  }
  function requestPlay(manual = false) {
    if (paused || !level() || playing) return;
    if (manual) {
      clearTimeout(reminder);
      reminder = setTimeout(() => {
        if (playing || paused) return;
        document.querySelector('#music').scrollIntoView({block:'center'});
        notify(ready ? 'Нажмите Play в плеере SoundCloud' : 'Если SoundCloud недоступен, откройте альбом на Bandcamp');
      },3500);
    }
    if (!ready) return;
    widget.setVolume(level());
    widget.play();
  }
  button.addEventListener('click', () => {
    retry = false;
    if (playing && level()) {
      paused = true;
      widget.pause();
    } else {
      paused = false;
      if (!level()) {
        volume.value = 22;
        applyVolume();
      }
      requestPlay(true);
    }
  });
  volume.addEventListener('input', () => {
    applyVolume();
    if (!level()) {
      pending = false;
      if (playing) widget.pause();
    } else if (!playing && !paused && !pending) {
      pending = true;
      requestPlay();
    }
  });
  volume.addEventListener('change', () => { pending = false; });
  function gesture(event) {
    if (!event.isTrusted || event.target.closest('.audio-controls') || !retry || playing || paused || !ready || !level()) return;
    retry = false;
    requestPlay();
  }
  document.addEventListener('click', gesture, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') gesture(event);
  },true);
  function init() {
    const events = SC.Widget.Events;
    widget = SC.Widget(frame);
    widget.bind(events.PLAY, () => {
      playing = true;
      retry = paused = pending = false;
      clearTimeout(reminder);
      widget.setVolume(level());
      paint();
    });
    widget.bind(events.PAUSE, () => {
      playing = false;
      paint();
    });
    widget.bind(events.ERROR, () => {
      playing = false;
      paint();
    });
    widget.bind(events.READY, () => {
      if (ready) return;
      ready = true;
      widget.setVolume(level());
      // Wait for SoundCloud to select Reborn and apply the volume before playing.
      if (!document.hidden) setTimeout(() => { if ((retry || reminder) && !document.hidden) requestPlay(); }, 600);
      else document.addEventListener('visibilitychange', () => requestPlay(), {once:true});
    });
  }
  paint();
  const api = document.createElement('script');
  api.src = 'https://w.soundcloud.com/player/api.js';
  api.onload = init;
  api.onerror = () => { button.title = 'Открыть плеер'; };
  document.head.append(api);
})();
