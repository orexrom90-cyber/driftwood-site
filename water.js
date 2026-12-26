/* Sea and sand, drawn in code. Two small shaders share one shoreline. */
(function () {
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  const COMMON = `
precision highp float;
uniform vec2 R;      // canvas size in css px
uniform float D;     // device px per css px
uniform float T;     // seconds
uniform float S;     // shoreline, in css px from the top (or bottom when flipped)
uniform float F;     // 1 = sea at the bottom
uniform float H;     // reference height in css px
uniform float Q;     // share of the width kept free of foam, for text
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
vec2 pos(){vec2 c=gl_FragCoord.xy/D;c.y=R.y-c.y;if(F>.5)c.y=R.y-c.y;return c;}
float shore(float x){float u=x/900.;
  return S+H*(.085*(ns(vec2(u*1.7+3.,.5))-.5)+.05*(ns(vec2(u*4.3,T*.035))-.5)
    +.012*sin(T*.55)+.009*sin(T*.83+u*2.2)+.014*(ns(vec2(u*13.,T*.09))-.5)+.007*(ns(vec2(u*41.,T*.15))-.5));}
`;

  const WATER = COMMON + `
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=h2(i+g);
    o=.5+.42*sin(T*.22+6.283*o);vec2 r=g+o-f;float d=dot(r,r);
    if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return sqrt(b)-sqrt(a);}
void main(){
  vec2 c=pos();float px=shore(c.x)-c.y;float d=px/H;
  if(d<-.03){gl_FragColor=vec4(0.);return;}
  vec2 q=vec2(c.x,-px)/118.;
  vec2 w=vec2(fbm(q*.75+T*.03),fbm(q*.75+vec2(9.,4.)-T*.025))-.47;
  q+=w*1.9;
  float big=cell(q),fine=cell(q*2.6+5.);
  float n=fbm(q*.45+3.);

  // lace left by the wave that has just arrived
  float quiet=max(1.-smoothstep(Q-.12,Q+.14,c.x/R.x),(1.-F)*(1.-smoothstep(80.,150.,c.y))*.85);
  float reach=(.11+.10*n)*(1.-.35*quiet);
  float k=1.-smoothstep(0.,reach,d);
  float tiny=cell(q*6.3+11.);
  float lace=1.-smoothstep(k*.26,k*.26+.07,big);
  float froth=1.-smoothstep(k*.36,k*.36+.10,fine);
  float bub=1.-smoothstep(k*.55,k*.55+.16,tiny);
  float foam=max(lace*smoothstep(0.,.35,k)*(.72+.28*bub),froth*smoothstep(.25,.85,k)*(.6+.4*bub));
  foam=max(foam,bub*smoothstep(.6,1.,k)*.9);
  foam=max(foam,(1.-smoothstep(.003,.009+.014*n,d))*(.86+.14*bub));
  // older waves further out, sharp towards the beach and torn behind
  float wob=.5*fbm(vec2(c.x/560.,2.+T*.01))+.02*w.x;
  float v=d/.27+wob-T*.012,b=fract(v),id=floor(v);
  float gap=smoothstep(.46,.70,ns(vec2(c.x/190.+T*.02,id*7.+1.)));
  float crest=smoothstep(0.,.02,b)*(1.-smoothstep(.02,.06+.10*gap,b));
  float trail=smoothstep(.02,.06,b)*(1.-smoothstep(.06,.34,b));
  float grain=smoothstep(.30,.68,fbm(vec2(c.x/46.,-px/9.)+w*2.));
  float keep=gap*smoothstep(.1,.22,d)*mix(.8,.3,smoothstep(.2,.9,d))*(1.-quiet);
  foam=max(foam,(crest*(.35+.65*grain)+trail*grain*grain*.32)*keep);

  vec3 pearl=vec3(.965,.95,.93),mist=vec3(.796,.835,.859),slate=vec3(.369,.424,.455),deep=vec3(.287,.339,.369);
  vec3 col=mix(mist,slate,smoothstep(.015,.17,d));
  col=mix(col,deep,smoothstep(.2,.75,d)*.8);
  float swell=fbm(vec2(c.x/300.,-px/110.)+w*1.2+T*.02);
  col*=.9+.22*swell;
  float light=pow(1.-clamp(big*1.5,0.,1.),5.)*(1.-smoothstep(.02,.4,d));
  col+=light*.10;
  float a=mix(.34,1.,smoothstep(0.,.2,d));
  a=mix(a,1.,clamp(foam,0.,1.)*.93*step(0.,d));
  col=mix(col,pearl,clamp(foam,0.,1.));
  // thin shadow where the foam lip sits on the sand
  float sh=(1.-smoothstep(0.,.011,-d))*step(d,0.)*.3;
  float e=smoothstep(-.9/D,.9/D,px);
  gl_FragColor=mix(vec4(vec3(.2,.16,.12)*sh,sh),vec4(col*a,a),e);
}`;

  const SAND = COMMON + `
void main(){
  vec2 c=pos();float dist=(c.y-shore(c.x))/H;
  float und=fbm(c/260.);float mid=fbm(c/46.+und*2.);
  float rip=sin(c.y/9.+fbm(c/120.)*11.+c.x/70.);
  vec3 dry=mix(vec3(.788,.737,.678),vec3(.905,.872,.832),smoothstep(.2,.8,und*.65+mid*.35));
  dry+=rip*.011+(mid-.5)*.05;
  float g=h1(floor(c*D)),g2=h1(floor(c*D/2.)+40.);
  dry+=(g-.5)*.085+(g2-.5)*.05;
  dry-=step(.9965,g2)*.2;dry+=step(.9975,h1(floor(c*D/2.)+90.))*.13;
  float reach=.13+.12*ns(vec2(c.x/210.,1.))+.05*ns(vec2(c.x/60.,4.));
  float wet=1.-smoothstep(reach-.05,reach+.02,dist);
  float sheen=(1.-smoothstep(0.,.13,dist));
  vec3 wc=dry*vec3(.77,.755,.74);
  wc=mix(wc,vec3(.70,.72,.725),sheen*.32*smoothstep(.3,.7,und));
  gl_FragColor=vec4(mix(dry,wc,wet),1.);
}`;

  function Layer(canvas, frag, maxDpr) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    const u = {}; for (const n of 'RDTSFHQ') u[n] = gl.getUniformLocation(prog, n);
    let w = 0, h = 0, d = 1, q = 1;
    return {
      size() {
        w = canvas.clientWidth; h = canvas.clientHeight;
        d = Math.min(window.devicePixelRatio || 1, maxDpr);
        // keep very large screens affordable
        d = Math.min(d, Math.sqrt(2.6e6 / Math.max(1, w * h)));
        d *= q;
        canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
        gl.viewport(0, 0, canvas.width, canvas.height);
      },
      draw(t, shorePx, flip, ref, quiet) {
        gl.uniform2f(u.R, w, h); gl.uniform1f(u.D, d); gl.uniform1f(u.T, t);
        gl.uniform1f(u.S, shorePx); gl.uniform1f(u.F, flip ? 1 : 0); gl.uniform1f(u.H, ref || h); gl.uniform1f(u.Q, quiet === undefined ? -1 : quiet);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      // called when a slow graphics card can't keep up
      soften() { if (q < .5) return false; q *= .75; this.size(); return true; },
      get h() { return h; }
    };
  }
  window.Tide = { water: (c, m) => Layer(c, WATER, m || 1.5), sand: (c, m) => Layer(c, SAND, m || 1.5) };
})();
