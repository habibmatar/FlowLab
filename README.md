# FlowLab · Machine learning studio

Build a small machine learning pipeline in a browser. This teaching tool has one graph with eight blocks and eight typed connections. Students choose the data, predictors, target, split and algorithm. The engine runs the corresponding regression or classification pipeline once the graph is complete.

## Try it

Open **FlowLab.html** in a current desktop browser. Begin with a blank canvas. Drag blocks from the palette or select a block and click where it should go. Drag placed blocks to rearrange them. On blocks with several sockets, arrows show flow direction. Match the labels on the two ends. Click or drag a label or socket to highlight the matching endpoint in green. Select a line to disconnect it.

Computations run on the device. A single recovery copy, including any imported CSV, stays in local browser storage. No sign-in, Python, server, dependencies, CDN or API keys. Returning to the same site and browser profile restores the last autosave. Use one tab. A browser warning requests confirmation before closing or refreshing after edits since opening or downloading a project file. Browsers may suppress this prompt. Check that the download completed. Private sessions, storage limits and clearing site data can prevent recovery. On shared devices download a copy and use Clear to delete the browser draft. **Save project** creates JSON, **Open** restores it. Students record results and reflections in their own lab document. Predictions export as CSV. Imported datasets are embedded in saved projects. Use approved, non-sensitive records. Avoid sharing private files in a public repository.

## Classification

Choose **Classification** above the canvas to load Penguins. Selecting a built-in dataset in the Dataset block also switches tasks. Changing the task preserves the layout and connections but resets results. Download the project before switching. To start over with no blocks, choose Clear. The [penguin activity](Classification.md) includes questions for a separate lab document.

Use a CSV with a text or numeric target containing 2–20 distinct classes. Select Classification before importing numeric class codes and verify the target in Select columns. A class needs at least two retained rows and both partitions need room for all classes. A seeded stratified split assigns at least one record per class to each partition while preserving the requested overall training count rounded down. Cleaning rules and training-only preprocessing are shared across tasks.

classification.js provides multiclass softmax logistic regression, a Gini decision tree, a random forest averaging class distributions, K-nearest neighbors and Gaussian naive Bayes. Inspect settings in Train model. Select Accuracy, Precision, Recall or F1 in Score model. Accuracy counts correct predictions across all rows. The other scores average the per-class results equally, counting undefined precision as zero. Evaluate model displays a confusion matrix, grouped bars and filterable predictions. CSV export includes all test rows.

## Teach and customize

- Give students just FlowLab.html. Have them download the file and open it outside any LMS preview that blocks scripts. Alternatively serve the project directory on static hosting with index.html as the entry point.
- For GitHub Pages, put these files at repository root, select the desired branch and root folder as the Pages source, and test the published page before distributing its URL. See [Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Keep answer keys and student submissions outside the public repository.
- Choose Quick tour for a four-step overview of the workspace. Edit lesson.js to change the starting predictors or walkthrough. Tour text is trusted HTML. Do not paste unreviewed scripts.
- To add a built-in dataset, add CSV text under a new key in data.js and a matching entry in lessons in lesson.js. Use exact headers and distinct predictors. Use a numeric target for regression. For classification set task to 'Classification' in the preset. Credit sources and check redistribution terms. The adjacent CSV files are copies for inspection. Editing them alone does not update data.js.
- Open index.html to preview edits. Run **node build.js** in this directory to regenerate FlowLab.html before distributing. Run **node tests.js** to check the reference lessons. Node 20+ is useful for maintainers only. Commit the updated standalone file with source changes.
- app.js controls the canvas, inspector, files and results. views.js provides the settings panels and evaluation charts. engine.js implements CSV parsing, seeded splits, preprocessing and models. CSS and icons are local. For community contributions, include a reproducible example, tests for calculation changes and a desktop browser check.

## Model details and scope

Select columns offers a numeric Target and Select all for the remaining predictors. Clean rows removes records with missing targets or blanks in checked predictors. View removed rows identifies the exact cells. Other predictor gaps use training means or modes. Blank, ?, NA, N/A, null and NaN are treated as missing. A seeded Fisher–Yates shuffle (42) fixes the split, rounding training count down. Numeric predictors use training standard deviations and are centered unless the intercept is disabled. Text uses reference coding with training levels in observed order. New test categories share the reference code.

These are independent educational implementations of the five regression families in the lab. They do not replicate Azure's proprietary engines or default settings.

| Algorithm | Train model controls | Method |
|---|---|---|
| Linear | Intercept, ridge penalty | Reorthogonalized QR with dependent columns skipped |
| Decision forest | Trees, depth, minimum leaf size | Bootstrap samples, random predictor subsets and squared-error splits |
| Poisson | Optimization steps, L2 penalty | Log link, scaled targets and gradient descent with a line search. Intended for counts. |
| Neural network | Hidden neurons, epochs, learning rate | One tanh layer, linear output and stochastic gradient descent |
| Fast forest quantile | Quantile and tree controls | Equal tree weights with empirical quantiles across matching leaves |

Score model selects MAE, RMSE, MSE or R² for comparison across all algorithms. Undefined R² indicates a constant test target. Evaluate model plots actual vs. predicted and residuals vs. predicted. Each table record refers to the original CSV data row. Metrics use unrounded values. The comparison keeps the latest run per algorithm on the same data split. Hyperparameter changes clear the affected run. Legacy nearest-neighbor and baseline projects reopen with linear regression and require a new run.

Repeated comparisons on one holdout influence model selection. Use separate validation and final test sets for a formal performance estimate.

CSV limits are 2 MB, 5–10,000 records, 2–100 named columns, 30 levels per selected text field and 100 encoded predictors. A computational cap applies to the neural network. Choose small classroom tables. Use a laptop or desktop for the canvas. This release has no cloud sync, grading service, classification or arbitrary graph execution.

## Attribution

Code and original teaching text are under the MIT license in LICENSE. The two UCI datasets retain their separate [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license.

- Schlimmer, J. (1985). [Automobile](https://doi.org/10.24432/C5B01C). UCI Machine Learning Repository. Added simplified column names, converted question marks to empty fields.
- Yeh, I. (2018). [Real Estate Valuation](https://doi.org/10.24432/C5J30W). UCI Machine Learning Repository. Converted workbook to CSV, simplified headers and removed the row identifier.
- Gorman, K. and Palmer Station LTER. [Palmer Penguins](https://allisonhorst.github.io/palmerpenguins/articles/intro.html), via Horst, Hill and Gorman. CC0. Original simplified CSV from the palmerpenguins project.
