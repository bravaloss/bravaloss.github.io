(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))i(r);new MutationObserver(r=>{for(const a of r)if(a.type==="childList")for(const s of a.addedNodes)s.tagName==="LINK"&&s.rel==="modulepreload"&&i(s)}).observe(document,{childList:!0,subtree:!0});function n(r){const a={};return r.integrity&&(a.integrity=r.integrity),r.referrerPolicy&&(a.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?a.credentials="include":r.crossOrigin==="anonymous"?a.credentials="omit":a.credentials="same-origin",a}function i(r){if(r.ep)return;r.ep=!0;const a=n(r);fetch(r.href,a)}})();const u=(t,e)=>[t[0]+e[0],t[1]+e[1],t[2]+e[2]],g=(t,e)=>[t[0]-e[0],t[1]-e[1],t[2]-e[2]],f=(t,e)=>[t[0]*e,t[1]*e,t[2]*e],R=(t,e)=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2],A=(t,e)=>[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],I=t=>f(t,1/(Math.hypot(t[0],t[1],t[2])||1)),y=[{name:"-Y",v:[0,-1,0]},{name:"+Y",v:[0,1,0]},{name:"+Z",v:[0,0,1]},{name:"-Z",v:[0,0,-1]}];class oe{constructor(){this.target=[0,0,0],this.radius=5,this.yaw=0,this.pitch=.3,this.upIndex=0,this.fovY=60*Math.PI/180}get up(){return y[this.upIndex].v}frame(e,n){this.target=[...e],this.radius=n,this.yaw=0,this.pitch=.3}cycleUp(){this.upIndex=(this.upIndex+1)%y.length}#e(){const e=this.up,n=Math.abs(e[1])>.5?[0,0,1]:[0,1,0],i=I(A(n,e)),r=A(e,i);return{u:e,a:i,b:r}}eye(){const{u:e,a:n,b:i}=this.#e(),r=Math.cos(this.pitch),a=u(u(f(n,r*Math.cos(this.yaw)),f(i,r*Math.sin(this.yaw))),f(e,Math.sin(this.pitch)));return u(this.target,f(a,this.radius))}axes(){const e=this.eye(),n=I(g(this.target,e)),i=I(A(n,this.up)),r=A(n,i);return{eye:e,f:n,r:i,d:r}}viewMatrix(){const{eye:e,f:n,r:i,d:r}=this.axes();return new Float32Array([i[0],r[0],n[0],0,i[1],r[1],n[1],0,i[2],r[2],n[2],0,-R(i,e),-R(r,e),-R(n,e),1])}orbit(e,n){this.yaw-=e*.005,this.pitch=Math.max(-1.55,Math.min(1.55,this.pitch+n*.005))}pan(e,n){const{r:i,d:r}=this.axes(),a=this.radius*.0012;this.target=g(this.target,u(f(i,e*a),f(r,n*a)))}zoom(e){this.radius=Math.max(.01,this.radius*Math.exp(e*.001))}move(e,n){const{f:i,r}=this.axes(),a=this.radius*n*.8;let s=[0,0,0];return e.has("KeyW")&&(s=u(s,i)),e.has("KeyS")&&(s=g(s,i)),e.has("KeyD")&&(s=u(s,r)),e.has("KeyA")&&(s=g(s,r)),e.has("KeyE")&&(s=u(s,this.up)),e.has("KeyQ")&&(s=g(s,this.up)),s[0]||s[1]||s[2]?(this.target=u(this.target,f(s,a)),!0):!1}}const ne="https://huggingface.co/cakewalk/splat-data/resolve/main/train.splat",re=`#version 300 es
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
`,ie=`#version 300 es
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
`,d=document.getElementById("canvas"),$=document.getElementById("status"),ae=document.getElementById("stats"),T=document.getElementById("file"),o=d.getContext("webgl2",{antialias:!1});if(!o)throw new Error("WebGL2 not supported");function K(t,e){const n=o.createShader(t);if(o.shaderSource(n,e),o.compileShader(n),!o.getShaderParameter(n,o.COMPILE_STATUS))throw new Error(o.getShaderInfoLog(n));return n}const l=o.createProgram();o.attachShader(l,K(o.VERTEX_SHADER,re));o.attachShader(l,K(o.FRAGMENT_SHADER,ie));o.linkProgram(l);if(!o.getProgramParameter(l,o.LINK_STATUS))throw new Error(o.getProgramInfoLog(l));o.useProgram(l);o.disable(o.DEPTH_TEST);o.enable(o.BLEND);o.blendFuncSeparate(o.ONE_MINUS_DST_ALPHA,o.ONE,o.ONE_MINUS_DST_ALPHA,o.ONE);o.blendEquationSeparate(o.FUNC_ADD,o.FUNC_ADD);const w=t=>o.getUniformLocation(l,t),se=w("projection"),ce=w("view"),de=w("focal"),le=w("viewport");o.uniform1i(w("u_texture"),0);const X=o.createVertexArray();o.bindVertexArray(X);const ue=o.createBuffer();o.bindBuffer(o.ARRAY_BUFFER,ue);o.bufferData(o.ARRAY_BUFFER,new Float32Array([-2,-2,2,-2,2,2,-2,2]),o.STATIC_DRAW);const Y=o.getAttribLocation(l,"position");o.enableVertexAttribArray(Y);o.vertexAttribPointer(Y,2,o.FLOAT,!1,0,0);const H=o.createBuffer();o.bindBuffer(o.ARRAY_BUFFER,H);const U=o.getAttribLocation(l,"index");o.enableVertexAttribArray(U);o.vertexAttribIPointer(U,1,o.INT,0,0);o.vertexAttribDivisor(U,1);const D=o.createTexture();o.bindTexture(o.TEXTURE_2D,D);for(const t of[o.TEXTURE_WRAP_S,o.TEXTURE_WRAP_T])o.texParameteri(o.TEXTURE_2D,t,o.CLAMP_TO_EDGE);for(const t of[o.TEXTURE_MIN_FILTER,o.TEXTURE_MAG_FILTER])o.texParameteri(o.TEXTURE_2D,t,o.NEAREST);const c=new oe;window.viewer={camera:c};const B=new Worker(new URL(""+new URL("worker-1yrpkG-8.js",import.meta.url).href,import.meta.url),{type:"module"});let F=0,_=0,x=!1,m=null,j=0;const v=new URLSearchParams(location.search),G=v.get("embed")==="1";let C=v.get("spin")==="1",W=!G;const M=pe(v.get("cam"));G&&document.body.classList.add("embed");fe(v.get("up"));function fe(t){if(!t)return;let e=t.trim().toUpperCase();/^[+-]/.test(e)||(e="+"+e);const n=y.findIndex(i=>i.name===e);n>=0&&(c.upIndex=n)}function pe(t){if(!t)return null;const e=t.split(",").map(Number);return e.length===6&&e.every(Number.isFinite)?e:null}function he(){const t=n=>+n.toFixed(4);return`up=${y[c.upIndex].name.replace("+","").toLowerCase()}&cam=${[...c.target,c.radius,c.yaw,c.pitch].map(t).join(",")}`}function q(){W=!0,C=!1,document.body.classList.add("interacted")}B.onmessage=t=>{const e=t.data;e.type==="loaded"?(o.bindTexture(o.TEXTURE_2D,D),o.texImage2D(o.TEXTURE_2D,0,o.RGBA32UI,e.texwidth,e.texheight,0,o.RGBA_INTEGER,o.UNSIGNED_INT,e.texdata),F=e.count,_=0,x=!1,m=null,M?(c.target=M.slice(0,3),[c.radius,c.yaw,c.pitch]=M.slice(3)):c.frame(e.center,e.radius),document.body.classList.add("loaded"),p(`${e.count.toLocaleString()} splats · processed in ${(e.ms/1e3).toFixed(1)}s`)):e.type==="sorted"?(o.bindBuffer(o.ARRAY_BUFFER,H),o.bufferData(o.ARRAY_BUFFER,e.depthIndex,o.DYNAMIC_DRAW),_=e.depthIndex.length,j=e.ms,x=!1):e.type==="error"&&(x=!1,p(`Error: ${e.message}`,!0))};function p(t,e=!1){$.textContent=t,$.classList.toggle("error",e)}async function J(t){try{p(`Downloading ${t.split("/").pop().split("?")[0]}…`);const e=await fetch(t);if(!e.ok)throw new Error(`HTTP ${e.status}`);const n=Number(e.headers.get("content-length"))||0,i=e.body.getReader(),r=[];let a=0;for(;;){const{done:E,value:z}=await i.read();if(E)break;r.push(z),a+=z.length;const O=(a/1e6).toFixed(1);p(n?`Downloading… ${Math.round(100*a/n)}% (${O} MB)`:`Downloading… ${O} MB`)}const s=new Uint8Array(a);let N=0;for(const E of r)s.set(E,N),N+=E.length;Q(s.buffer)}catch(e){p(`Failed to load: ${e.message}`,!0)}}async function Z(t){p(`Reading ${t.name}…`),Q(await t.arrayBuffer())}function Q(t){p("Processing splats…"),B.postMessage({type:"load",buffer:t},[t])}document.getElementById("load-sample").onclick=()=>J(ne);document.getElementById("open-file").onclick=()=>T.click();T.onchange=()=>T.files[0]&&Z(T.files[0]);window.addEventListener("dragover",t=>{t.preventDefault(),document.body.classList.add("dragging")});window.addEventListener("dragleave",()=>document.body.classList.remove("dragging"));window.addEventListener("drop",t=>{t.preventDefault(),document.body.classList.remove("dragging");const e=t.dataTransfer.files[0];e&&Z(e)});v.get("url")&&J(v.get("url"));const L=new Set;window.addEventListener("keydown",t=>{if(!(t.target instanceof HTMLInputElement||t.metaKey||t.ctrlKey)&&(L.add(t.code),q(),t.code==="KeyU"&&c.cycleUp(),t.code==="KeyC")){const e=he();navigator.clipboard?.writeText(e).catch(()=>{}),console.log(e),p(`View copied: ${e}`)}});window.addEventListener("keyup",t=>L.delete(t.code));window.addEventListener("blur",()=>L.clear());const h=new Map;let S=0;d.addEventListener("contextmenu",t=>t.preventDefault());d.addEventListener("pointerdown",t=>{if(d.setPointerCapture(t.pointerId),q(),h.set(t.pointerId,{x:t.clientX,y:t.clientY,button:t.button,shift:t.shiftKey}),h.size===2){const[e,n]=[...h.values()];S=Math.hypot(e.x-n.x,e.y-n.y)}});d.addEventListener("pointermove",t=>{const e=h.get(t.pointerId);if(!e)return;const n=t.clientX-e.x,i=t.clientY-e.y;if(e.x=t.clientX,e.y=t.clientY,h.size===2){const[r,a]=[...h.values()],s=Math.hypot(r.x-a.x,r.y-a.y);c.zoom((S-s)*4),c.pan(n/2,i/2),S=s}else e.button===2||e.button===1||t.shiftKey?c.pan(n,i):c.orbit(n,i)});const ee=t=>h.delete(t.pointerId);d.addEventListener("pointerup",ee);d.addEventListener("pointercancel",ee);d.addEventListener("wheel",t=>{W&&(t.preventDefault(),C=!1,c.zoom(t.deltaY))},{passive:!1});function me(t,e,n,i){return new Float32Array([2*t/n,0,0,0,0,-(2*e)/i,0,0,0,0,1e3/(1e3-.01),1,0,0,-10/(1e3-.01),0])}function ve(){const t=Math.min(window.devicePixelRatio||1,2),e=Math.round(d.clientWidth*t),n=Math.round(d.clientHeight*t);(d.width!==e||d.height!==n)&&(d.width=e,d.height=n)}let V=performance.now(),b=0,P=0,k=0;function te(t){const e=Math.min(.1,(t-V)/1e3);if(V=t,b+=e,P++,b>.5&&(k=P/b,b=0,P=0),ve(),c.move(L,e),C&&F&&(c.yaw+=e*.15),o.viewport(0,0,d.width,d.height),o.clearColor(0,0,0,0),o.clear(o.COLOR_BUFFER_BIT),F){const n=c.viewMatrix(),i=[n[2],n[6],n[10]],r=!m||Math.abs(i[0]-m[0])+Math.abs(i[1]-m[1])+Math.abs(i[2]-m[2])>.002;!x&&r&&(x=!0,m=i,B.postMessage({type:"sort",view:n}));const a=d.height/(2*Math.tan(c.fovY/2)),s=a;o.uniformMatrix4fv(se,!1,me(s,a,d.width,d.height)),o.uniformMatrix4fv(ce,!1,n),o.uniform2fv(de,[s,a]),o.uniform2fv(le,[d.width,d.height]),_&&(o.bindVertexArray(X),o.bindTexture(o.TEXTURE_2D,D),o.drawArraysInstanced(o.TRIANGLE_FAN,0,4,_)),ae.textContent=`${k.toFixed(0)} fps · sort ${j.toFixed(0)} ms · up ${y[c.upIndex].name}`}requestAnimationFrame(te)}requestAnimationFrame(te);
