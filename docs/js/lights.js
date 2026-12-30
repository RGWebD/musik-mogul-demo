// Stage lights over the photo: a small shader, drawn at half size and blended on top so the photo itself stays sharp.
import { energy } from './strings.js'; import { level, sound } from './audio.js';
export function lights(cv) {
  const g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) return cv.remove();
  const F = `precision mediump float;uniform vec2 r,m;uniform float t,e;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float beam(vec2 p,vec2 o,float a,float w){vec2 d=p-o;float s=sin(a),c=cos(a);float x=d.x*c+d.y*s,y=-d.x*s+d.y*c;y=-y;float q=smoothstep(w*(.25+y),0.,abs(x));return q*q*smoothstep(-.02,.1,y)*exp(-y*1.15);}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/r.y;float A=.5*r.x/r.y;vec2 q=p*3.+vec2(t*.05,-t*.03);float z=.45+.75*n(q+n(q*2.+t*.08)*1.4);
float s=(m.x-.5)*.9;vec3 c=vec3(0);
c+=vec3(0.,.55,1.)*beam(p,vec2(-A*.8,.62),.55+.16*sin(t*.31)+s*.5,.2);
c+=vec3(.95,.08,.85)*beam(p,vec2(A*.82,.62),-.6+.15*sin(t*.27+2.)+s*.5,.2);
c+=vec3(1.,.72,.38)*.7*beam(p,vec2(A*.12,.66),.02+.1*sin(t*.22+4.)+s*.35,.15);
c+=vec3(0.,.5,.95)*.6*beam(p,vec2(-A*.3,.66),.2+.2*sin(t*.36+1.)+s*.4,.09);
c+=vec3(.8,.05,.8)*.5*beam(p,vec2(A*.45,.66),-.25+.2*sin(t*.33+5.)+s*.4,.09);
c*=z*(.62+e*1.1);c+=(h(gl_FragCoord.xy+t)-.5)*.018;gl_FragColor=vec4(max(c,0.),1.);}`;
  const sh = (y, s) => { const o = g.createShader(y); g.shaderSource(o, s); g.compileShader(o); return o }, p = g.createProgram();
  g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, F)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return cv.remove(); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0);
  const U = k => g.getUniformLocation(p, k), u = { r: U('r'), m: U('m'), t: U('t'), e: U('e') }; let live = false, mx = .5, tx = .5, e = 0, f = 0;
  const size = () => { cv.width = Math.min(960, cv.clientWidth / 2) | 0; cv.height = cv.width * cv.clientHeight / cv.clientWidth | 0; g.viewport(0, 0, cv.width, cv.height) }; new ResizeObserver(size).observe(cv);
  const loop = t => { if (!live) return; requestAnimationFrame(loop); if (f++ & 1) return; mx += (tx - mx) * .05; e += (Math.max(energy.v, sound.on ? level() : 0) - e) * .2; g.uniform2f(u.r, cv.width, cv.height); g.uniform2f(u.m, mx, .5); g.uniform1f(u.t, t / 1000); g.uniform1f(u.e, e); g.drawArrays(g.TRIANGLES, 0, 3) };
  new IntersectionObserver(([x]) => { const w = live; live = x.isIntersecting; if (live && !w) requestAnimationFrame(loop) }).observe(cv);
  addEventListener('pointermove', v => tx = v.clientX / innerWidth, { passive: true }); cv.classList.add('lit')
}
