(() => {
  'use strict';
  const {teams,draw,rounds,tabs,roundOf,parentOf,sources,seats,rating,valid,config,local,enabled} = midblitzDraw;
  const get = id => document.getElementById('br-' + id);
  const el = (tag, cls, label) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (label !== undefined) node.textContent = label;
    return node;
  };
  function button(cls, label, action) {
    const node = el('button', cls, label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function icon(path) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg'), p = document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('class','icon');
    svg.setAttribute('aria-hidden','true');
    p.setAttribute('d',path);
    svg.append(p);
    return svg;
  }
  const tree = get('tree'), dialog = get('dialog'), body = get('body');
  const login = get('login'), code = get('code');
  let state = {version:-1, winners:Array(15).fill(null)};
  let session = null, expiryTimer, saving = false, selectedTab = false;
  let dialogSerial = 0, editingVersion = null;
  const slots = [null], counters = [], stages = [], selectors = [];
  function select(index, manual = true) {
    if (manual) selectedTab = true;
    selectors.forEach((b, i) => {
      b.setAttribute('aria-pressed',String(i === index));
      stages[i].classList.toggle('br-active',i === index);
    });
  }
  function build() {
    let n = 1;
    rounds.forEach((name, i) => {
      const col = el('div','br-round'), stage = el('div','br-stage');
      col.id = 'br-round-' + i;
      const title = el('h3','br-stage-title',name);
      const count = el('span','br-score');
      counters.push(count);
      title.append(count);
      const tab = button('br-tab',tabs[i],() => {
        select(i);
        if (get('switch').getBoundingClientRect().top <= document.querySelector('header').offsetHeight + 2)
          get('switch').scrollIntoView({block:'start'});
      });
      tab.setAttribute('aria-label',name.startsWith(tabs[i]) ? name : tabs[i] + ' · ' + name);
      tab.setAttribute('aria-controls',col.id);
      selectors.push(tab);
      get('switch').append(tab);
      for (let j = 0; j < (8 >> i); j++,n++) {
        const slot = el('div','br-slot');
        slot.dataset.match = n;
        const match = el('div','br-match');
        match.setAttribute('role','group');
        match.setAttribute('aria-label','Матч №' + n);
        const serial = el('span','br-serial',String(n).padStart(2,'0'));
        serial.setAttribute('aria-hidden','true');
        const pair = el('div','br-pair');
        match.append(serial,pair);
        slot.append(match);
        if (i === 3) {
          const gem = el('div','br-gem');
          const ns = 'http://www.w3.org/2000/svg';
          const image = document.createElementNS(ns,'svg'), facet = document.createElementNS(ns,'use');
          image.setAttribute('viewBox','125 25 800 805');
          facet.setAttribute('href','#ruby');
          facet.setAttribute('clip-path','url(#cut)');
          image.append(facet);
          gem.setAttribute('aria-hidden','true');
          gem.append(image);
          slot.prepend(gem);
          const champion = el('div','br-champion');
          champion.id = 'br-champion';
          champion.setAttribute('aria-live','polite');
          slot.append(champion);
        }
        slots.push({slot,pair,match});
        stage.append(slot);
        get('track').append(el('i'));
      }
      col.append(title,stage);
      stages.push(col);
      tree.append(col);
    });
    select(0,false);
  }
  function jump(n) {
    if (dialog.open) dialog.close();
    select(roundOf(n));
    const {match} = slots[n];
    match.scrollIntoView({block:'center'});
    match.querySelector('button')?.focus({preventScroll:true});
  }
  function renderTeam(n, pair, id, index, winner) {
    if (!id) {
      const source = sources(n)[index];
      const hint = button('br-empty','Победитель №' + source,() => jump(source));
      hint.setAttribute('aria-label',hint.textContent + '. Перейти к матчу №' + source);
      hint.prepend(icon('M4 12h16'));
      return hint;
    }
    const name = teams[id][0], row = el('div','br-side');
    row.dataset.team = id;
    const canPick = session && pair.every(Boolean);
    const team = button('br-team','',() => canPick ? result(n,id) : details(id));
    const status = winner === id ? 'Победитель' : winner ? 'Поражение' : 'Матч №' + n;
    const action = canPick ? 'Управлять результатом' : 'Путь команды';
    const label = el('span','br-name',name);
    if (winner === id) {
      row.classList.add('br-won');
      label.append(icon('m5 12 4 4 10-10'));
    } else if (winner) row.classList.add('br-lost');
    team.append(label,el('span','br-mmr',rating(id)),el('span','br-sr',' MMR. ' + status + '. ' + action));
    row.append(team);
    if (session) {
      const chat = button('br-chat','',() => contacts(id));
      chat.setAttribute('aria-label','Контакты в Telegram · ' + name);
      chat.title = 'Связаться с командой';
      chat.append(icon('M21 3 3 10.5l7 3L13 21l8-18ZM10 13.5 21 3'));
      row.append(chat);
    }
    return row;
  }
  function render(force = false) {
    const {winners} = state;
    const first = winners.indexOf(null);
    if (!selectedTab) select(first === -1 ? 3 : roundOf(first + 1),false);
    const pending = [0,0,0,0];
    for (let n=1; n<=15; n++) {
      const {slot,pair,match} = slots[n];
      const ids = seats(n,winners), winner = winners[n - 1];
      if (!winner) pending[roundOf(n)]++;
      const signature = ids.join(',') + '/' + winner;
      if (!force && slot.dataset.result === signature) continue;
      slot.dataset.result = signature;
      slot.classList.toggle('br-done',!!winner);
      match.classList.toggle('br-wait',ids.every(id => !id));
      pair.replaceChildren(...ids.map((id,i) => renderTeam(n,ids,id,i,winner)));
    }
    counters.forEach((node,i) => {
      const total = 8 >> i;
      node.textContent = (total - pending[i]) + ' / ' + total;
    });
    const count = winners.filter(Boolean).length;
    get('count').textContent = count + ' из 15 матчей';
    [...get('track').children].forEach((tick,i) => tick.classList.toggle('br-tick',i < count));
    const champ = get('champion');
    champ.hidden = !winners[14];
    if (winners[14]) {
      champ.replaceChildren(el('span','','Чемпион MIDBLITZ S1'),el('strong','',teams[winners[14]][0]));
    } else champ.replaceChildren();
    tree.classList.toggle('br-ended',!!winners[14]);
    get('mode').hidden = !session;
    login.hidden = !!session;
    document.querySelector('#br-access .br-logout').hidden = !session;
  }
  function path(n) {
    for (let i=1;i<=15;i++) slots[i].slot.classList.remove('br-route');
    for (let i=n;i;i=parentOf(i)) slots[i].slot.classList.add('br-route');
  }
  tree.addEventListener('pointerover',e => {
    if (e.pointerType === 'mouse') path(Number(e.target.closest('.br-match')?.parentNode.dataset.match));
  });
  tree.addEventListener('pointerleave',() => path(0));
  tree.addEventListener('focusin',e => path(Number(e.target.closest('.br-slot')?.dataset.match)));
  tree.addEventListener('focusout',() => path(0));

  function show(tag,title) {
    editingVersion = null;
    get('d-tag').textContent = tag;
    get('d-title').textContent = title;
    get('response').textContent = '';
    body.replaceChildren();
    dialog.showModal();
    return ++dialogSerial;
  }
  dialog.addEventListener('close',() => {
    dialogSerial++;
    editingVersion = null;
    body.replaceChildren();
  });
  get('close').onclick = () => dialog.close();
  dialog.addEventListener('click',e => {
    const rect = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom)) dialog.close();
  });
  function details(id) {
    show('Путь команды · ' + rating(id) + ' MMR',teams[id][0]);
    const winners = state.winners;
    let m = draw.findIndex(pair => pair.includes(id)) + 1;
    while (m) {
      const game = m, winner = winners[m - 1];
      const opponent = seats(m,winners).find(other => other !== id);
      const row = button('br-link','',() => jump(game));
      row.append(el('span','',rounds[roundOf(m)] + ' · №' + m),
        el('strong','',opponent ? teams[opponent][0] : 'Соперник пока неизвестен'),
        el('span','',!winner ? 'К матчу ↗' : winner === id ? 'Победа' : 'Вылет'));
      body.append(row);
      if (winner !== id) break;
      m = parentOf(m);
    }
    if (!m) body.append(el('p','br-success','Чемпион MIDBLITZ S1'));
    else if (!winners[m-1] && parentOf(m)) {
      const next = parentOf(m);
      const other = sources(next).find(k => k !== m);
      body.append(el('p','','В случае победы — матч №' + next + ' ' +
        (winners[other-1] ? 'против ' + teams[winners[other-1]][0] : 'с победителем матча №' + other) + '.'));
    }
  }
  async function contacts(id) {
    if (!session) return;
    const serial = show('Telegram · Контакты команды',teams[id][0]);
    get('response').textContent = 'Загрузка…';
    try {
      const data = await call('contact',{p_token:session.token,p_team:id});
      if (serial !== dialogSerial || !session) return;
      if (data.error === 'session') return leave('Войдите заново');
      if (data.contacts?.length === 0) {
        get('response').textContent = 'Для этой команды нет действующих контактов.';
        return;
      }
      if (!data.contacts?.length) throw Error();
      const links = data.contacts.map(handle => {
        if (!/^[a-zA-Z0-9_]{5,32}$/.test(handle)) throw Error();
        const link = el('a','br-contact','@' + handle);
        link.href = 'https://t.me/' + handle;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.append(icon('M5 19 19 5M6 5h13v13'));
        return link;
      });
      get('response').textContent = '';
      body.replaceChildren(...links);
    } catch {
      if (serial === dialogSerial) get('response').textContent = 'Контакты недоступны. Попробуйте ещё раз.';
    }
  }
  function result(n,id) {
    if (!session || saving) return;
    const old = state.winners[n-1];
    const reset = old === id;
    show('Матч №' + n + ' · ' + rounds[roundOf(n)],reset ? 'Отменить результат?' :
      old ? 'Изменить победителя?' : 'Подтвердить победу?');
    editingVersion = state.version;
    const other = seats(n,state.winners).find(t => t !== id);
    body.append(el('p','',reset ? 'Матч вернётся в ожидание результата.' :
      teams[id][0] + (n === 15 ? ' выигрывает турнир. ' : ' проходит в матч №' + parentOf(n) + '. ') +
      teams[other][0] + ' выбывает.'));
    const cleared = [];
    for (let m=parentOf(n); m && state.winners[m-1]; m=parentOf(m)) cleared.push('№' + m);
    if (cleared.length) body.append(el('p','br-warning','Будут сброшены связанные результаты ' + cleared.join(', ') + '.'));
    body.append(button('br-action',reset ? 'Сбросить матч №' + n : 'Победа · ' + teams[id][0],
      () => save(n,reset ? null : id,editingVersion)));
    body.append(button('br-cancel','Назад',() => dialog.close()));
  }
  async function save(n,id,version) {
    if (!session || saving || version !== state.version) return;
    saving = true;
    const serial = dialogSerial, submit = body.querySelector('.br-action');
    submit.disabled = true;
    get('response').textContent = 'Сохраняем…';
    try {
      const data = await call('result',{p_token:session.token,p_match:n,p_winner:id,p_version:version});
      if (data.error === 'session') return leave('Войдите заново');
      if (data.error === 'conflict') {
        accept(data.state);
        if (serial === dialogSerial) dialog.close();
        notify('Сетка изменилась. Проверьте матч ещё раз.');
        return;
      }
      if (data.error || !valid(data.state)) throw Error();
      if (serial === dialogSerial) dialog.close();
      accept(data.state);
      notify(id ? 'Победа · ' + teams[id][0] : 'Результат отменён');
    } catch {
      if (serial === dialogSerial) {
        submit.disabled = false;
        get('response').textContent = 'Нет подтверждения от сервера. Проверьте связь и результат.';
      }
      refresh();
    } finally { saving = false; }
  }
  function leave(message = '') {
    const previous = session;
    session = null;
    clearTimeout(expiryTimer);
    if (dialog.open) dialog.close();
    body.replaceChildren();
    get('response').replaceChildren();
    code.value = '';
    get('feedback').textContent = message;
    render(true);
    if (previous) call('logout',{p_token:previous.token},true).catch(() => {});
  }
  for (const exit of document.querySelectorAll('.br-logout')) exit.onclick = () => leave('Вы вышли');
  login.onsubmit = async e => {
    e.preventDefault();
    if (!enabled || code.disabled || !/^[0-9]{5,6}$/.test(code.value)) return;
    setLogin(false,'Проверяем код…');
    try {
      const response = call('login',{p_code:code.value});
      code.value = '';
      const data = await response;
      if (data.error === 'limited') return setLogin(true,'Лимит попыток. Попробуйте позже.');
      if (data.error === 'invalid') return setLogin(true,'Неверный код');
      if (!/^[0-9a-f]{64}$/.test(data.token) || !(data.expires_in > 0)) throw Error();
      session = {token:data.token,until:Date.now() + data.expires_in*1000};
      expiryTimer = setTimeout(() => leave('Сеанс завершён'),data.expires_in*1000);
      setLogin(true,'');
      render(true);
      document.getElementById('bracket').scrollIntoView();
      refresh();
    } catch { setLogin(true,'Вход недоступен. Проверьте подключение.'); }
  };
  function setLogin(active,text) {
    get('feedback').textContent = text;
    code.disabled = login.querySelector('button').disabled = !active;
  }
  get('copy').onclick = async () => {
    const url = new URL('bracket.html',location.href);
    url.search = '';
    const target = location.protocol === 'file:' || local ? 'https://miffetto.github.io/mid-clash/bracket.html' : url.href;
    try {
      await navigator.clipboard.writeText(target);
      notify('Ссылка на сетку скопирована');
    } catch { prompt('Ссылка на сетку',target); }
  };
  async function request(endpoint, params, keepalive = false) {
    const headers = {apikey:config.publishableKey};
    if (params) headers['Content-Type'] = 'application/json';
    const res = await fetch(config.url + '/rest/v1/' + endpoint,{
      method:params ? 'POST' : 'GET',headers,body:JSON.stringify(params),cache:'no-store',
      credentials:'omit',redirect:'error',signal:AbortSignal.timeout(10000),keepalive
    });
    if (!res.ok) throw Error();
    return res.json();
  }
  const call = (name,params,keep) => request('rpc/mb_s1_' + name,params,keep);
  function accept(data) {
    if (!valid(data)) throw Error();
    if (data.version <= state.version) return;
    if (dialog.open && editingVersion !== null && !saving) {
      dialog.close();
      notify('Сетка обновилась. Проверьте матч ещё раз.');
    } else if (dialog.open && !session) dialog.close();
    state = data;
    render();
  }

  function status(connected,listening) {
    const label = get('status');
    label.dataset.online = String(connected && !local);
    label.textContent = !connected ? 'Нет связи' : local ? 'Локальная проверка' :
      state.winners[14] ? 'Завершён' : listening ? 'В сети' : 'Автообновление';
  }
  build();
  render(true);
  if (enabled) {
    setLogin(true,'');
    get('status').textContent = 'Подключение…';
    addEventListener('pagehide',() => {
      if (session) leave();
      code.value = '';
    });
  }
  const refresh = watchDraw(request,accept,status,() => {
    if (session && session.until <= Date.now()) leave('Сеанс завершён');
  });
})();
