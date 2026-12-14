import {initLanguage,tr} from "./i18n.js";
import {Link, credentials} from "./link.js";
import {Camera} from "./detector.js";
import {LineEditor,centered} from "./line.js";
import {now, prepare, play, silence, duration, wallTime} from "./clock.js";
import {save,savePhoto,remove} from "./storage.js";
import {$, icon, toast, modal, help, results, release, showHistory} from "./view.js";

const dialog = $("dialog"), action = $("#action"), status = $("#status");
const camera = new Camera($("video"),$("#sensitivity"), at => capture(at,false), lost);
const editor = new LineEditor($("#guide"),line => {
  camera.setLine(line);
  detection("clearLine");
});
let link, start, run, mode, ready, sync, offset, audio, scheduled, wake, lastView, currentAuth;
const pending = new Map(), canceled = new Set();
const active = () => run && !run.end;
const raceNow = () => now() + offset;
let warningKey, detectionKey, detectionTime, detectionIndex;
function warn(key) {
  warningKey = key;
  $("#warning").textContent = key ? tr(key) : "";
}
function detection(key,time,index) {
  detectionKey = key;
  detectionTime = time;
  detectionIndex = index;
  let text = key ? tr(key) : "";
  if (key === "testCross") text += " · "+wallTime(time);
  if (key === "arrival") text += " "+index+" · "+duration(time);
  $("#detection").textContent = text;
}

function showSensitivity() {
  $("#sensitivityHint").textContent = tr("hint"+$("#sensitivity").value);
}
$("#sensitivity").addEventListener("change",showSensitivity);
function refreshLanguage() {
  showSensitivity();
  $("#toast").hidden = true;
  if (!link) return;
  roleLabels();
  warn(warningKey);
  detection(detectionKey,detectionTime,detectionIndex);
  draw();
  if (run) results($("#results"),run);
}
function roleLabels() {
  $("#role").innerHTML = '<span class="icon">'+icon(start?"sound":"camera")+"</span>"+tr(start?"start":"finish");
  $("#instructions").textContent = tr(start?"instructions":"waitStart");
}
const localError = () => warn("storageError");
const uuid = () => crypto.randomUUID();
const canStart = () => link?.connected && link.peer && ready && !active() && !scheduled;

async function keepAwake() {
  if (!wake && !document.hidden && link) {
    try {
      wake = await navigator.wakeLock.request("screen");
      wake.onrelease = () => wake = null;
    } catch { /* La interfaz recuerda mantener la pantalla activa. */ }
  }
}

function connect(auth) {
  if (link) return;
  start = auth.role === "start";
  currentAuth = auth;
  run = mode = ready = sync = audio = scheduled = lastView = null;
  offset = 0;
  pending.clear();
  canceled.clear();
  warn("");
  $("#session").classList.toggle("finish",!start);
  roleLabels();
  $("#code").innerHTML = '<span></span>'+icon("copy");
  $("#code span").textContent = auth.code;

  $("#finishControls").hidden = start;
  $("#cameraOff").hidden = false;
  $("#cameraOn").hidden = true;
  detection("");
  $('[data-action="manual"]').hidden = false;
  $("#home").hidden = true;
  $("#session").hidden = false;
  window.scrollTo(0,0);
  link = new Link(auth,{
    fail(code) {
      const message = tr(({4001:"expired",4002:"taken",4003:"otherTab",4004:"sessionEnded"})[code] || "offline");
      reset();
      if (!start && code === 4001) join(message);
      else toast(message);
    },
    offline() {
      ready = sync = null;
      if (scheduled) {
        silence();
        canceled.add(scheduled.id);
        scheduled = null;
        warn("lostStart");
      }
      draw();
    },
    state(message) {
      try { sessionStorage.setItem("tempo",JSON.stringify(auth)); } catch {}
      if (!link.peer) sync = null;
      ready = message.ready;
      const next = message.run;
      if (next && canceled.has(next.id) && !next.end) {
        link.send({type:"stop",id:next.id,at:next.at-1});
        canceled.delete(next.id);
      }
      if (next && next.id !== run?.id) {
        pending.clear();
        detection("autoLine");
        offset = start ? 0 : sync?.offset ?? 0;
        if (!start && !sync) offset = null;
      }
      if (active() && next?.end) {
        detection("testLine");
      }
      run = next;
      if (run) {
        if (scheduled?.id === run.id) scheduled = null;
        for (const mark of run.marks) pending.delete(mark.id);
        for (const mark of pending.values()) {
          if (!mark.sent || mark.sent !== link.ws) submit(mark);
          if (!run.end || mark.at <= run.end) run.marks.push(mark);
        }
      }
      draw();
    },
    synced(value) {
      const first = !sync;
      sync = value;
      if (offset === null || !active()) offset = value.offset;
      if (first) advertise();
      draw();
    },
    rejected() {
      silence();
      scheduled = null;
      warn("notReady");
      draw();
    }
  });
  draw();
  keepAwake();
}

