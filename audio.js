'use strict';
// Native <details> opens the player even when the app or its scripts fail.
(() => {
  const panel = document.getElementById('audio-panel');
  const trigger = document.getElementById('sound');
  const player = document.getElementById('player');
  const track = document.getElementById('first').cloneNode(false);
  function fold() {
    panel.open = false;
    trigger.focus({preventScroll:true});
  }
  function load() {
    if (!player.firstElementChild) player.append(track.cloneNode(false));
  }
  panel.addEventListener('toggle', () => {
    if (panel.open) load();
  });
  document.getElementById('fold').addEventListener('click', fold);
  document.getElementById('stop').addEventListener('click', () => {
    player.replaceChildren();
    fold();
  });
  document.getElementById('retry').addEventListener('click', () => {
    player.replaceChildren();
    load();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.open) fold();
  });
  document.addEventListener('click', event => {
    if (!panel.contains(event.target)) panel.open = false;
  });
  document.addEventListener('focusin', event => {
    if (!panel.contains(event.target)) panel.open = false;
  });
})();
