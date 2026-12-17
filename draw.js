'use strict';
const midblitzDraw = (() => {
  // Team numbers are stable across the draw, the result API and the organizer's directory.
  const teams = [
    null, ['НАШАRUSSIA',9800], ['Кохма прайм',9900], ['пашибники',8500], ['массивные',4000],
    ['ЭкZотики',5000], ['Furia Team',4000], ['Пати Дуо',1700], ['W Team',7000],
    ['Bubabzov',3600], ['chenmoggers',5000], ['slaviki team',3700], ['Predators',9200],
    ['Team Raki',9500], ['Вериteam',10000], ['Elya team',4700], ['Teen spirit',2045]
  ];
  // Adjacent ratings minimize the total first-round gap. The two top pairs are in opposite halves.
  const draw = [[14,2],[12,3],[5,15],[11,9],[1,13],[8,10],[4,6],[16,7]];
  const rounds = ['1/8 финала','Четвертьфиналы','Полуфиналы','Финал'];
  const tabs = ['1/8','1/4','1/2','Финал'];
  const roundOf = n => n <= 8 ? 0 : n <= 12 ? 1 : n <= 14 ? 2 : 3;
  const parentOf = n => n < 15 ? 9 + Math.floor((n - 1) / 2) : 0;
  const sources = n => [n * 2 - 17, n * 2 - 16];
  const seats = (n, winners) => n <= 8 ? draw[n - 1] : sources(n).map(k => winners[k - 1]);
  const rating = id => teams[id][1].toLocaleString('ru-RU');
  const config = window.midblitzS1 || {};
  const local = location.hostname === '127.0.0.1' && config.url === location.origin;
  const enabled = local || (/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(config.url) &&
    /^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.publishableKey));
  function valid(data) {
    if (!data || !Number.isSafeInteger(data.version) || data.version < 0 ||
        !Array.isArray(data.winners) || data.winners.length !== 15) return false;
    return data.winners.every((winner,i) => {
      const pair = seats(i+1,data.winners);
      return winner === null || (pair.every(Boolean) && pair.includes(winner));
    });
  }
  return {teams,draw,rounds,tabs,roundOf,parentOf,sources,seats,rating,valid,config,local,enabled};
})();

function watchDraw(request,accept,status,onSync = () => {}) {
  const {config,local,enabled} = midblitzDraw;
  // Supabase Realtime carries only public match results. REST catches missed updates on reconnect.
  let socket, heartbeat, reconnect, poll, listening = false, running = false, loading = false;
  async function refresh() {
    if (!running || loading) return;
    loading = true;
    clearTimeout(poll);
    try {
      const data = await request('mb_s1_draw?id=eq.1&select=version,winners');
      accept(data[0]);
      status(true,listening);
    } catch { status(false); }
    finally {
      loading = false;
      if (running) poll = setTimeout(refresh,local ? 1000 : listening ? 30000 : 5000);
    }
  }
  function connect() {
    if (!running || local || socket) return;
    const ws = new WebSocket(config.url.replace('https:','wss:') +
      '/realtime/v1/websocket?apikey=' + encodeURIComponent(config.publishableKey) + '&vsn=1.0.0');
    socket = ws;
    let ref = 0, lastReply = Date.now();
    const send = (topic,event,payload) => ws.send(JSON.stringify({topic,event,payload,ref:String(++ref)}));
    ws.onopen = () => {
      send('realtime:midblitz-s1','phx_join',{config:{
        broadcast:{ack:false,self:false},presence:{key:''},private:false,
        postgres_changes:[{event:'UPDATE',schema:'public',table:'mb_s1_draw'}]
      }});
      heartbeat = setInterval(() => {
        if (Date.now() - lastReply > 55000) return ws.close();
        if (ws.readyState === WebSocket.OPEN) send('phoenix','heartbeat',{});
      },22000);
    };
    ws.onmessage = event => {
      if (ws !== socket) return;
      try {
        const msg = JSON.parse(event.data);
        lastReply = Date.now();
        if (msg.event === 'phx_error' || msg.event === 'phx_close' ||
            msg.payload?.status === 'error') return ws.close();
        if (msg.event === 'system' && msg.payload?.extension === 'postgres_changes' && msg.payload.status === 'ok') {
          listening = true;
          refresh();
        }
        if (msg.event === 'postgres_changes') {
          const data = msg.payload?.data;
          if (data?.table !== 'mb_s1_draw' || data?.schema !== 'public' || data?.record?.id !== 1) return;
          accept(data.record);
          status(true,listening);
        }
      } catch { refresh(); }
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      clearInterval(heartbeat);
      socket = null;
      listening = false;
      if (running) {
        refresh();
        reconnect = setTimeout(connect,10000 + Math.random()*5000);
      }
    };
  }
  function sync() {
    if (!enabled) return;
    onSync();
    running = !document.hidden && navigator.onLine;
    if (running) {
      refresh();
      connect();
    } else {
      clearTimeout(poll);
      clearTimeout(reconnect);
      socket?.close();
      if (!navigator.onLine) status(false);
    }
  }
  if (enabled) {
    addEventListener('online',sync);
    addEventListener('offline',sync);
    document.addEventListener('visibilitychange',sync);
    addEventListener('pagehide',() => {
      running = false;
      clearTimeout(poll);
      clearTimeout(reconnect);
      socket?.close();
    });
    addEventListener('pageshow',sync);
    sync();
  }
  return refresh;
}
