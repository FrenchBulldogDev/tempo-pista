import {locale,language} from "./i18n.js";

export const now = () => performance.timeOrigin + performance.now();

// El reloj de salida es la referencia. Usamos la mediana de las tres
// muestras con menor viaje de ida y vuelta para reducir el efecto de colas.
export function estimate(samples) {
  const best = [...samples].sort((a,b) => a.rtt - b.rtt).slice(0,3);
  const offsets = best.map(s => s.offset).sort((a,b) => a-b);
  return {offset:offsets[Math.floor(offsets.length/2)], rtt:Math.round(best[0].rtt)};
}

export const duration = ms => {
  const n = Math.floor(Math.max(0,ms)/10);
  return [Math.floor(n/6000),Math.floor(n/100)%60,n%100]
    .map(x => String(x).padStart(2,"0")).join(":").replace(/:(\d{2})$/,["fr","es","it"].includes(language) ? ",$1" : ".$1");
};

export const wallTime = at => new Date(at).toLocaleTimeString(locale(),{
  hour12:false,hour:"2-digit", minute:"2-digit",second:"2-digit",fractionalSecondDigits:3
});

export const pause = () => 1 + Math.random()*3.4;

let context, voices, sources = [];
export async function prepare() {
  context ??= new AudioContext({latencyHint:"interactive"});
  await context.resume();
  if (context.state !== "running") throw Error("Audio suspendido");
  voices ??= await Promise.all(["ready","set"].map(async word => {
    const buffer = await (await fetch("/"+word+".wav")).arrayBuffer();
    return context.decodeAudioData(buffer);
  }));
}

export function silence() {
  sources.forEach(source => source.stop());
  sources = [];
}

export function play(test=false) {
  silence();
  const ready = context.currentTime + (test ? 0.06 : 0.48);
  const set = ready + (test ? 1 : 1.8);
  const beep = set + voices[1].duration + (test ? 1 : pause());
  voices.forEach((buffer,i) => {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(context.destination);
    node.start(i ? set : ready);
    sources.push(node);
  });
  const tone = context.createOscillator();
  const gain = context.createGain();
  tone.frequency.value = 1050;
  gain.gain.setValueAtTime(0,beep);
  gain.gain.linearRampToValueAtTime(.65,beep+.004);
  gain.gain.setValueAtTime(.65,beep+.24);
  gain.gain.linearRampToValueAtTime(0,beep+.26);
  tone.connect(gain).connect(context.destination);
  tone.start(beep);
  tone.stop(beep+.27);
  sources.push(tone);
  const origin = now() - context.currentTime*1000 +
    ((context.baseLatency || 0)+(context.outputLatency || 0))*1000;
  return {ready:origin+ready*1000, set:origin+set*1000, at:origin+beep*1000};
}
