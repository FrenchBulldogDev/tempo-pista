import { DurableObject } from "cloudflare:workers";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.match(/^\/api\/([A-Z2-9]{6})$/);
    if (!path || request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response("Ruta no disponible", { status: 404 });
    if (request.headers.get("Origin") !== url.origin)
      return new Response("Origen no válido", {status: 403});
    return env.ROOMS.getByName(path[1]).fetch(request);
  }
};

const validId = id => typeof id === "string" && /^[a-f\d-]{36}$/.test(id);
const validTime = at => Number.isFinite(at) && at > 0 && at < 8e15;
const other = role => role === "start" ? "finish" : "start";
const send = (socket, msg) => {
  if (socket?.readyState === 1) socket.send(JSON.stringify(msg));
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sockets = {};
    this.ready = null;
    ctx.blockConcurrencyWhile(async () => {
      this.data = await ctx.storage.get("room");
    });
  }

  fetch() {
    const [client, socket] = Object.values(new WebSocketPair());
    socket.accept();
    const timeout = setTimeout(() => socket.close(4000, "Identificación pendiente"), 10000);
    socket.addEventListener("message", event => {
      if (typeof event.data !== "string" || event.data.length > 1024) return socket.close(4000);
      let msg;
      try { msg = JSON.parse(event.data); } catch { return socket.close(4000); }
      if (!msg?.type) return socket.close(4000);
      const role = Object.keys(this.sockets).find(r => this.sockets[r] === socket);
      if (role) this.receive(role, msg);
      else if (msg.type === "hello") {
        clearTimeout(timeout);
        this.connect(socket, msg);
      } else socket.close(4000);
    });
    const disconnect = () => {
      clearTimeout(timeout);
      if (socket.readyState < 3) socket.close(1000);
      for (const role of ["start", "finish"]) {
        if (socket !== this.sockets[role]) continue;
        delete this.sockets[role];
        this.ready = null;
        this.broadcast();
      }
    };
    socket.addEventListener("close", disconnect);
    socket.addEventListener("error", disconnect);
    return new Response(null, {status: 101, webSocket: client});
  }

  connect(socket, {role, key, create}) {
    if (!["start","finish"].includes(role) || !validId(key)) return socket.close(4000);
    if (!this.data) {
      if (role !== "start" || !create) return socket.close(4001, "Código incorrecto o vencido.");
      this.data = {start:key, finish:null, run:null};
      this.ctx.storage.setAlarm(Date.now() + 4 * 3600000);
    }
    if (this.data[role] && this.data[role] !== key) {
      return socket.close(4002, "El código ya está en uso.");
    }
    this.data[role] = key;
    this.save();
    this.sockets[role]?.close(4003, "Sesión abierta en otra pestaña.");
    this.sockets[role] = socket;
    this.ready = null;
    this.broadcast();
  }

  save() {
    this.ctx.storage.put("room", this.data);
  }

  broadcast() {
    for (const role of Object.keys(this.sockets)) {
      send(this.sockets[role], {
        type:"state", peer:!!this.sockets[other(role)], ready:this.ready, run:this.data.run
      });
    }
  }

  receive(role, msg) {
    const {type, id, at} = msg;
    const {run} = this.data;
    if (type === "ping") return send(this.sockets[role], {type:"pong"});
    if (type === "leave") {
      if (role === "start") return this.expire();
      this.data.finish = null;
      this.ready = null;
      this.sockets.finish.close(1000);
      delete this.sockets.finish;
    } else if (role === "finish" && type === "probe" && validTime(at)) {
      return send(this.sockets.start, {type, at});
    } else if (role === "start" && type === "echo" && validTime(at) && validTime(msg.host)) {
      return send(this.sockets.finish, {type, at, host:msg.host});
    } else if (role === "finish" && type === "ready") {
      this.ready = ["camera", "manual"].includes(msg.mode) && Number.isFinite(msg.rtt)
        && this.sockets.start ? {mode:msg.mode, rtt:msg.rtt} : null;
      return this.broadcast();
    } else if (role === "start" && type === "start" && validId(id) && validTime(at)) {
      if (!this.ready || (run && !run.end)) return send(this.sockets.start, {type:"rejected"});
      this.data.run = {id, at, marks:[], end:null};
    } else if (role === "start" && type === "stop" && run && id === run.id && validTime(at)) {
      run.end = at;
    } else if (role === "finish" && type === "mark" && run && id === run.id &&
      validTime(at) && at >= run.at && (!run.end || at <= run.end) &&
      validId(msg.mark) && run.marks.length < 500 && !run.marks.some(m => m.id === msg.mark)) {
      run.marks.push({id:msg.mark, at, manual:!!msg.manual});
      run.marks.sort((a,b) => a.at - b.at);
    } else return;
    this.save();
    this.broadcast();
  }

  expire() {
    for (const ws of Object.values(this.sockets)) ws.close(4004, "La sesión terminó.");
    this.sockets = {};
    this.data = null;
    this.ready = null;
    return this.ctx.storage.deleteAll();
  }

  alarm() { return this.expire(); }
}
