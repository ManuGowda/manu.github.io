After the CSTNET leakage discovery, I needed a fresh dataset to test payload-only classification on a genuinely different problem: detecting attacks, not classifying applications.

CIC-IDS2017 is one of the most widely cited intrusion detection datasets. Published by the Canadian Institute for Cybersecurity, it contains five days of network traffic captured in a controlled lab environment. Monday is entirely benign. Tuesday through Friday contain documented attacks in specific time windows — brute force, DoS, web attacks, port scans, botnets.

The documentation is clear. Attack traffic comes from a Kali Linux machine at IP `205.174.165.73`. Victims are in the `192.168.10.0/24` subnet.

I filtered by that IP. Zero packets.

## The NAT Bug

For about two hours I assumed I'd misconfigured the filter. Checked the PCAP format. Rechecked the IP. Re-read the documentation. The documentation was consistent.

Then I printed the source IP of the first 20 packets with TCP payload during the documented attack window. Every single one had source IP `172.16.0.1`.

The PCAP was captured **inside the victim network**. The external attacker at `205.174.165.73` reaches the victims through a NAT gateway. Inside the capture, that external IP is translated to the gateway's internal address: `172.16.0.1`.

The CIC documentation describes the external network topology — what the attacker's machine is. The PCAP captures the internal topology — what the network sees. They're different. The documentation never mentions this.

**If you filter CIC-IDS2017 by the documented attacker IP, you find zero attack packets.** Anyone following the paper to reproduce standard results on this dataset hits this silently. The filter succeeds (no error), returns nothing, and you assume either the attacks weren't captured or your filter is wrong.

The fix is one line:

```python
ATTACKER_IP = '172.16.0.1'   # NOT '205.174.165.73' as documented
```

## The Preprocessing Pipeline

With the filter fixed, I built a streaming preprocessing pipeline using scapy's `PcapReader` — essential for 13 GB files that won't fit in RAM.

The pipeline has three stages:

**Stage 1: Filter by time window and IP.** Wednesday's PCAP contains both benign and malicious traffic. The attack windows are documented with exact timestamps. I streamed the file packet by packet, keeping only packets within documented attack windows from the attacker IP, or packets outside those windows (benign).

**Stage 2: Strip headers.** For each TCP packet, compute the exact byte offset where application payload begins — IP header length (variable, 20–60 bytes) plus TCP header length (variable, 20–60 bytes). Everything before that offset is dropped.

**Stage 3: Tokenize.** Sliding-window bigrams: each consecutive byte pair becomes one token. Prepend `[CLS]`, append `[SEP]`, pad to 128 tokens.

The verification step that caught a near-miss: decode the first 5 tokens of a sample back to ASCII. For HTTP traffic they should read `GET /` or `POST /` or `HTTP/`. If they read `45 00` — that's an IPv4 header. Strip more.

## What the Data Looks Like

After preprocessing, a malicious Hulk DoS BURST starts with:

```
47 45 54 20 2f — G E T   /
```

A benign OCSP request starts with:

```
50 4f 53 54 20 — P O S T  
```

Both are HTTP. The difference that matters is structural — Hulk generates randomized query strings at high volume, while real OCSP requests have predictable hostname patterns. A byte-level tokenizer should capture this.

## Dataset Composition

| Split | Rows | Benign | Malicious |
|---|---|---|---|
| Train | 6,161 | 3,080 | 3,081 |
| Valid | 770 | 385 | 385 |
| Test | 771 | 386 | 385 |

Balanced 50/50. Zero sequence overlap between splits after deduplication. 

The deduplication step matters more than it sounds: Hulk DoS generates thousands of structurally identical requests. After tokenization, many produce the exact same 128-token sequence. Without deduplication, a naive random split puts the same sequence in both train and test — inflating test accuracy. With deduplication, 14.6% of what appeared to be distinct samples turned out to be duplicates. Removing them first, then splitting, is the right order.

---

**Next in this series:** [Binary Classification: 99.87% and Why I Was Suspicious →](/posts/2025/02/binary-classification/)

**Previous:** [I Tried to Reproduce a 97% Accuracy Paper →](/posts/2024/12/etbert-reproducibility/)
