import {readFileSync,writeFileSync} from 'node:fs';
import {basename} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {TraceMap,originalPositionFor} from '@jridgewell/trace-mapping';

const maps=new Map(), totals=new Map(), rows=[];
function origin(frame){
 if(!frame?.url?.startsWith('http:'))return null;
 const file=basename(new URL(frame.url).pathname);
 if(!maps.has(file)){
  try{maps.set(file,new TraceMap(JSON.parse(readFileSync('dist/assets/'+file+'.map'))))}
  catch{maps.set(file,null)}
 }
 const map=maps.get(file);
 if(!map)return file;
 const p=originalPositionFor(map,{line:frame.lineNumber+1,column:frame.columnNumber});
 return p.source?.replace(/^.*?((?:src|node_modules)\/)/,'$1')+':'+p.line;
}
const inc=(map,name,ms)=>map.set(name,(map.get(name)||0)+ms);
const sorted=map=>[...map].sort((a,b)=>b[1]-a[1]);
for(const width of [390,1440]){
 const trace=JSON.parse(gunzipSync(readFileSync('perf-results/trace/trace-'+width+'.json.gz'))).traceEvents;
 const marks=trace.filter(e=>e.name==='sable-frame').sort((a,b)=>a.ts-b.ts);
 const main=trace.filter(e=>e.pid===marks[0].pid&&e.tid===marks[0].tid);
 const slices=main.filter(e=>e.ph==='X'&&e.dur>0);
 const work=slices.filter(e=>/^(Layout|UpdateLayoutTree|Paint|PrePaint|Layerize|Commit|MinorGC|MajorGC|Decode Image)$/.test(e.name));
 const nodes=new Map(),samples=[];
 let time=main.find(e=>e.name==='Profile').args.data.startTime;
 for(const chunk of trace.filter(e=>e.name==='ProfileChunk'&&e.pid===marks[0].pid&&e.id===main.find(p=>p.name==='Profile').id).sort((a,b)=>a.ts-b.ts)){
  const {cpuProfile,timeDeltas=[]}=chunk.args.data;
  for(const node of cpuProfile.nodes||[])nodes.set(node.id,node);
  for(const [i,id] of (cpuProfile.samples||[]).entries()){
   time+=timeDeltas[i];samples.push({time,id});
  }
 }
 const decode=trace.filter(e=>e.pid===marks[0].pid&&e.name==='Decode Image'&&e.ph==='X');
 for(let i=1;i<marks.length;i++){
  const start=marks[i-1].ts,end=marks[i].ts;
  if(end-start<=100000)continue;
  const cpu=new Map(),near=work.filter(e=>e.ts<end&&e.ts+e.dur>start);
  const next=samples.findIndex(s=>s.time>=start);
  let si=next<0?samples.length-1:next-1;
  // Integrate in 0.25 ms bins. Prefer measured native slices over sampled JS.
  for(let t=start;t<end;t+=250){
   const dt=Math.min(250,end-t)/1000,mid=t+dt*500;
   while(si+1<samples.length&&samples[si+1].time<=mid)si++;
   const native=near.filter(e=>e.ts<=mid&&e.ts+e.dur>mid).sort((a,b)=>a.dur-b.dur)[0];
   let label=native?.name;
   if(!label&&si>=0&&mid-samples[si].time<2000){
    let node=nodes.get(samples[si].id);
    while(node){
     const location=origin(node.callFrame);
     if(location){label=location;break}
     if(node.callFrame.functionName==='(garbage collector)'){label='V8 GC';break}
     node=nodes.get(node.parent);
    }
   }
   inc(cpu,label||'Unresolved / native scheduling',dt);inc(totals,label||'Unresolved / native scheduling',dt);
  }
  const overlap=e=>Math.max(0,Math.min(end,e.ts+e.dur)-Math.max(start,e.ts))/1000;
  const rank=sorted(cpu);
  rows.push('| '+[width,((start-marks[0].ts)/1000).toFixed(1),((end-start)/1000).toFixed(1),rank.slice(0,5).map(([k,n])=>k+' '+n.toFixed(1)).join('<br>'),decode.reduce((a,e)=>a+overlap(e),0).toFixed(1)].join(' | ')+' |');
 }
}
const output=['# Full-scroll frame gap analysis','','Base revision acef319. Fresh Chromium contexts, 4× CPU, 1.6 Mbps down, 150 ms network latency. Each traced pass covered the full document down and up in 3.6 seconds after load. Cold-load benchmarks run separately without the trace profiler.','','## Every rAF interval over 100 ms','','| Width | Start from first frame (ms) | Gap (ms) | Largest observed contributors (ms) | Concurrent image decode (worker-ms) |','|---:|---:|---:|---|---:|',...rows,'','## Ranked main-thread attribution across these intervals','','| Location or native operation | Overlap (ms) |','|---|---:|',...sorted(totals).map(([name,n])=>'| '+name+' | '+n.toFixed(1)+' |'),'','Attribution uses original source maps and samples from the renderer main thread. Native layout, style, paint and GC slices take precedence over JS samples. Samples are integrated at 0.25 ms resolution and expire after 2 ms. Worker decode overlaps the main thread and is reported separately. Residual time includes browser work without an attributable author stack and scheduling delays. Temporal overlap does not establish a single cause for a missed frame.',''];
writeFileSync('PERF_GAP_ANALYSIS.md',output.join('\n'));
