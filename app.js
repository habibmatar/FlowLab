'use strict'
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const names=['Dataset','Select columns','Clean rows','Split data','Algorithm','Train model','Score model','Evaluate model']
const desc=['Load one row per observation. Check for missing values and identify the target.','Choose what to predict and which columns the model may use.','Remove rows missing any checked predictor. A missing target always removes a row. For unchecked predictors, fill blanks using the training mean or most common category.','Hold back unseen rows to check how well the model generalizes. A fixed shuffle makes comparisons repeatable.','Choose how the model learns from training examples.','Fit the chosen algorithm using training rows only. The output is a fitted model.','Predict values for the unseen test rows. Keep actual values for comparison.','Compare actual and predicted values on the held-out test rows.']
const paths=['M4 6C4 1 20 1 20 6S4 11 4 6V18C4 23 20 23 20 18V6M4 12C4 17 20 17 20 12','M3 4H21V20H3ZM9 4V20M15 4V20','M3 13L14 2L22 10L12 20H9ZM8 8L17 15M11 20H22','M3 12H8C15 12 11 5 18 5H21M8 12C15 12 11 19 18 19H21M18 2L21 5L18 8M18 16L21 19L18 22','M3 19L20 4M5 9H6M11 17H12M18 12H19','M12 2L22 8V16L12 22L2 16V8ZM2 8L12 14L22 8M12 14V22','M3 3H21V21H3ZM3 9H21M3 15H21M11 3V21','M4 20V12M12 20V4M20 20V8']
const colors=[['#1875af','#e2f2ff'],['#7853bc','#f0eaff'],['#ae5915','#fff0df'],['#087864','#dcf6ea']]
const group=i=>i===0?0:i<4?1:i<6?2:3
const tint=i=>'--c:'+colors[group(i)][0]+';--t:'+colors[group(i)][1]
const icon=i=>'<div class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="'+paths[i]+'"/></svg></div>'
let placing=null
// from, to, from socket, to socket, signal
const edges=[[0,1,'r','l','Table'],[1,2,'r','l','Columns'],[2,3,'b','t','Clean data'],[3,5,'l','r','Training'],[4,5,'r','l','Algorithm'],[5,6,'b','t','Model'],[3,6,'b','r','Test'],[6,7,'l','r','Predictions']]
const offsets={r:[214,69],l:[0,69],b:[107,112],t:[107,0]}
let p,data,sel=null,pending=null,z=1,auto=true,drag=null,timer,result=null
function notice(s){$('status').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('status').textContent='',4200)}
function modal(html){$('modal').querySelector('article').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
$('close').onclick=()=>$('modal').close()
$('tour').onclick=quickTour
function isClass(q=p){return q.task==='Classification'}
function modelList(q=p){return isClass(q)?Object.keys(classifiers):models}
function modelInfo(){return (isClass()?classifiers:regressors)[p.model]}
function defaults(q=p){return isClass(q)?['Accuracy','F1']:['MAE','RMSE']}
function eligible(d,j,q=p){
 if(!isClass(q))return d.numeric[j]
 const size=new Set(d.rows.map(r=>r[j]).filter(x=>x!=null)).size
 return size>=2&&size<=20
}
function pickTarget(d,q){
 const ids=d.h.map((_,j)=>j).filter(j=>eligible(d,j,q))
 check(ids.length,isClass(q)?'Choose a dataset with 2–20 distinct target labels.':'Regression requires a numeric target.')
 return ids.filter(j=>!d.numeric[j]).at(-1)??ids.at(-1)
}
$('task').onchange=e=>{
 const task=e.target.value
 try{
  if(p.pos.some(Boolean)&&!confirm('Switch workflows? Your blocks stay connected. The target, settings and results will reset. Save project first to keep a copy.')){e.target.value=p.task;return}
  if(p.csv!=null){
   const target=eligible(data,p.target,{task})?p.target:pickTarget(data,{task})
   p.task=task;p.target=target
   p.features=p.features.filter(j=>j!==target)
   p.clean=p.clean.filter(j=>j!==target)
   p.settings={};p.model=modelList()[0];p.metrics=defaults()
  }else source(task==='Classification'?'Glass':'Automobiles')
  sel=p.pos[0]?0:null;choose(null);changeGraph()
 }catch(err){e.target.value=p.task;notice(err.message)}
}
function source(name,csv){
 const d=parseCSV(csv??datasets[name]),preset=csv==null?lessons[name]:null
 let task=preset?.task??'Regression'
 if(csv!=null){
  const last=d.h.length-1
  if(!d.numeric.includes(true)||(!d.numeric[last]&&eligible(d,last,{task:'Classification'}))||
   (isClass()&&d.h.some((_,j)=>eligible(d,j,p))))task='Classification'
 }
 const target=preset?d.h.indexOf(preset.target):pickTarget(d,{task})
 data=d
 Object.assign(p,{task,name,csv,target,features:preset?preset.features.map(f=>d.h.indexOf(f)):[],pct:70,model:modelList({task})[0],notes:[],history:[],settings:{},metrics:defaults({task})})
 p.clean=p.features.slice()
 result=null
}
function reset(task='Regression'){
 p={version:1,pos:names.map(()=>null),links:edges.map(()=>false)}
 source(task==='Classification'?'Glass':'Automobiles');sel=null;choose(null);auto=true;pending=null;draw()
}
function invalidate(){result=null;p.history=[];pending=null}
function changeGraph(){invalidate();draw()}
function add(i,xy){
 if(!p.pos[i])invalidate()
 p.pos[i]=xy
 choose(null)
 sel=i;pending=null;draw()
}
$('library').innerHTML=names.map((n,i)=>((['Input','Preparation','','','Modeling','','Results',''][i])?'<h4>'+['Input','Preparation','','','Modeling','','Results',''][i]+'</h4>':'')+'<button class="block" style="'+tint(i)+'" draggable="true">'+icon(i)+n+'</button>').join('')
const blocks=[...document.querySelectorAll('.block')]
blocks.forEach((el,i)=>{el.onclick=()=>choose(placing===i?null:i);el.ondragstart=e=>{choose(null);e.dataTransfer.setData('application/x-flowlab-block',i)}})
const board=$('board'),scene=$('scene')
function local(e){const r=scene.getBoundingClientRect();return [(e.clientX-r.left)/z,(e.clientY-r.top)/z]}
function bound(x,y){return [Math.max(18,Math.min(2000,x)),Math.max(18,Math.min(1500,y))]}
function choose(i){
 placing=i
 pending=null
 guideSockets(null)
 blocks.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
 board.style.cursor=i===null?'':'crosshair'
 notice(i===null?'':'Click the canvas to place '+names[i]+'. Esc cancels.')
}
function place(i,e){
 const [x,y]=local(e)
 add(i,within(x-107,y-56))
}
function within(x,y){
 return bound(Math.min(x,parseFloat(scene.style.width)-232),Math.min(y,parseFloat(scene.style.height)-130))
}
board.onclick=e=>{
 if(placing!==null&&!e.target.closest('.node,g'))place(placing,e)
}
board.ondragover=e=>e.preventDefault()
board.ondrop=e=>{
 e.preventDefault()
 const s=e.dataTransfer.getData('application/x-flowlab-block')
 if(/^[0-7]$/.test(s))place(+s,e)
}
function layout(){
 const pts=p.pos.filter(Boolean),w=Math.max(758,...pts.map(a=>a[0]+232)),h=Math.max(520,...pts.map(a=>a[1]+130))
 if(auto)z=Math.min(1.4,(board.clientWidth-4)/w,(board.clientHeight-4)/h)
 z=Math.max(.32,Math.min(2,z))
 Object.assign(scene.style,{width:Math.max(w,(board.clientWidth-4)/z)+'px',height:Math.max(h,(board.clientHeight-4)/z)+'px',zoom:z})
}
new ResizeObserver(layout).observe(board)
$('fit').onclick=()=>{auto=true;layout()}
for(let k of ['plus','minus'])$(k).onclick=()=>{auto=false;z+=k==='plus'?.12:-.12;layout()}
function point(k,end){
 const edge=edges[k],xy=p.pos[edge[end]],off=offsets[edge[end+2]]
 return xy.map((v,i)=>v+off[i])
}
function wire(k,end){
 const [x,y]=point(k,0),[u,v]=end||point(k,1)
 const d=edges[k][2],t=edges[k][3],a=d==='r'?48:d==='l'?-48:0,b=t==='l'?-48:t==='r'?48:0
 return 'M'+x+' '+y+' C'+[x+a,y+(a?0:55),u+b,v-(b?0:55),u,v].join(' ')
}
function lines(){
 $('lines').innerHTML=edges.map(([i,j,d,t,label],k)=>{
  if(!p.links[k])return ''
  return '<g data-cut="'+k+'" style="cursor:pointer"><title>Disconnect '+label+'</title><path d="'+wire(k)+'" fill="none" stroke="#688797" stroke-width="2.5"/><path d="'+wire(k)+'" fill="none" stroke="transparent" stroke-width="16"/></g>'
 }).join('')
}
$('lines').onclick=e=>{let g=e.target.closest('g');if(g){p.links[g.dataset.cut]=false;changeGraph()}}
function guideSockets(pair){
 for(const port of $('nodes').querySelectorAll('.port')){
  const same=pair?.k===+port.dataset.k
  port.classList.toggle('pending',same&&pair.end===+port.dataset.end)
  port.classList.toggle('match',same&&pair.end!==+port.dataset.end)
 }
}
function targetHint({k,end}){
 const block=edges[k][1-end],signal=edges[k][4]
 return p.pos[block]?'Choose the '+signal+' '+(end?'output':'input')+' on '+names[block]+'.':'Add '+names[block]+' to connect '+signal+'.'
}
function renderNode(xy,i,subtitle){
 if(!xy)return ''
 const sockets=edges.flatMap((edge,k)=>{
  const end=edge[0]===i?0:edge[1]===i?1:-1
  if(end<0)return []
  const side=edge[2+end], [x,y]=offsets[side]
  const title=edge[4]+(end?' input from ':' output to ')+names[edge[1-end]]
  const arrow=({l:['←','→'],r:['→','←'],t:['↑','↓'],b:['↓','↑']})[side][end]
  const text=edge[4]+(i===3&&!end?' '+(k===3?p.pct:100-p.pct)+'%':'')
  const label=side==='r'?text+' '+arrow:arrow+' '+text
  return ['<button title="'+title+'" aria-label="'+title+'" class="port '+side+(p.links[k]?' on':'')+'" data-k="'+k+'" data-end="'+end+'" style="left:'+x+'px;top:'+y+'px"><span class="signal">'+label+'</span></button>']
 })
 const classes=['node',sel===i?'sel':'',sockets.length>1?'multi':'',i===3||i===6?'top-input':''].join(' ')
 return '<div role="button" tabindex="0" class="'+classes+'" data-i="'+i+'" style="left:'+xy[0]+'px;top:'+xy[1]+'px;'+tint(i)+'">'+
  '<div class="heading">'+icon(i)+'<div><b>'+names[i]+'</b><span>'+esc(subtitle)+'</span></div></div>'+sockets.join('')+'</div>'
}
function socket(k,end){
 if(pending&&pending.k===k&&pending.end!==end){
  p.links[k]=true;pending=null;sel=edges[k][1];changeGraph();return
 }
 if(pending&&pending.k!==k){notice(targetHint(pending));return}
 pending=pending?null:{k,end}
 draw()
}
function draw(){
 $('name').textContent=p.name
 $('task').querySelectorAll('option').forEach(o=>o.selected=o.textContent===p.task)
 let subtitles=[data.rows.length+' rows',p.features.length+' predictors','Drop missing',p.pct+' / '+(100-p.pct),p.model,'Fit on train','Predict on test',result?p.metrics[0]+' '+metricValue(p.metrics[0],result.metrics[p.metrics[0]]):'View results']
 $('nodes').innerHTML=p.pos.map((xy,i)=>renderNode(xy,i,subtitles[i])).join('')
 guideSockets(pending)
 blocks.forEach((b,i)=>b.style.opacity=p.pos[i]?'.62':'1')
 let n=p.pos.filter(Boolean).length,l=p.links.filter(Boolean).length
 $('count').textContent=n+' / 8 blocks  ·  '+l+' / 8 connections'
 const next=edges.findIndex((e,k)=>!p.links[k])
 const hint=pending?targetHint(pending):next<0?'Ready. Run your workflow to inspect test predictions.':!p.pos[0]?'Start by adding Dataset.':!p.pos[edges[next][0]]?'Add '+names[edges[next][0]]+'.':!p.pos[edges[next][1]]?'Add '+names[edges[next][1]]+'.':'Connect '+names[edges[next][0]]+' → '+names[edges[next][1]]+' ('+edges[next][4]+').'
 $('progress').innerHTML='<small>Workflow progress</small><progress value="'+(n+l)+'" max="16"></progress><p>'+hint+'</p>'
 layout();lines();inspect();checkpoint()
}

$('nodes').onpointerdown=e=>{
 if(e.button!==0)return
 if(placing!==null)choose(null)
 const node=e.target.closest('.node');if(!node)return
 const port=e.target.closest('.port'),i=+node.dataset.i
 drag={i,port,xy:local(e),orig:p.pos[i],node}
}
document.addEventListener('pointermove',e=>{
 if(!drag)return
 const {i,port,xy,orig,node}=drag,[x,y]=local(e),dx=x-xy[0],dy=y-xy[1]
 if(Math.hypot(dx,dy)<5&&!drag.moved)return
 if(port&&!drag.moved)guideSockets({k:+port.dataset.k,end:+port.dataset.end})
 drag.moved=true
 if(port){
  let [u,v]=point(+port.dataset.k,+port.dataset.end)
  lines();$('lines').insertAdjacentHTML('beforeend','<path d="M'+u+' '+v+' L'+x+' '+y+'" stroke="#117968" stroke-width="3" stroke-dasharray="6 4" pointer-events="none"/>')
 }else{
  let [u,v]=within(orig[0]+dx,orig[1]+dy);p.pos[i]=[u,v]
  node.style.left=u+'px';node.style.top=v+'px';lines()
 }
})
document.addEventListener('pointerup',e=>{
 if(!drag)return
 const {i,port,moved}=drag;drag=null
 if(port){
  const k=+port.dataset.k,end=+port.dataset.end
  if(!moved)return socket(k,end)
  const other=document.elementFromPoint(e.clientX,e.clientY)?.closest('.port')
  pending={k,end}
  if(other&&+other.dataset.k===k&&+other.dataset.end!==end)return socket(k,1-end)
  notice(targetHint(pending));pending=null
 }else{sel=i;pending=null}
 draw()
})
document.onpointercancel=()=>{drag=null;draw()}
$('nodes').onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){
  e.preventDefault()
  if(e.target.matches('.port'))socket(+e.target.dataset.k,+e.target.dataset.end)
  else {sel=+e.target.dataset.i;pending=null;draw()}
 }
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&placing!==null)choose(null);if(e.key==='Escape'&&pending){pending=null;draw()}})
function options(list,val){return list.map(x=>'<option value="'+esc(x)+'" '+(val===x?'selected':'')+'>'+esc(x)+'</option>').join('')}
function inspect(){
 const el=$('inspector'),i=sel
 if(i==null){el.innerHTML='<h2>'+(isClass()?'Predict a class':'Predict a price')+'</h2><p>'+(isClass()?'Use chemical measurements to predict the type of glass.':'Use automobile features to predict price.')+' Build a workflow from eight blocks. Train on some rows, then test on rows the model has never seen.</p><div class="tip">Drag a block anywhere or select a block and click the canvas. Connect two sockets with a drag or two clicks.</div><button id="start" class="primary">Add Dataset</button><button id="read">Take a quick tour</button>';$('start').onclick=()=>choose(0);$('read').onclick=quickTour;return}
 const n=partitionRows(data,p).keep.length
 const predictors=data.h.map((_,j)=>j).filter(j=>j!==p.target)
 let body=[
 '<label>Source<select id="src">'+options([...Object.keys(datasets),...(p.csv!=null?[p.name]:[])],p.name)+'</select></label><button id="upload">Import CSV</button><button id="preview">Preview data</button><p>'+data.rows.length+' rows × '+data.h.length+' columns</p>',
 '<label>Target<select id="target">'+data.h.map((h,j)=>eligible(data,j)?'<option value="'+j+'" '+(p.target===j?'selected':'')+'>'+esc(h)+'</option>':'').join('')+'</select></label>'+(isClass()?'<p>Targets can have 2–20 labels. Each needs at least two complete rows.</p>':'')+checklist('allFeatures','Predictors',predictors,p.features),
 '<div class="tip">'+(data.rows.length-n)+' removed · '+n+' retained</div><button id="removed">View removed rows</button>'+checklist('allClean','Check for blanks',p.features,p.clean,true),
 '<label>Train '+p.pct+'% &nbsp; / &nbsp; Test '+(100-p.pct)+'%<input id="pct" type="range" value="'+p.pct+'" min="50" max="80"></label><div class="tip">'+Math.floor(p.pct*n/100)+' training · '+(n-Math.floor(p.pct*n/100))+' test</div>'+(isClass()?'<p>Stratified split keeps each class represented in training and testing.</p>':''),
 '<select id="model" aria-label="Algorithm">'+options(modelList(),p.model)+'</select><p>'+modelInfo().help+'</p>',
 trainingPanel(),
 scoringPanel(),
 '<button class="primary" id="evaluate">'+(result?'View results':'Run and view results')+'</button>'
 ][i]
 const related=edges.map((e,k)=>e.slice(0,2).includes(i)?k:-1).filter(k=>k>=0)
 el.innerHTML='<h3>'+names[i]+'</h3><p>'+desc[i]+'</p>'+body+'<h4>Connections</h4>'+related.map(k=>{
  const [a,b,,,signal]=edges[k],other=a===i?b:a
  return '<button data-link="'+k+'" '+(p.pos[other]?'':'disabled')+'>'+(p.links[k]?'Unlink ':'Link ')+signal.toLowerCase()+(a===i?' → ':' ← ')+names[other]+'</button>'
 }).join('')+'<button id="remove" class="danger">Remove block</button>'
 el.querySelectorAll('[data-link]').forEach(b=>b.onclick=()=>{let k=b.dataset.link;p.links[k]=!p.links[k];changeGraph()})
 $('remove').onclick=()=>{p.pos[i]=null;related.forEach(k=>p.links[k]=false);sel=null;changeGraph()}
 if(i===0){
  $('src').onchange=e=>{
   if(!confirm('Switch datasets and reset column choices and results? This replaces your browser autosave.')){e.target.value=p.name;return}
   source(e.target.value);draw()
  }
  $('upload').onclick=()=>$('file').click()
  $('preview').onclick=previewData
 }
 if(i===1){
  function selectFeatures(next){
   p.clean=next.filter(j=>p.clean.includes(j)||!p.features.includes(j))
   p.features=next
   changeGraph()
  }
  $('target').onchange=e=>{p.target=+e.target.value;selectFeatures(p.features.filter(j=>j!==p.target))}
  bindChecklist('allFeatures',predictors,p.features,selectFeatures)
 }
 if(i===2){
  bindChecklist('allClean',p.features,p.clean,next=>{p.clean=next;changeGraph()})
  $('removed').onclick=removedView
 }
 if(i===3){
  $('pct').oninput=e=>{e.target.parentElement.firstChild.nodeValue='Train '+e.target.value+'% / Test '+(100-e.target.value)+'%'}
  $('pct').onchange=e=>{p.pct=+e.target.value;changeGraph()}
 }
 if(i===5){
  function setParams(h){
   p.settings[p.model]=h
   p.history=p.history.filter(r=>r[0]!==p.model)
   result=null;draw()
  }
  el.querySelectorAll('[data-setting]').forEach(control=>control.onchange=()=>{
   const k=control.dataset.setting
   const v=modelInfo().fields[k].slice(1).find(x=>String(x)===control.value)
   setParams({...parameters(p.model,p.settings[p.model]),[k]:v})
  })
  $('defaults').onclick=()=>setParams({})
 }
 if(i===6)el.querySelectorAll('input').forEach(box=>box.onchange=()=>{
  const selected=[...el.querySelectorAll('input:checked')].map(b=>b.value)
  if(!selected.length){box.checked=true;notice('Keep at least one metric selected.');return}
  p.metrics=selected;draw()
 })
 if(i===7)$('evaluate').onclick=()=>result?evaluation():run()
 if(i===4)$('model').onchange=e=>{p.model=e.target.value;result=null;draw()}
}
function previewData(){
 const {h,rows}=data
 // Keep ordinary classroom datasets in one table. Append large imports as students scroll.
 const batch=Math.max(100,Math.floor(25000/(h.length+1)))
 const numbered=(start,end)=>rows.slice(start,end).map((row,i)=>[start+i+1,...row])
 modal('<h2>'+esc(p.name)+'</h2><p>'+rows.length.toLocaleString()+' rows · '+h.length+' columns · missing values shown as —</p>'+table(['Row',...h],numbered(0,batch)))
 const scroller=$('modal').querySelector('.scroll')
 scroller.style.maxHeight='60vh'
 scroller.tabIndex=0
 let shown=batch
 if(shown<rows.length)scroller.onscroll=()=>{
  if(scroller.scrollTop+scroller.clientHeight<scroller.scrollHeight-400)return
  scroller.querySelector('tbody').insertAdjacentHTML('beforeend',tableRows(numbered(shown,shown+batch)))
  shown+=batch
  if(shown>=rows.length)scroller.onscroll=null
 }
}
function tableRows(rows){return rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x??'—')+'</td>').join('')+'</tr>').join('')}
function table(head,rows){
 return '<div class="scroll"><table><thead><tr>'+head.map(v=>'<th>'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+tableRows(rows)+'</tbody></table></div>'
}
function download(name,body,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function run(){
 try{
  check(p.links.every(Boolean),'Finish the connections first. See Workflow progress.')
  result=experiment(data,p)
  p.history=p.history.filter(r=>r[0]!==p.model);p.history.push([p.model,result.metrics])
  sel=7;draw();evaluation()
  return true
 }catch(e){
  if($('modal').open)alert(e.message)
  else notice(e.message)
  return false
 }
}
$('run').onclick=run
$('save').onclick=()=>{
 const snapshot=JSON.stringify(p)
 download('FlowLab-project.json',snapshot,'application/json')
 fileCopy=snapshot
 checkpoint()
}
$('open').onclick=()=>$('project').click()
function clearCanvas(){
 if((lastDraft||p.pos.some(Boolean))&&!confirm('Clear this workflow and its browser autosave? Download a project file first to keep a copy.'))return
 lastState=null
 reset(p.task)
 fileCopy=JSON.stringify(p)
 window.removeEventListener('beforeunload',warnOnLeave)
 try{
  if(localStorage.getItem(draftKey)===lastDraft){
   localStorage.removeItem(draftKey)
   lastDraft=null
   draftStatus('Autosave on · This browser only')
  }else draftStatus('A newer autosave in another tab was kept.',true)
 }catch{draftStatus('Autosave unavailable. Use Save project before leaving.',true)}
 lastState=JSON.stringify({dirty:false,project:p})
}
$('clear').onclick=()=>clearCanvas()

function validate(q){
 const valid=ok=>check(ok,'Invalid FlowLab project.')
 valid(q.version===1&&typeof q.name==='string'&&(typeof q.csv==='string'||(q.csv==null&&Object.hasOwn(datasets,q.name))))
 const d=parseCSV(q.csv??datasets[q.name])
 valid(Array.isArray(q.pos)&&q.pos.length===8&&q.pos.every(x=>x===null||(Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)&&bound(...x).every((a,i)=>a===x[i]))))
 valid(Array.isArray(q.links)&&q.links.length===8&&q.links.every((x,k)=>typeof x==='boolean'&&(!x||edges[k].slice(0,2).every(i=>q.pos[i]))))
 q.task??='Regression'
 valid(['Regression','Classification'].includes(q.task))
 const available=modelList(q)
 valid(Number.isInteger(q.target)&&typeof d.h[q.target]==='string'&&eligible(d,q.target,q)&&Array.isArray(q.features)&&new Set(q.features).size===q.features.length&&q.features.every(j=>Number.isInteger(j)&&d.h[j]&&j!==q.target))
 if(['Nearest neighbors','Mean baseline'].includes(q.model)){
  q.model=models[0];q.history=[]
  notice('Legacy algorithm unavailable. Linear regression selected. Run again.')
 }
 valid(available.includes(q.model)&&Number.isInteger(q.pct)&&q.pct>=50&&q.pct<=80)
 q.clean??=q.features.slice()
 q.metrics??=defaults(q)
 valid(Array.isArray(q.clean)&&new Set(q.clean).size===q.clean.length&&q.clean.every(j=>q.features.includes(j)))
 valid(Array.isArray(q.metrics)&&q.metrics.length&&new Set(q.metrics).size===q.metrics.length&&q.metrics.every(k=>typeof k==='string'&&Object.hasOwn(metricCatalog(q),k)))
 q.settings=Object.fromEntries(available.map(m=>[m,parameters(m,q.settings?.[m])]))
 valid(Array.isArray(q.history)&&q.history.length<=available.length)
 const prior=[...new Set(q.history.map(row=>row?.[0]).filter(m=>available.includes(m)))]
 q.history=q.links.every(Boolean)?prior.map(model=>[model,experiment(d,{...q,model}).metrics]):[]
 return d
}
for(const id of ['file','project'])$(id).onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  check(file.size<=(id==='file'?2000000:10000000),'File too large.')
  const s=await file.text()
  if(id==='project'){
   const q=JSON.parse(s),d=validate(q)
   if((lastDraft||p.pos.some(Boolean))&&!confirm('Replace your current work with this saved project?'))return
   choose(null);p=q;data=d;auto=true;sel=null;result=null;fileCopy=JSON.stringify(p)
  }else{
   if(!confirm('Use this CSV and reset column choices and results?'))return
   source('CSV · '+file.name,s);sel=p.pos[1]?1:0
  }
  pending=null;draw()
 }catch(err){notice(err.message)}
}
// Recovery is local to this browser. A downloaded file is the portable copy.
const draftKey='FlowLab:regression:draft:v1'
let fileCopy=null, lastDraft=null, lastState=null
function warnOnLeave(event){
 event.preventDefault()
 event.returnValue=true
}
function draftStatus(text,problem=false){
 $('draft').textContent=text
 $('draft').classList.toggle('problem',problem)
}
function checkpoint(){
 const state=JSON.stringify(p)
 if(!lastState)return
 const dirty=state!==fileCopy
 if(dirty)window.addEventListener('beforeunload',warnOnLeave)
 else window.removeEventListener('beforeunload',warnOnLeave)
 const next=JSON.stringify({dirty,project:p})
 if(next===lastState)return
 lastState=next
 try{
  // Never silently overwrite work saved in a different tab.
  if(localStorage.getItem(draftKey)!==lastDraft){
   draftStatus('Another tab changed the autosave. Save project to keep your work.',true)
   return
  }
  if(lastDraft!==next)localStorage.setItem(draftKey,next)
  lastDraft=next
  draftStatus(dirty?'Autosaved here · Save project to download changes.':'Saved in this browser')
 }catch{
  draftStatus('Autosave unavailable. Use Save project before leaving.',true)
 }
}
function startSession(){
 let failed=false
 try{
  lastDraft=localStorage.getItem(draftKey)
  if(lastDraft){
   const {dirty,project}=JSON.parse(lastDraft)
   data=validate(project)
   p=project
   fileCopy=dirty?null:JSON.stringify(p)
   lastState=JSON.stringify({dirty:!!dirty,project:p})
   draw()
   draftStatus(dirty?'Restored autosave · Save project to download changes.':'Restored from this browser')
   return
  }
 }catch{failed=true}
 lastState=null
 reset()
 fileCopy=JSON.stringify(p)
 lastState=JSON.stringify({dirty:false,project:p})
 draftStatus('Autosave on · This browser only')
 if(failed)draftStatus('Could not restore a browser copy. Open a saved project or start fresh.',true)
}
startSession()


