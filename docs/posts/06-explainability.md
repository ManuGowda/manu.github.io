Feature-based classifiers are easy to explain. A Random Forest trained on CICFlowMeter features tells you: "Flow Bytes/s contributed 0.34 to this prediction." You can point at the feature, explain what it measures, and tell a security analyst what to look for.

Raw byte classifiers don't have named features. Token 4,789 is bytes `0x4745` — which is `GE` in ASCII — which is the start of `GET`. That connection between "token 4,789 mattered" and "the model read the HTTP method" requires a mapping that doesn't come automatically.

Two methods bridge this gap: Integrated Gradients and Attention Rollout.

## Method 1: Integrated Gradients

Integrated Gradients (IG) answers: **which token positions most influenced this specific prediction?**

The method: create a path of inputs from an all-PAD baseline to the actual input, compute gradients at each step, average them, multiply by the input-baseline difference. The result is an attribution score per token position. High score = the model's output changed substantially when this token was present.

IG is mathematically principled — it satisfies the completeness axiom, meaning attributions sum to the actual prediction difference. It's the right method for a technical audience or a report.

## Method 2: Attention Rollout

Attention Rollout answers: **where does the model look when forming its classification vector?**

The method: extract attention weight matrices from each transformer layer (averaged across heads), add a residual identity connection, multiply across layers. The `[CLS]` row of the final product shows how much each token contributed to the classification representation.

Attention Rollout is faster and more visual than IG, but theoretically weaker — high attention doesn't always equal high importance. Use it for presenting to a non-ML audience.

## What the Model Actually Reads

The chart below shows Attention Rollout for four samples, with each token region annotated with the corresponding protocol field.

![Attention Rollout — annotated with protocol fields](../assets/images/attention_rollout_annotated.png)

Reading the chart sample by sample:

**Benign (Monday HTTP POST):** Attention drops sharply after position 5. The model reads `POST /` and `HTTP/1.1` — that's enough to classify as benign. The `Host: ocsp.digicert.com` region provides additional confirmation, but the decision is mostly made in the first few tokens.

**Hulk DoS (HTTP GET flood):** Sustained high attention across positions 1–13, covering `GET /?RANDOM HTTP/1.1`. Then a hard cutoff to white — the PAD region. The Hulk payload was only ~13 bytes; the remaining 115 tokens in the 128-token window are padding, which the model correctly ignores (attention mask sets their weight to zero).

**FTP-Patator (brute force):** Two distinct spikes. The first covers the FTP server banner (`220 FTP Server ready`). The second, sharper spike lands on the `USER` command at position ~22 and the `PASS` command at position ~35. The model is tracking the FTP authentication handshake — both command tokens together are what distinguishes brute force from legitimate FTP.

**SSH-Patator (brute force):** Nearly flat across most positions, with one very sharp spike at position ~20. That position corresponds to the OpenSSH version string (`OpenSSH_8.9p1`). The model fires on one distinctive byte pattern and that's sufficient for classification.

## The One-Sentence Story Per Attack

These four patterns summarise what the model learned:

- **Benign:** reads HTTP method in first 3 tokens, mostly decided
- **Hulk DoS:** reads GET /?RANDOM across 13 tokens, then ignores PAD
- **FTP-Patator:** fires on USER command and again on PASS command — two spikes
- **SSH-Patator:** single spike at the OpenSSH version string (~position 20)

Each attack has a distinct attention fingerprint. Not because we told the model what to look for — because the byte patterns in each protocol are genuinely different, and the model found them.

## What This Means for Security Analysts

The explainability maps directly to protocol knowledge a security analyst already has:

- If you see concentrated attention on `GET /?<RANDOM>` in the first 13 tokens → Hulk-style HTTP flood
- If you see two distinct spikes at FTP command positions → credential stuffing via FTP
- If you see a single spike at a version string position → protocol handshake fingerprinting (SSH, SMTP, FTP all have version strings)

This is the bridge between "the model predicted malicious" and "here's specifically what it saw."

## Partial Header Experiment

One additional experiment: instead of stripping all 54 bytes of headers, strip only source IP, destination IP, source port, and destination port — but keep TCP flags, window size, checksum, and TLS record headers. Does this extra metadata help?

Result: **no meaningful change** in accuracy (within 0.5 percentage points).

The payload bytes alone are sufficient. The TCP/TLS metadata between the port numbers and the application payload carries no additional discriminative information for this task. This is consistent with what we know from the CSTNET ablation: the signal is in the protocol structure of the application layer, not in the transport layer metadata.

---

## Series Summary

Six posts. One question answered in layers:

| Post | Finding |
|---|---|
| 1 | Why this problem matters for real threat detection |
| 2 | ET-BERT's 97.4% is 94.4% after removing metadata shortcuts |
| 3 | CIC-IDS2017 has a silent NAT bug that makes filtering fail |
| 4 | 99.87% F1 binary detection, validated; protocol boundary governs transfer |
| 5 | 3-class: perfect; 4-class: data insufficient, not model limitation |
| 6 | Model reads protocol structure; explainability maps to analyst knowledge |

**The core finding:** payload-only transformer classification works for attacks with distinctive byte patterns. It fails on attacks designed to mimic legitimate traffic. Protocol boundary is the transfer boundary. Data sufficiency per class matters more than class count.

**Code:** [github.com/ManuGowda/manu.github.io](https://github.com/ManuGowda/manu.github.io)

---

**Previous:** [Multi-Class Expansion →](/posts/2025/03/multiclass-expansion/)
