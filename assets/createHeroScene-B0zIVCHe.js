import{a as e,c as t,d as n,f as r,o as i,s as a,u as o}from"./index-jkQ3hFec.js";import{B as s,C as c,F as l,G as u,I as d,J as f,K as p,L as m,M as h,N as g,O as _,P as v,R as y,T as b,U as x,V as S,W as C,X as w,Y as T,_ as E,b as D,c as O,d as k,f as A,g as ee,h as j,i as te,j as ne,l as re,n as ie,p as M,q as N,s as P,t as F,u as I,w as L,z as R}from"./runScene-B1R1uh5A.js";var z=class e extends b{constructor(t,n={}){super(t),this.isReflector=!0,this.type=`Reflector`,this.forceUpdate=!1,this._reflectionCameras=new WeakMap;let r=this,i=n.color===void 0?new I(8355711):new I(n.color),a=n.textureWidth||512,o=n.textureHeight||512,s=n.clipBias||0,c=n.shader||e.ReflectorShader,l=n.multisample===void 0?4:n.multisample,u=new h,d=new f,m=new f,g=new f,_=new L,v=new f(0,0,-1),y=new T,b=new f,x=new f,S=new T,C=new L,E=new w(a,o,{samples:l,type:ee}),D=new R({name:c.name===void 0?`unspecified`:c.name,uniforms:p.clone(c.uniforms),fragmentShader:c.fragmentShader,vertexShader:c.vertexShader});D.uniforms.tDiffuse.value=E.texture,D.uniforms.color.value=i,D.uniforms.textureMatrix.value=C,this.material=D,this.onBeforeRender=function(e,t,n){let i=this.getReflectionCamera(n);if(m.setFromMatrixPosition(r.matrixWorld),g.setFromMatrixPosition(n.matrixWorld),_.extractRotation(r.matrixWorld),d.set(0,0,1),d.applyMatrix4(_),b.subVectors(m,g),b.dot(d)>0&&this.forceUpdate===!1)return;b.reflect(d).negate(),b.add(m),_.extractRotation(n.matrixWorld),v.set(0,0,-1),v.applyMatrix4(_),v.add(g),x.subVectors(m,v),x.reflect(d).negate(),x.add(m),i.position.copy(b),i.up.set(0,1,0),i.up.applyMatrix4(_),i.up.reflect(d),i.lookAt(x),i.far=n.far,i.updateMatrixWorld(),i.projectionMatrix.copy(n.projectionMatrix),i.projectionMatrix.elements[8]*=-1,i.projectionMatrix.elements[12]*=-1,C.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),C.multiply(i.projectionMatrix),C.multiply(i.matrixWorldInverse),C.multiply(r.matrixWorld),u.setFromNormalAndCoplanarPoint(d,m),u.applyMatrix4(i.matrixWorldInverse),y.set(u.normal.x,u.normal.y,u.normal.z,u.constant);let a=i.projectionMatrix;i.isOrthographicCamera?(S.x=(Math.sign(y.x)+a.elements[8])/a.elements[0],S.y=(Math.sign(y.y)+a.elements[9])/a.elements[5],S.z=-n.far,S.w=1):(S.x=(Math.sign(y.x)+a.elements[8])/a.elements[0],S.y=(Math.sign(y.y)+a.elements[9])/a.elements[5],S.z=-1,S.w=(1+a.elements[10])/a.elements[14]),y.multiplyScalar(2/y.dot(S)),a.elements[2]=y.x,a.elements[6]=y.y,i.isOrthographicCamera?(a.elements[10]=y.z-s,a.elements[14]=y.w-1):(a.elements[10]=y.z+1-s,a.elements[14]=y.w),r.visible=!1;let o=e.getRenderTarget(),c=e.xr.enabled,l=e.shadowMap.autoUpdate;e.xr.enabled=!1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(E),e.state.buffers.depth.setMask(!0),e.autoClear===!1&&e.clear(),e.render(t,i),e.xr.enabled=c,e.shadowMap.autoUpdate=l,e.setRenderTarget(o);let f=n.viewport;f!==void 0&&e.state.viewport(f),r.visible=!0,this.forceUpdate=!1},this.getRenderTarget=function(){return E},this.dispose=function(){E.dispose(),r.material.dispose()},this.getReflectionCamera=function(e){let t=this._reflectionCameras.get(e);return t===void 0&&(t=e.clone(),this._reflectionCameras.set(e,t)),t}}};z.ReflectorShader={name:`ReflectorShader`,uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};function ae(e){let t=e>>>0;return t===0&&(t=1),()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0,t/4294967296)}var B=new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]);function oe(e,t,n){return e>=t?t>=n?[1,0,0,1,1,0]:e>=n?[1,0,0,1,0,1]:[0,0,1,1,0,1]:t<n?[0,0,1,0,1,1]:e<n?[0,1,0,0,1,1]:[0,1,0,1,1,0]}function V(e,t,n,r){let i=.6-t*t-n*n-r*r;if(i<=0)return 0;i*=i;let a=B[e]??0,o=B[e+1]??0,s=B[e+2]??0;return i*i*(a*t+o*n+s*r)}function H(e=1337){let t=ae(e),n=new Uint8Array(256);for(let e=0;e<256;e+=1)n[e]=e;for(let e=255;e>0;--e){let r=Math.floor(t()*(e+1)),i=n[e]??0;n[e]=n[r]??0,n[r]=i}let r=new Uint8Array(512),i=new Uint8Array(512);for(let e=0;e<512;e+=1){let t=n[e&255]??0;r[e]=t,i[e]=t%12*3}let a=1/6;return(e,t,n)=>{let o=(e+t+n)*.3333333333333333,s=Math.floor(e+o),c=Math.floor(t+o),l=Math.floor(n+o),u=(s+c+l)*a,d=e-(s-u),f=t-(c-u),p=n-(l-u),[m,h,g,_,v,y]=oe(d,f,p),b=s&255,x=c&255,S=l&255,C=r[x+(r[S]??0)]??0,w=r[x+h+(r[S+g]??0)]??0,T=r[x+v+(r[S+y]??0)]??0,E=r[x+1+(r[S+1]??0)]??0,D=V(i[b+C]??0,d,f,p),O=V(i[b+m+w]??0,d-m+a,f-h+a,p-g+a),k=V(i[b+_+T]??0,d-_+2*a,f-v+2*a,p-y+2*a),A=V(i[b+1+E]??0,d-.5,f-.5,p-.5);return 32*(D+O+k+A)}}var U=`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float f=0.0,a=0.5;
  for(int i=0;i<5;i++){f+=a*snoise(p);p*=2.03;a*=0.5;}
  return f;
}
`,W={night:new I(`#0A0C14`),indigo:new I(`#121831`),brand:new I(`#287097`),mist:new I(`#7E99B7`),silver:new I(`#BAC6D6`),ember:new I(`#E8A25C`)};function se(e,t,n,r){return new b(new S(180,48,24),new R({side:1,depthWrite:!1,uniforms:{uTime:e,uIntro:t,uExposure:r,uMoonDir:{value:n},uTop:{value:new I(`#06070d`)},uHorizon:{value:new I(`#1a2250`)},uBrand:{value:W.brand}},vertexShader:`
        varying vec3 vDir;
        void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,fragmentShader:`
        ${U}
        uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBrand; uniform vec3 uMoonDir; uniform float uTime; uniform float uIntro;
        uniform float uExposure;
        varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));
          float n = fbm(vec3(d.x * 2.2 + uTime * 0.004, d.y * 5.0, d.z * 2.2));
          col += vec3(0.05, 0.07, 0.13) * smoothstep(0.1, 0.7, n) * smoothstep(0.0, 0.35, h) * (1.0 - smoothstep(0.5, 0.9, h));
          float m = max(dot(d, uMoonDir), 0.0);
          col += uBrand * (pow(m, 18.0) * 0.55 + pow(m, 4.0) * 0.12) * uIntro;
          col += vec3(0.08, 0.1, 0.2) * exp(-abs(h) * 22.0) * 0.6;
          gl_FragColor = vec4(col * (0.35 + 0.65 * uIntro) * uExposure, 1.0);
        }
      `}))}function G(e,t,n,r){let i=new Float32Array(e*3),a=new Float32Array(e),o=new Float32Array(e);for(let t=0;t<e;t+=1){let e=Math.random()*Math.PI*2,n=Math.random()**.7*.95+.03,r=Math.sqrt(1-n*n);i.set([Math.cos(e)*r*160,n*160,Math.sin(e)*r*160],t*3);let s=.7+Math.random()*1.4;Math.random()<.04&&(s=2.6+Math.random()*2),a[t]=s,o[t]=Math.random()*100}let s=new O;s.setAttribute(`position`,new P(i,3)),s.setAttribute(`aSize`,new P(a,1)),s.setAttribute(`aPhase`,new P(o,1));let c=new l(s,new R({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:n,uIntro:r,uPR:{value:t}},vertexShader:`
        attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPR;
        varying float vTw; varying float vBig;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_Position = projectionMatrix * mv;
          vTw = 0.55 + 0.45 * sin(uTime * (0.6 + fract(aPhase) * 2.2) + aPhase);
          vBig = step(2.5, aSize);
          gl_PointSize = aSize * uPR * (0.8 + 0.4 * vTw);
        }
      `,fragmentShader:`
        uniform float uIntro; varying float vTw; varying float vBig;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          float a = smoothstep(0.5, 0.0, d);
          float cross = vBig * (smoothstep(0.06, 0.0, abs(c.x)) + smoothstep(0.06, 0.0, abs(c.y))) * smoothstep(0.5, 0.0, d) * 0.6;
          vec3 col = mix(vec3(0.72, 0.8, 1.0), vec3(1.0), vTw);
          gl_FragColor = vec4(col * (a * a + cross) * vTw * uIntro, 1.0);
        }
      `}));return c.renderOrder=1,c}function K(e,t,n,r,i){let a=new Float32Array(e*3);for(let n=0;n<e;n+=1)a.set([(Math.random()-.5)*14,t+Math.random()*5,-Math.random()*10+2],n*3);let o=new O;o.setAttribute(`position`,new P(a,3));let s=new l(o,new R({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:r,uIntro:i,uPR:{value:n}},vertexShader:`
        uniform float uTime; uniform float uPR; varying float vA;
        void main(){
          vec3 p = position;
          p.y += mod(uTime * 0.05 + p.x * 3.1, 5.0) - 2.5 + 2.5;
          p.y = mod(p.y + 1.28, 5.0) - 1.28;
          p.x += sin(uTime * 0.2 + p.z) * 0.2;
          vec4 mv = modelViewMatrix * vec4(p,1.0);
          gl_Position = projectionMatrix * mv;
          vA = 0.5 + 0.5 * sin(uTime * 1.2 + position.x * 10.0);
          gl_PointSize = uPR * 18.0 / -mv.z;
        }
      `,fragmentShader:`
        uniform float uIntro; varying float vA;
        void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d);
          gl_FragColor = vec4(vec3(0.75,0.82,0.95) * a * a * vA * 0.5 * uIntro, 1.0); }
      `}));return s.renderOrder=8,s}var q=-1.28,ce=.4;function le(e){let t=e.material;t.vertexShader=t.vertexShader.replace(`void main(){`,`varying float vWorldY; void main(){ vWorldY = (modelMatrix * vec4(position, 1.0)).y;`),t.fragmentShader=t.fragmentShader.replace(`void main(){`,`varying float vWorldY; void main(){ if (vWorldY < ${ce.toFixed(2)}) discard;`)}function ue(e,t){let n={name:`LuaWater`,uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},uTime:{value:0},uExposure:{value:1}},vertexShader:`
      uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
      void main(){
        vUv = textureMatrix * vec4(position, 1.0);
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      ${U}
      uniform sampler2D tDiffuse; uniform vec3 color; uniform float uTime;
      uniform float uExposure;
      varying vec4 vUv; varying vec3 vWorld;
      void main(){
        vec2 w = vWorld.xz;
        float n1 = snoise(vec3(w.x * 0.35, w.y * 1.6 - uTime * 0.12, uTime * 0.08));
        float n2 = snoise(vec3(w.x * 1.6, w.y * 5.0 + uTime * 0.35, uTime * 0.25));
        vec4 uv = vUv;
        uv.x += (n1 * 0.7 + n2 * 0.3) * 0.045 * uv.w;
        uv.y += n2 * 0.012 * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        float dist = length(vWorld - cameraPosition);
        float fres = clamp(1.0 - abs(normalize(cameraPosition - vWorld).y), 0.0, 1.0);
        vec3 base = vec3(0.012, 0.016, 0.035);
        vec3 col = base + refl * color * (0.25 + 0.55 * fres);
        col += vec3(0.5, 0.6, 0.75) * smoothstep(0.62, 0.9, n2) * 0.05 * fres;
        col *= smoothstep(0.0, 6.0, dist);
        gl_FragColor = vec4(col * uExposure, 1.0);
      }
    `},r=new z(new g(400,400),{textureWidth:512,textureHeight:512,clipBias:.003,color:0x9fb2c9,shader:n,multisample:0});r.rotation.x=-Math.PI/2,r.position.y=q;let i=r.material;return i.uniforms.uTime=e,i.uniforms.uExposure=t,r}var J=[[-3,1.5,.22,.012,1,40],[-9,2.3,.2,-.008,1.7,70],[-18,3.4,.16,.006,2.3,110],[1.6,.9,.1,.016,3.1,20]];function de(e,t,n){return J.map(([r,i,a,o,s,c])=>{let l=new R({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:e,uIntro:t,uExposure:n,uAlpha:{value:a},uSpeed:{value:o},uScaleN:{value:s},uCol:{value:W.mist}},vertexShader:`
        varying vec2 vUv; varying vec3 vW;
        void main(){ vUv = uv; vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,fragmentShader:`
        ${U}
        uniform float uTime; uniform float uIntro; uniform float uAlpha; uniform float uSpeed; uniform float uScaleN; uniform vec3 uCol;
        uniform float uExposure;
        varying vec2 vUv; varying vec3 vW;
        void main(){
          vec2 p = vec2(vW.x * 0.12 * uScaleN + uTime * uSpeed, vUv.y * 1.4);
          float n = fbm(vec3(p, uTime * 0.03 + uScaleN));
          float m = smoothstep(-0.15, 0.6, n);
          float v = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
          float hfade = smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
          gl_FragColor = vec4(uCol * m * v * hfade * uAlpha * (0.4 + 0.6 * uIntro) * uExposure, 1.0);
        }
      `}),u=new b(new g(c,i),l);return u.position.set(0,q+i*.32,r),u.renderOrder=6,u})}function fe({moonPos:e,uTime:t,uExposure:n}){let r=new R({transparent:!0,depthWrite:!1,blending:2,uniforms:{uMoon:{value:e},uWaterY:{value:q},uTime:t,uExposure:n},vertexShader:`
      uniform vec3 uMoon;
      uniform float uWaterY;
      varying vec2 vStreak;
      varying float vMoonlight;
      void main() {
        vec2 ray = uMoon.xz - cameraPosition.xz;
        float eyeHeight = cameraPosition.y - uWaterY;
        float moonHeight = max(0.0, uMoon.y - uWaterY);
        // Intersect the ray to the mirrored moon with the water plane.
        vec2 center = cameraPosition.xz + ray * eyeHeight / max(0.01, eyeHeight + moonHeight);
        vec2 along = normalize(ray);
        vec2 across = vec2(along.y, -along.x);
        vMoonlight = smoothstep(0.4, 3.2, uMoon.y);
        vStreak = position.xy;
        vec2 water = center
          + across * vStreak.x * mix(0.4, 1.15, vMoonlight)
          - along * vStreak.y * mix(1.0, 6.0, vMoonlight);
        gl_Position = projectionMatrix * viewMatrix * vec4(water.x, uWaterY + 0.004, water.y, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform float uExposure;
      varying vec2 vStreak;
      varying float vMoonlight;
      void main() {
        float wave = sin(vStreak.y * 28.0 - uTime * 2.0);
        float ripple = sin(vStreak.y * 64.0 + uTime * 1.35);
        float sway = wave * 0.10 + ripple * 0.06;
        float width = 0.61 + wave * 0.16 + ripple * 0.08;
        float column = 1.0 - smoothstep(0.10, width, abs(vStreak.x + sway));
        float ends = 1.0 - smoothstep(0.08, 1.0, abs(vStreak.y));
        float bands = 0.65 + 0.22 * wave + 0.13 * ripple;
        float glow = column * column * ends * bands * vMoonlight * uExposure;
        gl_FragColor = vec4(0.30, 0.41, 0.60, glow);
      }
    `}),i=new b(new g(2,2),r);return i.frustumCulled=!1,i}function pe(e){let t=new R({uniforms:{uExposure:e.uExposure},vertexShader:`
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,fragmentShader:`
      uniform float uExposure;
      varying vec3 vWorld;
      void main() {
        vec3 view = normalize(cameraPosition - vWorld);
        float horizon = 1.0 - smoothstep(0.0, 0.45, view.y);
        vec3 water = mix(vec3(0.012, 0.016, 0.035), vec3(0.036, 0.049, 0.087), horizon);
        gl_FragColor = vec4(water * uExposure, 1.0);
      }
    `}),n=new b(new g(400,400),t);return n.rotation.x=-Math.PI/2,n.position.y=q,n.add(fe(e)),n}function Y(e,t,n=e.exitProgress){e.exitProgress=n,e.moonPos.y=e.moonBaseY+(q-4.1-e.moonBaseY)*n,e.moonDir.copy(e.moonPos).sub(e.camBase).normalize(),e.uExposure.value=1-n,t?.position.copy(e.moonPos)}function me(e,t){let n=35,r=-7.4,i=6.2,a=0,o=0;return e/t<.8&&(n=42,e<=600?(r=-2.6,i=7.6,a=Math.min(1.32,2.8*e/t),o=-2.55):r=-3.4),{fov:n,moonX:r,moonY:i,incenseX:a,incenseY:-.98,incenseZ:o}}function he(e,t,n,r,i,a,o,s,c){let l=e.clientWidth||window.innerWidth,u=e.clientHeight||window.innerHeight,d=t.getPixelRatio(),{fov:f,moonX:p,moonY:m,incenseX:h,incenseY:g,incenseZ:_}=me(l,u);if(n.fov=f,n.aspect=l/u,n.updateProjectionMatrix(),r.moonPos.x=p,r.moonBaseY=m,r.incenseBase.set(h,g,_),Y(r,i),a){let e=Math.min(d*o,512/Math.max(l,u));a.getRenderTarget().setSize(Math.max(1,Math.round(l*e)),Math.max(1,Math.round(u*e)))}let v=Math.tan(f*Math.PI/360)*r.camBase.z,y=v*n.aspect;s.r=Math.min(.7,y*.6,v*.32),s.cy=r.lookAt.y+v*.48,c&&(c.setScale(u,f),c.setRing(s.cx,s.cy,s.r))}function ge(e,t,n,r,i){let a=new d,o=new h(new f(0,0,1),0),s=new f,l=new N,u=null;return(d,f)=>{let p=e.domElement.getBoundingClientRect();if(!(p.width<=0||p.height<=0)&&(l.set((d-p.left)/p.width*2-1,-((f-p.top)/p.height)*2+1),n.copy(l),a.setFromCamera(l,t),o.constant=-i.z,a.ray.intersectPlane(o,s))){let e=performance.now();if(u){let t=Math.max(8,e-u.t)/1e3,n=c.clamp((s.x-u.x)/t,-12,12),i=c.clamp((s.y-u.y)/t,-12,12);r.vx+=(n-r.vx)*.5,r.vy+=(i-r.vy)*.5}r.x=s.x,r.y=s.y,r.active=!0,r.lastMove=e,u={x:s.x,y:s.y,t:e}}}}function _e(e){let t=new f,n=performance.now(),r=0,i=null;return a=>{e.syncDimensions();let o=performance.now(),s=Number(!a)*Math.min((o-n)/1e3,.05);n=o;let c=e.consumePointer();c&&!a&&e.applyPointer(c.clientX,c.clientY),r+=s,e.uTime.value=r,o-e.mouse.lastMove>120&&(e.mouse.vx*=.9,e.mouse.vy*=.9),e.state.gyro?e.pointerTarget.set(e.state.gyro.x,e.state.gyro.y):e.mobile&&e.pointerTarget.set(Math.sin(r*.25)*.5,Math.sin(r*.17)*.3),a||e.pointer.lerp(e.pointerTarget,.045);let l=e.state.progress;e.camera.position.set(e.camBase.x+e.pointer.x*.42,e.camBase.y+e.pointer.y*.2+l*.25,e.camBase.z-l*.9),e.camera.lookAt(e.lookAt.x+e.pointer.x*.08,e.lookAt.y+l*.35,e.lookAt.z),e.incense.root.position.copy(e.incenseBase),e.incense.root.position.y+=Math.sin(r*.6)*.035,e.incense.root.rotation.y=Math.sin(r*.2)*.25+.4,e.incense.root.rotation.z=Math.sin(r*.45)*.015;let u=.82+.18*Math.sin(r*2.3)*Math.sin(r*3.7+1),d=e.state.heat*e.uExposure.value,f=e.incense.emberMat.uniforms.uHeat;f&&(f.value=d),e.incense.glow.material.opacity=d*(.7+.3*u),e.incense.glow.scale.setScalar(.32+.1*u*d),e.incense.emberLight.intensity=d*1.3*u,e.incense.ember.getWorldPosition(t);let p=e.getSmoke();if(p){if(p.emitting=e.state.heat,a&&p!==i)for(let n=0;n<60;n+=1)p.update(1/30,n/30,t,e.mouse,e.state.form,e.state.dissolve);else a||p.update(s,r,t,e.mouse,e.state.form,e.state.dissolve);i=p}}}var X=2.9,Z=7.5;function ve(e,t,n){let r=new R({transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:e,uIntro:t,uScale:{value:Z},uBrand:{value:W.brand},uPhase:{value:0}},vertexShader:`
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,fragmentShader:`
      ${U}
      uniform float uTime; uniform float uIntro; uniform float uScale; uniform vec3 uBrand;
      varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * uScale;
        float r = length(p);
        float disk = smoothstep(1.0, 0.992, r);
        vec3 sp = vec3(p * 0.85, 2.0);
        float n = fbm(sp + vec3(4.1, 1.7, 0.0));
        float maria = smoothstep(-0.15, 0.55, n);
        float fine = fbm(vec3(p * 4.0, 7.0)) * 0.5 + 0.5;
        vec3 surf = mix(vec3(0.93, 0.94, 0.96), vec3(0.66, 0.71, 0.8), maria * 0.5 + fine * 0.12);
        float z = sqrt(max(0.0, 1.0 - r * r));
        surf *= 0.72 + 0.28 * z;
        float g = smoothstep(-1.2, 1.2, -p.x * 0.7 - p.y);
        surf = mix(surf, surf * vec3(0.55, 0.75, 0.95), g * 0.45);
        float e = max(r - 1.0, 0.0);
        float halo = exp(-e * 1.4) * 0.22 + exp(-e * 9.0) * 0.28;
        vec3 haloCol = mix(uBrand, vec3(1.0), exp(-e * 3.5));
        float ang = atan(p.y, p.x);
        float rays = 0.8 + 0.2 * sin(ang * 13.0 + uTime * 0.07) * sin(ang * 7.0 - uTime * 0.05 + 1.3);
        float edge = 1.0 - smoothstep(uScale * 0.3, uScale * 0.5, r);
        vec3 col = surf * disk * 0.86 + haloCol * halo * rays * (1.0 - disk) * edge;
        gl_FragColor = vec4(col * uIntro, 1.0);
      }
    `}),i=new b(new g(X*Z,X*Z),r);return i.position.copy(n),i.renderOrder=2,i}function ye(e,t,n,r){e.updateMatrixWorld();let i=t.clone().project(e),a=t.clone().add(new f(X,0,0)).project(e);return{x:(i.x*.5+.5)*n,y:(-i.y*.5+.5)*r,r:Math.abs(a.x-i.x)*.5*n}}var be=[[0,0],[.3,0],[.42,.015],[.47,.05],[.48,.085],[.46,.095],[.43,.07],[.36,.05],[.12,.045],[.05,.06],[.045,.11],[0,.115]];function xe(){let e=document.createElement(`canvas`);e.width=128,e.height=128;let t=e.getContext(`2d`);if(!t)return null;let n=t.createRadialGradient(64,64,0,64,64,64);n.addColorStop(0,`rgba(255,220,170,1)`),n.addColorStop(.12,`rgba(232,162,92,0.75)`),n.addColorStop(.4,`rgba(232,140,70,0.18)`),n.addColorStop(1,`rgba(232,140,70,0)`),t.fillStyle=n,t.fillRect(0,0,128,128);let r=new re(e);return r.colorSpace=m,r}function Se(e){let t=new j,n=be.map(([e,t])=>new N(e,t)),r=new _({color:1777714,roughness:.42,metalness:.15});e.add(new b(new D(n,64),r));let i=new b(new u(.47,.006,8,96),new _({color:0xbac6d6,roughness:.25,metalness:.9}));i.rotation.x=Math.PI/2,i.position.y=.088,e.add(i);let a=new _({color:7038819,roughness:1});for(let e=0;e<7;e+=1){let e=new b(new k(.012,.014,.05+Math.random()*.05,6),a),n=.4+Math.random()*.9,r=.16+Math.random()*.18;e.position.set(Math.cos(n)*r,.058,Math.sin(n)*r),e.rotation.set(Math.PI/2,0,Math.random()*Math.PI),t.add(e)}return e.add(t),t}function Ce(e){let t=new j;t.position.set(0,-.98,0);let n=Se(t),r=new j;r.position.set(0,.1,0),r.rotation.z=-.13,r.rotation.x=.06,t.add(r);let i=new b(new k(.0105,.0115,.5,10),new _({color:0xa47e55,roughness:.7}));i.position.y=.19,r.add(i);let a=new b(new k(.019,.021,1.3599999999999999,12,1),new _({color:2890775,roughness:.95}));a.position.y=1.04,r.add(a);let o=new b(new k(.016,.0185,.07,12),new _({color:7828077,roughness:1}));o.position.y=1.755,r.add(o);let s=new R({uniforms:{uTime:e,uHeat:{value:0}},vertexShader:`varying vec3 vN; varying vec3 vP; void main(){ vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,fragmentShader:`
      ${U}
      uniform float uTime; uniform float uHeat; varying vec3 vN; varying vec3 vP;
      void main(){
        float n = snoise(vP * 90.0 + vec3(0.0, uTime * 1.5, 0.0)) * 0.5 + 0.5;
        float pulse = 0.75 + 0.25 * sin(uTime * 2.3) * sin(uTime * 3.7 + 1.0);
        vec3 hot = vec3(1.0, 0.82, 0.55);
        vec3 warm = vec3(0.91, 0.64, 0.36);
        vec3 dark = vec3(0.25, 0.08, 0.04);
        vec3 col = mix(dark, mix(warm, hot, n * pulse), smoothstep(0.15, 0.55, n * pulse * uHeat + 0.2 * uHeat));
        gl_FragColor = vec4(col * (0.4 + uHeat * 0.9), 1.0);
      }
    `}),c=new b(new S(.019,16,12),s);c.scale.y=1.4,c.position.y=1.805,r.add(c);let l=xe(),u=new x(new C({map:l,blending:2,depthWrite:!1,transparent:!0,opacity:0}));u.scale.setScalar(.4),u.position.y=1.805,u.renderOrder=7,r.add(u);let d=new v(W.ember,0,3.2,1.6);return d.position.y=1.82,r.add(d),{root:t,ember:c,emberMat:s,glow:u,emberLight:d,ashPieces:n}}function we(t){let n=e(),r=[],i=0;for(let e of n.strokes)for(let t=1;t<e.pts.length;t+=1){let n=e.pts[t-1],a=e.pts[t];if(!n||!a)continue;let o=Math.hypot(a[0]-n[0],a[1]-n[1]);r.push([n,a,i,o]),i+=o}let a=new Float32Array(t*2),o=t-Math.floor(t*.03),s=0;for(let e=0;e<o;e+=1){let t=e/Math.max(1,o)*i;for(;s<r.length-1;){let e=r[s];if(!e||e[2]+e[3]>=t)break;s+=1}let n=r[s];if(!n)continue;let[c,l,u,d]=n,f=0;d>0&&(f=(t-u)/d),a[e*2]=c[0]+(l[0]-c[0])*f,a[e*2+1]=c[1]+(l[1]-c[1])*f}for(let e=o;e<t;e+=1){let t=n.dots[e%n.dots.length];if(!t)continue;let r=Math.random()*Math.PI*2,i=Math.sqrt(Math.random())*t.r;a[e*2]=t.x+Math.cos(r)*i,a[e*2+1]=t.y+Math.sin(r)*i}for(let e=t-1;e>0;--e){let t=Math.floor(Math.random()*(e+1)),n=a[e*2]??0,r=a[e*2+1]??0;a[e*2]=a[t*2]??0,a[e*2+1]=a[t*2+1]??0,a[t*2]=n,a[t*2+1]=r}return a}function Te(e){return new R({transparent:!0,depthWrite:!1,blending:2,uniforms:{uScale:{value:500},uPixelRatio:{value:e},uColor:{value:new I(`#BAC6D6`)},uCool:{value:new I(`#7E99B7`)},uWarm:{value:new I(`#E8A25C`)},uGlobal:{value:1}},vertexShader:`
      attribute float aAlpha; attribute float aSize; attribute float aWarm; attribute float aSeed;
      uniform float uScale; uniform float uPixelRatio;
      varying float vAlpha; varying float vWarm; varying float vSeed; varying float vH;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1.0, aSize * uScale * uPixelRatio / -mv.z);
        vAlpha = aAlpha; vWarm = aWarm; vSeed = aSeed; vH = position.y;
      }
    `,fragmentShader:`
      uniform vec3 uColor; uniform vec3 uCool; uniform vec3 uWarm; uniform float uGlobal;
      varying float vAlpha; varying float vWarm; varying float vSeed; varying float vH;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float ang = vSeed * 6.2831;
        c = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * c;
        c.x *= 1.0 + vSeed * 0.5;
        float d = length(c) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        a *= a;
        vec3 col = mix(uCool, uColor, clamp(vH * 0.25 + 0.5, 0.0, 1.0));
        col = mix(col, uWarm, vWarm);
        gl_FragColor = vec4(col * a * vAlpha * uGlobal, 1.0);
      }
    `})}function Ee(e,t,n,r,i,a){let o=r<.22,s=Math.min(1,e/.03),c=(1-e)**1.4,l=s*c*(.04+t*.06),u=.032+e**.8*(.1+r*.12)*(1+t*2.4),d=.22,f=.045+r*.02;return o&&(l=s*c*.03*t,u=.1+e**.7*.9,d=.03,f=.14),n<.05&&(l*=n/.05),[(l+(d-l)*i)*(1-a*.35),u+(f-u)*i,Math.max(0,1-n/.22)*.8*(1-i)]}var Q=class{count;material;points;avgLife=8.5;emitting=0;noise=H(11);noise2=H(29);pos;vel;age;life;seed;alpha;size;warm;target;held;ringUV;posAttr;alphaAttr;sizeAttr;warmAttr;ptr=0;frameDt=1/60;spawnAcc=0;constructor({count:e=1400,pixelRatio:t=1}={}){this.count=e,this.pos=new Float32Array(e*3),this.vel=new Float32Array(e*3),this.age=new Float32Array(e).fill(99),this.life=new Float32Array(e).fill(1),this.seed=new Float32Array(e),this.alpha=new Float32Array(e),this.size=new Float32Array(e),this.warm=new Float32Array(e),this.target=new Float32Array(e*3),this.held=new Float32Array(e);for(let t=0;t<e;t+=1)this.seed[t]=Math.random();this.ringUV=we(e);let n=new O;this.posAttr=new P(this.pos,3).setUsage(M),this.alphaAttr=new P(this.alpha,1).setUsage(M),this.sizeAttr=new P(this.size,1).setUsage(M),this.warmAttr=new P(this.warm,1).setUsage(M),n.setAttribute(`position`,this.posAttr),n.setAttribute(`aAlpha`,this.alphaAttr),n.setAttribute(`aSize`,this.sizeAttr),n.setAttribute(`aWarm`,this.warmAttr),n.setAttribute(`aSeed`,new P(this.seed,1)),n.boundingSphere=new s(new f(0,2,0),20),this.material=Te(t),this.points=new l(n,this.material),this.points.frustumCulled=!1,this.points.renderOrder=5}setRing(e,t,n){let r=n/88;for(let n=0;n<this.count;n+=1)this.target[n*3]=e+((this.ringUV[n*2]??100)-100)*r,this.target[n*3+1]=t-((this.ringUV[n*2+1]??100)-100)*r,this.target[n*3+2]=(Math.random()-.5)*.04}setScale(e,t){let n=this.material.uniforms.uScale;n&&(n.value=e/(2*Math.tan(t*Math.PI/360)))}spawn(e,t){let n=e*3,r=this.seed[e]??0;this.pos[n]=t.x+(Math.random()-.5)*.006,this.pos[n+1]=t.y+.012+Math.random()*this.frameDt*.3,this.pos[n+2]=t.z+(Math.random()-.5)*.006,this.vel[n]=0,this.vel[n+1]=.25,this.vel[n+2]=0,this.age[e]=0,this.life[e]=this.avgLife*(.65+r*.7),this.held[e]=0}update(e,t,n,r,i,a){let o=Math.min(e,1/30);this.frameDt=o;let s=this.count/this.avgLife*this.emitting*(1-i*.85);for(this.spawnAcc+=s*o;this.spawnAcc>=1;){--this.spawnAcc;let e=0,t=this.ptr;for(;e<24&&(this.held[t]??0)>.6&&(this.age[t]??0)<(this.life[t]??1);)t=(t+1)%this.count,e+=1;this.spawn(t,n),this.ptr=(t+1)%this.count}for(let e=0;e<this.count;e+=1)this.stepParticle(e,o,t,n,r,i,a);this.posAttr.needsUpdate=!0,this.alphaAttr.needsUpdate=!0,this.sizeAttr.needsUpdate=!0,this.warmAttr.needsUpdate=!0}stepParticle(e,t,n,r,i,a,o){let s=this.life[e]??1,c=this.age[e]??99;if(c>=s){this.alpha[e]=0;return}let l=e*3,u=this.seed[e]??0,d=c/s,f=Math.max(0,(this.pos[l+1]??0)-r.y),p=Math.min(1,f/1.1),[m,h,g]=this.computeVelocity(e,t,n,d,p,f,u,i,o),_=this.held[e]??0;_+=a>.001&&c>.25?(a-_)*Math.min(1,t*(1.2+u*1.6)):-_*Math.min(1,t*2),this.held[e]=_;let v=(this.pos[l]??0)+m*t,y=(this.pos[l+1]??0)+h*t,b=(this.pos[l+2]??0)+g*t,x=m,S=h;if(_>.001){let r=Math.min(1,t*3.2)*_,i=Math.sin(n*1.3+u*40)*.006;v+=((this.target[l]??0)+i-v)*r,y+=((this.target[l+1]??0)+i-y)*r,b+=((this.target[l+2]??0)-b)*r,x*=1-_*.5,S*=1-_*.5,this.age[e]=c+t*(1-_*.97)}else this.age[e]=c+t;this.vel[l]=x,this.vel[l+1]=S,this.vel[l+2]=g,this.pos[l]=v,this.pos[l+1]=y,this.pos[l+2]=b;let[C,w,T]=Ee(d,p,f,u,_,o);this.alpha[e]=C,this.size[e]=w,this.warm[e]=T}computeVelocity(e,t,n,r,i,a,o,s,c){let l=e*3,u=this.pos[l]??0,d=this.pos[l+1]??0,f=n*.11+(o-.5)*i*.9,p=u*1.15,m=d*1.15-n*.22,h=.08,g=(this.noise(p,m+h,f)-this.noise(p,m-h,f))/(2*h),_=(this.noise(p+h,m,f)-this.noise(p-h,m,f))/(2*h),v=(.06+i*i*.95)*(1+c*2.2),y=Math.sin(n*.9-a*3.2)*.07*(1-i)+this.noise2(n*.15,a*.6,3)*.12,b=Math.min(1,t*2.4),x=(this.vel[l]??0)+(g*v+y+(o-.5)*.22*i-(this.vel[l]??0))*b,S=(this.vel[l+1]??0)+(.26+.1*(1-r)-_*v*.6-(this.vel[l+1]??0))*b,C=(this.vel[l+2]??0)+(this.noise2(u*.7,d*.7,n*.11+5)*v*.5-(this.vel[l+2]??0))*b;if(s.active){let e=u-s.x,n=d-s.y,r=e*e+n*n;if(r<1){let i=Math.sqrt(r)+1e-4,a=(1-i)**2,c=2.2*a;x+=(s.vx*1.6*a+-n/i*c+e/i*.9*a)*t*6,S+=(s.vy*1.6*a+e/i*c+n/i*.9*a)*t*6,C+=(o-.5)*a*t*4}}return[x,S,C]}dispose(){this.points.geometry.dispose(),this.material.dispose()}};function $(e,t,n){return e===`baixo`?{label:e,dpr:.85,fps:30,still:n,stars:180,smoke:120,motes:0}:e===`medio`?{label:e,dpr:1,still:n,stars:450,smoke:260,motes:0}:t?{label:e,dpr:1.5,still:n,stars:900,smoke:650,motes:60}:{label:e,dpr:2,still:n,stars:2200,smoke:1400,motes:140}}function De(e){let t=new A(0xbcd0ee,2.2);t.position.set(-2,8,-12);let n=new A(7311295,.35);n.position.set(4,2,6),e.add(new E(2767462,329226,.9),t,n)}function Oe(e,t,n,r){return{uIntro:t.uIntro,state:t.state,moonScreen(){let r=e.clientWidth||window.innerWidth,i=e.clientHeight||window.innerHeight;return ye(n,t.moonPos,r,i)},setExitProgress:e=>Y(t,r,e),setGyro(e,n){t.state.gyro={x:e,y:n}}}}function ke(e,t){let{uTime:n,uIntro:r,uExposure:i}=e,a=new j,o=ve(n,r,e.moonPos);le(o);let s=Ce(n),c=G($(`alto`,e.mobile,t.still).stars,t.dpr,n,r),l=new Q({count:t.smoke,pixelRatio:t.dpr}),u=null,d=null,f,p=null;a.add(se(n,r,e.moonDir,i),o,s.root,c,l.points);function m(){u?.removeFromParent(),u?.geometry.dispose(),u?.dispose(),u=null}function h(t){t.label===`alto`&&!u?(u=ue(n,i),f=K(t.motes,q,t.dpr,n,r),d=new j().add(f,...de(n,r,i)),a.add(u,d),p&&=(F(p),null)):t.label!==`alto`&&!p&&(p=pe(e),a.add(p),m(),d&&(F(d),d=null,f=void 0))}function g(e){if(h(e),c.geometry.setDrawRange(0,e.stars),e.smoke!==l.count){let t=new Q({count:e.smoke,pixelRatio:e.dpr});F(l.points),l=t,a.add(l.points)}}function _(e){for(let t of[c.material,l.material,f?.material])t?.uniforms.uPR&&(t.uniforms.uPR.value=e)}return g(t),{group:a,moon:o,incense:s,applyProfile:g,disposeMirror:m,updatePixelRatio:_,getMirror:()=>u,getSmoke:()=>l}}function Ae(e){let t=window.matchMedia(`(prefers-reduced-motion: reduce)`),n=()=>$(o(),e,t.matches);return{initialProfile:n(),subscribeProfile(e){let i=()=>e(n()),a=r(i);return t.addEventListener(`change`,i),()=>{t.removeEventListener(`change`,i),a()}}}}function je(e,r,o){let s=new y,c=new ne(35,1,.1,400);c.position.copy(r.camBase),De(s);let l=Ae(r.mobile),u=ke(r,l.initialProfile),d=new N,f={x:0,y:0,vx:0,vy:0,active:!1,lastMove:0},p,m=e=>{p=e};window.addEventListener(`pointermove`,m,{passive:!0});let h=Me(e.host,o,c,r,u),g=_e({mobile:r.mobile,camBase:r.camBase,lookAt:r.lookAt,camera:c,uTime:r.uTime,uExposure:r.uExposure,incense:u.incense,incenseBase:r.incenseBase,pointer:new N,pointerTarget:d,mouse:f,state:r.state,getSmoke:u.getSmoke,syncDimensions:h,applyPointer:ge(o,c,d,f,r.incenseBase),consumePointer:()=>{let e=p;return p=void 0,e}});return{...l,scene:s,camera:c,beforeRender:g,load:()=>u.group,applyProfile:u.applyProfile,disposeBeforeScene:u.disposeMirror,prepareFirstRender(){h(),o.compile(s,c),t(e.host,Oe(e.host,r,c,u.moon)),a()},onFirstRender:n,close(){window.removeEventListener(`pointermove`,m),i(e.host)}}}function Me(e,t,n,r,i){let a={cx:0,cy:1.95,r:1.3},o;return()=>{let s=i.getSmoke(),c=i.getMirror(),l=t.getPixelRatio(),u=`${e.clientWidth}x${e.clientHeight}x${l}`;(u!==o?.size||s!==o.smoke||c!==o.mirror)&&(he(e,t,n,r,i.moon,c,.4,a,s),i.updatePixelRatio(l),o={size:u,smoke:s,mirror:c})}}function Ne(e){let t=new te({antialias:e===`alto`,powerPreference:`high-performance`});return t.setClearColor(W.night,1),t}function Pe(e){let t=globalThis.matchMedia(`(max-width: 820px), (pointer: coarse)`).matches,n=new f(0,.55,8),r=new f(0,.45,0),i=new f(-7.4,6.2,-34),a={mobile:t,camBase:n,lookAt:r,moonPos:i,moonDir:i.clone().sub(n).normalize(),moonBaseY:i.y,incenseBase:new f(0,-.98,0),exitProgress:0,uTime:{value:0},uIntro:{value:0},uExposure:{value:1},state:{progress:0,form:0,dissolve:0,heat:0,gyro:null}};return ie(e,{createRenderer:()=>Ne(o()),setup:t=>je(e,a,t)})}export{Pe as createHeroScene};