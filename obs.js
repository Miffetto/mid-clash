(() => {
  'use strict';
  const {teams,rounds,seats,roundOf,parentOf,rating,valid,config,enabled} = midblitzDraw;
  const get = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const slots = [], lines = [], stages = [];
  let version = -1, winners = Array(15).fill(null), active = true;
  function fit() {
    document.documentElement.style.setProperty('--scale',Math.min(innerWidth/1920,innerHeight/1080));
  }
  fit();
  addEventListener('resize',fit);
  function node(parent,cls,text,tag = 'div') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function animate(el,frames,duration,delay = 0) {
    if (active && !reduce.matches) el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.7,.2,1)'});
  }
  function enter() {
    slots.forEach((slot,n) => animate(slot,[{opacity:0,transform:'translateX(-22px)'},{opacity:1,transform:'none'}],480,n*48));
    animate(get('wires'),[{opacity:0},{opacity:1}],650,280);
  }
  function center(n) {
    const r = roundOf(n);
    return (n - [1,9,13,15][r] + .5)*104*2**r;
  }
  for (const title of rounds) {
    const stage = node(get('stages'),'stage',title);
    node(stage,'','', 'small');
    stages.push(stage);
  }
  for (let n=1;n<=15;n++) {
    const x = roundOf(n)*462, y = center(n);
    const slot = slots[n] = node(get('grid'),n===15?'match final':'match','');
    slot.style.left = x+'px';
    slot.style.top = (y-45)+'px';
    node(slot,'serial',String(n).padStart(2,'0'));
    node(slot,'team','');
    node(slot,'team','');
    if (n===15) continue;
    const line = lines[n] = document.createElementNS('http://www.w3.org/2000/svg','path');
    const sign = n%2 ? 1 : -1;
    const end = center(parentOf(n))-22*sign;
    line.setAttribute('d','M'+(x+366)+' '+y+' h36 q12 0 12 '+12*sign+' V'+(end-12*sign)+' q0 '+12*sign+' 12 '+12*sign+' h36');
    get('wires').append(line);
  }
  function render(data) {
    if (!valid(data)) throw Error('Invalid draw');
    if (data.version<=version) return;
    const first = version<0, previous = winners;
    version = data.version;
    winners = data.winners;
    const count = winners.filter(Boolean).length;
    get('score').textContent = count+' из 15 матчей';
    const current = roundOf(winners.indexOf(null)<0 ? 15 : winners.indexOf(null)+1);
    stages.forEach((stage,i) => {
      const start = [0,8,12,14][i], total = 8>>i;
      stage.lastChild.textContent = winners.slice(start,start+total).filter(Boolean).length+' / '+total;
      if (!first && i===current && !stage.classList.contains('current')) animate(stage,[{transform:'translateY(8px)',opacity:.3},{transform:'none',opacity:1}],600);
      stage.classList.toggle('current',i===current);
    });
    slots.forEach((slot,n) => {
      const win = winners[n-1], changed = !first && win && win!==previous[n-1];
      seats(n,winners).forEach((id,i) => {
        const row = slot.children[i+1];
        const state = !id?'pending':!win?'':id===win?'won':'lost';
        const signature = id+'/'+state;
        if (row.dataset.state===signature) return;
        row.dataset.state = signature;
        row.className = 'team '+state;
        row.textContent = id?teams[id][0]:'Победитель №'+(2*n-17+i);
        if (id) node(row,'',rating(id),'small');
        if (first) return;
        row.getAnimations().forEach(a=>a.cancel());
        if (state==='won') animate(row,[{filter:'brightness(1.85)'},{filter:'none'}],900);
        else if (state==='lost') animate(row,[{opacity:1},{opacity:.48}],650);
        else if (id) animate(row,[{opacity:0,transform:'translateX(-13px)'},{opacity:1,transform:'none'}],400,480);
      });
      if (lines[n]) {
        lines[n].classList.toggle('advanced',!!win);
        if (changed) {
          const length = lines[n].getTotalLength();
          animate(lines[n],[{strokeDasharray:String(length),strokeDashoffset:length},{strokeDasharray:String(length),strokeDashoffset:0}],600);
        }
      }
    });
    const champ = winners[14];
    get('champ').hidden = !champ;
    get('champ').lastChild.textContent = champ?teams[champ][0]:'';
    if (champ && champ!==previous[14]) {
      animate(get('stone'),[{filter:'none'},{filter:'brightness(1.7) drop-shadow(0 0 32px #ff725e)'},{filter:'none'}],1300);
      animate(get('champ'),[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],750,300);
    }
  }
  const canvas = document.querySelector('canvas'), image = new Image();
  let draw, frame;
  function spin(time) {
    const t = time/1000;
    draw(680,.13*Math.sin(.63*t),.08*Math.cos(t),.027*Math.sin(t),t);
    if (active && !reduce.matches) frame = requestAnimationFrame(spin);
  }
  image.onload = () => {
    try { draw = makeRuby(canvas,image); } catch { return; }
    if (!draw) return;
    canvas.hidden = false;
    get('stone').firstElementChild.style.visibility = 'hidden';
    spin(performance.now());
  };
  image.src = 'assets/ruby.webp';
  async function read(endpoint) {
    const res = await fetch(config.url+'/rest/v1/'+endpoint,{
      headers:{apikey:config.publishableKey},credentials:'omit',cache:'no-store',
      redirect:'error',signal:AbortSignal.timeout(10000)
    });
    if (!res.ok) throw Error('Draw unavailable');
    return res.json();
  }
  function status(connected,listening) {
    get('status').classList.toggle('online',connected);
    get('status').textContent = !connected?'Нет связи':winners[14]?'Завершён':listening?'LIVE':'Обновление';
  }
  render({version:0,winners});
  version = -1;
  if (enabled) get('score').textContent = '';
  enter();
  const refresh = watchDraw(read,render,status);
  if (!enabled) get('status').textContent = 'Жеребьёвка';
  function show(visible) {
    active = visible;
    cancelAnimationFrame(frame);
    if (!active) return;
    if (draw) spin(performance.now());
    enter();
    if (enabled) refresh();
  }
  addEventListener('obsSourceActiveChanged',e=>show(e.detail.active));
  document.addEventListener('visibilitychange',()=>show(!document.hidden));
})();
