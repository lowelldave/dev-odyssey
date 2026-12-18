import type { Tutorial } from '../../types';

export const AI_FUNDAMENTALS: Record<string, Tutorial> = {
  'ai-fundamentals/what-is-ai': {
    goal: 'Tell AI, machine learning and deep learning apart, and know what training and inference mean.',
    steps: [
      {
        title: 'Boxes inside boxes',
        body: `AI is the widest term: software that does things we call intelligent. Machine learning (ML) is a part of AI. Deep learning is a part of ML, built on neural networks with many layers.

Generative AI makes new content, such as text, images or code. Most of it is deep learning. Large language models, for example, are deep neural networks, usually of a type called transformers.`,
        code: {
          lang: 'text',
          src: `AI
 └─ Machine learning      learns from data
     └─ Deep learning     neural networks with many layers
         └─ Generative AI (most of it): text, images, code`,
        },
      },
      {
        title: 'Rules or examples',
        body: `In traditional programming, you write the rules. In ML, you provide examples and the model learns the patterns.

"Block any order over $10,000" is a fixed rule, not ML. Recognising a cat in a photo is different: nobody can write rules for every pixel, angle and light. With thousands of varied examples, a model can learn it, and variety helps it handle new photos too.`,
        code: {
          lang: 'python',
          src: `# a rule: no learning
def is_suspicious(order):
    return order.total > 10_000

# ML: the rule comes from examples
model.fit(past_orders, was_fraud)
model.predict(new_orders)`,
        },
        tryIt: 'Think of three features in apps you use. Which ones could be written as rules, and which need examples?',
      },
      {
        title: 'Supervised learning',
        body: `In supervised learning, every training example has a label: the correct answer. Emails that people marked as spam or not spam are labelled data.

Two kinds of task:

- Classification chooses a category: cat or dog, spam or not.
- Regression predicts a number, such as a price.`,
      },
      {
        title: 'Without labels, and with rewards',
        body: `In unsupervised learning there are no labels. The model looks for structure: it groups customers into segments (clustering), or reduces many columns to two so you can plot them (PCA).

In reinforcement learning, an agent tries actions and receives rewards or penalties. It improves by collecting more reward. That is how programs learn to play games.`,
        code: {
          lang: 'python',
          src: `from sklearn.cluster import KMeans
from sklearn.decomposition import PCA

segments = KMeans(n_clusters=4).fit_predict(customers)   # groups, no labels needed
points = PCA(n_components=2).fit_transform(customers)    # two columns to plot`,
        },
      },
      {
        title: 'Training and inference',
        body: `Training adjusts the model to the data. Inference uses the finished model on new input. Training usually takes far more computing power, but happens rarely. Inference is cheap per call, but happens all the time.

In scikit-learn, \`fit\` is training and \`predict\` is inference.`,
        code: {
          lang: 'python',
          src: `from sklearn.linear_model import LogisticRegression

model = LogisticRegression()
model.fit(X_train, y_train)        # training
preds = model.predict(X_new)       # inference`,
        },
      },
      {
        title: 'Parameters and hyperparameters',
        body: `Parameters, such as the weights of a neural network, are learned from the data during training.

Hyperparameters are settings you choose before training: the learning rate, the number of layers, the depth of a tree. You try several values and compare the results.`,
      },
    ],
    mistakes: [
      'Calling every automatic rule AI or ML.',
      'Expecting a model to be good at cases that are missing from its training data.',
      'Mixing up parameters (learned) and hyperparameters (chosen).',
    ],
    recap: [
      'Deep learning is part of machine learning, which is part of AI.',
      'Supervised uses labels, unsupervised finds structure, reinforcement uses rewards.',
      'Training learns the parameters; inference uses them.',
      'Varied data helps a model deal with new cases.',
    ],
  },
  'ai-fundamentals/data': {
    goal: 'Load, clean and split data so that a model learns something true.',
    steps: [
      {
        title: 'Features and labels',
        body: `Data for ML is usually a table. Features are the input columns the model learns from. The label is the column you want to predict: for customer churn, whether the customer left.

NumPy arrays hold numbers. Their shape is rows by columns. In pandas, a table is a DataFrame.`,
        code: {
          lang: 'python',
          src: `import numpy as np
import pandas as pd

np.array([[1, 2, 3], [4, 5, 6]]).shape     # (2, 3): two rows, three columns

df = pd.read_csv("customers.csv")
df.shape                                    # (rows, columns)
X = df[["age", "city", "orders"]]           # features
y = df["churned"]                           # label`,
        },
      },
      {
        title: 'Look before you model',
        body: `The quality of the data matters more than the choice of model: garbage in, garbage out. Explore first, and plot, to find odd distributions, outliers and mistakes early.

The mean moves a lot when one value is extreme. The median, the middle value, hardly moves.`,
        code: {
          lang: 'python',
          src: `df.describe()                              # count, mean, min, max and more
df.isna().sum()                            # missing values in each column
df.groupby("city")["sales"].sum()          # total sales per city
df["age"].hist()                           # an age of 999 shows at once`,
        },
        tryIt: 'Load any CSV file and write down three things you did not expect.',
      },
      {
        title: 'Missing values',
        body: 'You have two simple options. `dropna()` removes every row with a missing value, which can cost you much of your data. Imputation fills the gaps, for example with the median.',
        code: {
          lang: 'python',
          src: `clean = df.dropna()

df["age"] = df["age"].fillna(df["age"].median())`,
        },
      },
      {
        title: 'Numbers a model can use',
        body: `Most models need numbers. Text categories, such as a city, must be encoded. One-hot encoding makes one 0/1 column for each category: red, green and blue become three columns.

Features on very different scales can also cause trouble. Standardising rescales a feature to mean 0 and standard deviation 1.`,
        code: {
          lang: 'python',
          src: `pd.get_dummies(df, columns=["colour"])
#    colour_blue  colour_green  colour_red

from sklearn.preprocessing import StandardScaler
scaler = StandardScaler().fit(X_train)     # learn mean and deviation from training data
X_train = scaler.transform(X_train)
X_test = scaler.transform(X_test)          # only apply them here`,
        },
      },
      {
        title: 'Split the data',
        body: `Keep data the model has never seen, so you can estimate how well it works on new cases.

- Training set: the model learns from it.
- Validation set: you compare choices with it.
- Test set: used once, at the end. If you tuned on it, it would no longer be unseen.

With rare classes, a stratified split keeps the same share of each class in every part.`,
        code: {
          lang: 'python',
          src: `from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=0)`,
        },
      },
      {
        title: 'Avoid leakage',
        body: `Data leakage means that information from the test set or the future reaches the training. The scores look wonderful, and then the model fails in real life. Typical causes:

- Fitting a scaler on all the data. Fit it on the training set only.
- A column that is only known after the event, such as "cancellation date" for predicting churn.
- A random split of data over time. To forecast next week, train on earlier weeks and test on later ones.`,
      },
    ],
    mistakes: [
      'Fitting the scaler or imputer before splitting.',
      'Dropping rows without checking how many you lose.',
      'Shuffling time series before the split.',
    ],
    recap: [
      'Features go in, the label is what you predict.',
      'Explore, then handle missing values and encode text.',
      'Train, validation and test sets have different jobs.',
      'Nothing from the test set or the future may reach training.',
    ],
  },
  'ai-fundamentals/evaluation': {
    goal: 'Choose the right metric, and recognise when a model only looks good.',
    steps: [
      {
        title: 'Two kinds of prediction',
        body: `Regression predicts a number, such as a house price. Classification predicts a category. \`LogisticRegression\` in scikit-learn is used for classification, despite its name.

For regression, use errors:

- MAE, mean absolute error: the average size of the error, ignoring the sign.
- RMSE, root mean squared error: similar, but large errors count more.`,
        code: {
          lang: 'python',
          src: `from sklearn.metrics import mean_absolute_error

actual    = [200, 300, 400]
predicted = [210, 290, 430]
mean_absolute_error(actual, predicted)     # (10 + 10 + 30) / 3 = 16.7`,
        },
      },
      {
        title: 'Why accuracy can mislead',
        body: `Accuracy is the share of correct answers. If only 0.1% of payments are fraud, a model that always says "not fraud" is 99.9% accurate, and useless.

A confusion matrix shows what really happens. It counts true positives (TP), false positives (FP), false negatives (FN) and true negatives (TN).`,
        code: {
          lang: 'text',
          src: `                  predicted fraud   predicted fine
really fraud            TP                FN   (missed)
really fine             FP (false alarm)  TN`,
        },
      },
      {
        title: 'Precision, recall and F1',
        body: `- Precision = TP / (TP + FP). Of everything predicted positive, how much really was?
- Recall = TP / (TP + FN). Of all real positives, how many were found? The model that always says "not fraud" has a recall of 0%.
- F1 is the harmonic mean of both. It is high only if both are high.

Choose by the cost of a mistake. Screening for a disease must not miss anyone: recall. A spam filter must not hide real mail: precision.`,
        code: {
          lang: 'python',
          src: `from sklearn.metrics import classification_report, confusion_matrix

print(confusion_matrix(y_test, preds))
print(classification_report(y_test, preds))     # precision, recall and F1 for each class`,
        },
        tryIt: 'With TP = 8, FP = 2 and FN = 4, calculate precision and recall by hand. (0.8 and 0.67)',
      },
      {
        title: 'Thresholds and ROC-AUC',
        body: `Many classifiers give a probability, and you choose the threshold. Raising it from 0.5 to 0.9 means fewer, surer positives: precision usually goes up and recall goes down.

ROC-AUC looks at all thresholds. It measures how well the model ranks positives above negatives: 1.0 is perfect and 0.5 is guessing.`,
        code: {
          lang: 'python',
          src: `from sklearn.metrics import roc_auc_score

probs = model.predict_proba(X_test)[:, 1]
strict = probs > 0.9
roc_auc_score(y_test, probs)`,
        },
      },
      {
        title: 'Overfitting and underfitting',
        body: `- Overfitting: great on the training data, poor on new data. The model has memorised. Use more data, a simpler model, or regularisation, which punishes complexity.
- Underfitting: poor on both. The model is too simple, or lacks useful features.

k-fold cross-validation gives a steadier score. It splits the data into k parts and trains k times, each time holding out a different part.`,
        code: {
          lang: 'python',
          src: `from sklearn.model_selection import cross_val_score

scores = cross_val_score(model, X_train, y_train, cv=5)
print(scores.mean(), scores.std())`,
        },
      },
      {
        title: 'Honest results and fairness',
        body: `Use the test set only for the final evaluation. If you keep adjusting until the test score looks good, information about it leaks into your choices and the score is too high.

A model learns from the past, including its unfairness. Trained on old hiring decisions, it may repeat their bias. Compare your metrics for different groups of people, not just on average.`,
      },
    ],
    mistakes: [
      'Reporting only accuracy on unbalanced classes.',
      'Tuning the model on the test set.',
      'Trusting a good average without checking groups.',
    ],
    recap: [
      'MAE and RMSE for numbers; precision, recall and F1 for categories.',
      'Recall counts the missed cases, precision the false alarms.',
      'A large gap between training and test score means overfitting.',
      'Models inherit the bias in their data.',
    ],
  },
};
