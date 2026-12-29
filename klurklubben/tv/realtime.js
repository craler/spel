'use strict';

// Supabase Realtime Broadcast, protokoll 1.0.0. Samma publika projektnyckel som i spelhörnan.
// Ingen inloggning, prenumeration på tabeller eller lagring av spel i databasen.
const TVWire = (() => {
  const endpoint = 'wss://lcnyzjuehtmqnbyyltqh.supabase.co/realtime/v1/websocket?apikey=sb_publishable_GNuIC6yLUsEjypuHn4mzGg_aVqgZODl&vsn=1.0.0';
  const event = 'klur-v1';

  function connect(code, {receive, ready, status}, demo = false) {
    const prefix = 'realtime:klur-tv-' + code;
    const topic = id => id ? prefix + '-' + id : prefix;
    const channels = new Map();
    let socket, retry, watchdog, heartbeat, stopped = false, tries = 0, serial = 0, awaiting;
    const ref = () => String(++serial);

    function sendFrame(channel, event, payload, id = ref(), join_ref) {
      if (socket?.readyState !== 1) return false;
      socket.send(JSON.stringify({topic:channel,event,payload,ref:id,join_ref}));
      return true;
    }
    function join(id, channel) {
      if (demo) {
        channel.live = true;
        queueMicrotask(() => { if (!stopped && channels.has(id)) ready(id); });
        return;
      }
      if (socket?.readyState !== 1) return;
      channel.ref = ref();
      sendFrame(topic(id), 'phx_join', {config:{
        broadcast:{ack:false,self:false}, presence:{enabled:false,key:''},
        postgres_changes:[], private:false
      }}, channel.ref, channel.ref);
      channel.timer = setTimeout(reset,10000);
    }
    function listen(id = '') {
      if (channels.has(id)) return;
      const ch = {live:false};
      channels.set(id,ch);
      join(id,ch);
    }
    function leave(id) {
      const ch = channels.get(id);
      if (!ch) return;
      channels.delete(id);
      clearTimeout(ch.timer);
      if (!demo) sendFrame(topic(id),'phx_leave',{},ref(),ch.ref);
    }
    function send(id, data) {
      const ch = channels.get(id);
      if (!ch?.live || stopped) return false;
      if (demo) {
        parent.postMessage({klurDemo:1,id,data},'*');
        return true;
      }
      return sendFrame(topic(id),'broadcast',{type:'broadcast',event,payload:data},ref(),ch.ref);
    }
    function local(e) {
      if (e.source === parent && e.data?.klurDemo === 1 && channels.has(e.data.id)) receive(e.data.id,e.data.data);
    }
    function incoming(e) {
      if (typeof e.data !== 'string' || e.data.length > 20000) return;
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m?.topic === 'phoenix' && m.ref === awaiting) { awaiting = null; return; }
      if (typeof m?.topic !== 'string' || !m.topic.startsWith(prefix)) return;
      const id = m.topic === prefix ? '' : m.topic.slice(prefix.length+1);
      const ch = channels.get(id);
      if (!ch || m.topic !== topic(id)) return;
      if (m.event === 'phx_reply' && m.ref === ch.ref) {
        if (m.payload?.status !== 'ok') { reset(); return; }
        clearTimeout(ch.timer);
        ch.live = true;
        if (!id) { tries = 0; status(true); }
        ready(id);
      } else if (m.event === 'phx_error' || m.event === 'phx_close' ||
                 (m.event === 'system' && m.payload?.status === 'error')) {
        reset();
      } else if (m.event === 'broadcast' && m.payload?.event === event && ch.live && m.payload.payload) {
        receive(id,m.payload.payload);
      }
    }
    function disconnect() {
      clearTimeout(retry);
      clearTimeout(watchdog);
      clearInterval(heartbeat);
      for (const ch of channels.values()) { ch.live = false; clearTimeout(ch.timer); }
      if (socket) {
        socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
        socket.close();
        socket = null;
      }
    }
    function reset() {
      if (stopped || demo) return;
      disconnect();
      status(false);
      retry = setTimeout(open, Math.min(8000,500 * 2 ** Math.min(tries++,4)) + Math.random()*500);
    }
    function open() {
      if (stopped || demo) return;
      disconnect();
      try { socket = new WebSocket(endpoint); } catch { reset(); return; }
      watchdog = setTimeout(reset,10000);
      socket.onopen = () => {
        clearTimeout(watchdog);
        awaiting = null;
        for (const [id,ch] of channels) join(id,ch);
        heartbeat = setInterval(() => {
          if (awaiting) { reset(); return; }
          awaiting = ref();
          sendFrame('phoenix','heartbeat',{},awaiting);
        },18000);
      };
      socket.onmessage = incoming;
      socket.onerror = socket.onclose = reset;
    }
    function close() {
      stopped = true;
      disconnect();
      window.removeEventListener('online', open);
      window.removeEventListener('message', local);
    }
    listen();
    if (demo) {
      window.addEventListener('message', local);
      queueMicrotask(() => !stopped && status(true));
    } else {
      window.addEventListener('online', open);
      open();
    }
    return {listen,leave,send,close,open,live:id => !!channels.get(id)?.live};
  }
  return {connect};
})();
