(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))r(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const a of s.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&r(a)}).observe(document,{childList:!0,subtree:!0});function n(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function r(i){if(i.ep)return;i.ep=!0;const s=n(i);fetch(i.href,s)}})();const u=(e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],w=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],l=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],f=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],T=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],E=e=>l(e,1/(Math.hypot(e[0],e[1],e[2])||1)),h=[{name:"-Y",v:[0,-1,0]},{name:"+Y",v:[0,1,0]},{name:"+Z",v:[0,0,1]},{name:"-Z",v:[0,0,-1]}];class rt{constructor(){this.target=[0,0,0],this.radius=5,this.yaw=0,this.pitch=.3,this.upIndex=0,this.customUp=null,this.fovY=60*Math.PI/180}get up(){return this.customUp||h[this.upIndex].v}setCustomUp(t){const n=E(t);if(!Number.isFinite(n[0]+n[1]+n[2]))return;this.customUp=n;let r=0;h.forEach((i,s)=>{f(i.v,n)>f(h[r].v,n)&&(r=s)}),this.upIndex=r}tilt(t,n){const{eye:r,f:i,r:s}=this.axes(),a=t==="roll"?i:s,x=this.up,v=Math.cos(n),L=Math.sin(n);this.customUp=E(u(u(l(x,v),l(T(a,x),L)),l(a,f(a,x)*(1-v))));const y=E(w(r,this.target)),{u:ot,a:nt,b:it}=this.#t();this.pitch=Math.asin(Math.max(-1,Math.min(1,f(y,ot)))),this.yaw=Math.atan2(f(y,it),f(y,nt))}frame(t,n){this.target=[...t],this.radius=n,this.yaw=0,this.pitch=.3}cycleUp(){this.upIndex=(this.upIndex+1)%h.length,this.customUp=null}#t(){const t=this.up,n=h[this.upIndex].v,r=Math.abs(n[1])>.5?[0,0,1]:[0,1,0],i=E(T(r,t)),s=T(t,i);return{u:t,a:i,b:s}}eye(){const{u:t,a:n,b:r}=this.#t(),i=Math.cos(this.pitch),s=u(u(l(n,i*Math.cos(this.yaw)),l(r,i*Math.sin(this.yaw))),l(t,Math.sin(this.pitch)));return u(this.target,l(s,this.radius))}axes(){const t=this.eye(),n=E(w(this.target,t)),r=E(T(n,this.up)),i=T(n,r);return{eye:t,f:n,r,d:i}}viewMatrix(){const{eye:t,f:n,r,d:i}=this.axes();return new Float32Array([r[0],i[0],n[0],0,r[1],i[1],n[1],0,r[2],i[2],n[2],0,-f(r,t),-f(i,t),-f(n,t),1])}orbit(t,n){this.yaw-=t*.005,this.pitch=Math.max(-1.55,Math.min(1.55,this.pitch+n*.005))}pan(t,n){const{r,d:i}=this.axes(),s=this.radius*.0012;this.target=w(this.target,u(l(r,t*s),l(i,n*s)))}zoom(t){this.radius=Math.max(.01,this.radius*Math.exp(t*.001))}move(t,n){const{f:r,r:i}=this.axes(),s=this.radius*n*.8;let a=[0,0,0];return t.has("KeyW")&&(a=u(a,r)),t.has("KeyS")&&(a=w(a,r)),t.has("KeyD")&&(a=u(a,i)),t.has("KeyA")&&(a=w(a,i)),t.has("KeyE")&&(a=u(a,this.up)),t.has("KeyQ")&&(a=w(a,this.up)),a[0]||a[1]||a[2]?(this.target=u(this.target,l(a,s)),!0):!1}}const st="https://huggingface.co/cakewalk/splat-data/resolve/main/train.splat",at=`#version 300 es
precision highp float;
precision highp int;

uniform highp usampler2D u_texture;
uniform mat4 projection, view;
uniform vec2 focal;
uniform vec2 viewport;

in vec2 position;   // quad corner in [-2, 2]
in int index;       // splat index, sorted front-to-back

out vec4 vColor;
out vec2 vPosition;

void main () {
  ivec2 base = ivec2((uint(index) & 0x3ffu) << 1, uint(index) >> 10);
  uvec4 cen = texelFetch(u_texture, base, 0);
  vec4 cam = view * vec4(uintBitsToFloat(cen.xyz), 1.0);
  vec4 pos2d = projection * cam;

  float clip = 1.2 * pos2d.w;
  if (cam.z < 0.01 || pos2d.x < -clip || pos2d.x > clip || pos2d.y < -clip || pos2d.y > clip) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    return;
  }

  uvec4 cov = texelFetch(u_texture, base + ivec2(1, 0), 0);
  vec2 u1 = unpackHalf2x16(cov.x), u2 = unpackHalf2x16(cov.y), u3 = unpackHalf2x16(cov.z);
  mat3 Vrk = mat3(u1.x, u1.y, u2.x,
                  u1.y, u2.y, u3.x,
                  u2.x, u3.x, u3.y);

  // Jacobian of the perspective projection, evaluated at the splat center.
  mat3 J = mat3(
    focal.x / cam.z, 0.0, -(focal.x * cam.x) / (cam.z * cam.z),
    0.0, -focal.y / cam.z, (focal.y * cam.y) / (cam.z * cam.z),
    0.0, 0.0, 0.0);

  mat3 T = transpose(mat3(view)) * J;
  mat3 cov2d = transpose(T) * Vrk * T;

  // Eigen-decompose the 2x2 screen-space covariance -> ellipse axes.
  float mid = (cov2d[0][0] + cov2d[1][1]) / 2.0;
  float radius = length(vec2((cov2d[0][0] - cov2d[1][1]) / 2.0, cov2d[0][1]));
  float lambda1 = mid + radius, lambda2 = mid - radius;
  if (lambda2 < 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }

  vec2 diagonalVector = normalize(vec2(cov2d[0][1], lambda1 - cov2d[0][0]));
  vec2 majorAxis = min(sqrt(2.0 * lambda1), 1024.0) * diagonalVector;
  vec2 minorAxis = min(sqrt(2.0 * lambda2), 1024.0) * vec2(diagonalVector.y, -diagonalVector.x);

  vColor = clamp(pos2d.z / pos2d.w + 1.0, 0.0, 1.0) *
           vec4((cov.w) & 0xffu, (cov.w >> 8) & 0xffu, (cov.w >> 16) & 0xffu, (cov.w >> 24) & 0xffu) / 255.0;
  vPosition = position;

  vec2 vCenter = vec2(pos2d) / pos2d.w;
  gl_Position = vec4(vCenter + position.x * majorAxis / viewport + position.y * minorAxis / viewport, 0.0, 1.0);
}
`,ct=`#version 300 es
precision highp float;

in vec4 vColor;
in vec2 vPosition;
out vec4 fragColor;

void main () {
  float A = -dot(vPosition, vPosition);
  if (A < -4.0) discard;
  float B = exp(A) * vColor.a;
  fragColor = vec4(B * vColor.rgb, B);
}
`,d=document.getElementById("canvas"),O=document.getElementById("status"),dt=document.getElementById("stats"),_=document.getElementById("file"),o=d.getContext("webgl2",{antialias:!1});if(!o)throw new Error("WebGL2 not supported");function V(e,t){const n=o.createShader(e);if(o.shaderSource(n,t),o.compileShader(n),!o.getShaderParameter(n,o.COMPILE_STATUS))throw new Error(o.getShaderInfoLog(n));return n}const p=o.createProgram();o.attachShader(p,V(o.VERTEX_SHADER,at));o.attachShader(p,V(o.FRAGMENT_SHADER,ct));o.linkProgram(p);if(!o.getProgramParameter(p,o.LINK_STATUS))throw new Error(o.getProgramInfoLog(p));o.useProgram(p);o.disable(o.DEPTH_TEST);o.enable(o.BLEND);o.blendFuncSeparate(o.ONE_MINUS_DST_ALPHA,o.ONE,o.ONE_MINUS_DST_ALPHA,o.ONE);o.blendEquationSeparate(o.FUNC_ADD,o.FUNC_ADD);const M=e=>o.getUniformLocation(p,e),lt=M("projection"),ut=M("view"),ft=M("focal"),pt=M("viewport");o.uniform1i(M("u_texture"),0);const X=o.createVertexArray();o.bindVertexArray(X);const ht=o.createBuffer();o.bindBuffer(o.ARRAY_BUFFER,ht);o.bufferData(o.ARRAY_BUFFER,new Float32Array([-2,-2,2,-2,2,2,-2,2]),o.STATIC_DRAW);const Y=o.getAttribLocation(p,"position");o.enableVertexAttribArray(Y);o.vertexAttribPointer(Y,2,o.FLOAT,!1,0,0);const j=o.createBuffer();o.bindBuffer(o.ARRAY_BUFFER,j);const C=o.getAttribLocation(p,"index");o.enableVertexAttribArray(C);o.vertexAttribIPointer(C,1,o.INT,0,0);o.vertexAttribDivisor(C,1);const N=o.createTexture();o.bindTexture(o.TEXTURE_2D,N);for(const e of[o.TEXTURE_WRAP_S,o.TEXTURE_WRAP_T])o.texParameteri(o.TEXTURE_2D,e,o.CLAMP_TO_EDGE);for(const e of[o.TEXTURE_MIN_FILTER,o.TEXTURE_MAG_FILTER])o.texParameteri(o.TEXTURE_2D,e,o.NEAREST);const c=new rt;window.viewer={camera:c};const z=new Worker(new URL(""+new URL("worker-1yrpkG-8.js",import.meta.url).href,import.meta.url),{type:"module"});let D=0,U=0,I=!1,b=null,H=0;const A=new URLSearchParams(location.search),G=A.get("embed")==="1";let K=A.get("spin")==="1",W=!G;const F=vt(A.get("cam"));G&&document.body.classList.add("embed");mt(A.get("up"));function mt(e){if(!e)return;const t=e.split(",").map(Number);if(t.length===3&&t.every(Number.isFinite)){c.setCustomUp(t);return}let n=e.trim().toUpperCase();/^[+-]/.test(n)||(n="+"+n);const r=h.findIndex(i=>i.name===n);r>=0&&(c.upIndex=r)}function vt(e){if(!e)return null;const t=e.split(",").map(Number);return t.length===6&&t.every(Number.isFinite)?t:null}function gt(){const e=n=>+n.toFixed(4);return`up=${c.customUp?c.customUp.map(e).join(","):h[c.upIndex].name.replace("+","").toLowerCase()}&cam=${[...c.target,c.radius,c.yaw,c.pitch].map(e).join(",")}`}function q(){W=!0,K=!1,document.body.classList.add("interacted")}z.onmessage=e=>{const t=e.data;t.type==="loaded"?(o.bindTexture(o.TEXTURE_2D,N),o.texImage2D(o.TEXTURE_2D,0,o.RGBA32UI,t.texwidth,t.texheight,0,o.RGBA_INTEGER,o.UNSIGNED_INT,t.texdata),D=t.count,U=0,I=!1,b=null,F?(c.target=F.slice(0,3),[c.radius,c.yaw,c.pitch]=F.slice(3)):c.frame(t.center,t.radius),document.body.classList.add("loaded"),m(`${t.count.toLocaleString()} splats · processed in ${(t.ms/1e3).toFixed(1)}s`)):t.type==="sorted"?(o.bindBuffer(o.ARRAY_BUFFER,j),o.bufferData(o.ARRAY_BUFFER,t.depthIndex,o.DYNAMIC_DRAW),U=t.depthIndex.length,H=t.ms,I=!1):t.type==="error"&&(I=!1,m(`Error: ${t.message}`,!0))};function m(e,t=!1){O.textContent=e,O.classList.toggle("error",t)}async function J(e){try{m(`Downloading ${e.split("/").pop().split("?")[0]}…`);const t=await fetch(e);if(!t.ok)throw new Error(`HTTP ${t.status}`);const n=Number(t.headers.get("content-length"))||0,r=t.body.getReader(),i=[];let s=0;for(;;){const{done:v,value:L}=await r.read();if(v)break;i.push(L),s+=L.length;const y=(s/1e6).toFixed(1);m(n?`Downloading… ${Math.round(100*s/n)}% (${y} MB)`:`Downloading… ${y} MB`)}const a=new Uint8Array(s);let x=0;for(const v of i)a.set(v,x),x+=v.length;Q(a.buffer)}catch(t){m(`Failed to load: ${t.message}`,!0)}}async function Z(e){m(`Reading ${e.name}…`),Q(await e.arrayBuffer())}function Q(e){m("Processing splats…"),z.postMessage({type:"load",buffer:e},[e])}document.getElementById("load-sample").onclick=()=>J(st);document.getElementById("open-file").onclick=()=>_.click();_.onchange=()=>_.files[0]&&Z(_.files[0]);window.addEventListener("dragover",e=>{e.preventDefault(),document.body.classList.add("dragging")});window.addEventListener("dragleave",()=>document.body.classList.remove("dragging"));window.addEventListener("drop",e=>{e.preventDefault(),document.body.classList.remove("dragging");const t=e.dataTransfer.files[0];t&&Z(t)});A.get("url")&&J(A.get("url"));const P=new Set;window.addEventListener("keydown",e=>{if(e.target instanceof HTMLInputElement||e.metaKey||e.ctrlKey)return;P.add(e.code),q(),e.code==="KeyU"&&c.cycleUp();const t=.5*Math.PI/180;if(e.code==="KeyZ"&&c.tilt("roll",-t),e.code==="KeyX"&&c.tilt("roll",t),e.code==="KeyR"&&c.tilt("lean",t),e.code==="KeyF"&&c.tilt("lean",-t),e.code==="KeyC"){const n=gt();navigator.clipboard?.writeText(n).catch(()=>{}),console.log(n),m(`View copied: ${n}`)}});window.addEventListener("keyup",e=>P.delete(e.code));window.addEventListener("blur",()=>P.clear());const g=new Map;let B=0;d.addEventListener("contextmenu",e=>e.preventDefault());d.addEventListener("pointerdown",e=>{if(d.setPointerCapture(e.pointerId),q(),g.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button,shift:e.shiftKey}),g.size===2){const[t,n]=[...g.values()];B=Math.hypot(t.x-n.x,t.y-n.y)}});d.addEventListener("pointermove",e=>{const t=g.get(e.pointerId);if(!t)return;const n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,g.size===2){const[i,s]=[...g.values()],a=Math.hypot(i.x-s.x,i.y-s.y);c.zoom((B-a)*4),c.pan(n/2,r/2),B=a}else t.button===2||t.button===1||e.shiftKey?c.pan(n,r):c.orbit(n,r)});const tt=e=>g.delete(e.pointerId);d.addEventListener("pointerup",tt);d.addEventListener("pointercancel",tt);d.addEventListener("wheel",e=>{W&&(e.preventDefault(),K=!1,c.zoom(e.deltaY))},{passive:!1});function xt(e,t,n,r){return new Float32Array([2*e/n,0,0,0,0,-(2*t)/r,0,0,0,0,1e3/(1e3-.01),1,0,0,-10/(1e3-.01),0])}function yt(){const e=Math.min(window.devicePixelRatio||1,2),t=Math.round(d.clientWidth*e),n=Math.round(d.clientHeight*e);(d.width!==t||d.height!==n)&&(d.width=t,d.height=n)}let $=performance.now(),R=0,S=0,k=0;function et(e){const t=Math.min(.1,(e-$)/1e3);if($=e,R+=t,S++,R>.5&&(k=S/R,R=0,S=0),yt(),c.move(P,t),K&&D&&(c.yaw+=t*.15),o.viewport(0,0,d.width,d.height),o.clearColor(0,0,0,0),o.clear(o.COLOR_BUFFER_BIT),D){const n=c.viewMatrix(),r=[n[2],n[6],n[10]],i=!b||Math.abs(r[0]-b[0])+Math.abs(r[1]-b[1])+Math.abs(r[2]-b[2])>.002;!I&&i&&(I=!0,b=r,z.postMessage({type:"sort",view:n}));const s=d.height/(2*Math.tan(c.fovY/2)),a=s;o.uniformMatrix4fv(lt,!1,xt(a,s,d.width,d.height)),o.uniformMatrix4fv(ut,!1,n),o.uniform2fv(ft,[a,s]),o.uniform2fv(pt,[d.width,d.height]),U&&(o.bindVertexArray(X),o.bindTexture(o.TEXTURE_2D,N),o.drawArraysInstanced(o.TRIANGLE_FAN,0,4,U)),dt.textContent=`${k.toFixed(0)} fps · sort ${H.toFixed(0)} ms · up ${h[c.upIndex].name}`}requestAnimationFrame(et)}requestAnimationFrame(et);