function advertise() {
  if (!start && link?.connected && link.peer && sync)
    link.send({type:"ready",mode:document.hidden ? null : mode,rtt:sync.rtt});
}

function reset() {
  silence();
  camera.stop();
  link?.close();
  link = null;
  wake?.release();
  try {sessionStorage.removeItem("tempo");} catch {}
  $("#home").hidden = false;
  $("#session").hidden = true;
  release($("#results"));
  $("#results").innerHTML = "";
  run = scheduled = null;
  dialog.close();
}

function draw() {
  if (!link) return;
  const linked = link.connected && link.peer;
  const busy = active() || scheduled;
  $("#pairing").hidden = linked || (!start && !!run);
  $("#startControls").hidden = !start || !!busy;
  $("#timing").hidden = !run;
  $("#results").hidden = !run;
  $("#adjust").hidden = !editor.editing || !!busy;
  $("#editLine").hidden = editor.editing || !!busy;
  status.parentElement.classList.toggle("ok",!!ready && linked);
  status.textContent = !link.connected ? (link.fresh ? tr("connecting") : tr("reconnecting")) :
    !linked ? (start ? tr("waitFinish") : tr("waitStart")) :
    !start && !sync ? tr("syncing") :
    !ready ? (start ? tr("waiting") :
      editor.editing && !$("#cameraOn").hidden ? tr("checkLine") : tr("setup")) :
    (start ? tr("finishReady") : tr("connected")) + (ready.mode === "camera" ? " · "+tr("cameraOn") : " · "+tr("manualMode"));
  if (ready?.rtt > 250) status.textContent += " · "+tr("slow");
  action.hidden = !start && !active();
  if (start) {
    action.disabled = active() ? !link.connected : !canStart();
    action.innerHTML = active() ? (raceNow() < run.at ? tr("cancelStart") : tr("endRace")) :
      scheduled ? tr("preparing") : icon("play")+(run ? tr("newRace") : tr("startRace"));
  }
  $('[data-action="switch"]').disabled = !!busy;
  if (run) {
    $("#startTime").textContent = tr("start")+" · "+wallTime(run.at);
    const version = [run.id,run.end,run.marks.map(m => m.id).join()].join("/");
    if (lastView !== version) {
      lastView = version;
      const clean = {...run,marks:run.marks.map(({id,at,manual}) => ({id,at,manual}))};
      results($("#results"),clean);
      if (!run.end || run.end >= run.at) save(clean).catch(localError);
      else remove(clean).catch(localError);
    }
  }
  tick();
}

function tick() {
  if (!run) return;
  const t = raceNow();
  const remaining = run.at-t;
  const canceled = run.end && run.end < run.at;
  const phase = canceled ? tr("canceled") : run.end ? tr("ended") :
    offset === null ? tr("sync") : remaining > 0 ? (!start || !audio ? tr("prepare") :
    t < audio.ready ? tr("prepare") : t < audio.set ? "Ready" : "Set") : tr("racing");
  if ($("#phase").textContent !== phase) $("#phase").textContent = phase;
  $("#timerDisplay").textContent = duration(offset === null ? 0 : (run.end || t) - run.at);
  if (active() && start) action.textContent = remaining > 0 ? tr("cancelStart") : tr("endRace");
  if (active() && !start) {
    action.textContent = tr("mark");
    action.disabled = remaining > 0 || offset === null;
  }
}
setInterval(() => {if (active()) tick();},30);

async function launch(test) {
  if (!test && !canStart()) return;
  warn("");
  const current = link;
  try {
    await prepare();
    if (current !== link || active()) return;
    if (test) { play(true); return; }
    if (!canStart()) return;
    audio = play();
    scheduled = {type:"start",id:uuid(),at:audio.at};
    if (!link.send(scheduled)) {
      silence();
      scheduled = null;
      warn("sendError");
    }
    draw();
  } catch {warn("audioError");}
}

async function enableCamera() {
  warn("");
  const button = $('[data-action="camera"]');
  button.disabled = true;
  try {
    $("#cameraOn").hidden = false;
    if (!await camera.enable()) return;
    $("#cameraOff").hidden = true;
    editor.load(camera);
    adjustLine(!active());
  } catch {
    lost();
  } finally {button.disabled = false;}
}

function adjustLine(editing) {
  editor.edit(editing);
  mode = editing ? null : "camera";
  advertise();
  draw();
}

