export function date(key){
 return new Date(key+'T12:00:00Z')
}
export function key(d=new Date()){
 return dayFormat.format(d)
}
export const zone='America/Santo_Domingo'
const dayFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'})
export const timeNow=()=>clock.format(new Date())
export function shift(k,n){
 const d=date(k)
 d.setUTCDate(d.getUTCDate()+n)
 return key(d)
}
export const fresh=()=>({version:1,theme:'dark',goals:{},sets:[]})
export const initial=fresh
export function validate(s){
 const valid=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&k>='1000-01-01'&&key(date(k))===k
 if(s.start!==undefined&&!valid(s.start))throw Error('Inicio inválido')
 const count=n=>Number.isInteger(n)&&n>0&&n<=999999
 const ids=new Set()
 if(s.version!==1||!['dark','light'].includes(s.theme)||!Array.isArray(s.sets)||
 !s.goals||s.goals.constructor!==Object||Object.entries(s.goals).some(([k,n])=>!valid(k)||!count(n))) throw Error('Formato inválido')
 for(const r of s.sets){
 const base=r.time===null
 if(!valid(r.day)||(!base&&(!/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(r.time)||typeof r.time!=='string'))||!(count(r.n)||(base&&r.n===0))||typeof r.id!=='string'||!/^[-a-zA-Z0-9]+$/.test(r.id)||ids.has(r.id)) throw Error('Registro inválido')
 ids.add(r.id)
 }
 return s
}
export function report(s,today){
 const totals={},changes=Object.keys(s.goals).sort().reverse()
 const goal=k=>s.goals[changes.find(d=>d<=k)]??100
 const sum=k=>totals[k]||0
 for(const r of s.sets) if(r.day<=today) totals[r.day]=sum(r.day)+r.n
 const days=Object.keys(totals).sort()
 let total=0,best=0,run=0,wins=0,record=0,last
 for(const k of days){
 total+=sum(k)
 record=Math.max(record,sum(k))
 if(sum(k)>=goal(k)){
 wins++
 run=last===shift(k,-1)?run+1:1
 best=Math.max(run,best)
 last=k
 }
 }
 const start=s.start||days[0]||today
 const span=Math.max(1,Math.round((date(today)-date(start))/86400000)+1)
 function progress(from,end){
 let target=0,volume=0,count=0,met=0
 for(let k=from<start?start:from;k<=today&&k<end;k=shift(k,1)){
 target+=goal(k);volume+=sum(k);count++
 if(sum(k)>=goal(k))met++
 }
 return {volume,target,count,met}
 }
 return {progress,goal,sum,total,record,wins,best,current:last===today||last===shift(today,-1)?run:0,avg:+(total/span).toFixed(1)}
}
