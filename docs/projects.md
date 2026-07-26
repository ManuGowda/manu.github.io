## Threat Hunting with Transformers

**2024–2025 · ML · Network Security · Reproducibility**

Can a small transformer detect network attacks from encrypted payload bytes alone — no IP addresses, no ports, no TCP metadata? I built the answer from scratch after finding that the published 97% accuracy number didn't hold up under scrutiny.

A full research cycle: reproduced ET-BERT (Web Conference 2022), found dataset leakage, rebuilt the preprocessing pipeline from the ground up, trained on CIC-IDS2017, and ran zero-shot transfer experiments across seven attack types. Then built explainability tooling — Integrated Gradients and Attention Rollout — to understand what the model was actually reading.

**Key findings:**

- ET-BERT's released data leaks server IPs — masking 5 token positions drops accuracy 26 points; honest payload-only number is **94.4%**, not 97.4%
- Binary benign/malicious detection: **99.87% F1** on clean deduplicated split, payload bytes only, zero train/test overlap
- **Protocol boundary governs transfer** — HTTP attacks generalise perfectly (F1=1.000), FTP/SSH fail completely (F1=0.000) without retraining
- CIC-IDS2017 has an undocumented NAT issue: documented attacker IP `205.174.165.73` never appears in the PCAP; the correct filter is `172.16.0.1`
- TLS mimicry attacks remain a persistent blind spot — by design indistinguishable from legitimate slow HTTPS connections

**Stack:** Python · PyTorch · TinyBERT (4M params) · scapy · CIC-IDS2017 · CSTNET-TLS 1.3 · Colab T4

[SERIES →](#writing) [GITHUB →](https://github.com/ManuGowda)

---

## Femsure — Insurance Platform

**2026–present · Founding Engineer**

Joined as the founding engineer with a prototype and no documentation. Rebuilt it into production independently.

The complexity stemmed primarily from the data. German insurers publish benefits in no standard format — PDFs, marketing copy, quarterly updates with no notice. I built a multi-step agentic extraction pipeline — prompt-engineered to classify German insurance content against a 54-category benefit ontology — across 90+ insurers, with structured JSON outputs validated against a strict schema, turning unstructured HTML into a structured, queryable knowledge base.

On top of that I built a RAG chatbot combining pgvector semantic search with pg_trgm fuzzy matching — so "Zahnarzt" and "dental" resolve to the same records. Every insurer–benefit pair is fully structured — coverage, limits, age constraints, bilingual — with an evaluation layer built in: retrieval quality metrics, LLM output ratings, and unanswerable-query tracking with confidence scores, so knowledge gaps are measurable, not invisible.

The rest of the stack (Fastify, Prisma, PostgreSQL, React, RBAC) I delivered without a handover. That part was just work.

**Stack:** TypeScript · Python · Fastify · Prisma · PostgreSQL · pgvector · LangChain · React · AWS · Docker

---

## Pass App — Financial Infrastructure Platform

**2024–2025 · Senior Staff Engineer**

Pass App is an AI-enabled crypto finance platform — trade, earn, and discover alpha with your personal onchain copilot. Built across the AI layer, transaction infrastructure, and DevSecOps pipeline on a 9-service TypeScript microservices backend.

The hard problem was personalised AI companions. Crypto is a domain where a generic chatbot gives wrong answers and users notice immediately. Designed 6 distinct agents — each with a structured persona, communication style, and domain knowledge scope. Users pick their agent; the system captures their risk tolerance and investment timeframe as preference signals, enforces per-user message limits through Redis, and keeps LLM costs bounded without touching the hot path. Prompt engineering and structured output validation were part of the job, not an afterthought.

Gasless transactions depend on a Biconomy Paymaster staying funded on every chain. Built an automated replenishment loop — reads reserves on-chain, diffs against thresholds, tops up from a vault. No manual intervention. No outages.
Security is non-negotiable in fintech. Every transaction is screened before signing with Blockaid — catching malicious contracts at the edge. SonarQube runs as the first CI gate; pnpm audit blocks any high-severity dependency before a build touches production.

The resilient infrastructure — multi-service deployments on AWS ECS, Kubernetes for the API gateway, Sentry for real-time error tracking, k6 load tests against staging, and Filebeat shipping logs to ELK — was built to run without babysitting.

**Stack:** TypeScript · Node.js · Moleculer · NATS · Redis · PostgreSQL · Biconomy (ERC-4337) · LiFi · Moralis · Blockaid · AWS ECS · Kubernetes · Docker · GitHub Actions · SonarQube · Sentry
