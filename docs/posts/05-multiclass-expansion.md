Binary classification — benign vs. malicious — is useful but limited. A deployed system wants to know not just "is this an attack" but "what kind of attack is this?" Different attack types warrant different responses.

This post covers the multi-class expansion: training TinyBERT to distinguish attack categories rather than just flagging malicious traffic.

## Option A: 3 Classes

**Classes:** Benign (0), DoS (1), Brute Force (2)

DoS class: Hulk, Slowloris combined. Brute Force class: FTP-Patator, SSH-Patator combined. Balanced to ~3,000 samples per class.

**Result: Test accuracy 100.00%, macro F1 = 1.000.**

Perfect separation. DoS attacks produce high-volume HTTP bursts with distinctive short payloads. Brute force attacks use FTP command sequences or SSH handshakes. They are byte-level distinct — different protocols, different structures, different token distributions. A small transformer separates them trivially.

The 3-class result actually beats binary. With binary (benign vs. everything), the model has to draw one boundary that covers all attack types simultaneously. With 3 classes, each class has a tighter, more coherent definition. Cleaner boundaries.

## Option B: 4 Classes

**Classes:** Benign (0), DoS (1), Brute Force (2), Web/SQL (3)

The professor's hypothesis to test: does adding more classes lower or raise performance? The threshold of interest: macro F1 below 0.90 — investigate why.

**Initial attempt — balanced to minimum class size:** macro F1 = 0.125. Total dataset: 70 rows.

The problem: Web/SQL had only 22 unique tokenized BURSTs after deduplication. Balancing to the minimum class size brought every class down to 17–18 training samples. 17 examples is not enough to train a class in a 4M parameter model.

**Fixed attempt — cap large classes at 500, keep all 22 Web/SQL samples:**

| Class | Test F1 |
|---|---|
| Benign | 0.960 |
| DoS | 0.971 |
| Brute Force | 1.000 |
| Web/SQL | 0.000 |
| **Macro average** | **0.733** |

Macro F1 = 0.733 — below the 0.90 threshold. Investigation confirmed: Web/SQL F1 = 0.000. The model never predicts Web/SQL. With 17 training samples vs. 400 for every other class, it learns to classify the three well-represented classes and treats the sparse fourth class as noise.

## Why Web/SQL Is Hard to Collect

The Thursday web attack window in CIC-IDS2017 ran for 83 minutes and produced 179 raw BURSTs. After deduplication: 22 unique sequences.

Two reasons for the sparsity:

**Short window + targeted attacks.** SQL injection and XSS are targeted, not volumetric. Unlike Hulk DoS (thousands of requests per minute), web attacks produce tens of carefully crafted requests. Short window, sparse data.

**HTTPS.** Many web attack flows used HTTPS. After stripping all headers including the TLS layer, the payload is encrypted application data — indistinguishable from legitimate HTTPS from a byte perspective. The 22 samples that survived are the subset where the attack operated over cleartext HTTP.

## What This Means

The 4-class result drops below the 0.90 threshold, but the reason is data collection, not model limitation. The three data-rich classes all perform at 0.96–1.000 F1 individually.

The fix is straightforward: collect more web attack traffic, or use a dataset with longer web attack capture windows. CICIDS2018 has more diverse web attack coverage. Alternatively, for HTTPS web attacks, payload-only classification may be inherently insufficient — you'd need TLS fingerprinting or behavioral features to distinguish legitimate HTTPS from malicious HTTPS.

**The summary table:**

| Model | Classes | Macro F1 | Notes |
|---|---|---|---|
| Binary (original, Hulk only) | 2 | 0.999 | Clean dedup split |
| Binary (augmented, all attacks) | 2 | 0.930 | All protocols in training |
| 3-class | 3 | 1.000 | Protocol-distinct classes |
| 4-class | 4 | 0.733 | Web/SQL: 22 samples |

Binary → 3-class improves. Adding a 4th class with insufficient data degrades. The lesson: class count matters less than data sufficiency per class.

---

**Next in this series:** [Explainability: What Is the Model Actually Reading? →](/posts/2025/05/explainability/)

**Previous:** [Binary Classification: 99.87% and Why I Was Suspicious →](/posts/2025/02/binary-classification/)
