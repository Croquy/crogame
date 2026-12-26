// Chaîne d'image : rayons de poussière (1/4 de résolution), halo, étalonnage, anticrénelage.
import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mk = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const T = () => ({ value: null });
    this.ray = mk(`varying vec2 v; uniform sampler2D tD; uniform highp sampler2DShadow tS; uniform mat4 uInv,uShadow; uniform vec3 uCam,uMin,uMax,uSun,uAmb; uniform float uT;
      float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      float n3(vec3 p){ return .5+.5*sin(p.x*2.1+uT*.10+sin(p.y*2.7-uT*.07)*1.3)*sin(p.y*1.7+p.z*2.3+uT*.05); }
      void main(){ float d=texture2D(tD,v).r; vec4 q=uInv*vec4(v*2.-1.,d*2.-1.,1.); vec3 e=q.xyz/q.w-uCam; float L=length(e); vec3 R=e/L;
        vec3 t=max((uMax-uCam)/R,(uMin-uCam)/R); L=min(L,min(min(t.x,t.y),t.z)); const int N=22; float s=L/float(N), j=h(gl_FragCoord.xy); float a=0.;
        for(int i=0;i<N;i++){ vec3 p=uCam+R*s*(float(i)+j); vec4 c=uShadow*vec4(p,1.); c.xyz/=c.w; a+=textureLod(tS,vec3(c.xy,c.z-.0015),0.)*(.55+.9*n3(p)); }
        float mu=dot(R,-uSun); float ph=.35+1.5*pow(max(0.,mu*.5+.5),5.); gl_FragColor=vec4(uSun.x*0.+a*s*ph*vec3(1.,.95,.84)*.046+uAmb*L,1.); }`,
      { tD: T(), tS: T(), uInv: { value: new THREE.Matrix4() }, uShadow: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uMin: T(), uMax: T(), uSun: T(), uAmb: { value: new THREE.Vector3(.0008, .0011, .0012) }, uT: { value: 0 } });
    this.blur = mk(`varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,v).rgb*.227; c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316; c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { t: T(), d: { value: new THREE.Vector2() } });
    // on borne les pixels très brillants : un reflet infini noircirait toute l'image (leçon de la recette Zombie Siege)
    this.down = mk(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float th; vec3 s(vec2 o){ vec3 c=texture2D(t,v+o*px).rgb; c=min(max(c,0.),vec3(24.)); if(!(c.r+c.g+c.b>=0.)) c=vec3(0.); return c; }
      void main(){ vec3 c=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*(th>0.?max(0.,l-th)/max(l,1e-4):1.),1.); }`, { t: T(), px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.add = mk('varying vec2 v; uniform sampler2D t; uniform float k; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb*k,1.); }', { t: T(), k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.comp = mk(`varying vec2 v; uniform sampler2D tC,tB,tR; uniform float uE,uT,uFade; uniform vec2 px;
      vec3 agx(vec3 c){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
        c=A*c; c=clamp(log2(max(c,1e-10)),-12.47393,4.026069); c=(c+12.47393)/16.5; vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
        float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.36)); l=dot(c,vec3(.2126,.7152,.0722)); c=l+1.24*(c-l);
        const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return clamp(B*c,0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 c=v-.5; float r2=dot(c,c); vec2 o=c*r2*.0045; vec3 x=vec3(texture2D(tC,v+o).r,texture2D(tC,v).g,texture2D(tC,v-o).b); x=min(max(x,0.),vec3(60.));
        x+=texture2D(tR,v).rgb; x+=texture2D(tB,v).rgb*.10; x*=uE*(1.-r2*.85); x=agx(x);
        float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(x*vec3(.94,1.01,1.02),x*vec3(1.02,1.005,.965),smoothstep(.1,.75,l)); x+=(h(v*913.+fract(uT))-.5)*.022*(1.-l*.6); x*=uFade; gl_FragColor=vec4(x,dot(x,vec3(.299,.587,.114))); }`,
      { tC: T(), tB: T(), tR: T(), uE: { value: 1 }, uT: { value: 0 }, uFade: { value: 1 }, px: T() });
    this.fxaa = mk(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec4 m=texture2D(t,v); float a=texture2D(t,v+vec2(-1,-1)*px).a,b=texture2D(t,v+vec2(1,-1)*px).a,c=texture2D(t,v+vec2(-1,1)*px).a,d=texture2D(t,v+vec2(1,1)*px).a;
      float lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d))); if(hi-lo<max(.035,hi*.1)){ gl_FragColor=vec4(m.rgb,1.); return; }
      vec2 k=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); k=clamp(k/(min(abs(k.x),abs(k.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*px; vec3 A=.5*(texture2D(t,v+k*(-1./6.)).rgb+texture2D(t,v+k/6.).rgb); vec4 B1=texture2D(t,v-k*.5),B2=texture2D(t,v+k*.5); vec3 B=A*.5+.25*(B1.rgb+B2.rgb); float l=dot(B,vec3(.299,.587,.114)); gl_FragColor=vec4(l<lo||l>hi?A:B,1.); }`, { t: T(), px: { value: new THREE.Vector2() } });
    this.noir = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.noir.needsUpdate = true; this.msaa = 0; this.rayons = this.halo = this.lisse = true;
  }
  size(w, h) {
    this.w = w; this.h = h; for (const t of this.rts || []) t.dispose();
    const H = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = H(w, h, { depthBuffer: true, samples: this.msaa }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rA = H(w / 4, h / 4); this.rB = H(w / 4, h / 4); this.b = []; for (let i = 0, a = w / 2, b = h / 2; i < 5; i++, a /= 2, b /= 2) this.b.push([H(a, b), H(a, b)]);
    this.ldr = H(w, h, { type: THREE.UnsignedByteType }); this.rts = [this.main, this.rA, this.rB, this.ldr, ...this.b.flat()];
  }
  pass(m, target, clear = true) { this.quad.material = m; this.r.setRenderTarget(target); this.r.autoClear = clear; this.r.render(this.sc, this.cam); this.r.autoClear = true; }
  render(scene, camera, light, t, sunDir, box) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, camera); const info = { calls: r.info.render.calls, tris: r.info.render.triangles };
    const u = this.ray.uniforms; if (this.rayons && light.shadow.map) {
      u.tD.value = this.main.depthTexture; u.tS.value = light.shadow.map.depthTexture; u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uShadow.value.copy(light.shadow.matrix); u.uCam.value.setFromMatrixPosition(camera.matrixWorld); u.uMin.value = box.min; u.uMax.value = box.max; u.uSun.value = sunDir; u.uT.value = t; this.pass(this.ray, this.rA);
      const B = this.blur.uniforms; for (let i = 0; i < 2; i++) { B.t.value = this.rA.texture; B.d.value.set((1 + i * .6) / this.rA.width, 0); this.pass(this.blur, this.rB); B.t.value = this.rB.texture; B.d.value.set(0, (1 + i * .6) / this.rA.height); this.pass(this.blur, this.rA); }
    }
    let src = this.main; if (this.halo) this.b.forEach(([a, b], i) => { const D = this.down.uniforms; D.t.value = src.texture; D.px.value.set(.5 / src.width, .5 / src.height); D.th.value = i ? 0 : 1.6; this.pass(this.down, a); const B = this.blur.uniforms; B.t.value = a.texture; B.d.value.set(1 / a.width, 0); this.pass(this.blur, b); B.t.value = b.texture; B.d.value.set(0, 1 / a.height); this.pass(this.blur, a); src = a; });
    if (this.halo) for (let i = 4; i > 0; i--) { this.add.uniforms.t.value = this.b[i][0].texture; this.add.uniforms.k.value = 1.1; this.pass(this.add, this.b[i - 1][0], false); }
    const C = this.comp.uniforms; C.tC.value = this.main.texture; C.tB.value = this.b[0][0].texture; C.tR.value = this.rayons ? this.rA.texture : this.noir; C.uT.value = t; this.pass(this.comp, this.lisse ? this.ldr : null); if (!this.lisse) return info;
    this.fxaa.uniforms.t.value = this.ldr.texture; this.fxaa.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.fxaa, null); return info;
  }
}
