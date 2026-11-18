const t=require('node:test'),a=require('node:assert');const C=require('node:path').join(__dirname,'..','core')+'/';['layout','shape','motion'].forEach(f=>require(C+f+'.js'));const K=globalThis.Kladka;
const mk=()=>[['clock','6x3','br:2x1'],['date','2x1','','clock'],['mail','2x3','br:1x1'],['new','1x1','','mail'],['sky','4x3'],['music','5x2','br:1x1'],['play','1x1','','music'],['cpu','3x2'],['tasks','4x3','br:1x1'],['add','1x1','','tasks'],['theme','3x2'],['build','5x3'],['vol','4x2'],['edit','3x1']];
const items=(c)=>mk().map(([id,s,cut,slot])=>{const[w,h]=K.size(s,c);return{id,w,h,cut:K.cuts(cut),slot}});
const check=(its,b)=>{const m=new Map;its.forEach(i=>{a.ok(i.x!=null,i.id+' placed');a.ok(i.x+i.w<=b.cols,i.id+' inside');K.cells(i).forEach(([x,y])=>{const k=(i.x+x)+','+(i.y+y);a.ok(!m.has(k),`${i.id} overlaps ${m.get(k)} at ${k}`);m.set(k,i.id)})});return m};
for(const layout of['dense','flow','columns','rows','rail'])for(const cols of[4,6,8,12,16])t(`${layout} ${cols}: no overlap`,()=>{const i=items(cols),b=K.pack(i,cols,{layout,rows:4});check(i,b)});
for(const cols of[4,6,8,12])t(`fill ${cols}`,()=>{const i=items(cols),b=K.pack(i,cols,{fill:1});check(i,b)});
t('12 cols fills 8 rows exactly',()=>{const i=items(12),b=K.pack(i,12,{});a.equal(check(i,b).size,96);a.equal(b.rows,8)});
t('areas derive cuts',()=>{const i=[{id:'a',area:'a'},{id:'b',area:'b'}];K.pack(i.map(x=>Object.assign(x,{w:1,h:1})),3,{layout:'areas',areas:{3:['aaa','aab']}});a.deepEqual(i[0].cut,{br:[1,1]})});
t('concave arc is concentric with the neighbour',()=>{ // host 200x200 cut 110x110 (cell 100, gap 10), tile r 30
 const c=K.offset(30,10,'round');a.equal(c,40);const d=K.outline({W:210,H:210,r:{tl:30,tr:30,br:0,bl:30},mouth:30,cut:{br:[110,110,c]}});
 // concave vertex at 100,100; arc centre = 100+40 ; tile corner at 110, centre = 110+30
 a.match(d,/A40\.00 40\.00 0 0 0/);a.equal(100+c,110+30)});
t('radii never exceed the edge',()=>{const d=K.outline({W:100,H:20,r:{tl:50,tr:50,br:50,bl:50}});a.ok(!/NaN/.test(d));a.match(d,/A10\.00/)});
t('bevel keeps the perpendicular gap',()=>{const b=30,g=12,c=K.offset(b,g,'bevel'); // chamfer lines x+y=b (from tile corner) and x+y=c (from host corner, shifted by g)
 a.ok(Math.abs(((g*2+b)-c)/Math.SQRT2-g)<1e-9)});
t('spring settles on target',()=>{const s=K.spring(0);s.to=100;let n=0;while(K.advance(s,.016,180,.82)&&n<400)n++;a.equal(s.x,100);a.ok(n<90)});

t('random walls never overlap',()=>{let q=7;const R=(n)=>(q=(q*48271)%2147483647)%n;
 for(let k=0;k<1500;k++){const n=4+R(12),its=[];for(let i=0;i<n;i++){const w=1+R(5),h=1+R(4),it={id:'t'+i,w,h,cut:{}};if(w>1&&h>1&&R(2)){it.cut[['tl','tr','br','bl'][R(4)]]=[1+R(w-1),1+R(h-1)];if(R(2))its.push({id:'s'+i,w:1,h:1,cut:{},slot:'t'+i})}its.push(it)}
  const cols=2+R(11),layout=['dense','flow','columns','rows','rail'][R(5)],b=K.pack(its,cols,{layout,rows:3+R(3),fill:R(2)});check(its,b)}});
t('plain sizes fill every breakpoint',()=>{const S=require('./plain.json');for(const c of[4,6,8,12]){const i=Object.entries(S).map(([id,s])=>{const[w,h]=K.size(s,c);return{id,w,h,cut:{}}}),b=K.pack(i,c,{});a.equal(check(i,b).size,c*b.rows,'cols '+c)}});
