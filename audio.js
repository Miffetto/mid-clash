'use strict';
// Load the official Bandcamp player on demand. Folding keeps the session alive.
const sound = $('#sound');
const music = $('#music');
const player = $('#player');
function showMusic(open) {
  if (open && !player.firstChild) {
    const frame = document.createElement('iframe');
    frame.id = 'first';
    frame.title = 'First Blood — Valve Studio Orchestra';
    frame.src = 'https://bandcamp.com/EmbeddedPlayer/track=3651986135/size=large/bgcol=333333/linkcol=ff706d/tracklist=false/artwork=small/transparent=true/';
    player.append(frame);
    sound.classList.add('loaded');
  }
  music.hidden = !open;
  sound.setAttribute('aria-expanded', String(open));
  sound.title = open ? 'Свернуть плеер' : 'Открыть First Blood';
}
sound.onclick = () => showMusic(music.hidden);
$('#fold').onclick = () => {
  showMusic(false);
  sound.focus();
};
$('#stop').onclick = () => {
  player.replaceChildren();
  sound.classList.remove('loaded');
  showMusic(false);
  sound.focus();
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !music.hidden) $('#fold').click();
});
document.addEventListener('click', event => {
  if (!music.hidden && !music.contains(event.target) && !sound.contains(event.target)) showMusic(false);
});
