I'm a backend engineer. I spent 14 years making data move reliably from A to B, at scale, without breaking.

Then I asked a different question: what if the data itself is the threat?

Not a philosophical question. A concrete engineering one. Modern networks move hundreds of gigabytes of traffic per second, most of it encrypted. Somewhere in that stream, an attacker is brute-forcing SSH credentials, flooding an HTTP server, or exfiltrating data disguised as normal HTTPS traffic. Security tools have to find them — in real time, without being able to read most of what they're inspecting.

That's the threat hunting problem. And it's an ML problem in disguise.

## The Traditional Approach — and Why It Breaks

For years, network intrusion detection worked by writing rules. If a packet contains this byte sequence, it's malicious. Block it. This worked when traffic was unencrypted. You could read the payload, match it against known attack signatures, and act.

Then everything moved to TLS. The payload became opaque.

The security industry adapted with two approaches:

**Statistical features:** Compute summary statistics per connection — mean packet size, bytes per second, flow duration, number of packets — and feed those to a classifier. This is still the industry standard. Tools like CICFlowMeter extract 80+ features per flow. The limitation: you need careful feature engineering, and metadata can be spoofed or suppressed.

**Deep learning on raw bytes:** Skip the feature engineering. Treat the network packet as a sequence of bytes and let a neural network learn its own features. More powerful in theory. Much harder to make rigorous in practice.

## The Paper That Caught My Eye

I came across ET-BERT — "Encrypted Traffic BERT" — a 2022 paper from the Web Conference. The idea was elegant: take BERT, the transformer architecture that revolutionised NLP, and apply it to network traffic. Pretrain on 30GB of unlabeled packet captures. Fine-tune for classification tasks.

The paper reported **97.4% F1** on a 120-class application identification task. Identifying which application generated the traffic — Netflix, Spotify, YouTube, Zoom — purely from encrypted byte patterns.

That number felt important. If real, it meant something fundamental: the byte-level structure of encrypted traffic carries enough signal to classify it, even without headers, even without IPs. That would have direct implications for threat detection.

So I did what engineers do. I tried to reproduce it.

## What This Series Is About

This is a six-part series documenting what I found.

I'll be honest about what worked, what didn't, and what surprised me. The short version: the 97.4% number is partially real and partially an artifact of preprocessing choices the paper doesn't fully disclose. Disentangling those two things took most of the work — and produced more interesting findings than just verifying the original claim.

Along the way I:
- Reimplemented ET-BERT's tokenizer from scratch
- Discovered dataset leakage in the published training data
- Built a binary threat detector on CIC-IDS2017
- Found an undocumented bug in that dataset that makes reproduction fail silently
- Tested zero-shot transfer across 7 attack types
- Built explainability tools to understand what the model actually reads

None of this required a GPU cluster. Everything ran on a free Colab T4. The model has 4 million parameters. That's deliberate — I wanted to understand what's achievable at small scale before asking bigger questions.

## A Note on My Approach

I went straight to the ET-BERT paper rather than doing a broad literature survey first. That's not standard academic practice, but it's honest engineering practice: I had a specific question, I found the most relevant paper, I went deep on it.

The relevant prior work I encountered along the way: JA3/JARM fingerprinting (heuristic, brittle), FlowPrint/AppScanner (flow-level features, solid baseline), and earlier BERT-for-traffic papers that used statistical features as tokens rather than raw bytes. ET-BERT was the first to use actual byte-level tokenization at scale.

That's the landscape. Next: what I actually found when I looked inside the data.

---

**Next in this series:** [I Tried to Reproduce a 97% Accuracy Paper →](/posts/2024/12/etbert-reproducibility/)

*All code for this series is at [github.com/ManuGowda/manu.github.io](https://github.com/ManuGowda/manu.github.io). Notebooks run on free Colab T4.*
