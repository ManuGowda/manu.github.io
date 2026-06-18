The ET-BERT paper claimed 97.4% F1 on a 120-class encrypted application identification task. I loaded the released training data and immediately noticed something wrong.

The first row of the training file, decoded from the tokenized format:

```
Source IP:      142.250.204.97  ← a Google server IP
Destination IP: 192.168.50.9    ← a private LAN address
```

That's a problem. The paper claims to strip identifying information. The released data doesn't.

## The Tokenizer and the Leakage

ET-BERT uses a sliding-window byte-pair tokenizer. Each consecutive pair of bytes in a packet becomes a token. Vocabulary: 65,536 bigrams. The paper's preprocessing script (`dataset_generation.py`) strips the first 76 hex characters of each packet — 38 bytes — which should remove the Ethernet header, IP header, and TCP port numbers.

The released TSV files didn't match. They contained unstripped Ethernet headers and real server IP addresses. The discrepancy was between the code and the data.

To measure the impact, I designed an ablation experiment: mask specific byte regions at inference time and measure how much accuracy drops. Same model, same test set, different bytes zeroed out.

| Bytes Masked | Test Accuracy | Drop | What This Tells Us |
|---|---|---|---|
| Nothing (baseline) | 98.80% | — | Full shortcut information available |
| Source IP (tokens 26–30) | 72.40% | −26.4% | Model was reading server IPs to classify apps |
| TCP flags/window (46–50) | 93.60% | −5.2% | OS fingerprinting via TCP stack behaviour |
| Both IP + TCP flags | 88.80% | −10.0% | Two leaks closed together |
| Full L2+L3+L4 strip (54 bytes) | 94.40% | −4.4% | Honest payload-only number |

**The model wasn't classifying encrypted traffic. It was classifying which server's IP the traffic came from.**

Masking just 5 token positions (source IP) caused a 26-point accuracy drop. The model's headline performance was built on a shortcut that wouldn't be available in any real deployment scenario — you can't identify Netflix from Google by IP if you're trying to classify encrypted traffic that's already on your network.

## The Two Leaks

**Leak 1: Source IP.** In the CSTNET-TLS 1.3 dataset, different application classes correspond to different servers. YouTube traffic comes from Google IPs. Spotify from Akamai. Netflix from Netflix CDN. The IP address alone is sufficient to classify the application — without reading a single byte of payload.

**Leak 2: TCP flags and window size.** After masking IPs, there was still a 5-point contribution from TCP flags, window size, and checksum (bytes 46–50). Different operating systems and applications configure their TCP stacks differently. This is OS/application fingerprinting — a real technique, but not what "encrypted traffic classification" should mean.

## What the Honest Number Is

After stripping the entire Ethernet + IP + TCP header stack (all 54 bytes), leaving only application-layer payload:

**94.4% accuracy on 5 classes.**

That's 4 points below the published number with the paper's own preprocessing, and further below the 97.4% headline. But it's not nothing — real signal exists in the encrypted bytes themselves. The byte-level structure of a TLS handshake from Netflix genuinely differs from one from Spotify.

The finding isn't that ET-BERT is fraudulent. The authors probably didn't notice the leakage — it's easy to miss when you're building a pipeline and the numbers look good. The finding is that the number is partially real and partially a metadata shortcut, and you need ablation experiments to tell them apart.

## Building a Clean Methodology

This experience set the methodology for everything that followed. Every experiment I ran on new data applied the same scrutiny:

1. Strip all of L2, L3, and L4 before tokenizing
2. Verify the strip worked by decoding the first few tokens (they should be application bytes, not IP headers)
3. After training, ablate by masking token regions to confirm no residual leakage
4. Deduplicate sequences before splitting to prevent train/test overlap

The second and third points in particular caught things I would have missed if I'd just trusted the pipeline.

---

**Next in this series:** [Building the Dataset: CIC-IDS2017 and the NAT Bug →](/posts/2025/01/cic-ids2017-dataset/)

**Previous:** [Why I Started: The Threat Hunting Problem →](/posts/2024/11/threat-hunting-why-i-started/)
