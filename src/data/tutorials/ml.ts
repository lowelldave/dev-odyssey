import type { Tutorial } from '../../types';

export const ML: Record<string, Tutorial> = {
  'ml/nn': {
    goal: 'Understand what a neural network calculates, and how it learns.',
    steps: [
      {
        title: 'One neuron',
        body: `A neuron multiplies each input by a weight, adds everything up, adds a bias, and applies an activation function: \`y = activation(w·x + b)\`. The bias \`b\` shifts the point at which the neuron reacts.

A single neuron with a sigmoid output, and no hidden layers, is the same as logistic regression.`,
        code: {
          lang: 'python',
          src: `import numpy as np

def sigmoid(z): return 1 / (1 + np.exp(-z))

x = np.array([2.0, 3.0])
w = np.array([0.5, -0.2])
b = 0.1
print(sigmoid(w @ x + b))       # 0.5*2 - 0.2*3 + 0.1 = 0.5, so about 0.62`,
        },
      },
      {
        title: 'Layers and activations',
        body: `A dense layer connects every input to every output. With 3 inputs and 2 outputs it has 3 × 2 weights plus 2 biases: 8 parameters.

Activations make the network non-linear. Without them, any number of linear layers would collapse into one.

- ReLU: \`max(0, x)\`. The usual choice inside a network.
- Sigmoid: between 0 and 1. For a yes/no output.
- Softmax: turns a list of raw scores (logits) into probabilities that add up to 1.`,
        code: {
          lang: 'python',
          src: `def relu(z): return np.maximum(0, z)
def softmax(z):
    e = np.exp(z - z.max())
    return e / e.sum()

softmax(np.array([2.0, 1.0, 0.1]))     # about [0.66, 0.24, 0.10]`,
        },
      },
      {
        title: 'Loss: how wrong are we?',
        body: `The loss is one number that says how wrong the predictions are. Training tries to make it small.

- Mean squared error (MSE) is typical for regression.
- Cross-entropy is typical for classification. It punishes being sure and wrong.`,
        code: {
          lang: 'python',
          src: `mse = np.mean((predicted - actual) ** 2)

probs = np.array([0.66, 0.24, 0.10])
cross_entropy = -np.log(probs[0])       # correct class 0: about 0.42`,
        },
      },
      {
        title: 'Learning: gradients',
        body: `The gradient tells you how the loss changes when you change a weight. Backpropagation calculates the gradients for all weights, going backwards from the loss through the layers.

Gradient descent then takes a small step. The gradient points uphill, so you subtract it: \`w = w - lr * grad\`.

The learning rate \`lr\` is the size of the step, and the most important setting. Far too high, and the loss jumps around or explodes. Too low, and learning takes forever.`,
        code: {
          lang: 'python',
          src: `w, lr = 0.0, 0.1
for step in range(50):
    grad = 2 * (w - 3)          # derivative of (w - 3)²
    w = w - lr * grad
print(round(w, 3))              # 3.0: the minimum`,
        },
        tryIt: 'Run this with `lr = 1.1` and watch what happens to `w`.',
      },
      {
        title: 'Batches, epochs and optimisers',
        body: `The batch size is the number of examples used for one update. Mini-batches give noisier but much cheaper updates than the full dataset. One epoch is one full pass through the training data.

Adam is a popular optimiser that adapts the step size for each parameter.

Do not start with all weights at zero. The neurons in a layer would then stay identical and learn the same thing. Start with small random values.`,
      },
      {
        title: 'Common problems',
        body: `- Vanishing gradients: in deep networks, gradients can shrink towards zero, so the early layers learn very slowly. ReLU, normalisation and skip connections help.
- Overfitting: the training loss falls while the validation loss rises. Stop early, or add regularisation.
- Dropout is one such method. During training it sets random activations to zero, so the network cannot rely on single neurons.`,
        code: {
          lang: 'text',
          src: `epoch   train loss   validation loss
  1       0.90          0.92
  5       0.40          0.48
 10       0.20          0.45    <- best: stop around here
 20       0.05          0.70    <- overfitting`,
        },
      },
    ],
    mistakes: [
      'Adding the gradient instead of subtracting it.',
      'Starting with all weights at zero.',
      'Watching only the training loss.',
    ],
    recap: [
      'A neuron is a weighted sum plus a bias, then an activation.',
      'Backpropagation finds gradients, and gradient descent uses them.',
      'MSE for regression, cross-entropy for classification.',
      'Stop when the validation loss starts to rise.',
    ],
  },
  'ml/pytorch': {
    goal: 'Write and understand the PyTorch training loop.',
    steps: [
      {
        title: 'Tensors',
        body: `A tensor is an array with any number of dimensions. It can live on a GPU, which runs thousands of operations at the same time and is ideal for matrix maths.

A batch of 32 RGB images of 224 × 224 pixels has the shape \`(32, 3, 224, 224)\`: batch, channels, height, width.`,
        code: {
          lang: 'python',
          src: `import torch

device = "cuda" if torch.cuda.is_available() else "cpu"
x = torch.randn(32, 3, 224, 224)
x = x.to(device)                 # moves it to the GPU
print(x.shape)

torch.manual_seed(0)             # makes random numbers more repeatable`,
        },
      },
      {
        title: 'Automatic gradients',
        body: 'With `requires_grad=True`, PyTorch records what you do with a tensor. `backward()` then calculates the gradients and stores them in `.grad`. The parameters of a model have this switched on already.',
        code: {
          lang: 'python',
          src: `w = torch.tensor([1.0, 2.0], requires_grad=True)
loss = (w ** 2).sum()
loss.backward()
print(w.grad)            # tensor([2., 4.])
print(loss.item())       # 5.0 as an ordinary Python number`,
        },
      },
      {
        title: 'A model',
        body: `A model is a class that extends \`nn.Module\`, with the layers in \`__init__\` and the calculation in \`forward\`. Run it with \`model(x)\`, not \`model.forward(x)\`.

Convolutional networks (CNNs) slide small filters over the input. They suit images and other grid-like data.`,
        code: {
          lang: 'python',
          src: `from torch import nn

class Classifier(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
            nn.Flatten(), nn.Dropout(0.3), nn.Linear(16 * 112 * 112, 10),
        )
    def forward(self, x):
        return self.net(x)       # raw logits

model = Classifier().to(device)`,
        },
      },
      {
        title: 'The training step',
        body: `A \`DataLoader\` delivers batches. Shuffle the training data, so the model does not learn from its order.

Each step: forward pass, loss, \`backward()\`, \`optimizer.step()\`. Gradients add up by default, so call \`zero_grad()\` in every step.

\`nn.CrossEntropyLoss\` expects raw logits. It applies softmax itself, so do not add one.`,
        code: {
          lang: 'python',
          src: `from torch.utils.data import DataLoader

loader = DataLoader(train_set, batch_size=32, shuffle=True)
loss_fn = nn.CrossEntropyLoss()
optimizer = torch.optim.SGD(model.parameters(), lr=0.1)   # the tensors to update

model.train()
for images, labels in loader:
    images, labels = images.to(device), labels.to(device)
    optimizer.zero_grad()
    loss = loss_fn(model(images), labels)
    loss.backward()
    optimizer.step()`,
        },
        tryIt: 'Train on a single batch again and again. The loss should fall towards zero. If it does not, there is a bug.',
      },
      {
        title: 'Evaluating',
        body: `Some layers behave differently in training. \`model.eval()\` switches dropout off and makes batch norm use its stored statistics. \`model.train()\` switches back.

\`torch.no_grad()\` is a separate thing: it stops recording gradients, which saves memory and time.`,
        code: {
          lang: 'python',
          src: `model.eval()
correct = 0
with torch.no_grad():
    for images, labels in val_loader:
        preds = model(images.to(device)).argmax(dim=1)
        correct += (preds == labels.to(device)).sum().item()
print(correct / len(val_set))`,
        },
      },
      {
        title: 'Saving, and running out of memory',
        body: `Save the learned weights with \`state_dict()\`, not the whole object, so the file does not depend on your code's structure.

"CUDA out of memory" is the most common error. Reduce the batch size first.`,
        code: {
          lang: 'python',
          src: `torch.save(model.state_dict(), "model.pt")

model = Classifier()
model.load_state_dict(torch.load("model.pt", weights_only=True))
model.eval()`,
        },
      },
    ],
    mistakes: [
      'Forgetting `optimizer.zero_grad()`.',
      'Adding softmax before `CrossEntropyLoss`.',
      'Evaluating without `model.eval()`.',
    ],
    recap: [
      'Tensors can live on the GPU, and autograd calculates gradients.',
      'Forward, loss, backward, step, and zero the gradients each time.',
      '`train()` and `eval()` switch dropout and batch norm.',
      'Save the `state_dict()`.',
    ],
  },
  'ml/transfer': {
    goal: 'Start from a model that already knows a lot, and adapt it to your task.',
    steps: [
      {
        title: 'Why not from scratch',
        body: `Training from scratch needs huge amounts of data and computing. Transfer learning starts with a pretrained model. That pays off most when you have only a small labelled dataset.

It works because early layers learn general things. In an image network trained on ImageNet, they recognise edges and textures, which are useful for almost any picture.

The further your data is from the original, the less carries over. Going from everyday photos to X-rays is a domain shift: expect to train more layers.`,
      },
      {
        title: 'The Hugging Face Hub',
        body: `The Hub hosts models, datasets and Spaces, which are small demo apps made with tools such as Gradio or Streamlit.

Read the model card before you use a model: intended use, training data, limits and test results. Check the licence too, because some forbid commercial use.

\`pipeline\` gives you a working model in two lines. \`load_dataset\` downloads a dataset.`,
        code: {
          lang: 'python',
          src: `from transformers import pipeline
from datasets import load_dataset

classify = pipeline("sentiment-analysis")
classify("What a wonderful quest!")        # [{'label': 'POSITIVE', 'score': 0.99}]

reviews = load_dataset("imdb")
print(reviews["train"][0]["text"][:80])`,
        },
      },
      {
        title: 'Matching the input',
        body: `A pretrained model expects its input exactly as in training. Text needs the tokenizer that belongs to the model, with the same vocabulary and token numbers. Images need the same size and normalisation.

\`from_pretrained(name, num_labels=3)\` keeps the body of the model and adds a new output layer, or head, for three classes. The head starts with random weights, so it must be trained.`,
        code: {
          lang: 'python',
          src: `from transformers import AutoModelForSequenceClassification, AutoTokenizer

name = "distilbert-base-uncased"
tokenizer = AutoTokenizer.from_pretrained(name)
model = AutoModelForSequenceClassification.from_pretrained(name, num_labels=3)

batch = tokenizer(["Great!", "Not for me."], padding=True, truncation=True, return_tensors="pt")`,
        },
      },
      {
        title: 'Freeze or fine-tune',
        body: `- Feature extraction: freeze the pretrained body, so its weights stay fixed, and train only the new head. Fast, and good with little data.
- Fine-tuning: train the whole model, or its last layers, with a small learning rate. Large steps would destroy what it already knows.`,
        code: {
          lang: 'python',
          src: `for p in model.distilbert.parameters():
    p.requires_grad = False            # frozen: only the head learns`,
        },
        tryIt: 'Train once with the body frozen and once without. Compare accuracy and time.',
      },
      {
        title: 'Training with the Trainer',
        body: 'The `Trainer` class contains the training and evaluation loop. Early stopping ends the run when the validation score no longer improves.',
        code: {
          lang: 'python',
          src: `from transformers import EarlyStoppingCallback, Trainer, TrainingArguments

args = TrainingArguments(
    output_dir="out", learning_rate=2e-5, num_train_epochs=5,
    eval_strategy="epoch", save_strategy="epoch", load_best_model_at_end=True,
)
trainer = Trainer(
    model=model, args=args, train_dataset=train_data, eval_dataset=val_data,
    callbacks=[EarlyStoppingCallback(early_stopping_patience=2)],
)
trainer.train()`,
        },
      },
      {
        title: 'Keeping track',
        body: 'After ten runs, nobody remembers which settings were the best. Experiment trackers such as Weights & Biases (W&B) or MLflow record hyperparameters, metrics and artefacts such as checkpoints. You can then compare runs and repeat a good one.',
        code: {
          lang: 'python',
          src: `import mlflow

with mlflow.start_run():
    mlflow.log_params({"lr": 2e-5, "model": name, "frozen": False})
    mlflow.log_metric("val_accuracy", 0.91)
    mlflow.log_artifact("model.pt")`,
        },
      },
    ],
    mistakes: [
      'Using a tokenizer from a different model.',
      'Fine-tuning with a large learning rate.',
      'Putting a model in a product without reading its licence.',
    ],
    recap: [
      'Start from a pretrained model, especially with little data.',
      'Use the matching tokenizer and the same image preparation.',
      'Freeze the body for speed, or fine-tune gently for quality.',
      'Track every run, so you can compare and repeat.',
    ],
  },
};
