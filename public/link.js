import {estimate, now} from "./clock.js";

export function credentials(code) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const random = () => [...crypto.getRandomValues(new Uint8Array(6))]
    .map(n => alphabet[n%alphabet.length]).join("");
  return {role:code ? "finish" : "start", code:code || random(), key:crypto.randomUUID()};
}

export class Link {
  constructor(auth, handlers) {
    Object.assign(this,handlers);
    this.auth = auth;
    this.connected = false;
    this.peer = false;
    this.fresh = true;
    this.timer = setInterval(() => {
      if (now()-this.last > 18000) this.ws.close();
      else this.send({type:"ping"});
    },5000);
    this.open();
  }

  open() {
    this.last = now();
    const url = new URL("/api/"+this.auth.code,location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = this.ws = new WebSocket(url);
    ws.onopen = () => this.send({type:"hello", ...this.auth, create:this.fresh});
    ws.onclose = event => {
      if (this.closed) return;
      this.connected = false;
      this.peer = false;
      this.stopSync();
      if (event.code >= 4000 || this.fresh) {
        return this.fail(event.code);
      }
      this.offline();
      this.retry = setTimeout(() => this.open(),1300);
    };
    ws.onmessage = ({data}) => {
      const received = this.last = now();
      const m = JSON.parse(data);
      if (m.type === "state") {
        this.connected = true;
        this.fresh = false;
        const joined = !this.peer && m.peer;
        this.peer = m.peer;
        if (!m.peer) this.stopSync();
        this.state(m);
        if (joined && this.auth.role === "finish") this.sync();
      }
      if (m.type === "probe") this.send({type:"echo",at:m.at,host:received});
      if (m.type === "echo") {
        const rtt = received-m.at;
        if (rtt < 0 || rtt > 3000 || m.at < this.since) return;
        this.samples.push({rtt,offset:m.host-(received+m.at)/2});
        if (this.samples.length === 7) this.synced(estimate(this.samples));
      }
      if (m.type === "rejected") this.rejected();
    };
  }

  sync() {
    this.stopSync();
    this.samples = [];
    this.since = now();
    let sent = 0;
    this.probe = setInterval(() => {
      this.send({type:"probe",at:now()});
      if (++sent >= 9) clearInterval(this.probe);
    },100);
    this.refresh = setTimeout(() => this.sync(),6000);
  }

  stopSync() {
    clearInterval(this.probe);
    clearTimeout(this.refresh);
  }

  send(msg) {
    if (this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(msg));
    return true;
  }

  close() {
    this.closed = true;
    this.stopSync();
    clearInterval(this.timer);
    clearTimeout(this.retry);
    this.ws.close();
  }
}
