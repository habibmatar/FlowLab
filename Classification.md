# Which species is this penguin?

Open FlowLab and select **Classification** above the canvas. Choose **Quick tour** for a walkthrough of the workspace. If you have a workflow open, save a copy before switching and click **Clear** for a blank canvas.

Predict an Adelie, Chinstrap or Gentoo label from body measurements. Your written work belongs in your lab document.

## 1  Build and prepare

1. Drag Dataset onto the blank canvas and choose Penguins. Preview the rows. Record the total and find an incomplete observation.
1. Add Select columns. Connect matching sockets by dragging or by clicking both labels. Set the target to species. Keep bill_length_mm, bill_depth_mm, flipper_length_mm and body_mass_g. Why might using the island make the model less useful elsewhere?
1. Connect Select columns → Clean rows → Split data. Check all four predictors. Open View removed rows and explain why those records were removed. Keep 70% for training. A stratified split preserves each species in both groups.


## 2  Train and evaluate

1. Add Algorithm and choose Logistic regression. Despite the name, it predicts categories by comparing class probabilities. Connect Algorithm and the Training output of Split data to Train model. Start with the default settings.
1. Connect the fitted Model and the Test output to Score model. Select Accuracy, Precision, Recall and F1. Connect Predictions to Evaluate model and run.
1. Read across one row of the confusion matrix. Divide the correct count by the row total to calculate recall. How does that compare with the class chart?
1. Filter the test table to mistakes. Record two examples with their actual and predicted labels. Explain one consequence of mixing those species up.


## 3  Experiment

Compare a decision tree and a random forest on the same split. Do models with similar accuracy make the same mistakes? Save the project. Change one training setting, run again and record the effect. For an independent build, clear the canvas and import a CSV with 2–20 classes. Confirm the target and choose predictors that would be available before the outcome is known.

Data from Gorman and Palmer Station LTER, distributed through Palmer Penguins by Horst, Hill and Gorman, CC0. [Dataset information](https://allisonhorst.github.io/palmerpenguins/).
