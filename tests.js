const assert=require('node:assert/strict')
const fs=require('node:fs')
const {parseCSV,experiment,shuffle}=require('./engine')
const {datasets,lessons,models}=require('node:vm').runInNewContext(
 fs.readFileSync('data.js','utf8')+'\n'+fs.readFileSync('lesson.js','utf8')+'\n;({datasets,lessons,models})')
const expected=[[2784.72051000665,2028.809099,2399.367444,2555.139488,1960.55],[5.82125529,4.78091016,5.23195914,4.98341055,4.7296]]
for(const [i,name] of ['Automobiles','Real estate'].entries()){
 const data=parseCSV(datasets[name]),l=lessons[name]
 const c={target:data.h.indexOf(l.target),features:l.features.map(x=>data.h.indexOf(x)),pct:70}
 let records
 models.forEach((model,k)=>{
  const r=experiment(data,{...c,model})
  assert.equal(r.n,i?289:139)
  assert.equal(r.removed,i?0:6)
  assert.equal(r.scores.length,i?125:60)
  assert.ok(Math.abs(r.mae-expected[i][k])<1e-6)
  const ids=r.scores.map(row=>row[0])
  if(records)assert.deepEqual(ids,records)
  records=ids
  console.log(name,model,r.mae.toFixed(2))
 })
}
const d=parseCSV('a,b,y\n1,"blue,sky",3\n2,x,5\n3,x,7\n4,x,9\n5,x,11\n6,?,13')
const c={features:[0],target:2,model:models[0],pct:70}
assert.equal(d.rows[0][1],'blue,sky')
assert.ok(experiment(d,c).mae<1e-8)
assert.equal(experiment(d,{...c,features:[0,1]}).removed,1)
assert.throws(()=>experiment(d,{...c,features:[2]}))
assert.throws(()=>parseCSV('a,a\n1,2'))
const testId=shuffle([0,1,2,3,4,5])[4]
const before=experiment(d,c)
d.rows[testId][2]='9999'
const after=experiment(d,c)
assert.equal(before.scores[0][2],after.scores[0][2])
assert.notEqual(before.mae,after.mae)
const {partitionRows,regressionMetrics,regressors}=require('./engine')
const cars=parseCSV(datasets.Automobiles)
const ref=lessons.Automobiles
const config={features:ref.features.map(j=>cars.h.indexOf(j)),target:cars.h.indexOf('price'),pct:70}
assert.equal(partitionRows(cars,config).removed.length,6)
assert.equal(partitionRows(cars,{...config,clean:[]}).removed.length,4)
const all=cars.h.map((_,i)=>i).filter(i=>i!==config.target)
for(const model of models){
 const fields=regressors[model].fields
 const key=Object.keys(fields)[0]
 const settings={[model]:{[key]:fields[key][2]}}
 const r=experiment(cars,{...config,model,settings})
 assert.notEqual(r.mae,experiment(cars,{...config,model}).mae)
 assert.equal(experiment(cars,{...config,model,features:all}).removed,46)
 assert.equal(experiment(cars,{...config,model,clean:[]}).removed,4)
}
assert.deepEqual(regressionMetrics([[1,1,2,1],[2,3,0,3]]),{MAE:2,MSE:5,RMSE:Math.sqrt(5),'R²':-4})
assert.equal(regressionMetrics([[1,1,1,0],[2,1,1,0]])['R²'],null)
assert.throws(()=>experiment(cars,{...config,target:0,model:'Poisson Regression'}),/nonnegative/)
console.log('All tests passed')
