export const centered = () => [[.5,.12],[.5,.88]];
const clamp = (n,low,high) => Math.max(low,Math.min(n,high));
const valid = line => Array.isArray(line) && line.length === 2 &&
  line.every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && v>=0 && v<=1)) &&
  Math.hypot(line[0][0]-line[1][0],line[0][1]-line[1][1]) >= .12;

// Coordenadas relativas al video, independientes del tamaño en pantalla.
export function move(line, index, dx, dy) {
  const points = line.map(p => [...p]);
  for (const [axis,delta] of [dx,dy].entries()) {
    if (index === 2) {
      const a = points[0][axis], b = points[1][axis];
      const step = clamp(delta,-Math.min(a,b),1-Math.max(a,b));
      for (const p of points) p[axis] += step;
    } else {
      points[index][axis] = clamp(points[index][axis]+delta,0,1);
    }
  }
  return valid(points) ? points : line;
}

export class LineEditor {
  constructor(svg, onChange) {
    this.svg = svg;
    this.onChange = onChange;
    this.line = centered();
    this.handles = [...svg.querySelectorAll("g")];
    new ResizeObserver(() => this.paint()).observe(svg);
    svg.addEventListener("pointerdown",e => {
      if (!this.editing || !e.isPrimary) return;
      const {width,height,left,top} = svg.getBoundingClientRect();
      const x = e.clientX-left, y = e.clientY-top;
      const distances = this.positions(width,height).map(([u,v]) => Math.hypot(u-x,v-y));
      const nearest = distances.indexOf(Math.min(...distances));
      const index = distances[nearest] < 23 ? nearest : 2;
      svg.setPointerCapture(e.pointerId);
      this.drag = {id:e.pointerId,index,width,height,x:e.clientX,y:e.clientY,line:this.line};
    });
    svg.addEventListener("pointermove",e => {
      const d = this.drag;
      if (!this.editing || d?.id !== e.pointerId) return;
      this.update(move(d.line,d.index,(e.clientX-d.x)/d.width,(e.clientY-d.y)/d.height));
    });
    svg.addEventListener("lostpointercapture",() => this.drag = null);
    svg.addEventListener("keydown",e => {
      const vector = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if (!this.editing || !vector) return;
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      this.update(move(this.line,Number(e.target.dataset.point),vector[0]*step/svg.clientWidth,vector[1]*step/svg.clientHeight));
    });
  }

  load(camera) {
    const {videoWidth:w, videoHeight:h} = camera.video;
    this.svg.parentElement.style.setProperty("--ratio",w/h);
    this.key = "tempo.line."+camera.direction+"."+(w/h).toFixed(2);
    let saved;
    try {saved = JSON.parse(localStorage.getItem(this.key));} catch {}
    this.update(valid(saved) ? saved : centered());
  }

  save() {
    try {localStorage.setItem(this.key,JSON.stringify(this.line));} catch {}
  }

  edit(editing) {
    this.editing = editing;
    this.drag = null;
    this.svg.classList.toggle("editing",editing);
    this.paint();
  }

  update(line) {
    this.line = line;
    this.paint();
    this.onChange(line);
  }

  positions(w,h) {
    const [a,b] = this.line.map(([x,y]) => [x*w,y*h]);
    return [a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]];
  }

  paint() {
    const {width,height} = this.svg.getBoundingClientRect();
    const points = this.positions(width,height);
    for (const line of this.svg.querySelectorAll("line")) {
      for (const i of [0,1]) {
        line.setAttribute("x"+(i+1),points[i][0]);
        line.setAttribute("y"+(i+1),points[i][1]);
      }
    }
    this.handles.forEach((g,i) => g.setAttribute("transform","translate("+points[i].join(" ")+")"));
  }
}
