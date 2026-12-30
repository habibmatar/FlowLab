// Pure multiclass learners. Encoded inputs have an intercept in column zero.
const classifiers={
 'Logistic regression':{
  help:'Estimate probabilities for each class. More steps refine the fit. L2 limits large weights.',
  fields:{steps:['Training steps',100,30,200],rate:['Learning rate',0.2,0.05,0.5],penalty:['L2 penalty',0.01,0,0.1]}
 },
 'Decision tree':{
  help:'Split on one feature at a time. Each leaf predicts its most common class.',
  fields:{depth:['Maximum depth',4,2,6,9],leaf:['Minimum rows per leaf',3,1,6]}
 },
 'Random forest':{
  help:'Combine class estimates from many trees. Each tree sees a random sample of training rows and features.',
  fields:{trees:['Number of trees',24,8,48],depth:['Maximum depth',6,3,9],leaf:['Minimum rows per leaf',2,1,5]}
 },
 'K-nearest neighbors':{
  help:'Let similar training rows vote. Increase K to include more neighbors.',
  fields:{k:['Neighbors (K)',5,1,3,9,15],distance:['Distance','Euclidean','Manhattan']}
 },
 'Gaussian naive Bayes':{
  help:'Estimate a bell curve for each measurement within each class. Smoothing prevents extremely narrow curves.',
  fields:{smooth:['Variance smoothing',0.001,0.01,0.1,1],prior:['Class priors','Observed','Equal']}
 }
}
function classSplit(rows,target,n,shuffle,check){
 const groups=new Map()
 for(const row of rows){
  const key=row.r[target]
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(row)
 }
 const labels=[...groups.keys()].sort()
 check(labels.length>=2&&labels.length<=20,'Choose a target with 2–20 distinct classes after cleaning.')
 check(labels.length<=Math.min(n,rows.length-n),'Adjust the split so every class fits in both sets.')
 const parts=labels.map((label,i)=>{
  const list=shuffle(groups.get(label),42+i)
  check(list.length>=2,'Each class needs two complete records. Check '+label+'.')
  const ideal=n*list.length/rows.length
  return {list,ideal,take:Math.min(list.length-1,Math.max(1,Math.floor(ideal)))}
 })
 // Keep the requested overall split while reserving at least one example per class on each side.
 let delta=n-parts.reduce((s,g)=>s+g.take,0)
 while(delta){
  const sign=Math.sign(delta)
  const possible=parts.filter(g=>g.take+sign>0&&g.take+sign<g.list.length)
  possible.sort((a,b)=>sign*((b.ideal-b.take)-(a.ideal-a.take)))
  possible[0].take+=sign;delta-=sign
 }
 return {labels,train:shuffle(parts.flatMap(g=>g.list.slice(0,g.take))),test:shuffle(parts.flatMap(g=>g.list.slice(g.take)))}
}
function classScores(labels,scores){
 const matrix=labels.map(()=>labels.map(()=>0))
 for(const [,a,b] of scores)matrix[labels.indexOf(a)][labels.indexOf(b)]++
 const perClass=matrix.map((row,i)=>{
  const count=row.reduce((a,b)=>a+b),pred=matrix.reduce((s,r)=>s+r[i],0)
  const precision=pred?row[i]/pred:0,recall=count?row[i]/count:0
  return {count,precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0}
 })
 const avg=k=>perClass.reduce((s,r)=>s+r[k],0)/labels.length
 const metrics={Accuracy:matrix.reduce((s,r,i)=>s+r[i],0)/scores.length,Precision:avg('precision'),Recall:avg('recall'),F1:avg('f1')}
 return {scores,matrix,labels,perClass,metrics}
}
function fitClassifier(X,y,C,model,h,{check,dot,randomStream}){
 const N=X.length,D=X[0].length,zeros=()=>Array(C).fill(0)
 const best=v=>v.indexOf(Math.max(...v))
 const ids=X.map((_,i)=>i)
 if(model==='Logistic regression'){
  check(N*D*C*h.steps<120000000,'Reduce training steps, features or rows.')
  const weights=zeros().map(()=>Array(D).fill(0))
  const logits=x=>weights.map(w=>dot(w,x))
  for(let s=0;s<h.steps;s++){
   const grad=weights.map(w=>w.map((v,j)=>j?h.penalty*v:0))
   X.forEach((x,i)=>{
    const z=logits(x),peak=Math.max(...z),prob=z.map(v=>Math.exp(v-peak)),sum=prob.reduce((a,b)=>a+b)
    for(let k=0;k<C;k++){
     const err=(prob[k]/sum-Number(y[i]===k))/N
     for(let j=0;j<D;j++)grad[k][j]+=err*x[j]
    }
   })
   weights.forEach((w,k)=>w.forEach((v,j)=>w[j]=v-h.rate*grad[k][j]))
  }
  return x=>best(logits(x))
 }
 if(model==='K-nearest neighbors'){
  check(N>=h.k,'Choose fewer neighbors than the number of training records.')
  return x=>{
   const votes=zeros()
   const dist=X.map(r=>r.reduce((s,v,j)=>s+(h.distance==='Euclidean'?(v-x[j])**2:Math.abs(v-x[j])),0))
   ids.slice().sort((a,b)=>dist[a]-dist[b]).slice(0,h.k).forEach(i=>votes[y[i]]++)
   return best(votes)
  }
 }
 if(model==='Gaussian naive Bayes'){
  const stats=zeros().map((_,k)=>{
   const rows=X.filter((_,i)=>y[i]===k)
   const mu=X[0].map((_,j)=>rows.reduce((s,r)=>s+r[j],0)/rows.length)
   const variance=mu.map((m,j)=>h.smooth+rows.reduce((s,r)=>s+(r[j]-m)**2,0)/rows.length)
   return {mu,variance,prior:h.prior==='Equal'?0:Math.log(rows.length/N)}
  })
  return x=>best(stats.map(({mu,variance,prior})=>x.reduce((s,v,j)=>s-0.5*(Math.log(variance[j])+(v-mu[j])**2/variance[j]),prior)))
 }
 const random=randomStream()
 const purity=counts=>counts.reduce((s,v)=>s+v*v,0)
 function grow(indices,depth){
  const counts=zeros(),n=indices.length
  indices.forEach(i=>counts[y[i]]++)
  const leaf=counts.map(v=>v/n)
  if(!depth||n<2*h.leaf||counts.includes(n))return ()=>leaf
  const features=Array.from({length:D-1},(_,j)=>j+1)
  let split=null,score=purity(counts)/n
  const limit=h.trees?Math.ceil(Math.sqrt(D-1)):D-1
  for(let f=0;f<limit;f++){
   const j=features.splice(h.trees?Math.floor(random()*features.length):0,1)[0]
   const sorted=indices.slice().sort((a,b)=>X[a][j]-X[b][j])
   const left=zeros(),right=counts.slice()
   for(let k=1;k<=n-h.leaf;k++){
    const a=sorted[k-1],b=sorted[k]
    left[y[a]]++;right[y[a]]--
    if(k<h.leaf||X[a][j]===X[b][j])continue
    const gain=purity(left)/k+purity(right)/(n-k)
    if(gain>score){score=gain;split={sorted,k,j,threshold:(X[a][j]+X[b][j])/2}}
   }
  }
  if(!split)return ()=>leaf
  const {sorted,k,j,threshold}=split
  const l=grow(sorted.slice(0,k),depth-1),r=grow(sorted.slice(k),depth-1)
  return x=>x[j]<=threshold?l(x):r(x)
 }
 if(!h.trees){const tree=grow(ids,h.depth);return x=>best(tree(x))}
 const forest=Array.from({length:h.trees},()=>grow(ids.map(()=>Math.floor(random()*N)),h.depth))
 return x=>{
  const totals=zeros()
  forest.forEach(tree=>tree(x).forEach((v,k)=>totals[k]+=v))
  return best(totals)
 }
}
if(typeof module!=='undefined')module.exports={classifiers,classSplit,classScores,fitClassifier}