// El video puede cambiar de formato al girar el celular.
$("video").addEventListener("resize",() => {
  const video = camera.video;
  if (!video.srcObject || !video.videoWidth || !video.videoHeight || $("#cameraOn").hidden) return;
  video.parentElement.style.setProperty("--ratio",video.videoWidth/video.videoHeight);
  if (active()) {
    camera.detector.reset();
    warn("framing");
  } else if ($("#cameraOff").hidden) {
    editor.load(camera);
    adjustLine(true);
  }
});

function lost() {
  camera.stop();
  mode = null;
  $("#cameraOn").hidden = true;
  $("#cameraOff").hidden = false;
  $('[data-action="manual"]').hidden = false;
  warn(!window.isSecureContext ? "https" :
    "cameraError");
  advertise();
  draw();
}

function submit(mark) {
  if (link.send({type:"mark",id:run.id,at:mark.at,mark:mark.id,manual:mark.manual}))
    mark.sent = link.ws;
}

function capture(local,manual) {
  if (!manual) {
    $("#guide").classList.add("flash");
    setTimeout(() => $("#guide").classList.remove("flash"),250);
  }
  if (!active()) {
    detection("testCross",local);
    return;
  }
  const at = local + offset;
  if (offset === null || at < run.at) return;
  if (run.marks.length >= 500) return warn("limit");
  const mark = {id:uuid(),at,manual};
  const photo = camera.photo();
  pending.set(mark.id,mark);
  run.marks.push(mark);
  submit(mark);
  draw();
  if (photo) photo.then(async blob => {
    if (!blob) throw Error();
    await savePhoto(mark.id,blob);
    if (run?.marks.some(m => m.id === mark.id)) results($("#results"),run);
  }).catch(() => warn("photoError"));
  detection("arrival",at-run.at,run.marks.length);
}

function join(error="") {
  modal(tr("join"),`<form><p>${tr("enter")}</p>
    <input aria-label="${tr("code")}" maxlength="6" placeholder="ABC234" autocomplete="off" autocapitalize="characters" spellcheck="false" required autofocus>
    <p class="error" role="alert"></p>
    <button class="primary">${tr("connect")} ${icon("arrow")}</button></form>`);
  $(".error").textContent = error;
  $("input").oninput = e => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"");
  $("form").onsubmit = e => {
    e.preventDefault();
    const code = $("input").value.toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(code)) {
      $(".error").textContent = tr("checkCode");
      return;
    }
    dialog.close();
    connect(credentials(code));
  };
}

const actions = {
  create:() => connect(credentials()),
  join:() => join(),
  help,
  history:() => showHistory(run?.id),
  close:() => dialog.close(),
  async copy() {
    try { await navigator.clipboard.writeText(currentAuth.code); toast(tr("copied")); }
    catch { toast(tr("code")+" · "+currentAuth.code); }
  },
  test:() => launch(true),
  camera:enableCamera,
  editLine() {
    if (!active()) adjustLine(true);
  },
  center() {
    if (!active()) editor.update(centered());
  },
  confirmLine() {
    if (active()) return;
    editor.save();
    adjustLine(false);
    detection("confirmed");
  },
  switch() {
    camera.direction = camera.direction === "environment" ? "user" : "environment";
    mode = null;
    advertise();
    enableCamera();
  },
  manual() {
    mode = "manual";
    warn("");
    $('[data-action="manual"]').hidden = true;
    advertise();
    draw();
  },
  action() {
    if (!start) return capture(now(),true);
    if (!active()) return launch(false);
    const at = now();
    if (at < run.at) silence();
    link.send({type:"stop",id:run.id,at});
  },
  exit() {
    modal(tr("leaveTitle"),`<p>${start ? tr("leaveStart") :
      tr("leaveFinish")} ${tr("remain")}</p>
      <button class="primary" data-action="leave">${tr("leave")}</button>
      <button class="text" data-action="close">${tr("back")}</button>`);
  },
  leave() {
    link.send({type:"leave"});
    reset();
  }
};
document.addEventListener("click",event => {
  const button = event.target.closest("[data-action]");
  if (button) actions[button.dataset.action]();
});
$(".brand").onclick = event => {
  event.preventDefault();
  if (link) actions.exit();
};
document.addEventListener("visibilitychange",() => {
  keepAwake();
  advertise();
});
initLanguage(refreshLanguage);
showSensitivity();
window.addEventListener("pagehide",() => {camera.stop();link?.close();});
window.addEventListener("pageshow",event => {if (event.persisted) location.reload();});
try {
  const previous = JSON.parse(sessionStorage.getItem("tempo"));
  if (previous) connect(previous);
} catch { /* El almacenamiento privado puede estar deshabilitado. */ }
