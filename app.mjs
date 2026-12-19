import {key,date,shift,report,validate,initial,timeNow,zone} from './model.mjs'
const $=q=>document.querySelector(q),main=$('main'),modal=$('dialog'),toast=$('[role=status]')
const DB='pechadas.v1'
let raw,state
try{
 raw=localStorage.getItem(DB)
 state=raw===null?initial():validate(JSON.parse(raw))
 if(raw===null){
 raw=JSON.stringify(state)
 localStorage.setItem(DB,raw)
 }
}catch{
 main.textContent='No se pudo leer el almacenamiento. Los datos se mantienen intactos. Comprueba los permisos del navegador.'
 throw Error('Lectura fallida')
}
let today=key(),selected=today,page=0,period='7',cursor=today,stats,timer,undo,detail
const labels=['Inicio','Calendario','Estadísticas','Ajustes']
const paths=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M3 5H21V21H3Z M7 3V7M17 3V7M3 10H21M8 15H10','M5 20V13M12 20V4M19 20V9','M3 7H8M12 7H21M3 17H14M18 17H21M8 5H12V9H8ZM14 15H18V19H14Z']
const icon=p=>`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`
const btn=(a,t,c='',extra='')=>`<button type="button" data-a="${a}" class="${c}" ${extra}>${t}</button>`
const fmt=(k,opt={weekday:'long',day:'numeric',month:'long'})=>date(k).toLocaleDateString('es',{...opt,timeZone:zone})
const title=t=>`<h1>${t}</h1>`
function series(k){
 const rows=state.sets.filter(r=>r.day===k).reverse().sort((a,b)=>(b.time||'').localeCompare(a.time||''))
 return `<h2>Registros ${k===today?'de hoy':'del día'} <small>${rows.length}</small></h2>`+
 (rows.map(r=>btn('edit:'+r.id,`<b>${r.n} pechadas</b><span>${r.time?.slice(0,5)??'Total inicial'}　›</span>`,'row')).join('')||'<aside>Sin registros</aside>')
}
function home(){
 const n=stats.sum(today),g=stats.goal(today),p=Math.min(100,n/g*100)
 return `<header><strong><i>ϟ</i> PECHADAS <em>100</em></strong>${btn('page:2','♨ '+stats.current,'pill','aria-label="Racha de '+stats.current+' días"')}</header>
 <div class="date">${fmt(today)}</div>
 <div class="ring"><svg viewBox="0 0 260 260" width="100%">
 <circle cx="130" cy="130" r="123" stroke-dasharray="1.5 6.228"/>
 <circle cx="130" cy="130" r="109" stroke-width="14"/>
 <circle cx="130" cy="130" r="109" stroke-width="14" pathLength="100" stroke-dasharray="${p} 101" stroke-linecap="round" stroke="var(--lime)" transform="rotate(-90 130 130)"/></svg>
 <div><small>PECHADAS</small><b style="font-size:${Math.min(1,4/String(n).length)*27}cqw">${n}</b>Meta · ${g}</div></div>
 <center>${n>=g?'✓ Meta cumplida'+(n>g?' · +'+(n-g):''):'Faltan '+(g-n)+' pechadas'}</center>
 <h2>Registrar serie</h2><section>${[5,10,15,20].map(n=>btn('add:'+n,'+'+n,'primary')).join('')}</section>
 ${btn('custom','＋　Cantidad personalizada','wide')}${series(today)}`
}
function month(k,delta){
 const d=date(k)
 d.setUTCDate(1)
 d.setUTCMonth(d.getUTCMonth()+delta)
 return key(d)
}
function picker(k,year=false){
 return '<header>'+btn('prev','‹','','aria-label="Anterior"')+'<b>'+ (year?k.slice(0,4):fmt(k,{month:'long',year:'numeric'}))+'</b>'+btn('next','›','',k.slice(0,year?4:7)>=today.slice(0,year?4:7)?'disabled':'aria-label="Siguiente"')+'</header>'
}
function calendar(){
 const start=month(selected,0)
 let grid='LMXJVSD'.split('').map(x=>'<small>'+x+'</small>').join('')+'<div></div>'.repeat((date(start).getUTCDay()+6)%7)
 for(let k=start;k<month(selected,1);k=shift(k,1)){
 const n=stats.sum(k)
 grid+=btn('day:'+k,+k.slice(-2),(selected===k?'active ':'')+(n>=stats.goal(k)?'won':n?'partial':''),k>today||k<state.start?'disabled':'aria-label="'+fmt(k)+', '+n+' pechadas"')
 }
 return title('Calendario')+picker(selected)+'<article>'+grid+'</article><aside><em>● Meta cumplida</em>　 ◐ Parcial</aside>'+
 '<h2>'+fmt(selected)+'</h2><header><b>'+stats.sum(selected)+' / '+stats.goal(selected)+'</b>'+(selected<state.start?'':btn('custom','＋ Serie','primary'))+'</header>'+series(selected)
}
function charts(){
 const year=period==='Año',fixed=year||period==='Mes'
 let k=year?cursor.slice(0,4)+'-01-01':fixed?month(cursor,0):shift(today,1-Number(period))
 const end=year?month(k,12):fixed?month(k,1):shift(today,1)
 const bars=[]
 while(k<end){
 const start=k
 let n=0
 do{n+=stats.sum(k);k=shift(k,1)}while(year&&k<month(start,1))
 bars.push({n,start,label:year?fmt(start,{month:'short'}):start.slice(-2)})
 }
 const max=Math.max(1,...bars.map(b=>b.n))
 const chosen=bars.find(b=>b.start===detail)||bars.filter(b=>b.start<=today).pop()||bars[0]
 const monday=shift(today,-((date(today).getUTCDay()+6)%7))
 const range=stats.progress(year?cursor.slice(0,4)+'-01-01':fixed?month(cursor,0):bars[0].start,end)
 const comparison=range.count?'<p>Meta diaria cumplida en '+range.met+' de '+range.count+' días · Volumen '+range.volume+' / '+range.target+' ('+(range.volume*100/range.target).toLocaleString('es',{maximumFractionDigits:1})+' %)</p>':'<p>Sin días de seguimiento en este período.</p>'
 const summary=[['Semana',monday],['Mes',month(today,0)],['Año',today.slice(0,4)+'-01-01']].map(([label,start])=>{
 const {volume,target,count,met}=stats.progress(start,shift(today,1))
 return '<div class="summary"><header><b>'+label+'</b><span>'+met+' de '+count+' días con meta</span></header><header><em>'+volume+' / '+target+'</em><b>'+(target?Math.round(volume/target*100):0)+'%</b></header><progress value="'+volume+'" max="'+(target||1)+'"></progress></div>'
 }).join('')
 return title('Estadísticas')+'<section>'+['7','30','Mes','Año'].map(x=>btn('period:'+x,+x?x+' días':x,x===period?'primary':'')).join('')+'</section>'+
 (fixed?picker(cursor):'')+
 '<h2>'+bars.reduce((s,b)=>s+b.n,0)+' pechadas</h2>'+comparison+'<div class="chart">'+bars.map(({start,n,label},i)=>btn('bar:'+start,`<u style="height:${100*n/max}%"></u><small>${bars.length<=12||i%5===0?label:''}</small>`,chosen.start===start?'chosen':'',start>today?'disabled':'aria-label="'+start+', '+n+'"')).join('')+
 '</div><aside>'+fmt(chosen.start,year?{month:'long',year:'numeric'}:{day:'numeric',month:'long',year:'numeric'})+' · '+chosen.n+' pechadas</aside><h2>Cumplimiento hasta hoy</h2><p>Períodos actuales desde el inicio del seguimiento. El porcentaje compara el total de pechadas con la suma de metas diarias.</p>'+summary+'<h2>Histórico</h2><div class="metrics">'+
 [['Acumulado',stats.total],['Promedio diario',stats.avg],['Récord diario',stats.record],['Días con meta',stats.wins],['Racha actual',stats.current],['Mejor racha',stats.best]].map(([l,v])=>'<div>'+l+'<b>'+v+'</b></div>').join('')+'</div><p>Promedio desde el inicio del seguimiento, incluidos los días sin actividad. Rachas en días consecutivos con meta cumplida.</p>'
}
function settings(){
 return title('Ajustes')+'<h2>Entrenamiento</h2>'+btn('goal','Meta diaria <b>'+stats.goal(today)+'　›</b>','row')+'<p>Los cambios se aplican desde hoy. Zona horaria de Santo Domingo.</p><h2>Apariencia</h2><section>'+['Oscuro','Claro'].map((x,i)=>btn('theme:'+i,x,state.theme===['dark','light'][i]?'primary':'')).join('')+'</section><h2>Datos</h2>'+
 [['csv','Exportar series CSV'],['json','Guardar respaldo JSON'],['import','Restaurar respaldo JSON']].map(([a,t])=>btn(a,t+'<span>›</span>','row')).join('')+'<p>Los registros nuevos se guardan en este dispositivo. Haz respaldos frecuentes y antes de borrar datos o cambiar de iPhone.</p>'
}
function render(){
 document.body.className=state.theme
 $('meta[name=theme-color]').content=state.theme==='dark'?'#0c1117':'#f5f7fa'
 stats=report(state,today)
 main.innerHTML=[home,calendar,charts,settings][page]()
 $('nav').innerHTML=labels.map((l,i)=>btn('page:'+i,icon(paths[i])+l,i===page?'on':'')).join('')
}
function save(next,msg,allow=true){
 try{
 if(localStorage.getItem(DB)!==raw){location.reload();return}
 const data=JSON.stringify(validate(next))
 localStorage.setItem(DB,data)
 raw=data
 }catch{return alert('No se pudo guardar. Revisa el espacio disponible y los valores.')}
 undo=allow?state:null
 state=next
 modal.close()
 render()
 clearTimeout(timer)
 toast.innerHTML=msg+(undo?btn('undo','Deshacer'):'')
 toast.hidden=false
 timer=setTimeout(()=>toast.hidden=true,4500)
}
function add(n,day,time=timeNow()){
 save({...state,sets:[...state.sets,{id:crypto.randomUUID(),day,time,n}]},'+'+n+' pechadas')
}
function form(action,id){
 const r=state.sets.find(x=>x.id===id),goal=action==='goal'
 const day=r?.day||(page===1?selected:today)
 const base=r?.time===null
 const current=timeNow()
 modal.innerHTML='<form><h2>'+(goal?'Meta diaria':base?'Total inicial':r?'Editar serie':'Nueva serie')+'</h2><p>'+fmt(day)+'</p><label>Pechadas<input required inputmode="numeric" pattern="[0-9]{1,6}" maxlength="6" value="'+(goal?stats.goal(day):r?.n??'')+'"></label>'+
 (goal||base?'':'<label>Hora<input type="time" required value="'+(r?.time??current).slice(0,5)+'"></label>')+
 '<section>'+btn('cancel','Cancelar')+'<button class="primary">Guardar</button></section>'+(r?btn('delete:'+id,'Eliminar serie','danger wide'):'')+'</form>'
 modal.showModal()
 const input=$('dialog input')
 input.focus()
 input.select()
 $('form').onsubmit=e=>{
 e.preventDefault()
 const n=Number(input.value)
 if(!n&&!base)return alert('Escribe una cantidad mayor que cero.')
 if(day!==key()&&page!==1){modal.close();refresh();return}
 if(goal)return save({...state,goals:{...state.goals,[day]:n}},'Meta actualizada')
 const t=$('[type=time]')?.value
 const time=base?null:t===(r?.time??current).slice(0,5)?r?.time??current:t+':00'
 if(!r)return add(n,day,time)
 save({...state,sets:state.sets.map(x=>x===r?{...r,n,time}:x)},'Serie actualizada')
 }
}
function download(type){
 const csv=type==='csv'
 const data=csv?'\ufeffFecha,Hora,Pechadas,Meta\r\n'+state.sets.map(r=>[r.day,r.time,r.n,stats.goal(r.day)].join(',')).join('\r\n'):JSON.stringify(state)
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([data],{type:csv?'text/csv;charset=utf-8':'application/json'}))
 link.download='pechadas-'+today+'.'+type
 document.body.append(link)
 link.click()
 link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
