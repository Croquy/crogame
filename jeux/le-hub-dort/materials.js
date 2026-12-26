// Lumière cuite dans Blender + un seul soleil en direct. Tout le reste (rebonds, ciel) est déjà calculé.
import * as THREE from 'three';
export const ENV = { map: { value: null }, probe: new THREE.Vector3(0.1, 1.45, 0.25), min: new THREE.Vector3(-2.3, 0, -2.2), max: new THREE.Vector3(2.3, 3.05, 2.2) };
ENV.win = new THREE.Vector3(0.175, 1.95, -2.35); ENV.sky = new THREE.Vector3(-0.2, 3.3, 0.32); const WIN = ENV.win, SKY = ENV.sky;
export const regleEnv = (e) => { for (const k of ['min', 'max', 'probe', 'win', 'sky']) ENV[k].copy(e[k]); };
const G = { uProbe: { value: ENV.probe }, uMin: { value: ENV.min }, uMax: { value: ENV.max }, uWin: { value: WIN }, uSkyl: { value: SKY }, uSpec: { value: 1 }, uInd: { value: 1.25 } };
// o.zone : volume propre (sas) ; o.sansSoleil : ignore le soleil. o.lm : lightmap ; o.lmOpen + o.mix : deuxième lightmap (tiroir ouvert) ; o.vlight : lumière par sommet ; o.packed : relief R,B + rugosité G
export function patch(mat, o = {}) {
  const U = { ...G, uLm: { value: o.lm || null }, uLmO: { value: o.lmOpen || null }, uMix: o.mix || { value: 1 }, uK: { value: o.k ?? 1 } };
  if (o.zone) Object.assign(U, { uProbe: { value: o.zone.probe }, uMin: { value: o.zone.min }, uMax: { value: o.zone.max }, uWin: { value: o.zone.win }, uSkyl: { value: o.zone.sky } });
  mat.userData.U = U;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec2 vLU; ${o.vlight ? 'attribute vec3 light; varying vec3 vLight;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vWP=(modelMatrix*vec4(transformed,1.)).xyz; vLU=uv; ${o.vlight ? 'vLight=light;' : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec2 vLU; ${o.vlight ? 'varying vec3 vLight;' : 'uniform sampler2D uLm;'} ${o.lmOpen ? 'uniform sampler2D uLmO;' : ''}
      uniform vec3 uProbe,uMin,uMax,uWin,uSkyl; uniform float uSpec,uInd,uMix,uK;`);
    if (o.sansSoleil) f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_DIR_LIGHTS > 0 )', '( 0 > 1 )')); // le sas : le soleil n'y entre jamais
    if (o.packed) f = f.replace('#include <normal_fragment_maps>', `vec2 pk=texture2D(normalMap,vNormalMapUv).rb*2.-1.; pk*=normalScale; normal=normalize(tbn*vec3(pk,sqrt(max(0.,1.-dot(pk,pk)))));`);
    f = f.replace('#include <lights_fragment_maps>', `
      vec3 lmI = ${o.vlight ? 'vLight' : o.lmOpen ? 'mix(texture2D(uLm,vLU).rgb,texture2D(uLmO,vLU).rgb,uMix)' : 'texture2D(uLm,vLU).rgb'};
      lmI *= ${o.vlight && o.mix ? 'uMix*' : ''}uK*uInd*3.14159;
      { // le relief réagit aussi à la lumière cuite : on la suppose venir de la fenêtre et de la verrière
        vec3 a=normalize((viewMatrix*vec4(uWin,1.)).xyz+vViewPosition), b=normalize((viewMatrix*vec4(uSkyl,1.)).xyz+vViewPosition), c=normalize(a+b*.7);
        float g0=.38+.62*max(0.,dot(nonPerturbedNormal,c)), g1=.38+.62*max(0.,dot(normal,c)); irradiance += lmI*clamp(g1/g0,.45,1.9);
      }
      { vec3 R=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix); R=normalize(mix(R,transformDirectionByInverseViewMatrix(normal,viewMatrix),material.roughness*material.roughness));
        vec3 t=max((uMax-vWP)/R,(uMin-vWP)/R); float d=min(min(t.x,t.y),t.z); vec3 Q=normalize(vWP+R*max(d,.05)-uProbe);
        float occ=clamp(dot(lmI,vec3(.3333))*.55,0.,1.);
        radiance += textureLod(envMap,envMapRotation*Q,roughnessToMip(material.roughness)).rgb*uSpec*mix(occ,min(1.,occ*2.5),1.-material.roughness); }`);
    if (o.plant) f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=.12;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=max(roughnessFactor,.84);');
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => [!!o.vlight, !!o.lmOpen, !!o.mix, !!o.packed, !!o.sansSoleil].join();
  return mat;
}
