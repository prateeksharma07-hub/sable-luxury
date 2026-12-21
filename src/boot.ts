// The last is lofted in the pixel coordinates of the 880 × 1168 profile.
// One indexed draw. Material IDs: upper, lining, rubber, welt, piping, pull.
type Point = [number,number,number];
type Surface = (s:number,t:number)=>Point;
const {sin,cos,PI,sqrt,abs,pow,max,min}=Math;
const tau = 2*PI;
const clamp=(x:number)=>min(1,max(0,x));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function ease(x:number){const t=clamp(x);return t*t*(3-2*t)}
function arch(x:number){return 78+73*ease((x-354)/420)+30*ease((186-x)/151)}
function width(x:number){
 return (143+14*sin(x*.009)-25*ease((x-365)/180))
  *sqrt(max(.0001,1-pow(clamp((202-x)/159),2)))
  *sqrt(max(.0001,1-pow(clamp((x-678)/152),2)));
}
export function bootMesh(light:boolean){
 const v:number[]=[],indices:number[]=[];
 const samples=light?48:80;
 function patch(cols:number,rows:number,mat:number,at:Surface){
  const base=v.length/6;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,t=j/rows;
   const [x,y,z]=at(u,t);
   v.push(x,y,z,mat,u,t);
   if(i<cols&&j<rows){
    const a=base+j*(cols+1)+i,b=a+cols+1;
    indices.push(a,b,a+1,b,b+1,a+1);
   }
  }
 }
 // Toe, instep, throat and collar. Sections narrow through the ankle.
 const rings=[
  [78,800,0,1],[80,802,14,1.01],[88,803,36,1.01],[105,802,55,1],
  [137,800,72,.99],[179,796,85,.97],[238,791,98,.94],
  [303,784,124,.92],[365,772,166,.9],[427,763,222,.9],
  [461,760,270,.92],[486,762,326,.95],[504,768,385,1]
 ];
 function upper(u:number,t:number):Point{
  const pos=clamp(t)*(rings.length-1),i=min(rings.length-2,Math.floor(pos)),f=pos-i;
  const param=(k:number)=>{
   const a=rings[max(0,i-1)][k],b=rings[i][k],c=rings[i+1][k],d=rings[min(i+2,rings.length-1)][k];
   return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  };
  const a=tau*u;
  const x=mix(param(0),param(1),.5+.5*cos(a));
  const h=mix(arch(x)-3+param(2),mix(290,518,(t-.68)/.32)+10*cos(a*2)-5*cos(a),ease((t-.68)/.22));
  const radius=mix(width(x)-19,103,ease((t-.22)/.6))*param(3);
  const z=radius*sin(a)/sqrt(1-(1-ease((t-.26)/.56))*.82*cos(a)**2);
  return [x,h,z];
 }
 patch(samples,light?30:54,0,upper);
 function rim(u:number,t:number):Point{
  const [x,y,z]=upper(u,1);
  return [mix(x,636,t),y-150*t,z*(1-t)];
 }
 patch(samples,1,1,rim);
 patch(samples,8,4,(u,t)=>{
  const [x,y,z]=upper(u,1);
  return [x+4*cos(u*tau)*cos(t*tau),y+4*sin(t*tau),z+4*sin(u*tau)*cos(t*tau)];
 });
 // Doubled ribbon, turned around a curved spine at the back seam.
 patch(24,8,5,(u,t)=>{
  const a=(u-.5)*PI*1.74;
  return [770+32*sin(a)+20*cos(a)+3*cos(t*tau),515+82*cos(a)+10,zStrap(t)];
 });
 function zStrap(t:number){return 27*max(-1,min(1,2*sin(t*tau)))}
 function sole(s:number,inset:number,dy:number):Point{
  const x=mix(436.5,436.5+393.5*cos(tau*s),1-inset/395);
  const z=width(436.5+393.5*cos(tau*s))*(1-inset/139);
  return [x,arch(x)+dy,z*(sin(tau*s)<0?-1:1)];
 }
 function band(mat:number,a:number[],b:number[]){
  patch(128,1,mat,(s,t)=>sole(s,mix(a[0],b[0],t),mix(a[1],b[1],t)));
 }
 // Close the top face under the upper, including the toe and heel.
 patch(128,1,2,(u,t)=>{
  const x=43+787*u;
  return [x,arch(x)-6,width(x)*.96*(2*t-1)];
 });
 const layers=[[22,1],[13,0],[11,-4],[10,-9],[6,-11],[5,-15],[3,-18],[0,-21],[0,-26]];
 layers.slice(1).forEach((b,i)=>band(i===3?3:i<3?4:2,layers[i],b));
 // Full-width outsole with real negative space under the arch and between lugs.
 function rubber(x1:number,x2:number,bottom:(x:number)=>number,bevel:number,n:number){
  function pt(u:number,v:number,t:number):Point{
   const x=mix(x1+bevel*(1-t),x2-bevel*(1-t),u);
   return [x,mix(bottom(x),arch(x)-22,t),(width(x)-2*(1-t))*(v*2-1)];
  }
  for(const k of [0,1]){
   patch(n,1,2,(u,t)=>pt(u,k,t));
   patch(1,1,2,(v,t)=>pt(k,v,t));
   patch(n,1,2,(u,v)=>pt(u,v,k));
  }
 }
 rubber(43,830,x=>arch(x)-49-19*ease((x-550)/130),0,80);
 for(const [a,b] of [[43,92],[99,154],[161,225],[232,296],[303,367],[374,435],[442,487],[584,660],[667,719],[726,774],[781,830]]){
  rubber(a,b,x=>5+26*ease((175-x)/132)+10*ease((x-734)/96),6,9);
 }
 return {vertices:new Float32Array(v),indices:new Uint16Array(indices)};
}

const vertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 attr;
uniform vec4 view;
uniform vec3 focus;
out vec3 p;
out vec3 world;
out vec3 uv;
void main(){
 p=point;uv=attr;
 vec3 q=p-focus;
 float a=view.x,b=view.y;
 q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;
 q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;
 world=q;
 float d=1.-q.z/3200.;
 gl_Position=vec4(q.x*view.z,q.y*view.w,-q.z/1400.,d);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 p;
in vec3 world;
in vec3 uv;
uniform sampler2D profile;
uniform float finish;
uniform float lamp;
out vec4 color;
float hash(vec2 a){return fract(sin(dot(a,vec2(17.4,33.2)))*4171.23);}
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 if(n.z<0.)n=-n;
 vec3 local=normalize(cross(dFdx(p),dFdy(p)));
 vec3 light=normalize(vec3(-.65+lamp,.91,.42));
 float sheen=pow(max(0.,dot(n,normalize(light+vec3(0,0,1)))),19.);
 float edge=pow(1.-abs(n.z),3.);
 float key=max(0.,dot(n,light));
 float grain=hash(floor(p.xy+p.z*.42)*1.8)-.5;
 float shade=.05+.08*key+.24*sheen+.16*edge;
 vec3 base=vec3(shade)+vec3(.002,.004,.005);
 vec2 coord=vec2(p.x,853.-p.y)/vec2(880.,1168.);
 vec3 photo=texture(profile,coord).rgb;
 float bone=step(.5,finish)*(1.-step(1.5,finish));
 if(uv.x<.5){
  // Anchor side details to the actual product. Blend into procedural relief
  // around grazing surfaces where a side photograph has no information.
  float side=smoothstep(.42,.79,abs(local.z))*(1.-smoothstep(.026,.12,photo.g-photo.r));
  vec2 q=vec2(p.x+p.z*.87,p.y+p.z*.35)/35.;
  q.x+=.37*sin(q.y*2.);
  vec2 st=fract(q)-.5;
  float rosette=1.-smoothstep(.012,.067,abs(length(st)-.31-.045*sin(atan(st.y,st.x)*5.)));
  // Sample a repeatable patch of genuine embossed grain for toe and counter.
  vec2 grainUV=vec2(p.z*.88,p.y+min(p.x,465.)*.82);
  vec2 mirrored=1.-abs(mod(grainUV/vec2(134.,71.),2.)-1.);
  vec3 relief=texture(profile,(vec2(311.,623.)+mirrored*vec2(134.,71.))/vec2(880.,1168.)).rgb;
  vec3 leather=base*.54+relief*(.23+key*.36)+vec3(.012*rosette*key);
  vec3 pigment=mix(leather,photo*.92+vec3(.015+.025*key+.08*sheen),side);
  base=mix(pigment,vec3(.89,.84,.73)*(.46+.25*key+.22*n.z)+pigment*.54-.05*rosette*(1.-side),bone);
  float insert=smoothstep(521.,535.,p.x-(p.y-230.)*.14)*(1.-smoothstep(685.,697.,p.x-(p.y-230.)*.05))*smoothstep(221.,238.,p.y)*side;
  base-=bone*insert*.102;
  base+=grain*.021;
 }else if(uv.x<1.5){
  base=vec3(.026+.035*key);
 }else if(uv.x<2.5){
  base=vec3(.063+.058*key+.024*sheen+.027*edge+grain*.01);
 }else if(uv.x<3.5){
  float stitch=step(.23,fract(uv.y*134.));
  base=mix(vec3(.045),finish>1.5?vec3(.97,.65,.21):vec3(.29),stitch);
 }else{
  base=mix(base,vec3(.68,.64,.54)+base*.4,bone*step(300.,p.y));
 }
 color=vec4(base,1);
}`;

export type Camera={yaw:number;pitch:number;zoom:number;focus:Point;finish:number;lamp:number};
export function createBoot(canvas:HTMLCanvasElement, photo:HTMLImageElement, light:boolean){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:!light,powerPreference:'low-power',stencil:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL2 unavailable');
 const program=gl.createProgram()!;
 const buffers=[gl.createBuffer(),gl.createBuffer()];
 const texture=gl.createTexture();
 function release(){
  buffers.forEach(buffer=>gl!.deleteBuffer(buffer));
  gl!.deleteTexture(texture);gl!.useProgram(null);gl!.deleteProgram(program);
 }
 try{
  for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
   const sh=gl.createShader(kind)!;
   gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(program,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Shader link failed');
  gl.useProgram(program);
  const {vertices,indices}=bootMesh(light);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffers[0]);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[1]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i)}
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.enable(gl.DEPTH_TEST);
  const [view,focus,finish,lamp]=['view','focus','finish','lamp'].map(u=>gl.getUniformLocation(program,u));
  return {release(){release();if(!canvas.isConnected)gl.getExtension('WEBGL_lose_context')?.loseContext()},draw(c:Camera){
   const w=canvas.width,h=canvas.height;
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const scale=min(w/985,h/760)*2*c.zoom;
   gl.uniform4f(view,c.yaw,c.pitch,scale/w,scale/h);
   gl.uniform3fv(focus,c.focus);gl.uniform1f(finish,c.finish);gl.uniform1f(lamp,c.lamp);
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  }};
 }catch(e){release();throw e}
}
