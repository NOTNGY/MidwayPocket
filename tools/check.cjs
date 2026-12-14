const fs=require('fs'),assert=require('node:assert/strict');
const [d,g]=Function(fs.readFileSync('app/data.js','utf8')+'\n'+fs.readFileSync('app/guides.js','utf8')+'\nreturn [DB,guides]')();
const {heroes:H,items:I,memo:M,relics:R,lto:L}=d;
const unique=a=>assert.equal(a.length,new Set(a).size);
assert.deepEqual([Object.keys(H).length,Object.keys(M).length,R.length,L.length],[31,184,31,27]);
unique(L);unique(R);
function walk(k,chain=[]){
 assert(I[k],k);assert(!chain.includes(k),k);
 for(const r of I[k].recipes)for(const x of r)walk(x,[...chain,k]);
}
for(const k in I)walk(k);
for(const r of R){assert(I[r].recipes.length&&I[r].heroes.length);I[r].heroes.forEach(h=>assert(H[h]))}
for(const k of L)assert(I[k]&&!R.includes(k));
for(const [k,m] of Object.entries(M)){
 assert(m.n&&m.d&&m.main.length+m.flex.length,k);unique(m.main.concat(m.flex));
 for(const h of m.main.concat(m.flex))assert(H[h]);
}
for(const [h,v] of Object.entries(H)){
 assert(v.gear.length&&R.some(k=>I[k].heroes.includes(h)));unique(v.gear);
 v.gear.forEach(k=>assert(I[k]&&!L.includes(k)&&!R.includes(k)));
 for(const [a,b] of v.upgrades)assert(L.includes(a)&&I[b]);
 const picks=g[h].picks;unique(picks);
 assert.equal(picks.filter(k=>M[k]&&M[k].only===h).length,2,h);
 assert.equal(picks.filter(k=>R.includes(k)&&I[k].heroes.includes(h)&&!I[k].mid).length,1,h);
 assert.equal(picks.filter(k=>v.gear.includes(k)).length,3,h);
 assert.equal(picks.filter(k=>L.includes(k)).length,1,h);
}
for(const k of [...Object.keys(H).map(k=>'h_'+k),...Object.keys(M),...Object.keys(I)])assert(fs.statSync('app/icons/'+k+'.webp').size>100);
console.log('Catalog OK, 31 heroes, 217 verified picks, 184 souvenirs, 27 offers, '+Object.keys(I).length+' items');
const Progress=Function(fs.readFileSync('app/progress.js','utf8')+';return heroProgress')();
const ids=Object.keys(H);
let raw;
const p=Progress(ids,s=>raw=s);
ids.forEach(k=>{p.visit(k);p.toggle(k)});
assert.equal(Buffer.byteLength(raw),714);
const loaded=Progress(ids,s=>raw=s);loaded.load(raw);
assert.equal(loaded.count(),31);
assert.deepEqual(loaded.list(),ids.slice().reverse());
loaded.toggle(ids[7]);assert.equal(loaded.list()[0],ids[7]);
loaded.reset();assert.equal(loaded.count(),30);
assert.deepEqual(loaded.list(),[ids[7],...ids.filter(x=>x!==ids[7])]);
loaded.load('{"recent":["axe","axe","removed"],"cleared":false}');
assert.equal(loaded.list()[0],'axe');assert.equal(loaded.list().length,31);
loaded.load('{');assert.deepEqual(loaded.list(),ids);
console.log('Progress OK, full record = 714 bytes');
