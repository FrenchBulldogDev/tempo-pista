import {test} from "node:test";
import assert from "node:assert/strict";
import {duration,estimate,pause} from "../public/clock.js";
import {messages} from "../public/messages.js";

test("todos los idiomas tienen el mismo conjunto de mensajes",() => {
  assert.deepEqual(Object.keys(messages),["en","es","it","fr","ja","zh","ko"]);
  for (const dict of Object.values(messages)) {
    assert.deepEqual(Object.keys(dict).sort(),Object.keys(messages.en).sort());
    for (const val of Object.values(dict)) assert.ok(val.trim().length);
  }
});
import {Detector,W,H,samplingTransform} from "../public/detector.js";
import {centered,move} from "../public/line.js";

test("coinciden los extremos visibles y la franja medida en ambos formatos",() => {
  for (const [w,h] of [[720,1280],[1920,1080]]) {
    for (const line of [centered(),[[.15,.1],[.6,.7]],[[.9,.2],[.1,.2]]]) {
      const [a,b,c,d,e,f] = samplingTransform(line,w,h);
      line.forEach(([x,y],i) => {
        assert.ok(Math.abs(a*x*w+c*y*h+e-W/2)<1e-6);
        assert.ok(Math.abs(b*x*w+d*y*h+f-H*i)<1e-6);
      });
    }
  }
});
test("mover la línea mantiene su longitud y evita puntos superpuestos",() => {
  const line = move(centered(),2,-.9,-.9);
  assert.deepEqual(line,[[0,0],[0,.76]]);
  assert.deepEqual(move(line,0,0,.76),line);
});

test("la estimación descarta paquetes lentos y atípicos",() => {
  const samples = [[12,5020],[19,5021],[17,5023],[590,6200],[600,7000]];
  assert.deepEqual(estimate(samples.map(([rtt,offset]) => ({rtt,offset}))),{rtt:12,offset:5021});
});
test("duraciones y pausa de salida",() => {
  assert.equal(duration(61856),"01:01.85");
  assert.equal(duration(-540),"00:00.00");
  for(let i=0; i<5000;i++) {
    const value = pause();
    assert.ok(value >= 1 && value <= 5);
  }
});
test("dos cruces separados, sin duplicados por permanencia o un cambio global de luz",() => {
  const d = new Detector();
  const empty = new Uint8ClampedArray(W*H*4);
  const runner = empty.slice();
  for(let y=15; y<54; y++) runner.fill(175,(y*W+36)*4,(y*W+44)*4);
  assert.equal(d.update(empty,0),false);
  assert.equal(d.update(empty,600),false);
  assert.equal(d.update(runner,700),true);
  assert.equal(d.update(runner,1030),false);
  d.update(empty,1100);
  d.update(empty,1150);
  assert.equal(d.update(runner,1300),true);
  d.update(empty,1400);
  d.update(empty,1450);
  assert.equal(d.update(empty.slice().fill(180),1800),false);
});

test("la sensibilidad cambia el contraste y la extensión necesarios en la línea",() => {
  function readings(value,rows) {
    const empty = new Uint8ClampedArray(W*H*4);
    const crossing = empty.slice();
    for(let y=0; y<rows; y++) crossing.fill(value,(y*W+38)*4,(y*W+42)*4);
    return ["low","medium","high"].map(level => {
      const detector = new Detector();
      detector.update(empty,0,level);
      return detector.update(crossing,700,level);
    });
  }
  assert.deepEqual(readings(15,30),[false,false,false]);
  assert.deepEqual(readings(28,30),[false,false,true]);
  assert.deepEqual(readings(40,30),[false,true,true]);
  assert.deepEqual(readings(90,8),[false,false,true]);
  assert.deepEqual(readings(90,14),[false,true,true]);
  assert.deepEqual(readings(90,24),[true,true,true]);
});
