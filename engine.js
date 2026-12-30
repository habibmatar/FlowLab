// Pure functions. No network, storage or DOM dependencies.
function check(ok,message){if(!ok)throw Error(message)}
function parseCSV(s){
 check(typeof s==='string'&&s.length<=2000000,'Use a CSV under 2 MB.')
 const all=[];let row=[],v='',quoted=false
 s=s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
 for(let i=0;i<s.length;i++){
  let c=s[i]
  if(c==='"'){
   if(quoted&&s[i+1]==='"'){v+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&(c===','||c==='\n')){
   row.push(v.trim());v=''
   if(c==='\n'){if(row.some(Boolean))all.push(row);row=[]}
  }else v+=c
 }
 const h=all.shift()
 check(!quoted&&h&&h.length>=2&&h.length<=100&&h.every(Boolean)&&new Set(h).size===h.length,'Provide 2–100 unique column names in row one and check quotation marks.')
 check(all.length>=5&&all.length<=10000&&all.every(r=>r.length===h.length),'Use 5–10,000 complete CSV records with consistent column counts.')
 const rows=all.map(r=>r.map(x=>/^(\?|NA|N\/A|null|nan)?$/i.test(x)?null:x))
 const numeric=h.map((_,j)=>rows.some(r=>r[j]!=null)&&rows.every(r=>r[j]==null||Number.isFinite(+r[j])))

 return {h,rows,numeric}
}
function shuffle(rows,seed=42){
 const a=rows.slice()
 for(let i=a.length-1;i;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  let j=Math.floor(seed/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
// Modified Gram-Schmidt QR with reorthogonalization and dependent columns skipped.
function linear(X,y){
 const Q=[],R=[],ids=[]
 for(let j=0;j<X[0].length;j++){
  let v=X.map(r=>r[j]),col=Q.map(()=>0)
  for(let pass=0;pass<2;pass++)Q.forEach((q,i)=>{
   const d=dot(q,v);col[i]+=d;v=v.map((x,k)=>x-d*q[k])
  })
  const norm=Math.sqrt(dot(v,v))
  if(norm<1e-8)continue
  Q.push(v.map(x=>x/norm));ids.push(j);R.push([...col,norm])
 }
 check(Q.length<X.length,'Select fewer features or increase training rows.')
 const b=Q.map(q=>dot(q,y))
 for(let i=b.length-1;i>=0;i--){
  for(let k=i+1;k<b.length;k++)b[i]-=R[k][i]*b[k]
  b[i]/=R[i][i]
 }
 return x=>dot(b,ids.map(j=>x[j]))
}
const classAPI=typeof module!=='undefined'?require('./classification'):{classifiers,classSplit,classScores,fitClassifier}
function experiment(data,c){
 let {rows,numeric,h}=data,{target,features,pct,model}=c
 const classification=c.task==='Classification'
 check(Object.hasOwn(classification?classAPI.classifiers:regressors,model),'Choose a matching algorithm.')
 check((classification?h[target]:numeric[target])&&features.length&&!features.includes(target)&&features.every(i=>Number.isInteger(i)&&h[i]),'Select a target and at least one different predictor.')
 check(Number.isInteger(pct)&&pct>=50&&pct<=80,'Train on 50–80% of rows.')
 const {keep}=partitionRows(data,c)
 const params=parameters(model,c.settings?.[model])
 if(model==='Poisson Regression')check(keep.every(o=>+o.r[target]>=0),'Poisson regression needs nonnegative targets.')
 check(keep.length>=5,'Too few complete rows. Change your columns.')
 const a=shuffle(keep),n=Math.floor(pct*a.length/100)
 const {train,test,labels}=classification?classAPI.classSplit(keep,target,n,shuffle,check):{train:a.slice(0,n),test:a.slice(n)}
 const enc=[]
 for(const j of features){
  const v=train.map(o=>o.r[j]).filter(t=>t!=null)
  check(v.length,'No training values for '+h[j]+'. Check it in Clean rows or remove it.')
  if(numeric[j]){
   const m=mean(v.map(Number)),sd=Math.sqrt(mean(v.map(t=>(t-m)**2)))||1
   const offset=model==='Linear regression'&&params.intercept==='No'?0:m
   enc.push(r=>((r[j]??m)-offset)/sd)
  }else{
   const levels=[...new Set(v)]
   check(levels.length<=30,'Remove high-cardinality text or IDs: '+h[j])
   const counts=new Map()
   v.forEach(t=>counts.set(t,(counts.get(t)||0)+1))
   const mode=levels.reduce((a,b)=>counts.get(a)>=counts.get(b)?a:b)
   levels.slice(1).forEach(t=>enc.push(r=>+((r[j]??mode)===t)))
  }
 }
 check(enc.length<=100,'Use fewer columns or categories (100 encoded predictors maximum).')
 const vector=r=>[1,...enc.map(f=>f(r))],X=train.map(o=>vector(o.r))
 if(classification){
  if(model==='K-nearest neighbors')check(n*test.length*X[0].length<40000000,'Reduce rows or predictors for nearest neighbors.')
  const y=train.map(o=>labels.indexOf(o.r[target]))
  const predict=classAPI.fitClassifier(X,y,labels.length,model,params,{check,dot,randomStream})
  const scores=test.map(({r,id})=>{
   const actual=r[target],pred=labels[predict(vector(r))]
   return [id,actual,pred,actual===pred?'Correct':'Incorrect']
  })
  return {...classAPI.classScores(labels,scores),n,removed:rows.length-keep.length}
 }
 const y=train.map(o=>+o.r[target])
 const predict=fitRegression(X,y,model,params)
 const scores=test.map(({r,id})=>{
  const actual=+r[target],pred=predict(vector(r))
  check(Number.isFinite(pred),'Numeric overflow. Check your values.')
  return [id,actual,pred,Math.abs(actual-pred)]
 })
 const metrics=regressionMetrics(scores)
 check(Object.values(metrics).every(v=>v===null||Number.isFinite(v)),'Scale down extreme values before training.')
 return {scores,n,removed:rows.length-a.length,mae:metrics.MAE,metrics}
}

// Each control has a label and a small set of classroom-friendly values (default first).
const treeSettings={
 trees:['Number of trees',24,8,48],
 depth:['Maximum depth',6,3,9],
 leaf:['Minimum rows per leaf',3,1,6]
}
const regressors={
 'Linear regression':{
  help:'Fit a line or plane. A larger ridge penalty shrinks coefficients. Zero gives ordinary least squares.',
  fields:{ridge:['Ridge penalty',0,0.1,1,10,100],intercept:['Fit intercept','Yes','No']}
 },
 'Decision Forest Regression':{
  help:'Average predictions from trees trained on different samples. Deeper trees can fit more detail.',
  fields:treeSettings
 },
 'Poisson Regression':{
  help:'Use a log link for nonnegative targets. This model is designed for counts. On prices it is a positive-mean experiment.',
  fields:{steps:['Optimization steps',100,25,200],penalty:['L2 penalty',0.01,0,0.1,1]}
 },
 'Neural Network Regression':{
  help:'Learn nonlinear relationships with one hidden layer. Each epoch makes one pass over training examples.',
  fields:{width:['Hidden neurons',8,4,16],epochs:['Epochs',60,20,120],rate:['Learning rate',0.01,0.001,0.03]}
 },
 'Fast Forest Quantile Regression':{
  help:'Estimate a percentile from the training rows in matching leaves. Choose 0.5 for the median or 0.9 for a high estimate.',
  fields:{quantile:['Quantile',0.5,0.1,0.25,0.75,0.9],...treeSettings}
 }
}
function parameters(model,settings={}){
 const library=Object.hasOwn(classAPI.classifiers,model)?classAPI.classifiers:regressors
 check(Object.hasOwn(library,model),'Select an algorithm.')
 return Object.fromEntries(Object.entries(library[model].fields).map(([key,[label,...values]])=>{
  const value=settings[key]??values[0]
  check(values.includes(value),'Check '+label)
  return [key,value]
 }))
}
function randomStream(){
 let s=127
 return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
// Bootstrap each tree. At every node search a random subset of predictors for a squared-error split.
function forest(X,y,h){
 const rand=randomStream(),N=X.length,P=X[0].length-1
 const cols=Array.from({length:P},(_,j)=>j+1)
 function grow(ids,depth){
  const targets=ids.map(i=>y[i]),m=mean(targets)
  const leaf=()=>({targets,m})
  if(!depth||ids.length<2*h.leaf||targets.every(t=>t===targets[0]))return leaf()
  const candidates=cols.slice()
  let best=null,gain=0
  for(let f=0;f<Math.ceil(Math.sqrt(P));f++){
   const j=candidates.splice(Math.floor(rand()*candidates.length),1)[0]
   const sorted=ids.slice().sort((a,b)=>X[a][j]-X[b][j])
   let sum=0
   for(let k=1;k<=ids.length-h.leaf;k++){
    sum+=y[sorted[k-1]]-m
    const limit=X[sorted[k-1]][j]
    if(k<h.leaf||limit===X[sorted[k]][j])continue
    const score=sum*sum*(1/k+1/(ids.length-k))
    if(score>gain){gain=score;best={j,limit,sorted,k}}
   }
  }
  if(!best)return leaf()
  const {j,limit,sorted,k}=best
  return {j,limit,left:grow(sorted.slice(0,k),depth-1),right:grow(sorted.slice(k),depth-1)}
 }
 const trees=Array.from({length:h.trees},()=>grow(Array.from({length:N},()=>Math.floor(rand()*N)),h.depth))
 return x=>{
  const leaves=trees.map(t=>{
   while(t.left)t=x[t.j]<=t.limit?t.left:t.right
   return t
  })
  if(!h.quantile)return mean(leaves.map(l=>l.m))
  // Each tree has equal weight, shared among the observations in its terminal node.
  const weights=new Map()
  for(const {targets} of leaves)for(const v of targets)weights.set(v,(weights.get(v)||0)+1/targets.length)
  const keys=[...weights.keys()].sort((a,b)=>a-b)
  let left=h.quantile*trees.length
  for(const v of keys)if((left-=weights.get(v))<=1e-10)return v
  return keys.at(-1)
 }
}
// Optimize scaled Poisson negative log likelihood with a backtracking line search.
function poisson(X,y,h){
 const scale=mean(y)
 if(!scale)return ()=>0
 const z=y.map(t=>t/scale)
 let b=X[0].map(()=>0),rate=1
 const loss=w=>mean(X.map((x,i)=>{const v=dot(x,w);return Math.exp(v)-z[i]*v}))+h.penalty*dot(w.slice(1),w.slice(1))/2
 let current=loss(b)
 for(let step=0;step<h.steps;step++){
  const g=b.map((v,j)=>j?h.penalty*v:0)
  X.forEach((x,i)=>{
   const d=(Math.exp(dot(x,b))-z[i])/X.length
   for(let j=0;j<x.length;j++)g[j]+=d*x[j]
  })
  if(dot(g,g)<1e-14)break
  for(;rate>1e-12;rate/=2){
   const w=b.map((v,j)=>v-rate*g[j]),next=loss(w)
   if(next<current){b=w;current=next;rate*=1.2;break}
  }
  if(rate<=1e-12)break
 }
 return x=>scale*Math.exp(dot(x,b))
}
function neural(X,y,h){
 const rand=randomStream(),center=mean(y),sd=Math.sqrt(mean(y.map(t=>(t-center)**2)))||1
 const W=Array.from({length:h.width},()=>X[0].map(()=>(2*rand()-1)/Math.sqrt(X[0].length)))
 const out=W.map(()=>(2*rand()-1)/Math.sqrt(h.width))
 let bias=0
 const hidden=x=>W.map(w=>Math.tanh(dot(w,x)))
 for(let epoch=0;epoch<h.epochs;epoch++){
  const rate=h.rate/(1+epoch/h.epochs)
  for(let i=0;i<X.length;i++){
   const x=X[i],a=hidden(x),err=bias+dot(out,a)-(y[i]-center)/sd
   const d=rate*Math.max(-5,Math.min(5,err))
   bias-=d
   for(let k=0;k<a.length;k++){
    const grad=d*out[k]*(1-a[k]*a[k])
    out[k]-=d*a[k]
    for(let j=0;j<x.length;j++)W[k][j]-=grad*x[j]
   }
  }
 }
 return x=>center+sd*(bias+dot(out,hidden(x)))
}
function fitRegression(X,y,model,h){
 if(model==='Linear regression'){
  const withBias=h.intercept==='Yes'
  const inputs=withBias?X.slice():X.map(x=>x.slice(1)),labels=y.slice()
  if(h.ridge)for(let j=+withBias;j<inputs[0].length;j++){
   inputs.push(inputs[0].map((_,k)=>k===j?Math.sqrt(h.ridge):0))
   labels.push(0)
  }
  const fit=linear(inputs,labels)
  return x=>fit(withBias?x:x.slice(1))
 }
 if(model==='Poisson Regression')return poisson(X,y,h)
 if(model==='Neural Network Regression'){
  check(h.width*h.epochs*X.length*X[0].length<90000000,'Reduce epochs, hidden neurons or predictors for this dataset.')
  return neural(X,y,h)
 }
 return forest(X,y,h)
}
function partitionRows(data,c){
 const required=[c.target,...(c.clean??c.features)],keep=[],removed=[]
 data.rows.forEach((r,i)=>(required.some(j=>r[j]==null)?removed:keep).push({r,id:i+1}))
 return {keep,removed}
}
function regressionMetrics(scores){
 const avg=mean(scores.map(r=>r[1])),mse=mean(scores.map(r=>r[3]**2))
 const variance=mean(scores.map(r=>(r[1]-avg)**2))
 return {MAE:mean(scores.map(r=>r[3])),RMSE:Math.sqrt(mse),MSE:mse,'R²':variance?1-mse/variance:null}
}

if(typeof module!=='undefined')module.exports={parseCSV,experiment,shuffle,partitionRows,parameters,regressionMetrics,regressors}