$('[type=file]').onchange=async e=>{
 const file=e.target.files[0]
 e.target.value=''
 if(!file)return
 try{
 const next=validate(JSON.parse(await file.text()))
 if(confirm('¿Reemplazar todos tus datos y ajustes por el respaldo de '+next.sets.length+' series?'))save(next,'Respaldo restaurado')
 }catch{alert('Respaldo inválido. No se cambió ningún dato.')}
}
document.onclick=e=>{
 const action=e.target.closest('[data-a]')?.dataset.a
 if(!action)return
 refresh()
 const [a,v]=action.split(':')
 switch(a){
 case 'page':page=+v;selected=cursor=today;window.scrollTo(0,0);break
 case 'day':selected=v;break
 case 'bar':detail=v;break
 case 'period':period=v;cursor=today;detail=null;break
 case 'prev':case 'next':{
 const step=a==='prev'?-1:1
 if(page===1){
 const target=month(selected,step)
 selected=target<state.start?state.start:target
 }
 else cursor=month(cursor,period==='Año'?step*12:step)
 break
 }
 case 'add':return add(+v,today)
 case 'goal':case 'edit':case 'custom':return form(a,v)
 case 'cancel':return modal.close()
 case 'delete':if(confirm('¿Eliminar esta serie?'))save({...state,sets:state.sets.filter(r=>r.id!==v)},'Serie eliminada');return
 case 'undo':if(undo)save(undo,'Cambio deshecho',false);return
 case 'theme':return save({...state,theme:+v?'light':'dark'},'Tema actualizado')
 case 'import':return $('[type=file]').click()
 case 'csv':case 'json':return download(a)
 }
 render()
}
function refresh(){
 const now=key()
 if(now!==today){
 if(selected===today||selected>now)selected=now
 today=cursor=now
 render()
 }
}
render()
setInterval(refresh,10000)
document.addEventListener('visibilitychange',refresh)
window.addEventListener('pageshow',refresh)
window.addEventListener('storage',e=>{if(e.key===DB)location.reload()})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>alert('No se pudo activar el modo sin conexión.'))
