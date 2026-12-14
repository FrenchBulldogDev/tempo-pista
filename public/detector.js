import {centered} from "./line.js";

export const W=80, H=64;

// Rotación y escala desde píxeles del video al lienzo de análisis.
// Los extremos elegidos quedan en (W/2,0) y (W/2,H), incluso en diagonal.
export function samplingTransform([[ax,ay],[bx,by]],w,h) {
  const x=ax*w, y=ay*h, dx=bx*w-x, dy=by*h-y;
  const length=Math.hypot(dx,dy);
  const sx=W/(length*Math.min(w,h)*.76);
  const sy=H/(length*length);
  return [dy*sx, dx*sy, -dx*sx, dy*sy, W/2-(dy*x-dx*y)*sx, -(dx*x+dy*y)*sy];
}

export class Detector {
  reset() {
    this.bg = null;
    this.last = -Infinity;
    this.occupied = false;
    this.clear = 0;
  }

  constructor() { this.reset(); }

  update(pixels, time, sensitivity = "medium") {
    if (!this.bg) {
      this.bg = Float32Array.from(pixels);
      this.since = time;
      return false;
    }
    const [threshold, minRows] = {low:[48,18], medium:[33,12], high:[22,7]}[sensitivity];
    let center = 0, sides = 0;
    const warming = time - this.since < 550;
    for (let y=0; y<H; y++) {
      let count = 0;
      for (let x=0; x<W; x++) {
        const i = (y*W+x)*4;
        const d = (Math.abs(pixels[i]-this.bg[i]) + Math.abs(pixels[i+1]-this.bg[i+1]) +
          Math.abs(pixels[i+2]-this.bg[i+2]))/3;
        if (d > threshold) {
          if (x === W/2-1 || x === W/2) count++;
          if (x < 12 || x >= 68) sides++;
        }
        const rate = warming ? .35 : d > threshold ? .012 : .08;
        for (let c=i; c<i+3; c++) this.bg[c] += (pixels[c]-this.bg[c])*rate;
      }
      if (count === 2) center++;
    }
    if (warming) return false;
    if (sides > H*24*.43) {
      this.occupied = true;
      this.clear = 0;
      return false;
    }
    if (center < minRows*.55) {
      if (++this.clear >= 2) this.occupied = false;
    } else if (center >= minRows) {
      this.clear = 0;
      if (!this.occupied && time-this.last >= 240) {
        this.occupied = true;
        this.last = time;
        return true;
      }
    }
    return false;
  }
}

export class Camera {
  constructor(video, sensitivity, onCross, onLost) {
    Object.assign(this, {video,sensitivity,onCross,onLost});
    this.detector = new Detector();
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext("2d",{willReadFrequently:true});
    this.direction = "environment";
    this.line = centered();
  }

  setLine(line) {
    this.line = line;
    this.detector.reset();
  }

  async enable() {
    this.stop();
    const generation = this.generation;
    const constraints = {facingMode:{ideal:this.direction},width:{ideal:1280},frameRate:{ideal:60}};
    const stream = await navigator.mediaDevices.getUserMedia({video:constraints,audio:false});
    if (generation !== this.generation) {
      stream.getTracks().forEach(t => t.stop());
      return false;
    }
    const video = this.video;
    video.srcObject = stream;
    stream.getVideoTracks()[0].onended = this.onLost;
    await video.play();
    if (generation !== this.generation) return false;
    this.detector.reset();
    let previous;
    const next = () => video.requestVideoFrameCallback ?
      video.requestVideoFrameCallback(frame) : requestAnimationFrame(frame);
    const frame = (time, meta) => {
      if (generation !== this.generation) return;
      if (video.readyState >= 2 && (meta || previous !== video.currentTime)) {
        previous = video.currentTime;
        const w = video.videoWidth, h = video.videoHeight;
        this.ctx.resetTransform();
        this.ctx.clearRect(0,0,W,H);
        this.ctx.setTransform(...samplingTransform(this.line,w,h));
        this.ctx.drawImage(video,0,0,w,h);
        const at = meta?.captureTime ?? meta?.presentationTime ?? time;
        if (this.detector.update(this.ctx.getImageData(0,0,W,H).data,at,this.sensitivity.value))
          this.onCross(performance.timeOrigin + at);
      }
      next();
    };
    next();
    return true;
  }

  photo() {
    const v = this.video;
    if (!v.srcObject || !v.videoWidth) return null;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight));
    canvas.width = Math.round(v.videoWidth*scale);
    canvas.height = Math.round(v.videoHeight*scale);
    canvas.getContext("2d").drawImage(v,0,0,canvas.width,canvas.height);
    return new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",.88));
  }

  stop() {
    this.generation = (this.generation ?? 0) + 1;
    this.video.srcObject?.getTracks().forEach(track => track.stop());
    this.video.srcObject = null;
  }
}
