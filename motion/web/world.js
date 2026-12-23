// The place we fly in: sky, sun, sea, beach city, traffic. Everything is drawn in code and laid out around the flyer.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TIMES = {
  day: { name: 'Day', sun: [-.45, .74, .5], zenith: '#1f5fae', mid: '#6fa9da', low: '#cfe3ec', light: '#fff1dc', power: 4.2, env: .9, cloud: '#ffffff', shade: '#9fb2c6', night: 0, fog: .00062, exposure: .92 },
  sunset: { name: 'Sunset', sun: [-.80, .21, .56], zenith: '#28507f', mid: '#8a9cb0', low: '#f3b184', light: '#ffc48a', power: 4.6, env: .95, cloud: '#ffd9b8', shade: '#8d7487', night: .25, fog: .00075, exposure: 1.0 },
  night: { name: 'Night', sun: [-.42, .62, .55], zenith: '#050b1a', mid: '#0c1a30', low: '#2a3850', light: '#9fc0ea', power: .85, env: .75, cloud: '#33415c', shade: '#0c1424', night: 1, fog: .0008, exposure: 1.25 },
};
export const CELL = 64, COAST = 3; // blocks; from COAST on (towards +x) it is beach, then sea
const SHORE = (COAST - .5) * CELL + 46;
export const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;

