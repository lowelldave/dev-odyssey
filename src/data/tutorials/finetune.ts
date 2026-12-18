import type { Tutorial } from '../../types';

export const FINETUNE: Record<string, Tutorial> = {
  'finetune/when-finetune': {
    goal: 'Decide between prompting, RAG and fine-tuning before you spend money on training.',
    steps: [
      {
        title: 'Three ways to adapt a model',
        body: `- Prompting: better instructions and examples. Takes minutes, costs little.
- RAG: gives the model knowledge at the time of the question.
- Fine-tuning: continues the training on your examples, and so changes the model's behaviour.

A fourth, training a large model from scratch, costs enormous sums and is almost never needed for an app.`,
      },
      {
        title: 'The order to try',
        body: `1. Prompting, with clear instructions and a few examples.
2. RAG, if the model lacks knowledge. Answers from your product docs belong here.
3. Fine-tuning, if the behaviour is still not consistent enough.`,
        code: {
          lang: 'text',
          src: `Wrong facts, or missing company knowledge?   -> RAG
Wrong tone or format, now and then?          -> a better prompt, more examples
Still inconsistent, with thousands of calls? -> fine-tuning
Prompt is long and expensive on every call?  -> fine-tuning can shorten it`,
        },
      },
      {
        title: 'What fine-tuning is good at',
        body: `- A consistent style or brand voice.
- A fixed format.
- A narrow task, such as sorting messages into 12 categories. Here a small tuned model can match a large one, at lower cost and delay.
- Shorter prompts, because the behaviour is built in.

It is a poor way to teach facts. They go out of date, and the model can still hallucinate.`,
      },
      {
        title: 'Data decides',
        body: `A few hundred clean, consistent examples beat thousands of messy ones. Each one shows the input and exactly the answer you want.

If you use customer conversations, check the consent and your privacy rules first, and remove personal data.`,
        code: {
          lang: 'json',
          caption: 'train.jsonl (one example per line)',
          src: `{"messages": [{"role": "user", "content": "Where is my order?"}, {"role": "assistant", "content": "Let's find it, traveller! Please send me your order number."}]}
{"messages": [{"role": "user", "content": "I want a refund."}, {"role": "assistant", "content": "Of course, traveller. Which item did not please you?"}]}`,
        },
        tryIt: 'Write ten examples in the voice of a brand you like. Would two people agree that they sound the same?',
      },
      {
        title: 'Baseline first',
        body: `Measure the best prompt you have before training. Without that baseline, you cannot tell whether fine-tuning improved anything.

Keep a separate evaluation set. Scores on training examples are too good, because the model has seen them. If evaluation examples also appear in the training data, the set is contaminated. Great training results with worse behaviour on new input mean overfitting.`,
        code: {
          lang: 'python',
          src: `import random

random.seed(0)
random.shuffle(examples)
held_out, train = examples[:100], examples[100:]
assert not {e["input"] for e in held_out} & {e["input"] for e in train}     # no overlap

print("prompt only:", evaluate(base_model, held_out))
print("fine-tuned: ", evaluate(tuned_model, held_out))`,
        },
      },
      {
        title: 'The full cost, and two relatives',
        body: `Compare all the costs: preparing data, training, evaluation, hosting and upkeep. When a better base model appears, you may have to repeat the work for it.

- Distillation: a small model learns to imitate a large one. Check that the licence or terms allow it.
- Preference tuning, such as DPO: the model learns from pairs of a preferred and a rejected answer. Useful when "better" is easier to show than to describe.`,
        code: {
          lang: 'json',
          caption: 'one preference pair',
          src: `{"prompt": "Explain recursion.", "chosen": "A function that calls itself on a smaller problem...", "rejected": "Recursion is when recursion happens."}`,
        },
      },
    ],
    mistakes: [
      'Fine-tuning to add facts that change.',
      'Starting to train without a baseline.',
      'Letting evaluation examples slip into the training data.',
    ],
    recap: [
      'Prompting first, RAG for knowledge, fine-tuning for behaviour.',
      'Clean, consistent examples matter more than many.',
      'Keep a held-out set, and compare with the baseline.',
      'Count the upkeep, not only the training.',
    ],
  },
  'finetune/lora': {
    goal: 'Fine-tune a large model on a single GPU with small adapters.',
    steps: [
      {
        title: 'The idea of LoRA',
        body: `Full fine-tuning updates every weight. It needs memory for the weights, the gradients and the optimiser's state of each one.

LoRA freezes the model and trains small extra matrices, called adapters. Usually that is a small fraction, often under 1% of the parameters. The result is a file of some megabytes that you can swap: one base model, many adapters.`,
        code: {
          lang: 'text',
          src: `output = W·x + scale · B·(A·x)
         ^frozen         ^trained: two small matrices of rank r

W: 4096 × 4096       = 16.8 million weights
A + B with r = 16    = 4096 × 16 × 2 = 131,000 weights`,
        },
      },
      {
        title: 'QLoRA',
        body: `Quantisation stores weights with fewer bits. With 4 bits instead of 16, each takes a quarter of the memory, at a small loss of quality.

QLoRA loads the base model in 4 bits, freezes it, and trains LoRA adapters on top. That is how a model with 7 or 8 billion parameters fits on one consumer GPU.`,
        code: {
          lang: 'python',
          src: `import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig

name = "Qwen/Qwen2.5-7B-Instruct"
tokenizer = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(
    name, device_map="auto",
    quantization_config=BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_compute_dtype=torch.bfloat16),
)`,
        },
      },
      {
        title: 'The data',
        body: `Supervised fine-tuning (SFT) uses an instruction dataset: pairs of prompt and answer. Accurate, varied examples of the behaviour you want matter most.

Apply the model's own chat template. It adds the special tokens for the roles that the model was trained with. The loss is usually calculated only on the assistant's answer, because that is what it should learn to write.`,
        code: {
          lang: 'python',
          src: `example = [
    {"role": "user", "content": "Where is my order?"},
    {"role": "assistant", "content": "Let's find it, traveller!"},
]
print(tokenizer.apply_chat_template(example, tokenize=False))
# <|im_start|>user
# Where is my order?<|im_end|> ...`,
        },
      },
      {
        title: 'Training',
        body: `The \`peft\` library provides LoRA and similar methods. TRL's \`SFTTrainer\` runs the supervised training.

The rank \`r\` sets the size of the adapter, and so its capacity. 8 to 32 is a common start.`,
        code: {
          lang: 'python',
          src: `from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

trainer = SFTTrainer(
    model=model,
    train_dataset=train_data,
    eval_dataset=val_data,
    peft_config=LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, task_type="CAUSAL_LM"),
    args=SFTConfig(output_dir="adapter", num_train_epochs=3, learning_rate=2e-4, eval_strategy="epoch"),
)
trainer.train()
trainer.save_model("adapter")       # only the adapter: a small file`,
        },
        tryIt: 'Train on 200 examples on a free cloud GPU, and note the size of the saved adapter.',
      },
      {
        title: 'What to watch',
        body: `- Overfitting: the validation loss rises while the training loss falls. Stop earlier, or add data.
- Catastrophic forgetting: the model gets better at your task and loses other abilities. Mixing in some general examples helps.

Then compare the tuned model with the base model on examples it has not seen. Include some ordinary questions, to notice forgetting.`,
      },
      {
        title: 'Using the adapter',
        body: 'Load the base model and put the adapter on top, or merge the two. After merging you serve one ordinary model, with no extra work for the adapter.',
        code: {
          lang: 'python',
          src: `from peft import PeftModel

base = AutoModelForCausalLM.from_pretrained(name, torch_dtype="auto")
tuned = PeftModel.from_pretrained(base, "adapter")

merged = tuned.merge_and_unload()
merged.save_pretrained("my-model")
tokenizer.save_pretrained("my-model")`,
        },
      },
    ],
    mistakes: [
      `Training with a different chat format from the model's own.`,
      'Choosing a very high rank for a small dataset.',
      'Checking only the new task and missing what the model forgot.',
    ],
    recap: [
      'LoRA trains small adapters and freezes the base.',
      'QLoRA adds a 4-bit base model, so it fits on one GPU.',
      'Use the chat template, and good, varied examples.',
      'Compare with the base model on held-out data.',
    ],
  },
  'finetune/local': {
    goal: 'Run open models on your own hardware, and know when that makes sense.',
    steps: [
      {
        title: 'Why local',
        body: `- Privacy: your data stays on your hardware.
- Control: no price per call, no change you did not choose.

The price is work: updates, monitoring, scaling and security are yours. And a small local model can do less than the best hosted ones.

Open-weight means that you can download the weights. It does not mean you may do anything with them. Read the licence and the terms of use before commercial use.`,
      },
      {
        title: 'Ollama',
        body: `Ollama runs open models with one command. It also offers an HTTP API on your machine, so your code can call the model like any web service.

Many local servers also have an OpenAI-compatible endpoint. Existing client code then often needs only another base URL.`,
        code: {
          lang: 'shell',
          src: `ollama run llama3.2                 # downloads it, then opens a chat

curl http://localhost:11434/api/chat -d '{
  "model": "llama3.2",
  "messages": [{ "role": "user", "content": "Name three swords." }],
  "stream": false
}'

# OpenAI-compatible base URL:  http://localhost:11434/v1`,
        },
        tryIt: 'Run a small model, ask it five questions from your own work, and note which answers you would accept.',
      },
      {
        title: 'Will it fit?',
        body: `Memory is usually the limit: the graphics card's VRAM, or RAM if you run on the processor. The weights need about parameters × bits ÷ 8, plus room for the context.

Larger models can do more, but need more memory and are slower. A GPU is far faster than a CPU, because it runs many matrix operations in parallel.`,
        code: {
          lang: 'python',
          src: `def weights_gb(billions, bits):
    return billions * bits / 8

print(weights_gb(8, 16))      # 16.0 GB
print(weights_gb(8, 4))       #  4.0 GB: fits on a laptop
print(weights_gb(70, 4))      # 35.0 GB: does not`,
        },
      },
      {
        title: 'Quantised files',
        body: `llama.cpp is the engine that made this possible on ordinary computers. Its file format is GGUF, for quantised models.

The name shows the strength: \`Q4_K_M\` uses about 4 bits, \`Q8_0\` about 8. Fewer bits save memory and run faster, but cost some quality. Four bits is a common compromise; below that, the loss becomes noticeable.`,
        code: {
          lang: 'shell',
          src: `llama-cli -m model-Q4_K_M.gguf -p "Write a haiku about dragons" -ngl 99    # -ngl: layers on the GPU`,
        },
      },
      {
        title: 'Serving many users',
        body: `For many users at once, use a server such as vLLM or TGI on a GPU.

- The KV cache stores the attention keys and values of earlier tokens, so they are not calculated again. It grows with every token, which is why long contexts need more memory.
- PagedAttention, in vLLM, manages that cache in small blocks, so little is wasted.
- Continuous batching lets new requests join the running batch as soon as others finish.

Batching raises the total number of tokens per second, but a single request may wait a little longer.`,
        code: {
          lang: 'shell',
          src: `pip install vllm
vllm serve Qwen/Qwen2.5-7B-Instruct --max-model-len 8192
# then call http://localhost:8000/v1/chat/completions`,
        },
      },
      {
        title: 'Choose with your own tests',
        body: 'Public leaderboards measure general tasks, perhaps not yours. Take thirty real examples, run them through two or three models, and compare quality, speed and memory with a hosted model.',
        code: {
          lang: 'python',
          src: `for name in ["llama3.2", "qwen2.5:7b", "gemma3:4b"]:
    start = time.time()
    passed = sum(check(ask_local(name, c["input"]), c["expected"]) for c in cases)
    print(name, f"{passed}/{len(cases)}", f"{time.time() - start:.0f}s")`,
        },
      },
    ],
    mistakes: [
      'Picking a model by its leaderboard rank alone.',
      'Forgetting memory for the context when you plan hardware.',
      'Assuming that open weights means free for any use.',
    ],
    recap: [
      'Ollama and llama.cpp run quantised GGUF models on a laptop.',
      'Memory decides which model fits: parameters × bits ÷ 8, plus context.',
      'vLLM serves many users through continuous batching.',
      'You gain privacy and control, and take on the operations.',
    ],
  },
};
