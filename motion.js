(() => {
  const page = document.documentElement;
  const progress = document.createElement('div');
  progress.className = 'read-line';
  progress.setAttribute('aria-hidden', 'true');
  document.querySelector('header').append(progress);
  let frame = 0;
  function paintProgress() {
    frame = 0;
    const distance = page.scrollHeight - innerHeight;
    const portion = distance > 0 ? Math.max(0, Math.min(scrollY / distance, 1)) : 0;
    progress.style.transform = 'scaleX(' + portion + ')';
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paintProgress);
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(document.body);
  schedule();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Map();
  const easing = getComputedStyle(page).getPropertyValue('--ease').trim();
  function enter(target, from, duration, delay = 0) {
    if (reduce.matches || !target.animate || matchMedia('print').matches) return;
    active.get(target)?.cancel();
    const animation = target.animate([from, {opacity:1,transform:'none',clipPath:'inset(0 -20% -15% -20%)'}],
      {duration,delay,easing,fill:'backwards'});
    active.set(target, animation);
    animation.onfinish = () => active.delete(target);
  }
  function cancel() {
    for (const fx of active.values()) fx.cancel();
    active.clear();
  }
  reduce.addEventListener('change',cancel);
  addEventListener('beforeprint',cancel);
  const reveals = new IntersectionObserver(entries => {
    const sequence = new Map();
    for (const item of entries) {
      if (!item.isIntersecting) continue;
      const el = item.target;
      reveals.unobserve(el);
      const group = el.parentElement;
      const index = sequence.get(group) || 0;
      sequence.set(group, index + 1);
      const delay = Math.min(index,5) * 55;
      if (el.matches('h2')) {
        enter(el,{opacity:.2,transform:'translateX(-22px)',clipPath:'inset(0 100% -15% -20%)'},740);
      } else if (el.matches('article')) {
        enter(el,{opacity:0,transform:'translateY(34px)'},760,delay);
        enter(el.querySelector('img'),{opacity:.15,transform:'scale(.9) translateY(12px)'},900,delay+60);
      } else if (el.closest('.rules')) {
        const offset = el.closest('.rules > div').previousElementSibling ? 18 : -18;
        enter(el,{opacity:0,transform:'translateX('+offset+'px)'},570,delay);
      } else {
        enter(el,{opacity:0,transform:'translateY(20px) scale(.96)'},560,delay);
      }
    }
  },{rootMargin:'0px 0px -3% 0px'});
  document.querySelectorAll('h2, article, .rules li, .ban-group h3, .ban-group li').forEach(el => reveals.observe(el));

  const character = document.querySelector('#character');
  new MutationObserver(() => {
    enter(character,{opacity:0,transform:'translateX(12px)'},230);
    enter(document.querySelector('.counter b'),{opacity:0,transform:'translateY(6px)'},180);
  }).observe(character,{childList:true});
  const search = document.querySelector('.search input');
  let previous = [];
  function positions() {
    return [...document.querySelectorAll('.ban-group li')].filter(el=>el.offsetWidth)
      .map(el=>[el,el.getBoundingClientRect()]);
  }
  function remember() {previous = reduce.matches ? [] : positions()}
  function reposition() {
    if (reduce.matches) return;
    const old = new Map(previous);
    for (const [el,rect] of positions()) {
      reveals.unobserve(el);
      const prev = old.get(el);
      const x = prev ? Math.max(-55,Math.min(55,prev.left - rect.left)) : 0;
      const y = prev ? Math.max(-35,Math.min(35,prev.top - rect.top)) : 12;
      if (x || y) enter(el,{opacity:prev?.width ? .65 : 0, transform:'translate('+x+'px,'+y+'px)'},240);
    }
    previous = [];
  }
  for(const [el,type] of [[search,'input'],[document.querySelector('#reset'),'click']]) {
    el.addEventListener(type,remember,true);
    el.addEventListener(type,reposition);
  }
})();