export class World {
  constructor(scene, gl) {
    this.scene = scene; this.gl = gl; this.t = 0; this.plazas = [[0, 0]]; this.at = '';
    this.u = { time: { value: 0 }, night: { value: 0 }, sun: { value: new THREE.Vector3() } };
    this.sky(); this.ground(); this.sea(); this.city(); this.palms(); this.traffic(); this.lamps();
    this.sun = new THREE.DirectionalLight('#fff', 4); this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .06;
    const c = this.sun.shadow.camera; c.near = 1; c.far = 900; this.reach(90); scene.add(this.sun, this.sun.target); scene.fog = new THREE.FogExp2('#fff', .0007);
    this.setTime('sunset');
  }
  reach(r) { if (this.r === r) return; this.r = r; const c = this.sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); }

  // --- a chunk of shader in a standard material, with the world position and normal at hand
  patch(mat, color, light = '', inst = false) {
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uTime: this.u.time, uNight: this.u.night, uSun: this.u.sun });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;varying vec3 wn;varying vec3 op;varying float seed;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nop=position;wn=normal;seed=0.;wp=(modelMatrix*${inst ? 'instanceMatrix*' : ''}vec4(position,1.)).xyz;${inst ? 'seed=fract(instanceMatrix[3].x*.0137+instanceMatrix[3].z*.0291);' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wp;varying vec3 wn;varying vec3 op;varying float seed;uniform float uTime,uNight;uniform vec3 uSun;float vRough=-1.,vMetal=-1.;vec3 vGlow=vec3(0.),vBump=vec3(0.);\n${NOISE}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\n{' + color + '}')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vRough>=0.)roughnessFactor=vRough;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(vMetal>=0.)metalnessFactor=vMetal;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+mat3(viewMatrix)*vBump);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlow;' + light);
    };
    return mat;
  }

  sky() {
    const g = new THREE.SphereGeometry(1, 48, 32);
    this.skyU = { zenith: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, light: { value: new THREE.Color() }, sun: this.u.sun, night: this.u.night, time: this.u.time, disc: { value: 1 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*100.,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 zenith,mid,low,cloud,shade,light,sun;uniform float night,time,disc;${NOISE}
      void main(){vec3 n=normalize(d);float h=max(n.y,0.),s=max(dot(n,sun),0.);
        vec3 c=mix(low,mid,smoothstep(0.,.24,h));c=mix(c,zenith,smoothstep(.12,.85,h));
        c+=light*(pow(s,6.)*.16+pow(s,40.)*.22)*(1.-night*.75);
        if(night>.5){vec2 q=n.xz/(n.y+.35)*90.;vec2 i=floor(q);float r=h21(i);float st=smoothstep(.985,1.,r)*smoothstep(.35,.0,length(fract(q)-.5))*smoothstep(.05,.3,h);c+=st*(.6+.4*sin(time*2.+r*90.))*night;}
        c+=light*(smoothstep(.9993,.99965,s)*mix(26.,3.,night)+pow(s,900.)*mix(1.6,.35,night))*disc;
        if(n.y>.012){vec2 p=n.xz/(n.y+.09)*1.15+time*.004;float a=fbm(p),b=fbm(p*2.7+3.1);float k=smoothstep(.47,.78,a+.28*(b-.5));
          float lit=smoothstep(-.12,.22,a-fbm(p+sun.xz*.16));vec3 cc=mix(shade,cloud,lit)+light*pow(s,10.)*.5*(1.-night)*(1.-k*.6);
          c=mix(c,cc,k*smoothstep(.012,.17,n.y)*.9);}
        if(n.y<0.)c=mix(low,low*.55,smoothstep(0.,-.4,n.y));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
    this.skyMesh = new THREE.Mesh(g, m); this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = -10; this.scene.add(this.skyMesh);
    this.pm = new THREE.PMREMGenerator(this.gl); this.envScene = new THREE.Scene(); this.envMesh = new THREE.Mesh(g, m); this.envMesh.frustumCulled = false; this.envScene.add(this.envMesh);
  }
  setTime(k) {
    const T = TIMES[k]; this.time = k; this.u.sun.value.set(...T.sun).normalize(); this.u.night.value = T.night;
    for (const n of ['zenith', 'mid', 'low', 'cloud', 'shade', 'light']) this.skyU[n].value.set(T[n]);
    this.sun.color.set(T.light); this.sun.intensity = T.power; this.scene.fog.color.set(T.low).lerp(new THREE.Color(T.mid), .35); this.scene.fog.density = T.fog; this.gl.toneMappingExposure = T.exposure;
    this.skyU.disc.value = 0; const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 200); this.skyU.disc.value = 1; if (old) old.dispose();
    this.scene.environment = this.env.texture; this.scene.environmentIntensity = T.env;
  }

  ground() {
    const m = this.patch(new THREE.MeshStandardMaterial(), `
      vec2 p=mod(wp.xz+${CELL / 2}.,${CELL}.)-${CELL / 2}.;vec2 a=${CELL / 2}.-abs(p);float e=min(a.x,a.y);float far=smoothstep(120.,500.,length(vViewPosition));
      float beach=smoothstep(-2.,2.,wp.x-${(COAST - .5) * CELL + 9}.);
      float n=fbm(wp.xz*.35),fine=vn(wp.xz*9.);
      float road=smoothstep(9.05,8.95,e),kerb=smoothstep(9.45,9.4,e)*(1.-road),walk=smoothstep(12.55,12.45,e);
      vec3 plaza=mix(vec3(.45,.40,.34),vec3(.56,.51,.44),n);vec2 tl=abs(fract(wp.xz/1.2)-.5);plaza*=mix(.82,1.,smoothstep(.0,.03,.5-max(tl.x,tl.y)))+far*.05;
      vec2 cl=floor((wp.xz+32.)/64.);float park=step(abs(cl.x),.5)*step(.5,mod(abs(cl.y),3.))*smoothstep(15.4,15.6,e+.0);vec2 pq=p-vec2(sin(p.y*.12)*5.,0.);park*=smoothstep(1.7,1.9,abs(pq.x));
      vec3 grass=mix(vec3(.075,.135,.035),vec3(.15,.21,.06),fbm(wp.xz*.16))*(.72+.5*mix(vn(wp.xz*vec2(14.,11.)),.5,far));plaza=mix(plaza*.80,grass,park);
      vec3 side=mix(vec3(.46,.44,.41),vec3(.55,.53,.49),n);vec2 t2=abs(fract(wp.xz/2.)-.5);side*=mix(.78,1.,smoothstep(0.,.02,.5-max(t2.x,t2.y)));
      vec3 as=mix(vec3(.055,.058,.064),vec3(.10,.10,.105),n*.8+fine*.2*(1.-far));
      bool alongz=a.x<a.y;float u=alongz?wp.z:wp.x,v=alongz?a.x:a.y;float inter=step(max(a.x,a.y),9.4);
      float w=.07+far*.12;float lane=(smoothstep(w+.03,w,abs(v-.22)))*.9;float dash=smoothstep(w+.03,w,abs(v-4.6))*step(.55,fract(u/9.));
      float edgeL=smoothstep(w+.02,w,abs(v-8.4));float cd=abs(max(a.x,a.y)-11.2);float cross_=step(cd,1.5)*step(.5,fract(v/1.1));
      vec3 paint=mix(vec3(.75),vec3(.80,.55,.12),lane);float pk=max(max(lane,dash),edgeL*.8)*(1.-inter)*step(1.6,cd);pk=max(pk,cross_*(1.-inter));pk*=.55+.45*vn(wp.xz*3.);
      vec3 c=mix(plaza,side,walk);c=mix(c,vec3(.60,.58,.54),kerb);c=mix(c,mix(as,paint,pk),road);float r=mix(mix(.75,.85,n),mix(.62,.85,fine),road);
      vec3 sand=mix(vec3(.66,.54,.38),vec3(.80,.68,.50),fbm(wp.xz*.12))*(.92+.08*vn(wp.xz*5.));float edge=wp.x-${SHORE}.+sin(wp.z*.06)*3.+sin(wp.z*.021+2.)*5.;
      float tide=edge+sin(uTime*.55+wp.z*.012)*2.6;float wet=smoothstep(-9.,-1.,edge);sand*=mix(1.,.55,wet);c=mix(c,sand,beach);r=mix(r,mix(.95,.32,wet),beach);
      vec2 lp=abs(a-vec2(10.6));float ld=length(vec2(e-9.,mod(alongz?wp.z:wp.x,21.33)-10.66));vGlow+=vec3(1.,.72,.42)*c*uNight*uNight*exp(-ld*ld*.018)*1.5*(1.-beach);
      diffuseColor.rgb=c;vRough=r;`);
    this.land = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); this.land.receiveShadow = true; this.scene.add(this.land);
  }
  sea() {
    const m = this.patch(new THREE.MeshStandardMaterial({ transparent: true }), `
      float D=length(vViewPosition),k=1.-smoothstep(60.,1400.,D);vec2 q=wp.xz;float t=uTime;float e=.35+D*.004;
      #define W(p) (fbm((p)*.055+vec2(t*.10,t*.05))*2.6+fbm((p)*.22+vec2(-t*.16,t*.21))*.7+vn((p)*1.1+t*.8)*.10*k)
      float w0=W(q);vBump=vec3(w0-W(q+vec2(e,0.)),0.,w0-W(q+vec2(0.,e)))/e*(.16+.5*k);
      float edge=q.x-${SHORE}.+sin(q.y*.06)*3.+sin(q.y*.021+2.)*5.+sin(t*.55+q.y*.012)*2.6;float deep=smoothstep(0.,130.,edge);
      vec3 c=mix(vec3(.05,.36,.36),vec3(.006,.055,.085),deep);float foam=smoothstep(.55,.8,vn(q*1.6+t*.3)*.6+exp(-edge*.30)*.75);foam=max(foam,smoothstep(.62,.72,sin(edge*.23-t*.55)*.5+.35*vn(q*.35))*exp(-edge*.045)*.8);foam*=k;
      foam=max(foam,smoothstep(.74,.86,fbm(q*.05+t*.03))*deep*.25*k);diffuseColor.rgb=mix(c,vec3(.85),foam);diffuseColor.a=smoothstep(-.4,3.5,edge)*.98;vRough=mix(.07+.22*(1.-k),.8,foam);`);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); this.water.position.y = .05; this.scene.add(this.water);
  }

  // what stands on a block
  lot(a, b) {
    if (a === 0 || a >= COAST || this.plazas.some(p => Math.abs(p[0] - a) < 1 && Math.abs(p[1] - b) < 2)) return null;
    const r = hash(a, b, 1), k = hash(a, b, 5), down = Math.max(0, 1 - Math.hypot((a + 9) / 7, ((b + 400000) % 34 - 17) / 11)); // clusters of towers
    const front = a === COAST - 1; let h = 8 + r * r * 26 + (k > .85 ? 26 * r : 0) + down * (40 + 95 * r); if (front) h = 14 + r * 46;
    return { h, w: 24 + hash(a, b, 2) * 13 - (h > 70 ? 6 : 0), d: 24 + hash(a, b, 3) * 13 - (h > 70 ? 6 : 0), kind: h > 48 ? (k > .4 ? 1 : 2) : front ? 2 : k > .72 ? 2 : 0 };
  }
  water_(x) { return x > SHORE + 4; }
  roof(x, z) { const a = Math.round(x / CELL), b = Math.round(z / CELL), q = this.lot(a, b); return q && Math.abs(x - a * CELL) < q.w / 2 + .6 && Math.abs(z - b * CELL) < q.d / 2 + .6 ? q.h : 0; }
  city() {
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); this.R = 17; const n = (2 * this.R + 1) ** 2;
    // instance colour: the wall. Kind of building comes in through the matrix: height and an attribute.
    this.kind = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); const g = box.clone(); g.setAttribute('kind', this.kind);
    const m = this.patch(new THREE.MeshStandardMaterial({ roughness: .85 }), `
      float D=length(vViewPosition);bool side=abs(wn.y)<.5;
      if(!side){float n=fbm(wp.xz*.4);diffuseColor.rgb=mix(vec3(.30,.29,.28),vec3(.45,.43,.40),n);vRough=.9;}
      else{bool xf=abs(wn.x)>.5;vec2 size=kd>1.5?vec2(5.2,3.3):kd>.5?vec2(2.6,3.9):vec2(3.7,3.5);
        vec2 u=vec2(xf?wp.z:wp.x,wp.y)/size,f=fract(u),i=floor(u);vec2 fw=max(fwidth(u),vec2(1e-4));float lod=smoothstep(.25,.9,max(fw.x,fw.y));
        vec4 wdw=kd>1.5?vec4(.06,.94,.20,.90):kd>.5?vec4(.035,.965,.05,.80):vec4(.24,.76,.24,.82);if(wp.y<4.2&&kd<.5)wdw=vec4(.08,.92,.05,.80);
        vec2 lo=smoothstep(wdw.xz-fw,wdw.xz+fw,f),hi=smoothstep(wdw.yw+fw,wdw.yw-fw,f);float w=lo.x*lo.y*hi.x*hi.y;w=mix(w,(wdw.y-wdw.x)*(wdw.w-wdw.z),lod);
        float r=h21(i+floor(seed*91.+.5)+(xf?17.:0.));vec3 wall=diffuseColor.rgb*(.86+.14*fbm(wp.xz*.7+wp.y*.5))*(.94+.06*smoothstep(0.,6.,wp.y));
        // the room behind each window: walls, floor and ceiling worked out along the line of sight
        vec3 V=normalize(wp-cameraPosition);vec3 T=xf?vec3(V.z,V.y,abs(V.x)):vec3(V.x,V.y,abs(V.z));vec2 c=(f-.5)*size;vec3 rm=vec3(size*.5,4.5);
        vec3 tt=(rm*sign(vec3(T.xy,1.))-vec3(c,0.))/max(abs(T),1e-3)/sign(vec3(T.xy,1.));float hit=min(min(tt.x,tt.y),tt.z);vec3 P=vec3(c,0.)+T*hit;
        vec3 room=hit==tt.y?(T.y>0.?vec3(.62,.60,.56):vec3(.22,.15,.10)):mix(vec3(.42,.38,.33),vec3(.30,.36,.40),step(.5,fract(r*7.)));room*=.35+.65*exp(-P.z*.25);
        float blind=step(fract(r*13.),.34)*step(.35+.4*fract(r*29.),f.y);room=mix(room,vec3(.62,.58,.50),blind*.85);room=mix(room,vec3(.17,.19,.21),lod);
        float lamp=step(1.-mix(.10,.42,uNight),fract(r*51.));vec3 warm=mix(vec3(1.,.66,.34),vec3(.75,.88,1.),step(.8,fract(r*77.)));
        vec3 glass=room*(kd>.5&&kd<1.5?vec3(.18,.28,.32):vec3(.30,.33,.34));
        diffuseColor.rgb=mix(wall,glass,w);vRough=mix(.86,.06,w);vMetal=w*(kd>.5&&kd<1.5?.55:.22);
        vGlow=w*lamp*warm*(room+.12)*mix(.35,2.1,uNight);
        if(kd>1.5){float slab=smoothstep(.10+fw.y,.10,f.y)*(1.-lod);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.76,.72),slab);float rail=smoothstep(.02,.0,abs(f.y-.36)-.012)*(1.-lod);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),rail);vRough=mix(vRough,.7,max(slab,rail));vGlow*=1.-slab;diffuseColor.rgb*=1.-.45*smoothstep(.72,1.,f.y)*(1.-lod);}
        diffuseColor.rgb*=.55+.45*smoothstep(0.,2.5,wp.y);}`, '', true);
    const old = m.onBeforeCompile; m.onBeforeCompile = s => { old(s); s.vertexShader = s.vertexShader.replace('varying float seed;', 'varying float seed;attribute float kind;varying float kd;').replace('op=position;', 'op=position;kd=kind;'); s.fragmentShader = s.fragmentShader.replace('varying float seed;', 'varying float seed;varying float kd;'); };
    this.blocks = new THREE.InstancedMesh(g, m, n); this.tops = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: .8 }), n * 3);
    for (const x of [this.blocks, this.tops]) { x.castShadow = x.receiveShadow = true; x.frustumCulled = false; this.scene.add(x); }
    this.tones = ['#e9d3bb', '#d8a08a', '#bcd0cf', '#f0e4d4', '#c7a98c', '#e3bfae', '#a9bfc6', '#d9cfae'].map(c => new THREE.Color(c)); this.glass = ['#3a4a52', '#5a6468', '#2d3b46'].map(c => new THREE.Color(c));
  }
  palms() {
    const parts = [], tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const trunk = new THREE.CylinderGeometry(.13, .24, 9, 7, 9, true).translate(0, 4.5, 0), tp = trunk.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i) / 9; tp.setX(i, tp.getX(i) + y * y * .9); } parts.push(tint(trunk.toNonIndexed(), '#8a7259'));
    for (let k = 0; k < 13; k++) { // fronds: a rib with leaflets hanging from it
      const up = .75 - (k % 3) * .42, L = 3.1 + (k % 2) * .5, pos = []; const rib = s => [s * L * (1 - .12 * s), up * s * 1.9 - s * s * 2.5, 0];
      for (let j = 0; j < 14; j++) { const s = (j + 1) / 15, a = rib(s), b = rib(s + .055), l = .95 * Math.sin(Math.PI * Math.min(1, s * .85 + .15)); for (const d of [-1, 1]) pos.push(...a, ...b, b[0] + .32, b[1] - .42 * l, d * l); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.rotateY(k * 2.4).translate(.9, 9, 0); parts.push(tint(g, k % 2 ? '#4d6b2c' : '#3c5a27'));
    }
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .75 });
    m.onBeforeCompile = s => { s.uniforms.uTime = this.u.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw=max(0.,position.y-6.)*.02;transformed.x+=sin(uTime*1.3+instanceMatrix[3].x)*sw*1.6;transformed.y+=sin(uTime*2.1+position.x*2.+instanceMatrix[3].z)*length(position.xz)*.022;'); };
    this.pr = 5; this.palm = new THREE.InstancedMesh(mergeGeometries(parts), m, (2 * this.pr + 1) ** 2 * 8); this.palm.castShadow = this.palm.receiveShadow = true; this.palm.frustumCulled = false; this.scene.add(this.palm);
  }
  lamps() {
    const c = (g, k) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(k), 3)); return g; };
    const g = mergeGeometries([c(new THREE.CylinderGeometry(.05, .09, 6.4, 6).translate(0, 3.2, 0), .12), c(new THREE.BoxGeometry(1.8, .07, .07).translate(.9, 6.4, 0), .12), c(new THREE.BoxGeometry(.7, .09, .24).translate(1.6, 6.33, 0), 1)]);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }); this.patch(m, 'if(diffuseColor.r>.9)vGlow=vec3(1.,.72,.42)*uNight*9.;', '', true);
    this.lamp = new THREE.InstancedMesh(g, m, (2 * this.pr + 1) ** 2 * 4); this.lamp.frustumCulled = false; this.lamp.castShadow = true; this.scene.add(this.lamp);
  }
  traffic() {
    const shape = new THREE.Shape(); [[-2.2, .35], [-2.25, .75], [-2.05, .98], [-1.35, 1.02], [-.75, 1.42], [.55, 1.44], [1.15, 1.02], [2.0, .9], [2.25, .7], [2.22, .35]].forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
    const paint = (g, f) => { const G = g.index ? g.toNonIndexed() : g, p = G.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) a.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3); G.setAttribute('color', new THREE.BufferAttribute(a, 3)); return G; };
    const body = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: true, bevelSize: .09, bevelThickness: .14, bevelSegments: 2 }).translate(0, 0, -.75);
    const glass = new THREE.BoxGeometry(1.75, .30, 1.70).translate(-.08, 1.2, 0), parts = [paint(body, () => [1, 1, 1]), paint(glass, () => [.02, .02, .02])];
    for (const x of [-1.4, 1.4]) for (const z of [-.8, .8]) parts.push(paint(new THREE.CylinderGeometry(.34, .34, .24, 14).rotateX(Math.PI / 2).translate(x, .34, z), () => [.021, .021, .021]));
    for (const z of [-.62, .62]) { parts.push(paint(new THREE.BoxGeometry(.06, .16, .36).translate(2.33, .74, z), () => [.5, .5, .1])); parts.push(paint(new THREE.BoxGeometry(.06, .14, .4).translate(-2.33, .82, z), () => [.5, 0, 0])); }
    const m = new THREE.MeshStandardMaterial({ roughness: .28, metalness: .35 }); m.vertexColors = false;
    this.patch(m, 'if(ck.r<.03){diffuseColor.rgb=vec3(.015);vRough=ck.r<.0205?.05:.8;vMetal=0.;}else if(ck.g<.01){diffuseColor.rgb=vec3(.3,.01,.01);vGlow=vec3(1.,.03,.02)*mix(.3,3.5,uNight);}else if(ck.b<.2){diffuseColor.rgb=vec3(.8);vGlow=vec3(1.,.93,.8)*mix(.25,8.,uNight);}', '', true);
    const old = m.onBeforeCompile; m.onBeforeCompile = s => { old(s); s.vertexShader = s.vertexShader.replace('varying float seed;', 'varying float seed;attribute vec3 part;varying vec3 ck;').replace('op=position;', 'op=position;ck=part;'); s.fragmentShader = s.fragmentShader.replace('varying float seed;', 'varying float seed;varying vec3 ck;'); };
    for (const g of parts) { g.setAttribute('part', g.attributes.color); g.deleteAttribute('color'); }
    this.car = new THREE.InstancedMesh(mergeGeometries(parts), m, 620); this.car.frustumCulled = false; this.car.castShadow = true;
    const cols = ['#d9dcdc', '#1d2023', '#8e9498', '#b3282a', '#1e4b78', '#e8e2d2', '#33525a', '#e0863c'].map(c => new THREE.Color(c)); for (let i = 0; i < 620; i++) this.car.setColorAt(i, cols[Math.floor(hash(i, 3, 3) * 8)]); this.scene.add(this.car);
  }
  lay(x, z) {
    const cx = Math.round(x / CELL), cz = Math.round(z / CELL), key = cx + ',' + cz + this.plazas.join(); if (this.at === key) return; this.at = key;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), nil = new THREE.Matrix4().makeScale(0, 0, 0); let n = 0, t = 0;
    for (let i = -this.R; i <= this.R; i++) for (let k = -this.R; k <= this.R; k++) {
      const a = cx + i, b = cz + k, L = this.lot(a, b); if (!L) { this.blocks.setMatrixAt(n++, nil); for (let j = 0; j < 3; j++) this.tops.setMatrixAt(t++, nil); continue; }
      this.kind.array[n] = L.kind; this.blocks.setMatrixAt(n, m.makeScale(L.w, L.h, L.d).setPosition(a * CELL, 0, b * CELL)); const c = L.kind === 1 ? this.glass[Math.floor(hash(a, b, 4) * 3)] : this.tones[Math.floor(hash(a, b, 4) * 8)]; this.blocks.setColorAt(n++, c);
      for (let j = 0; j < 3; j++) { const r = hash(a, b, 20 + j), s = hash(a, b, 30 + j); if (!j) m.makeScale(L.w * .42, 3.2, L.d * .34); else m.makeScale(2 + r * 3, 1.3 + s, 2 + s * 3); m.setPosition(a * CELL + (r - .5) * L.w * .5, L.h, b * CELL + (s - .5) * L.d * .5); this.tops.setMatrixAt(t, m); this.tops.setColorAt(t++, j ? new THREE.Color('#8f9290') : c); }
    }
    n = t = 0; const pr = this.pr;
    for (let i = -pr; i <= pr; i++) for (let k = -pr; k <= pr; k++) {
      const a = cx + i, b = cz + k, land = a < COAST, sand = a === COAST;
      for (let j = 0; j < 8; j++) { const r = hash(a, b, 40 + j), sx = j < 4 ? -1 : 1, ok = land ? (a === 0 || r > .35) : sand && j < 4; if (!ok) { this.palm.setMatrixAt(n++, nil); continue; }
        P.set(a * CELL + sx * 21.2, 0, b * CELL + (j % 4 - 1.5) * 10.5 + (sand ? r * 6 : 0)); S.setScalar(.75 + r * .5); this.palm.setMatrixAt(n++, m.compose(P, q.setFromAxisAngle(Y, r * 44), S)); }
      for (let j = 0; j < 4; j++) { if (!land) { this.lamp.setMatrixAt(t++, nil); continue; } const s = j < 2 ? -1 : 1; P.set(a * CELL + s * 22.6, 0, b * CELL + (j % 2 ? 10.6 : -10.6)); this.lamp.setMatrixAt(t++, m.compose(P, q.setFromAxisAngle(Y, s > 0 ? 0 : Math.PI), S.setScalar(1))); }
    }
    for (const x of [this.blocks, this.tops, this.palm, this.lamp]) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; } this.kind.needsUpdate = true;
  }
  drive(x, z) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), W = 900, cx = Math.round(x / CELL), cz = Math.round(z / CELL);
    for (let i = 0; i < 620; i++) {
      const h = hash(i, 1, 1), h2 = hash(i, 2, 1), alongZ = h2 < .6, dir = h < .5 ? 1 : -1, near = i % 2 ? 6.6 : 2.5; const line = (alongZ ? cx : cz) + Math.floor(hash(i, 5, 1) * 13) - 6;
      const road = (line + .5) * CELL + (alongZ ? -dir : dir) * near, p = h * 9000 + dir * this.t * (9 + hash(line, 7, i % 2) * 4), c = alongZ ? z : x, along = c + ((((p - c) % W) + W * 1.5) % W) - W / 2;
      const px = alongZ ? road : along, pz = alongZ ? along : road; if (px > (COAST - .5) * CELL + 9) { this.car.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
      P.set(px, 0, pz); q.setFromAxisAngle(Y, alongZ ? (dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (dir > 0 ? 0 : Math.PI)); this.car.setMatrixAt(i, m.compose(P, q, S));
    }
    this.car.instanceMatrix.needsUpdate = true;
  }
  update(dt, at) {
    this.t += dt; this.u.time.value = this.t; this.lay(at.x, at.z); this.drive(at.x, at.z);
    const far = 6000, coast = SHORE + 25; this.land.scale.set(far + coast + 0, 1, far * 2); this.land.position.set(coast - (far + coast) / 2, 0, Math.round(at.z / CELL) * CELL); if (at.x < -3000) this.land.position.x = at.x;
    this.water.scale.set(far, 1, far * 2); this.water.position.set(SHORE - 14 + far / 2, .05, at.z);
    this.reach(at.y > 60 ? 170 : at.y > 14 ? 90 : 34); const s = this.u.sun.value; this.sun.target.position.copy(at); this.sun.position.copy(at).addScaledVector(s, 420);
  }
}
