/* fusionne les parts de recensement : node merge.js a.json b.json → book.json */
const fs=require('fs'),C=require('./cards.js');const m=new Map();for(const f of process.argv.slice(2))JSON.parse(fs.readFileSync(f)).forEach(k=>m.set(k.join(),k));
const out=[];for(const k of [...m.values()].sort((a,b)=>a.length-b.length))if(!out.some(f=>f.length<k.length&&f.every(x=>k.includes(x))))out.push(k);
fs.writeFileSync('book.json',JSON.stringify(out));const c=C.map(_=>0),z={};out.forEach(k=>{z[k.length]=(z[k.length]||0)+1;k.forEach(x=>c[x]++)});
console.log('boucles',z,'par carte',c.map((n,i)=>[n,C[i].id]).sort((a,b)=>a[0]-b[0]).map(x=>x.join(' ')).join(', '));
