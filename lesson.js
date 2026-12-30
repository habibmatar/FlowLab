// Edit this file to customize the course and assignment.
const course='AIM100  /  Machine learning'
const models=['Linear regression','Decision Forest Regression','Poisson Regression','Neural Network Regression','Fast Forest Quantile Regression']
const lessons={
 Automobiles:{target:'price',features:['engine-size','horsepower','curb-weight','highway-mpg'],unit:'USD'},
 'Real estate':{target:'Y house price of unit area',features:['house-age','distance-to-MRT','stores'],unit:'10,000 NT$ per ping'}
}
const guideText=`
<h2>Build a price predictor</h2>
<p>Start with an empty canvas. Drag blocks from the list, or select one and click where it should go. Drag a placed block by its body to move it. Arrows point in the direction data travels. Match the names beside the sockets. For example, connect Training on Split data to Training on Train model, and Test to Test on Score model. Click or drag from a socket or its label. The matching socket lights up in green. Click a line to remove it. Select a block to change its settings.</p>
<h3>1 &nbsp; Guided investigation</h3>
<ol>
<li>Add Dataset and preview Automobiles. Each row describes one vehicle. Find price and look for blanks.</li>
<li>Connect Dataset → Select columns. Predict price using engine-size, horsepower, curb-weight and highway-mpg. Why would including price as an input make this test meaningless?</li>
<li>Connect Select columns → Clean rows → Split data. Keep all predictors checked in Clean rows. Open View removed rows to see which values are missing. Reserve 30% for testing.</li>
<li>Add Algorithm and choose Linear regression. Connect Algorithm and the training output of Split data to Train model. The algorithm is a recipe. Training estimates the coefficients in <i>price = intercept + b₁ × feature₁ + …</i> by minimizing the sum of squared training errors.</li>
<li>Connect Train model and the test output of Split data to Score model. Connect Score model → Evaluate. Keep the default training settings, select MAE and RMSE in Score model, then run the workflow. Reopen the charts from Evaluate model.</li>
<li>Inspect three prices. MAE averages |actual − prediction| over <b>all</b> test rows. A $500 underestimate and a $500 overestimate both contribute $500.</li>
</ol>
<h3>2 &nbsp; Compare and explain</h3>
<p>Run Decision Forest Regression with the same inputs. It averages predictions from many trees. Record three actual and predicted prices, compare MAE values and answer the reflection questions in your lab document. Save the project separately to reopen it.</p>
<h3>3 &nbsp; Independent build</h3>
<p>Clear the canvas. Rebuild with Real estate or a teacher-provided CSV. Pick a numeric target, exclude IDs and choose useful predictors. For insurance use charges, for cancer use TARGET_deathRate. Choose 50–80% for training and compare two algorithms. Record your choices and results in your lab document. Save this workflow as a separate project. Compare errors only within the same target and units.</p>
<p>FlowLab automatically restores your last workflow in this browser profile. Use Save project to download a copy for submission or another device. Your browser may warn you before leaving if changes have not been downloaded. Private browsing and clearing site data can erase autosaves. Imported data is included. On shared computers, download your work and click Clear before leaving.</p><p><small>Data attribution</small></p>
<p>J. Schlimmer (1985), Automobile, UCI, doi.org/10.24432/C5B01C. I. Yeh (2018), Real Estate Valuation, UCI, doi.org/10.24432/C5J30W. Both under CC BY 4.0 (creativecommons.org/licenses/by/4.0/). Headers simplified, missing markers converted to blanks, property ID omitted.</p>
`
