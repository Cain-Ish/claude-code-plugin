const P='file:///' + process.env.R8_BASE + '/archive/docs/v2/probes/';
const {TASKS}=await import(P+'V2-D37-parts/tasks.mjs'),{mapFiles}=await import(P+'V2-D37-short/decisions.mjs'),{entries}=await import('file:///' + process.env.R8_BASE + '/plugins/H/scripts/map.mjs');
const stem=w=>w.replace(/(ing|ed|es|s)$/,''),stop=new Set('a an the is are of to in it and or that with for on by its which who when as at one be not no'.split(' '));
const tok=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>1&&!stop.has(w)).map(stem);
for(const t of TASKS){const m=mapFiles({...t,before:t.now}),docs=Object.values(m).flatMap(entries).filter(e=>!/^- status: superseded/m.test(e)).map(e=>e.split('\n').find(l=>l.startsWith('>')).slice(2));
const D=docs.map(tok),N=D.length,avg=D.reduce((a,d)=>a+d.length,0)/N,df={};for(const d of D)for(const w of new Set(d))df[w]=(df[w]||0)+1;
const q=[...new Set(tok(t.request))],s=D.map((d,i)=>[q.reduce((a,w)=>{const f=d.filter(x=>x===w).length;return a+(f?Math.log(1+(N-df[w]+.5)/(df[w]+.5))*f*2.2/(f+1.2*(.25+.75*d.length/avg)):0)},0),docs[i]]).sort((a,b)=>b[0]-a[0]);
const at=s.findIndex(x=>x[1]===t.now);console.log(t.id.padEnd(7),'live',N,'rank',at+1,'score',s[at]?.[0].toFixed(2),'scoring>0:',s.filter(x=>x[0]>0).length)}
