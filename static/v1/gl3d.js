/* VOLTAGE mini 3D engine — WebGL 1, no external libraries (works offline inside the APK WebView) */
(function () {
  const G = {};
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  // T * Ry * Rx * Rz * S
  function trs(x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) {
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
    return new Float32Array([
      (a * e + b * d * f) * sx, c * f * sx, (-b * e + a * d * f) * sx, 0,
      (-a * f + b * d * e) * sy, c * e * sy, (b * f + a * d * e) * sy, 0,
      b * c * sz, -d * sz, a * c * sz, 0, x, y, z, 1]);
  }
  G.mul = mul; G.trs = trs;

  const VS = `attribute vec3 p,n;attribute vec2 u;uniform mat4 VP,M;uniform vec3 IS;varying vec3 N,W;varying vec2 U;
  void main(){vec4 w=M*vec4(p,1.0);W=w.xyz;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*(n*IS);U=u;gl_Position=VP*w;}`;
  const FS = `precision mediump float;varying vec3 N,W;varying vec2 U;uniform vec3 C,EYE;uniform sampler2D T;uniform vec2 REP;uniform float TX,EM,AL,SP;
  float pt(vec3 n,vec3 l){vec3 d=l-W;float q=dot(d,d);return max(dot(n,normalize(d)),0.0)/(1.0+q*0.07);}
  void main(){vec3 base=C;if(TX>0.5)base*=texture2D(T,U*REP).rgb;vec3 n=normalize(N);
  vec3 amb=mix(vec3(0.34,0.31,0.29),vec3(0.55,0.57,0.60),n.y*0.5+0.5);
  float d=pt(n,vec3(-3.0,3.9,-2.5))+pt(n,vec3(3.0,3.9,-2.5))+pt(n,vec3(0.0,3.9,1.5))+pt(n,vec3(0.0,3.9,6.2));
  float sun=max(dot(n,normalize(vec3(-0.7,0.5,0.35))),0.0)*0.16;
  vec3 lit=base*(amb+vec3(1.0,0.95,0.86)*d*0.62+sun);
  vec3 h=normalize(normalize(EYE-W)+normalize(vec3(0.0,3.9,-1.0)-W));lit+=SP*pow(max(dot(n,h),0.0),60.0);
  gl_FragColor=vec4(mix(lit,base,EM),AL);}`;

  function box() {
    const v = [], faces = [[[1,0,0],[0,0,-1],[0,1,0]], [[-1,0,0],[0,0,1],[0,1,0]], [[0,1,0],[1,0,0],[0,0,-1]], [[0,-1,0],[1,0,0],[0,0,1]], [[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[-1,0,0],[0,1,0]]];
    for (const [n, a, b] of faces) [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].forEach(([s, t]) => {
      for (let i = 0; i < 3; i++) v.push(n[i] * .5 + a[i] * (s - .5) + b[i] * (t - .5));
      v.push(...n, s, 1 - t);
    });
    return v;
  }
  function sphere(N = 16, M = 12) {
    const v = [], P = (i, j) => { const a = i / N * 2 * Math.PI, b = j / M * Math.PI, x = Math.sin(b) * Math.sin(a), y = Math.cos(b), z = Math.sin(b) * Math.cos(a); v.push(x * .5, y * .5, z * .5, x, y, z, i / N, j / M); };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { P(i, j); P(i, j + 1); P(i + 1, j + 1); P(i, j); P(i + 1, j + 1); P(i + 1, j); }
    return v;
  }
  function cyl(N = 16) {
    const v = [], P = (a, y, ny) => { const x = Math.sin(a), z = Math.cos(a); v.push(x * .5, y, z * .5, ny ? 0 : x, ny, ny ? 0 : z, 0, 0); };
    for (let i = 0; i < N; i++) {
      const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI;
      P(a, -.5, 0); P(b, -.5, 0); P(b, .5, 0); P(a, -.5, 0); P(b, .5, 0); P(a, .5, 0);
      for (const s of [1, -1]) { v.push(0, s * .5, 0, 0, s, 0, 0, 0); P(a, s * .5, s); P(b, s * .5, s); }
    }
    return v;
  }

  G.create = function (canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const U = {}; ["VP", "M", "IS", "C", "EYE", "T", "REP", "TX", "EM", "AL", "SP"].forEach(k => U[k] = gl.getUniformLocation(pr, k));
    const A = ["p", "n", "u"].map(k => gl.getAttribLocation(pr, k));
    const mk = v => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return { b, n: v.length / 8 }; };
    const geo = { box: mk(box()), sphere: mk(sphere()), cyl: mk(cyl()) };
    const rgb = {}; const col = h => rgb[h] || (rgb[h] = (() => { const n = parseInt(String(h).replace("#", ""), 16); return Number.isFinite(n) ? [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] : [.6, .6, .6]; })());
    let cur = null, clear = [], textures = [];
    function texture(cv) {
      const t = gl.createTexture(); textures.push(t);
      const up = () => {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cv);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      };
      up(); return { t, update: up };
    }
    function draw(shape, M, color, o) {
      o = o || {};
      const g = geo[shape];
      if (cur !== g) { cur = g; gl.bindBuffer(gl.ARRAY_BUFFER, g.b); [[3, 0], [3, 12], [2, 24]].forEach(([s, off], i) => { gl.enableVertexAttribArray(A[i]); gl.vertexAttribPointer(A[i], s, gl.FLOAT, false, 32, off); }); }
      gl.uniformMatrix4fv(U.M, false, M);
      const s2 = i => 1 / Math.max(1e-8, M[i] * M[i] + M[i + 1] * M[i + 1] + M[i + 2] * M[i + 2]);
      gl.uniform3f(U.IS, s2(0), s2(4), s2(8));
      gl.uniform3fv(U.C, col(color));
      gl.uniform1f(U.EM, o.em || 0); gl.uniform1f(U.AL, o.al == null ? 1 : o.al); gl.uniform1f(U.SP, o.sp || 0);
      gl.uniform1f(U.TX, o.tex ? 1 : 0);
      if (o.tex) { gl.bindTexture(gl.TEXTURE_2D, o.tex.t); gl.uniform2f(U.REP, o.rx || 1, o.ry || 1); }
      gl.drawArrays(gl.TRIANGLES, 0, g.n);
    }
<<<<<<< HEAD
    function begin(eye, yaw, pitch, zoom = 1) {
      const w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.clearColor(.08, .09, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // wider vertical angle in portrait so the room never feels like a keyhole
      const z = Math.max(0.85, Math.min(3.4, Number(zoom) || 1));
      const baseFov = w < h ? 78 : 62;
      const f = 1 / Math.tan((baseFov / z) * Math.PI / 360), n = .08, far = 60;
=======
    function begin(eye, yaw, pitch) {
      const w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.clearColor(.08, .09, .11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // wider vertical angle in portrait so the room never feels like a keyhole
      const f = 1 / Math.tan((w < h ? 78 : 62) * Math.PI / 360), n = .08, far = 60;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      const P = new Float32Array([f * h / w, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]);
      const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
      const F = [sy * cp, sp, cy * cp], R = [-cy, 0, sy], Up = [-sy * sp, cp, -cy * sp];
      const dot = a => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
      const V = new Float32Array([R[0], Up[0], -F[0], 0, R[1], Up[1], -F[1], 0, R[2], Up[2], -F[2], 0, -dot(R), -dot(Up), dot(F), 1]);
      const VP = mul(P, V); clear = VP;
      gl.uniformMatrix4fv(U.VP, false, VP); gl.uniform3fv(U.EYE, eye); cur = null;
    }
    function blend(on) { if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); } }
    function project(x, y, z) {
      const m = clear, w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w < .2) return null;
      return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * canvas.clientWidth, y: (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * canvas.clientHeight, d: w };
    }
    function dispose() { textures.forEach(t => gl.deleteTexture(t)); const l = gl.getExtension("WEBGL_lose_context"); l && l.loseContext(); }
    return { draw, begin, blend, project, texture, dispose };
  };
  window.VGL = G;
})();
