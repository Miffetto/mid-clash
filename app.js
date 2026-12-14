'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const header = $('header');
const burger = $('#burger');
const links = all('nav a');
const sections = links.map(a => $(a.hash));

function menu(open) {
  header.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
}
burger.onclick = () => menu(!header.classList.contains('open'));
document.addEventListener('click', event => {
  if (!burger.contains(event.target)) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    menu(false);
    burger.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) menu(false);
});
function trackSection() {
  header.classList.toggle('solid', scrollY > 24);
  let current = sections.findLastIndex(section => section.getBoundingClientRect().top <= header.offsetHeight + 60);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = links.length - 1;
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', trackSection, {passive:true});
addEventListener('resize', trackSection);
trackSection();

const names = ['Juggernaut', 'Shadow Fiend', 'Lina'];
const covers = all('.art img');
let cover = 0;
function change(direction) {
  cover = (cover + direction + covers.length) % covers.length;
  covers.forEach((img,i) => img.classList.toggle('shown', i === cover));
  $('#character').textContent = names[cover];
  $('.counter b').textContent = '0' + (cover + 1);
  $('.counter i').style.setProperty('--fraction', (cover + 1) / covers.length);
}
$('#prev').onclick = () => change(-1);
$('#next').onclick = () => change(1);
let start;
$('#home').addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
},{passive:true});
$('#home').addEventListener('touchend', event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > Math.max(55, 2 * Math.abs(dy))) change(dx > 0 ? -1 : 1);
  start = null;
},{passive:true});
const sparks = $('#sparks');
for(let i = 0; i < 38; i++) {
  const spark = document.createElement('i');
  spark.style.cssText = 'left:' + Math.random()*98 + '%;top:' + (30 + Math.random()*66) +
    '%;width:' + (2 + Math.random()*7) + 'px;animation-duration:' + (4 + Math.random()*7) +
    's;animation-delay:-' + Math.random()*10 + 's';
  sparks.append(spark);
}
new IntersectionObserver(([entry]) => sparks.hidden = !entry.isIntersecting).observe($('#home'));

const input = $('.search input');
const groups = all('.ban-group');
const normalize = term => term.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'');
function filter() {
  const q = normalize(input.value);
  let found = 0;
  groups.forEach(group => {
    let count = 0;
    for (const item of group.querySelectorAll('li')) {
      item.hidden = !normalize(item.textContent).includes(q) && !normalize(item.dataset.alias).includes(q);
      if (!item.hidden) count++;
    }
    group.hidden = !count;
    group.querySelector('sup').textContent = count;
    found += count;
  });
  $('.result').textContent = !q ? '' : found ? 'Совпадений в бан-листе — ' + found :
    'Совпадений нет. Проверьте написание или введите название на английском.';
  $('#reset').hidden = !input.value;
  trackSection();
}
input.addEventListener('input', filter);
$('#reset').onclick = () => {
  input.value = '';
  filter();
  input.focus({preventScroll:true});
};
$('#print').onclick = () => window.print();
let savedQuery;
addEventListener('beforeprint', () => {
  savedQuery = input.value;
  input.value = '';
  filter();
});
addEventListener('afterprint', () => {
  input.value = savedQuery || '';
  filter();
});

let timeout;
function notify(text) {
  clearTimeout(timeout);
  const el = $('.notice');
  el.textContent = text;
  el.classList.add('active');
  timeout = setTimeout(() => el.classList.remove('active'), 2400);
}
$('#share').onclick = async () => {
  const url = location.protocol === 'file:' ? 'https://miffetto.github.io/mid-clash/' : location.href;
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      await navigator.share({title:document.title, url});
    } else {
      await navigator.clipboard.writeText(url);
      notify('Ссылка скопирована');
    }
  } catch (error) {
    if (error.name !== 'AbortError') prompt('Скопируйте ссылку', url);
  }
};

// Original ambient score. Start the audio graph only after an explicit click.
let audio, timer, step = 0;
const sound = $('#sound');
function score() {
  const now = audio.currentTime;
  const bass = [73.42, 65.41, 58.27, 55][Math.floor(step/4)%4];
  const note = [293.66,440,523.25,392,349.23,293.66,220,261.63][step%8];
  function voice(hz, length, volume, attack, type='sine', bend=1) {
    const wave = audio.createOscillator(), gain = audio.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(hz,now);
    wave.frequency.exponentialRampToValueAtTime(hz*bend,now+.25);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,now+length);
    wave.connect(gain).connect(audio.destination);
    wave.start(now);
    wave.stop(now+length);
  }
  if(step%4 === 0) {
    voice(bass,9,.12,.8,'triangle');
    voice(bass*1.5,8,.08,1.1);
  }
  if(step%2 === 0) voice(126,1.9,.13,.02,'sine',.36);
  voice(note,4,.034,.045);
  voice(note*2.002,2,.009,.025);
  step++;
}
sound.onclick = async () => {
  try {
    if (!audio) audio = new AudioContext();
    if (timer) {
      clearInterval(timer);
      timer = null;
      await audio.suspend();
    } else {
      await audio.resume();
      score();
      timer = setInterval(score, 1200);
    }
    sound.setAttribute('aria-pressed',String(!!timer));
    sound.title = timer ? 'Выключить музыку' : 'Включить музыку';
    notify(timer ? 'Музыка включена' : 'Музыка выключена');
  } catch { notify('Воспроизведение недоступно'); }
};
document.addEventListener('visibilitychange', () => {
  if (timer) document.hidden ? audio.suspend() : audio.resume();
});
