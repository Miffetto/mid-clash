'use strict';
(() => {
  const page = document.documentElement;
  const home = document.querySelector('#home');
  const jewel = home.querySelector('.jewel');
  const sun = home.querySelector('.sun');
  const beam = home.querySelector('.beam');
  const control = document.querySelector('#motion-toggle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const meter = document.createElement('span');
  meter.className = 'read-line';
  meter.setAttribute('aria-hidden', 'true');
  document.querySelector('header').append(meter);
  const ease = getComputedStyle(page).getPropertyValue('--ease').trim();
  const running = new Set();
  let stopped = false, inView = true, frame = 0;
  try { stopped = localStorage.getItem('midblitz-motion') === 'off'; } catch {}
  const enabled = () => !stopped && !reduce.matches && !matchMedia('print').matches;

  function tween(el, frames, duration, delay = 0) {
    if (!enabled() || !el?.animate) return;
    const fx = el.animate(frames, {duration,delay,easing:ease,fill:'backwards'});
    running.add(fx);
    fx.onfinish = fx.oncancel = () => running.delete(fx);
  }
  function cancel() {
    for (const fx of running) fx.cancel();
    running.clear();
  }

  // Draw only while the pointer is moving or the document is scrolling.
  const aim = {x:700,y:310,amount:0};
  const light = {...aim};
  function paint() {
    frame = 0;
    const progress = Math.max(0, Math.min(1, scrollY / Math.max(1,page.scrollHeight - innerHeight)));
    meter.style.transform = 'scaleX(' + progress + ')';
    if (!inView || !enabled() || document.hidden) return;
    const travel = Math.min(1,Math.max(0,scrollY / home.offsetHeight));
    for (const key of ['x','y','amount']) light[key] += (aim[key]-light[key]) * .125;
    sun.setAttribute('cx',light.x.toFixed(1));
    sun.setAttribute('cy',light.y.toFixed(1));
    sun.style.opacity = light.amount.toFixed(3);
    const shift = (light.x-486)*.025*light.amount;
    jewel.style.transform = 'translate3d(0,' + (travel * 40).toFixed(2) + 'px,0)';
    beam.style.translate = shift.toFixed(2) + 'px ' + (travel * 55).toFixed(2) + 'px';
    if (Math.abs(aim.amount-light.amount)>.002 || Math.abs(aim.x-light.x)>.4 || Math.abs(aim.y-light.y)>.4) schedule();
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  function target(event) {
    if (!enabled() || !inView || (!fine.matches && event.type==='pointermove')) return;
    const rect = jewel.getBoundingClientRect();
    aim.x = Math.min(928,Math.max(130,(event.clientX - rect.x)/rect.width*972));
    aim.y = Math.min(830,Math.max(70,(event.clientY - rect.y)/rect.height*941));
    aim.amount = event.clientX < rect.left ? .14 : .38;
    schedule();
  }
  function dim() { aim.amount=0; schedule(); }
  home.addEventListener('pointermove', target,{passive:true});
  home.addEventListener('pointerdown',target,{passive:true});
  home.addEventListener('pointerleave',dim);
  home.addEventListener('pointercancel',dim);
  home.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') dim(); });
  addEventListener('resize',schedule);
  addEventListener('scroll',schedule,{passive:true});
  function visibility() {
    home.classList.toggle('offstage',!inView || document.hidden);
    schedule();
  }
  document.addEventListener('visibilitychange',visibility);
  new ResizeObserver(schedule).observe(document.body);
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    visibility();
  }).observe(home);

  function sync() {
    control.hidden = reduce.matches;
    control.setAttribute('aria-pressed',String(stopped));
    control.title = control.ariaLabel = stopped ? 'Включить анимацию' : 'Остановить анимацию';
    page.classList.toggle('live', enabled());
    page.classList.toggle('quiet', !enabled());
    if (!enabled()) {
      cancel();
      aim.amount=light.amount=0;
      sun.style.opacity='0';
      jewel.style.transform=beam.style.translate='';
    }
    schedule();
  }
  control.onclick=()=>{
    stopped=!stopped;
    try { localStorage.setItem('midblitz-motion',stopped?'off':'on'); } catch {}
    sync();
  };
  reduce.addEventListener('change',sync);
  addEventListener('beforeprint',cancel);
  sync();

  const reveal = new IntersectionObserver(entries=>{
    const groups = new Map();
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el=entry.target;
      reveal.unobserve(el);
      if(!enabled()) continue;
      const index=groups.get(el.parentElement)||0;
      groups.set(el.parentElement,index+1);
      const delay=Math.min(index,5)*48;
      if(el.matches('.content')) {
        el.classList.add('lit');
      } else {
        const heading=el.matches('h2');
        tween(el,[
          {opacity:.08,transform:heading?'translateX(-20px)':'translateY(17px)'},
          {opacity:1,transform:'none'}
        ], heading?720:580,delay);
        if (el.matches('article')) {
          for (const line of el.querySelectorAll('.symbol > *')) {
            const size = line.getTotalLength();
            tween(line,[{strokeDasharray:size+'px',strokeDashoffset:size},{strokeDasharray:size+'px',strokeDashoffset:0}],1040,delay+80);
          }
        }
      }
    }
  },{rootMargin:'0px 0px -2% 0px'});
  document.querySelectorAll('.content, h2, .steps li, article, #mmr, .rules li, .ban-group h3, .ban-group li').forEach(el=>reveal.observe(el));
  const heroName=document.getElementById('hero-name');
  new MutationObserver(()=>{
    if(!document.getElementById('hero-dialog').open) return;
    for(const node of document.querySelectorAll('.hero-art,#hero-name,#hero-skills li')){
      tween(node,[{opacity:.15,transform:'translateY(6px)'},{opacity:1,transform:'none'}],340);
    }
  }).observe(heroName,{childList:true});
})();
