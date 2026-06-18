Training TinyBERT on the clean CIC-IDS2017 binary dataset — benign Monday traffic versus Hulk DoS Wednesday traffic, payload-only, no headers — produced 99.87% macro F1.

My first reaction was suspicion. I'd seen 99%+ before on CSTNET, and that number was partially wrong.

## Why High Accuracy Is a Warning Sign

In ML security research, very high accuracy almost always has one of three causes:

1. **The task is genuinely easy** — the classes are so structurally different that any reasonable model separates them perfectly
2. **Dataset leakage** — train and test overlap, or the model learns a shortcut that wouldn't generalise
3. **Both**

The right response is not to celebrate. The right response is to investigate which of these is true.

## The Deduplication Check

Hulk DoS generates thousands of HTTP GET requests with randomized parameters. After tokenization to 128 bigram tokens, many of these produce the exact same sequence — the randomization doesn't vary enough to change the fixed-length token window.

I checked: 14.6% of test sequences appeared verbatim in the training set. That's a meaningful overlap. A model that memorizes training sequences would score 14.6% of test samples "correctly" without learning anything.

**Fix:** deduplicate across all three splits before re-splitting. Removes all identical sequences, then re-splits from scratch.

After deduplication, accuracy: **99.87%.**

The leakage wasn't inflating the number. The task is genuinely easy — not because of shortcuts, but because Hulk DoS produces a very distinctive byte pattern.

## Why Hulk DoS Is Easy

Decoding the first 20 bytes of a malicious sample:

```
GET /?QKULNB=SOTGXN HTTP/1.1\r\nAccept-Enc...
```

That `GET /?<RANDOM>` structure is Hulk's signature. Every request has the same structure: an HTTP GET to a random URL with a random query string. At the byte level, the `GET /` prefix is identical across all Hulk requests, and the surrounding structure repeats.

A benign OCSP request looks like:

```
POST / HTTP/1.1\r\nHost: ocsp.digicert.com\r\n...
```

Different method (`POST` vs `GET`), real hostname, no random query string. A 4M parameter transformer trained on 6,000 examples learns this distinction in epoch 2.

## Zero-Shot Transfer: What the Model Actually Learned

The more interesting experiment: train on Hulk DoS, test on attack types the model has never seen.

| Attack | Protocol | Zero-Shot F1 | Verdict |
|---|---|---|---|
| Slowloris | HTTP slow | 1.000 | ✓ Transfers perfectly |
| GoldenEye | TLS flood | 0.997 | ✓ Transfers well |
| Slowhttptest | TLS mimicry | 0.610 | ~ Partial |
| FTP-Patator | FTP brute force | 0.000 | ✗ Complete failure |
| SSH-Patator | SSH brute force | 0.002 | ✗ Complete failure |
| Web Attacks/SQL | HTTP | 0.022 | ✗ Fails |

**The pattern is protocol boundary.** Slowloris and Hulk both use HTTP — the model generalises. GoldenEye uses TLS but the connection burst pattern differs visibly from legitimate HTTPS browsing. FTP and SSH use completely different binary protocols — the model has no basis for generalisation.

Slowhttptest is the most important failure. It sends syntactically valid HTTPS requests, just very slowly. At the byte level, a slow-but-valid TLS handshake is identical to a legitimate slow connection. The model can't distinguish them.

**This is the fundamental limit of payload-only classification:** attacks designed to mimic legitimate traffic can evade it by definition.

## After Retraining with New Protocols

Adding FTP, SSH, and web attack samples to training:

| Attack | Before | After |
|---|---|---|
| FTP-Patator | 0.000 | 1.000 |
| SSH-Patator | 0.002 | 1.000 |
| Web Attacks/SQL | 0.022 | 0.850 |
| Hulk (original) | 1.000 | 1.000 |
| Slowloris (original) | 1.000 | 0.999 |
| Slowhttptest | 0.610 | 0.674 |

No catastrophic forgetting. The model holds multiple protocol patterns simultaneously. Slowhttptest improves slightly but remains the persistent blind spot.

The lesson for deployment: you can expand coverage incrementally. But mimicry attacks require a different approach — behavioral features, pretraining, or explicit TLS fingerprinting.

---

**Next in this series:** [Multi-Class and the Data Insufficiency Problem →](/posts/2025/03/multiclass-expansion/)

**Previous:** [Building the Dataset: CIC-IDS2017 and the NAT Bug →](/posts/2025/01/cic-ids2017-dataset/)
