// Dataset presets and platform navigation.
const models=['Linear regression','Decision Forest Regression','Poisson Regression','Neural Network Regression','Fast Forest Quantile Regression']
const lessons={
 Penguins:{task:'Classification',target:'species',features:['bill_length_mm','bill_depth_mm','flipper_length_mm','body_mass_g']},
 Automobiles:{target:'price',features:['engine-size','horsepower','curb-weight','highway-mpg'],unit:'USD'},
 'Real estate':{target:'Y house price of unit area',features:['house-age','distance-to-MRT','stores'],unit:'10,000 NT$ per ping'}
}
const tourCredits=`<p>FlowLab automatically restores your last workflow in this browser profile. Use Save project to download a copy for submission or another device. Your browser may warn you before leaving if changes have not been downloaded. Private browsing and clearing site data can erase autosaves. Imported data is included. On shared computers, download your work and click Clear before leaving.</p><p><small>Data attribution</small></p>
<p>J. Schlimmer (1985), Automobile, UCI, doi.org/10.24432/C5B01C. I. Yeh (2018), Real Estate Valuation, UCI, doi.org/10.24432/C5J30W. Both under CC BY 4.0 (creativecommons.org/licenses/by/4.0/). Headers simplified, missing markers converted to blanks, property ID omitted.</p><p>Penguins by Gorman and Palmer Station LTER, via Horst, Hill and Gorman (palmerpenguins), CC0. allisonhorst.github.io/palmerpenguins/</p><p>Data from Gorman and Palmer Station LTER, distributed through Palmer Penguins by Horst, Hill and Gorman, CC0. Source: allisonhorst.github.io/palmerpenguins/.</p>
`

function quickTour(){
 const steps=[
  ['blocks','Place a block','Choose Regression or Classification above the canvas. Drag a block from <b>Blocks</b> onto the canvas, or select it and click where it should go. Drag its body to move it later.'],
  ['canvas','Connect two sockets','Click a socket or its label. The matching socket turns green. Click it to connect, or drag between sockets. Click a line to disconnect it. Use <b>Fit</b> to bring all blocks into view.'],
  ['settings','Adjust a block','Select a block to see its settings on the right. Choose <b>Dataset</b> to preview data or import a CSV. Check <b>Workflow progress</b> for the next connection.'],
  ['run','Run and save','Choose <b>Run workflow</b> to see results. Reopen them from <b>Evaluate model</b>. Use <b>Save project</b> to download your work and <b>Open</b> to resume it on another device.']
 ]
 function show(i){
  const [area,title,text]=steps[i]
  const last=i===steps.length-1
  modal(`<section class="tour" aria-live="polite">
   <small>Quick tour · ${i+1} of ${steps.length}</small>
   <h2>${title}</h2>
   <div class="tour-map" data-focus="${area}" aria-hidden="true">
    <div class="tour-bar"><b>FlowLab</b><span>Open</span><span>Save project</span><span>▶ Run workflow</span></div>
    <div class="tour-blocks">Blocks<div>Dataset</div><div>Columns</div><div>Clean rows</div></div>
    <div class="tour-canvas"><div>Dataset</div><i></i><div>Columns</div></div>
    <div class="tour-settings">Settings<div>Target ▾</div><div>✓ Predictors</div></div>
   </div>
   <p>${text}</p>
   <div class="row"><button id="tourBack" ${i?'':'disabled'}>Back</button><div class="spacer"></div><button class="primary" id="tourNext">${last?'Done':'Next →'}</button></div>
   ${last?'<details><summary>Browser storage and data credits</summary>'+tourCredits+'</details>':''}
  </section>`)
  $('tourBack').onclick=()=>show(i-1)
  $('tourNext').onclick=()=>last?$('modal').close():show(i+1)
  $('modal').scrollTop=0
  $('tourNext').focus()
 }
 show(0)
}
