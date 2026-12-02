(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))r(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const a of s.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&r(a)}).observe(document,{childList:!0,subtree:!0});function n(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function r(i){if(i.ep)return;i.ep=!0;const s=n(i);fetch(i.href,s)}})();const u=(e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],E=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],l=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],f=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],I=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],b=e=>l(e,1/(Math.hypot(e[0],e[1],e[2])||1)),h=[{name:"-Y",v:[0,-1,0]},{name:"+Y",v:[0,1,0]},{name:"+Z",v:[0,0,1]},{name:"-Z",v:[0,0,-1]}];class ct{constructor(){this.target=[0,0,0],this.radius=5,this.yaw=0,this.pitch=.3,this.upIndex=0,this.customUp=null,this.fovY=60*Math.PI/180}get up(){return this.customUp||h[this.upIndex].v}setCustomUp(t){const n=b(t);if(!Number.isFinite(n[0]+n[1]+n[2]))return;this.customUp=n;let r=0;h.forEach((i,s)=>{f(i.v,n)>f(h[r].v,n)&&(r=s)}),this.upIndex=r}tilt(t,n){const{eye:r,f:i,r:s}=this.axes(),a=t==="roll"?i:s,y=this.up,g=Math.cos(n),R=Math.sin(n);this.customUp=b(u(u(l(y,g),l(I(a,y),R)),l(a,f(a,y)*(1-g))));const w=b(E(r,this.target)),{u:rt,a:st,b:at}=this.#t();this.pitch=Math.asin(Math.max(-1,Math.min(1,f(w,rt)))),this.yaw=Math.atan2(f(w,at),f(w,st))}frame(t,n){this.target=[...t],this.radius=n,this.yaw=0,this.pitch=.3}cycleUp(){this.upIndex=(this.upIndex+1)%h.length,this.customUp=null}#t(){const t=this.up,n=h[this.upIndex].v,r=Math.abs(n[1])>.5?[0,0,1]:[0,1,0],i=b(I(r,t)),s=I(t,i);return{u:t,a:i,b:s}}eye(){const{u:t,a:n,b:r}=this.#t(),i=Math.cos(this.pitch),s=u(u(l(n,i*Math.cos(this.yaw)),l(r,i*Math.sin(this.yaw))),l(t,Math.sin(this.pitch)));return u(this.target,l(s,this.radius))}axes(){const t=this.eye(),n=b(E(this.target,t)),r=b(I(n,this.up)),i=I(n,r);return{eye:t,f:n,r,d:i}}viewMatrix(){const{eye:t,f:n,r,d:i}=this.axes();return new Float32Array([r[0],i[0],n[0],0,r[1],i[1],n[1],0,r[2],i[2],n[2],0,-f(r,t),-f(i,t),-f(n,t),1])}orbit(t,n){this.yaw-=t*.005,this.pitch=Math.max(-1.55,Math.min(1.55,this.pitch+n*.005))}pan(t,n){const{r,d:i}=this.axes(),s=this.radius*.0012;this.target=E(this.target,u(l(r,t*s),l(i,n*s)))}zoom(t){this.radius=Math.max(.01,this.radius*Math.exp(t*.001))}move(t,n){const{f:r,r:i}=this.axes(),s=this.radius*n*.8;let a=[0,0,0];return t.has("KeyW")&&(a=u(a,r)),t.has("KeyS")&&(a=E(a,r)),t.has("KeyD")&&(a=u(a,i)),t.has("KeyA")&&(a=E(a,i)),t.has("KeyE")&&(a=u(a,this.up)),t.has("KeyQ")&&(a=E(a,this.up)),a[0]||a[1]||a[2]?(this.target=u(this.target,l(a,s)),!0):!1}}const dt="https://huggingface.co/cakewalk/splat-data/resolve/main/train.splat",lt=`#version 300 es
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
`,ut=`#version 300 es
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
`,d=document.getElementById("canvas"),k=document.getElementById("status"),ft=document.getElementById("stats"),F=document.getElementById("file"),o=d.getContext("webgl2",{antialias:!1});if(!o)throw new Error("WebGL2 not supported");function Y(e,t){const n=o.createShader(e);if(o.shaderSource(n,t),o.compileShader(n),!o.getShaderParameter(n,o.COMPILE_STATUS))throw new Error(o.getShaderInfoLog(n));return n}const p=o.createProgram();o.attachShader(p,Y(o.VERTEX_SHADER,lt));o.attachShader(p,Y(o.FRAGMENT_SHADER,ut));o.linkProgram(p);if(!o.getProgramParameter(p,o.LINK_STATUS))throw new Error(o.getProgramInfoLog(p));o.useProgram(p);o.disable(o.DEPTH_TEST);o.enable(o.BLEND);o.blendFuncSeparate(o.ONE_MINUS_DST_ALPHA,o.ONE,o.ONE_MINUS_DST_ALPHA,o.ONE);o.blendEquationSeparate(o.FUNC_ADD,o.FUNC_ADD);const _=e=>o.getUniformLocation(p,e),pt=_("projection"),ht=_("view"),mt=_("focal"),vt=_("viewport");o.uniform1i(_("u_texture"),0);const j=o.createVertexArray();o.bindVertexArray(j);const gt=o.createBuffer();o.bindBuffer(o.ARRAY_BUFFER,gt);o.bufferData(o.ARRAY_BUFFER,new Float32Array([-2,-2,2,-2,2,2,-2,2]),o.STATIC_DRAW);const H=o.getAttribLocation(p,"position");o.enableVertexAttribArray(H);o.vertexAttribPointer(H,2,o.FLOAT,!1,0,0);const G=o.createBuffer();o.bindBuffer(o.ARRAY_BUFFER,G);const K=o.getAttribLocation(p,"index");o.enableVertexAttribArray(K);o.vertexAttribIPointer(K,1,o.INT,0,0);o.vertexAttribDivisor(K,1);const O=o.createTexture();o.bindTexture(o.TEXTURE_2D,O);for(const e of[o.TEXTURE_WRAP_S,o.TEXTURE_WRAP_T])o.texParameteri(o.TEXTURE_2D,e,o.CLAMP_TO_EDGE);for(const e of[o.TEXTURE_MIN_FILTER,o.TEXTURE_MAG_FILTER])o.texParameteri(o.TEXTURE_2D,e,o.NEAREST);const c=new ct;window.viewer={camera:c};const $=new Worker(new URL(""+new URL("worker-1yrpkG-8.js",import.meta.url).href,import.meta.url),{type:"module"});let C=0,S=0,M=!1,A=null,W=0;const x=new URLSearchParams(location.search),q=x.get("embed")==="1",J=x.get("spin")==="1",xt=parseFloat(x.get("idle"))||5;let T=J,D=0,U=0,Z=!q;const N=wt(x.get("cam"));q&&document.body.classList.add("embed");yt(x.get("up"));function yt(e){if(!e)return;const t=e.split(",").map(Number);if(t.length===3&&t.every(Number.isFinite)){c.setCustomUp(t);return}let n=e.trim().toUpperCase();/^[+-]/.test(n)||(n="+"+n);const r=h.findIndex(i=>i.name===n);r>=0&&(c.upIndex=r)}function wt(e){if(!e)return null;const t=e.split(",").map(Number);return t.length===6&&t.every(Number.isFinite)?t:null}function Et(){const e=n=>+n.toFixed(4);return`up=${c.customUp?c.customUp.map(e).join(","):h[c.upIndex].name.replace("+","").toLowerCase()}&cam=${[...c.target,c.radius,c.yaw,c.pitch].map(e).join(",")}`}function Q(){Z=!0,T=!1,D=performance.now(),document.body.classList.add("interacted")}$.onmessage=e=>{const t=e.data;t.type==="loaded"?(o.bindTexture(o.TEXTURE_2D,O),o.texImage2D(o.TEXTURE_2D,0,o.RGBA32UI,t.texwidth,t.texheight,0,o.RGBA_INTEGER,o.UNSIGNED_INT,t.texdata),C=t.count,S=0,M=!1,A=null,N?(c.target=N.slice(0,3),[c.radius,c.yaw,c.pitch]=N.slice(3)):c.frame(t.center,t.radius),document.body.classList.add("loaded"),m(`${t.count.toLocaleString()} splats · processed in ${(t.ms/1e3).toFixed(1)}s`)):t.type==="sorted"?(o.bindBuffer(o.ARRAY_BUFFER,G),o.bufferData(o.ARRAY_BUFFER,t.depthIndex,o.DYNAMIC_DRAW),S=t.depthIndex.length,W=t.ms,M=!1):t.type==="error"&&(M=!1,m(`Error: ${t.message}`,!0))};function m(e,t=!1){k.textContent=e,k.classList.toggle("error",t)}async function tt(e){try{m(`Downloading ${e.split("/").pop().split("?")[0]}…`);const t=await fetch(e);if(!t.ok)throw new Error(`HTTP ${t.status}`);const n=Number(t.headers.get("content-length"))||0,r=t.body.getReader(),i=[];let s=0;for(;;){const{done:g,value:R}=await r.read();if(g)break;i.push(R),s+=R.length;const w=(s/1e6).toFixed(1);m(n?`Downloading… ${Math.round(100*s/n)}% (${w} MB)`:`Downloading… ${w} MB`)}const a=new Uint8Array(s);let y=0;for(const g of i)a.set(g,y),y+=g.length;ot(a.buffer)}catch(t){m(`Failed to load: ${t.message}`,!0)}}async function et(e){m(`Reading ${e.name}…`),ot(await e.arrayBuffer())}function ot(e){m("Processing splats…"),$.postMessage({type:"load",buffer:e},[e])}document.getElementById("load-sample").onclick=()=>tt(dt);document.getElementById("open-file").onclick=()=>F.click();F.onchange=()=>F.files[0]&&et(F.files[0]);window.addEventListener("dragover",e=>{e.preventDefault(),document.body.classList.add("dragging")});window.addEventListener("dragleave",()=>document.body.classList.remove("dragging"));window.addEventListener("drop",e=>{e.preventDefault(),document.body.classList.remove("dragging");const t=e.dataTransfer.files[0];t&&et(t)});x.get("url")&&tt(x.get("url"));const L=new Set;window.addEventListener("keydown",e=>{if(e.target instanceof HTMLInputElement||e.metaKey||e.ctrlKey)return;L.add(e.code),Q(),e.code==="KeyU"&&c.cycleUp();const t=.5*Math.PI/180;if(e.code==="KeyZ"&&c.tilt("roll",-t),e.code==="KeyX"&&c.tilt("roll",t),e.code==="KeyR"&&c.tilt("lean",t),e.code==="KeyF"&&c.tilt("lean",-t),e.code==="KeyC"){const n=Et();navigator.clipboard?.writeText(n).catch(()=>{}),console.log(n),m(`View copied: ${n}`)}});window.addEventListener("keyup",e=>L.delete(e.code));window.addEventListener("blur",()=>L.clear());const v=new Map;let z=0;d.addEventListener("contextmenu",e=>e.preventDefault());d.addEventListener("pointerdown",e=>{if(d.setPointerCapture(e.pointerId),Q(),v.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button,shift:e.shiftKey}),v.size===2){const[t,n]=[...v.values()];z=Math.hypot(t.x-n.x,t.y-n.y)}});d.addEventListener("pointermove",e=>{const t=v.get(e.pointerId);if(!t)return;const n=e.clientX-t.x,r=e.clientY-t.y;if(D=performance.now(),t.x=e.clientX,t.y=e.clientY,v.size===2){const[i,s]=[...v.values()],a=Math.hypot(i.x-s.x,i.y-s.y);c.zoom((z-a)*4),c.pan(n/2,r/2),z=a}else t.button===2||t.button===1||e.shiftKey?c.pan(n,r):c.orbit(n,r)});const nt=e=>v.delete(e.pointerId);d.addEventListener("pointerup",nt);d.addEventListener("pointercancel",nt);d.addEventListener("wheel",e=>{Z&&(e.preventDefault(),T=!1,D=performance.now(),c.zoom(e.deltaY))},{passive:!1});function bt(e,t,n,r){return new Float32Array([2*e/n,0,0,0,0,-(2*t)/r,0,0,0,0,1e3/(1e3-.01),1,0,0,-10/(1e3-.01),0])}function At(){const e=Math.min(window.devicePixelRatio||1,2),t=Math.round(d.clientWidth*e),n=Math.round(d.clientHeight*e);(d.width!==t||d.height!==n)&&(d.width=t,d.height=n)}let V=performance.now(),P=0,B=0,X=0;function it(e){const t=Math.min(.1,(e-V)/1e3);if(V=e,P+=t,B++,P>.5&&(X=B/P,P=0,B=0),At(),c.move(L,t),J&&!T&&!v.size&&!L.size&&e-D>xt*1e3&&(T=!0,U=0),T&&(U=Math.min(.15,U+t*.1)),T&&C&&(c.yaw+=t*U),o.viewport(0,0,d.width,d.height),o.clearColor(0,0,0,0),o.clear(o.COLOR_BUFFER_BIT),C){const n=c.viewMatrix(),r=[n[2],n[6],n[10]],i=!A||Math.abs(r[0]-A[0])+Math.abs(r[1]-A[1])+Math.abs(r[2]-A[2])>.002;!M&&i&&(M=!0,A=r,$.postMessage({type:"sort",view:n}));const s=d.height/(2*Math.tan(c.fovY/2)),a=s;o.uniformMatrix4fv(pt,!1,bt(a,s,d.width,d.height)),o.uniformMatrix4fv(ht,!1,n),o.uniform2fv(mt,[a,s]),o.uniform2fv(vt,[d.width,d.height]),S&&(o.bindVertexArray(j),o.bindTexture(o.TEXTURE_2D,O),o.drawArraysInstanced(o.TRIANGLE_FAN,0,4,S)),ft.textContent=`${X.toFixed(0)} fps · sort ${W.toFixed(0)} ms · up ${h[c.upIndex].name}`}requestAnimationFrame(it)}requestAnimationFrame(it);
