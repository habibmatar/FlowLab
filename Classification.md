# What type of glass is this?

Select **Classification** above the canvas. You will use refractive index and chemical composition to distinguish six types of glass. Record your work in your lab document.

## 1  Build and prepare

1. Add **Dataset** and choose **Glass**. Preview all 214 rows. Which glass types appear most often? Which appear least often?
2. Connect **Select columns**. Predict **glass_type** using all nine measurements. Compare two rows with different labels but similar measurements.
3. Connect **Clean rows** and then **Split data**. Check all nine predictors. Verify that no rows need removal. Keep 70% for training. The stratified split places examples of each glass type in both groups.

## 2  Train and evaluate

1. Add Algorithm and choose Logistic regression. Despite the name, it predicts categories by comparing class probabilities. Connect Algorithm and the Training output of Split data to Train model. Start with the default settings.
1. Connect the fitted Model and the Test output to Score model. Select Accuracy, Precision, Recall and F1. Connect Predictions to Evaluate model and run.
1. Read across one row of the confusion matrix. Divide the correct count by the row total to calculate recall. How does that compare with the class chart?
1. Filter the test table to mistakes. Record two examples with their actual and predicted labels. Which pair of glass types does the model confuse most often? Explain why high overall accuracy could hide poor performance on a rare type.


## 3  Experiment

Compare a decision tree and a random forest on the same split. Find a record one model gets right and another gets wrong. Compare recall for the least common class. Save the project. Change one training setting, run again and record the effect. For an independent build, clear the canvas and import a CSV with 2–20 classes. Confirm the target and choose predictors that would be available before the outcome is known.

B. German (1987), Glass Identification, UCI Machine Learning Repository. ID omitted, headers added and type codes converted to labels. [Dataset](https://doi.org/10.24432/C5WW2P) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
