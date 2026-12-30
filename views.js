const metricNames={MAE:'Mean absolute error',RMSE:'Root mean squared error',MSE:'Mean squared error','R²':'Coefficient of determination'}
const metricValue=(key,v)=>v==null?'Undefined':key==='R²'?v.toFixed(3):fmt(v)
function checklist(id,title,indices,values,counts){
 return '<div class="check-head"><b>'+title+'</b><span>'+values.length+' of '+indices.length+'</span></div>'+
 '<label class="all"><input type="checkbox" id="'+id+'" '+(indices.length&&indices.length===values.length?'checked':'')+'> Select all</label><div class="list">'+
 indices.map(j=>'<label><input type="checkbox" value="'+j+'" '+(values.includes(j)?'checked':'')+'> '+esc(data.h[j])+(counts?' ('+data.rows.filter(r=>r[j]==null).length+' missing)':'')+'</label>').join('')+'</div>'
}
function bindChecklist(id,indices,values,update){
 const list=$('inspector').querySelector('.list')
 $(id).indeterminate=values.length>0&&values.length<indices.length
 $(id).onchange=e=>update(e.target.checked?indices.slice():[])
 list.querySelectorAll('input').forEach(box=>box.onchange=()=>{
  const y=list.scrollTop
  update([...list.querySelectorAll('input:checked')].map(b=>+b.value))
  $('inspector').querySelector('.list').scrollTop=y
 })
}
function removedView(){
 const {removed}=partitionRows(data,p)
 const columns=[p.target,...p.clean,...p.features.filter(j=>!p.clean.includes(j))]
 let page=0
 function show(){
  let start=page*50
  const body=removed.slice(start,start+50).map(({id,r})=>'<tr><td>'+id+'</td>'+columns.map(j=>r[j]!=null?'<td>'+esc(r[j])+'</td>':'<td class="'+(j===p.target||p.clean.includes(j)?'missing':'imputed')+'">'+(j===p.target||p.clean.includes(j)?'Missing':'Blank')+'</td>').join('')+'</tr>').join('')
  modal('<small>Clean rows</small><h2>'+removed.length+' removed rows</h2>'+(removed.length?
  '<p>Red cells marked Missing caused removal. Yellow blanks were outside your removal rule. Record numbers count from the first data row.</p><div class="scroll"><table><thead><tr><th>Record</th>'+columns.map(j=>'<th>'+esc(data.h[j])+(j===p.target?' (target)':'')+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div><div class="row"><button id="prevRows" '+(!page?'disabled':'')+'>Previous</button> '+(start+1)+'–'+Math.min(removed.length,start+50)+' of '+removed.length+' <button id="nextRows" '+(start+50>=removed.length?'disabled':'')+'>Next</button></div>':'<p>Every row has a target and values for the predictors you checked.</p>'))
  if(removed.length){
   $('prevRows').onclick=()=>{page--;show()}
   $('nextRows').onclick=()=>{page++;show()}
  }
 }
 show()
}
function trainingPanel(){
 const h=parameters(p.model,p.settings[p.model])
 return '<b>'+p.model+'</b>'+Object.entries(regressors[p.model].fields).map(([k,[label,...values]])=>
 '<label>'+label+'<select data-setting="'+k+'">'+options(values,h[k])+'</select></label>').join('')+
 '<button id="defaults">Restore defaults</button><p>'+regressors[p.model].help+'</p>'
}
function scoringPanel(){
 return Object.entries(metricNames).map(([k,title])=>'<label><input type="checkbox" value="'+k+'" '+(p.metrics.includes(k)?'checked':'')+'> <b>'+k+'</b> · '+title+'</label>').join('')+
 '<p>MAE and RMSE use the target units. RMSE gives larger errors more weight. MSE uses squared units. Lower error is better. R² is best at 1 and can be negative. It is undefined for a constant test target.</p>'
}
function chart(scores,residual){
 const pairs=scores.map(([id,y,v])=>[residual?v:y,residual?y-v:v,id])
 const xs=pairs.map(r=>r[0]),ys=pairs.map(r=>r[1])
 const lo=residual?Math.min(...xs):Math.min(...xs,...ys)
 const hi=(residual?Math.max(...xs):Math.max(...xs,...ys))
 const limit=Math.max(...ys.map(Math.abs))||1
 const minY=residual?-limit:lo,maxY=residual?limit:hi
 const scale=(n,a,b)=>a===b?0.5:(n-a)/(b-a)
 const x=v=>66+245*scale(v,lo,hi),y=v=>176-154*scale(v,minY,maxY)
 const tick=n=>n.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1})
 const title=residual?'Residuals by prediction':'Predicted vs. actual'
 const text=(a,b,v,anchor='middle')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'">'+v+'</text>'
 let axes=''
 for(const t of [0,0.5,1]){
  axes+='<path d="M66 '+(176-154*t)+'h245" stroke="#d4e1e5"/>'
  if(minY!==maxY||t===0.5)axes+=text(60,180-154*t,tick(minY+t*(maxY-minY)),'end')
  if(hi!==lo||t===0.5)axes+=text(66+t*245,193,tick(lo+t*(hi-lo)))
 }
 const points=pairs.map(([u,v,id])=>'<circle cx="'+x(u)+'" cy="'+y(v)+'" r="3" fill="'+(residual?'#7043b1':'#08786b')+'" fill-opacity=".64"><title>Record '+id+' · '+fmt(u)+' / '+fmt(v)+'</title></circle>').join('')
 return '<figure><b>'+title+'</b><svg viewBox="0 0 345 220" role="img" aria-label="'+title+'">'+axes+text(66,13,residual?'Actual − predicted':'Predicted','start')+text(189,214,residual?'Predicted':'Actual')+'<path d="'+(residual?'M66 99H311':'M66 176L311 22')+'" stroke="#435868" stroke-dasharray="5 3" stroke-width="1.6"/>'+points+'</svg><figcaption>'+(residual?'Above zero means the model predicted too low. Look for patterns in the errors.':'On the diagonal the prediction is exact. Points above it are overestimates.')+'</figcaption></figure>'
}
function evaluation(){
 const {scores,n,removed,metrics}=result
 const unit=p.csv==null&&lessons[p.name]?.target===data.h[p.target]?lessons[p.name].unit:'target units'
 const title=p.name+' / '+data.h[p.target]+' ('+unit+')'
 const head=['Record','Actual '+data.h[p.target],'Predicted '+data.h[p.target],'Absolute error']
 const rows=scores.map(([id,...r])=>[id,...r.map(fmt)])
 const comparison=p.history.map(([m,values])=>[m,...p.metrics.map(k=>metricValue(k,values[k]))])
 modal('<small>Evaluate model</small><h2>'+esc(title)+'</h2><p>'+p.model+' · '+removed+' removed · '+n+' training · '+rows.length+' test rows</p>'+
 '<div class="stats">'+p.metrics.map(k=>'<div>'+k+'<b>'+metricValue(k,metrics[k])+'</b>'+metricNames[k]+'</div>').join('')+'</div>'+
 '<div class="charts">'+chart(scores,false)+chart(scores,true)+'</div><h3>Test predictions</h3>'+table(head,rows)+
 '<h3>Same split comparison</h3><p>Most recent settings for each model</p>'+table(['Model',...p.metrics],comparison)+
 '<div class="row"><select id="compare" aria-label="Compare model">'+options(models,models.find(m=>!p.history.some(r=>r[0]===m))||p.model)+'</select><button id="again">Run</button></div><div class="row result-actions"><button id="save2">Save project</button> <button id="export">Predictions CSV</button></div>')
 $('modal').scrollTop=0
 $('again').onclick=()=>{const old=p.model;p.model=$('compare').value;if(!run())p.model=old}
 $('save2').onclick=$('save').onclick
 $('export').onclick=()=>download('predictions.csv',[['Record','Actual','Predicted','Absolute error'],...scores].map(r=>r.join(',')).join('\n'),'text/csv')
}
