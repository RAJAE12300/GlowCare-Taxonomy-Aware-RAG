# 🌸 GlowCare V2 — Taxonomy-Aware RAG & Intelligent Skincare

**Knowledge engineering · Semantic retrieval · Knowledge graphs · Personalized AI**

An applied AI research and engineering prototype by **Rajae — Big Data Engineering, Université Euromed de Fès (UEMF)**.

GlowCare investigates how explicit hierarchical domain knowledge can enhance retrieval-augmented generation (RAG) for skincare information and personalized recommendations. It evolves an existing skincare application into a knowledge-driven conversational system while retaining its original React visual identity.

> **Research status:** functional local prototype; preliminary development-set experiments completed. Independent held-out evaluation and human semantic validation remain pending. This public snapshot is not a standalone runnable distribution.

## Research contributions

| Area | Contribution |
|---|---|
| Knowledge engineering | Four machine-readable taxonomies, 139 concepts and 135 hierarchical relationships |
| Data engineering | Conservative ingredient matching and documented cosmetic-function enrichment |
| Retrieval | Hybrid semantic, graph and entity relevance ranking |
| Experimental methodology | Baseline comparisons, ablations, controlled retrieval latency and generation diagnostics |
| Applied AI | Personalized ranking, budget-aware routines, product comparison and conversational memory |
| Software engineering | FastAPI services integrated into the original React interface |

## System architecture

```mermaid
flowchart TD
 A[Product catalog] --> B[Normalization and enrichment]
 C[Historical cosmetic function reference] --> B
 B --> D[Four domain taxonomies]
 B --> E[Structured knowledge base]
 D --> E
 E --> F[BGE-M3 embeddings and FAISS]
 E --> G[NetworkX knowledge graph]
 U[User question] --> H[Intent and entity recognition]
 H --> I[Semantic retrieval]
 F --> I
 H --> J[Graph expansion]
 G --> J
 I --> K[Hybrid ranking]
 J --> K
 H --> K
 K --> L[Structured evidence]
 L --> M[Qwen via Ollama]
 H --> N[Profile-based ranking and routine optimization]
 E --> N
 N --> M
 N --> P[FastAPI]
 M --> P
 P <--> Q[React interface]
```

## 1. Taxonomy engineering

The four taxonomies organize different dimensions of domain knowledge through explicit broader–narrower relationships. They support hierarchical navigation and graph-enhanced retrieval rather than relying only on similar text embeddings.

| Taxonomy | Concepts | Relationships | Maximum depth |
|---|---:|---:|---:|
| Product | 27 | 26 | 3 |
| Functional ingredient | 94 | 93 | 3 |
| Skin concern | 13 | 12 | 2 |
| Skin type | 5 | 4 | 1 |
| **Total** | **139** | **135** | |

All four pass acyclicity, connectivity, single-root and reachability checks. Structural consistency does not establish semantic correctness.

### Product hierarchy

```text
Skincare products
├── Cleansing and exfoliation
│   ├── Cleansing
│   │   ├── Cleanser
│   │   └── Body Wash
│   └── Exfoliation
│       ├── Exfoliator
│       └── Peel
├── Moisturising and conditioning
│   └── Moisturising formats
│       ├── Moisturiser
│       ├── Balm
│       └── Oil
├── Treatment and supplementary care
│   ├── Targeted care
│   │   ├── Serum
│   │   └── Eye Care
│   └── Supplementary care
│       └── Mask
├── Toning and refreshing
│   └── Liquid care formats
│       ├── Mist
│       └── Toner
└── Bath care
    └── Bath additives
        ├── Bath Oil
        └── Bath Salts
```

### Functional ingredient hierarchy

The hierarchy represents cosmetic functions, not a chemical classification of ingredients. It contains 80 reference functions, 12 constructed groups, one constructed parent and one root. Relationships combine manual grouping and reference-label parsing.

```mermaid
flowchart LR
 A[COSMETIC FUNCTIONS] --> B[SKIN CARE FUNCTIONS]
 A --> C[CLEANSING AND EXFOLIATION FUNCTIONS]
 A --> D[SURFACE ACTIVITY FUNCTIONS]
 A --> E[FORMULATION STABILITY FUNCTIONS]
 A --> F[FORMULATION TEXTURE FUNCTIONS]
 A --> G[SENSORY AND APPEARANCE FUNCTIONS]
 A --> H[UV RELATED FUNCTIONS]
 A --> I[FORMULATION CARRIER FUNCTIONS]
 A --> J[HAIR AND EYELASH FUNCTIONS]
 A --> K[NAIL CARE FUNCTIONS]
 A --> L[ORAL CARE FUNCTIONS]
 A --> M[OTHER SPECIALIZED FUNCTIONS]
```

![Functional ingredient taxonomy](docs/diagrams/ingredient_function_taxonomy.svg)

### Concern and skin type hierarchies

```text
Skin concerns
├── Hydration-related concerns → Dryness
├── Blemish-related concerns → Acne
├── Skin texture concerns → Pores
├── Pigmentation concerns → Dark spots
├── Redness-related concerns → Redness
└── Age-related skin concerns → Wrinkles

Skin types
├── Dry skin
├── Oily skin
├── Combination skin
└── Normal skin
```

Concern concepts preserve mappings to the original labels. The catalog label “All skin types” is not an additional physiological skin type.

### Construction methodology and trade-offs

Automatic product clustering was explored alongside curated domain organization. The six-group automatic clustering achieved silhouette 0.190698; the five-group hybrid taxonomy achieved 0.093020. The curated structure prioritizes semantic interpretability, not geometric separation. Independent semantic validation remains pending.

![Product clustering](docs/diagrams/product_dendrogram.png)

Ingredient enrichment uses a historical third-party CosIng CSV, latest recorded update 2023-06-13. Exact matching was prioritized; unverified approximate matches were not accepted. The reference is not a current regulatory authority.

| Coverage measure | Result |
|---|---:|
| Product taxonomy mapping | 100% |
| Recorded suitability label mapping | 100% |
| Concern label mapping | 100% |
| Reference function mapping | 100% |
| Products with recorded concerns | 77.50% |
| Ingredient identity matching | 75.18% |
| Ingredient functional coverage | 74.64% |
| Occurrence-weighted identity coverage | 84.37% |
| Occurrence-weighted functional coverage | 84.04% |

Coverage is not independently measured matching accuracy or clinical validation.

![Coverage evaluation](docs/diagrams/taxonomy_coverage_evaluation.png)

[Detailed taxonomy methodology](docs/TAXONOMY.md) · [JSON taxonomies](taxonomies/) · [Construction results](research/taxonomy/)

## 2. Knowledge base and graph

| Resource | Scale |
|---|---:|
| Products | 1,138 |
| Unique ingredient names | 2,405 |
| Product–ingredient associations | 27,565 |
| Ingredient–function associations | 3,793 |
| Product–concern associations | 968 |
| Knowledge documents / graph nodes | 3,683 |
| Directed graph edges | 67,704 |

The local knowledge base comprises products, ingredients, taxonomy concepts and a dataset-level document. The graph includes forward and inverse relations; the main forward relations are illustrated below.

```mermaid
flowchart LR
 P[Product] -->|CONTAINS_INGREDIENT| I[Ingredient]
 I -->|HAS_DOCUMENTED_FUNCTION| F[Cosmetic function]
 P -->|CLASSIFIED_AS| T[Product type]
 P -->|RECORDED_CONCERN| C[Concern]
 P -->|RECORDED_SUITABILITY| S[Skin type]
 A[Broader concept] -->|BROADER_THAN| B[Narrower concept]
```

For example, product–ingredient associations support finding products containing a named ingredient even when their descriptions are not semantically similar to the ingredient name. Hierarchy edges support broader and narrower concept queries.

## 3. Taxonomy-aware retrieval

The baseline uses normalized 1,024-dimensional BGE-M3 embeddings and FAISS inner-product search. The hybrid approach combines semantic similarity, relationship-aware graph expansion and entity relevance.

$$S(q,d)=0.60S_{semantic}(q,d)+0.30S_{graph}(q,d)+0.10S_{entity}(q,d)$$

The development-selected graph distance decay is 0.85. Structured evidence is passed to the local Qwen model for answer generation. These settings describe the local research configuration, which is not included in this public snapshot.

## 4. Experimental evaluation

The local benchmark contains 100 questions, split into 30 development and 70 held-out questions. It covers ingredient functions, graph paths, hierarchies, associations, bilingual questions, provenance and unanswerable cases. Held-out evaluation has not started.

### Retrieval performance — development set

| Metric | Standard RAG | Taxonomy-aware RAG |
|---|---:|---:|
| Recall@5 | 88.19% | **98.33%** |
| MRR@5 | 86.94% | **96.67%** |
| nDCG@5 | 85.67% | **97.98%** |
| Recall@10 | 88.19% | **100.00%** |
| Association Recall@5 | 29.17% | **90.00%** |

Recall@5 improves by 10.14 percentage points, and association recall by 60.83 points. These are development-set results, not independent generalization estimates.

![Retrieval comparison](docs/diagrams/retrieval_optimization_comparison.png)

### Ablation analysis

| Configuration | Recall@5 | MRR@5 | nDCG@5 |
|---|---:|---:|---:|
| Semantic only | 88.19% | 86.94% | 85.67% |
| Expanded candidates + semantic | 88.19% | 86.94% | 85.67% |
| Semantic + entity | 88.86% | 94.44% | 89.93% |
| Semantic + graph | 98.33% | 96.67% | 97.98% |
| Full method | 98.33% | 96.67% | 97.98% |

Graph relevance provides the largest observed improvement. The full method ties semantic + graph; these aggregate results do not establish an additional gain from the entity signal.

![Ablation study](docs/diagrams/development_retrieval_ablation.png)

Mean controlled retrieval latency: 0.79 ms baseline versus 6.53 ms hybrid. These measurements exclude query embedding and generation, and are not end-to-end chatbot latency.

![Controlled latency](docs/diagrams/controlled_retrieval_latency.png)

### Generation evaluation

90 answers were generated across three systems. Expected-label mention coverage was evaluated on 22 applicable questions per system.

| System | Mean label coverage | Complete mentions |
|---|---:|---:|
| LLM only | 15.83% | 1/22 |
| Standard RAG | 80.11% | 17/22 |
| Taxonomy-aware RAG | 98.58% | 20/22 |

![Label coverage](docs/diagrams/development_label_coverage_by_category.png)

Citation compliance: 29/30 for standard RAG, 30/30 for taxonomy-aware RAG. All emitted citation IDs were valid in the supplied contexts. Citation validity does not prove that every claim is supported. Label mention coverage is not semantic accuracy.

![Citation evaluation](docs/diagrams/development_citation_evaluation.png)

[Retrieval results](research/retrieval/) · [Generation results and review status](research/generation/)

## 5. Practical valorization: GlowCare application

The React interface integrates personalized recommendations, generated product advice, product lookup, comparison, conversational memory and budget-constrained morning/evening routines. The recommendation method filters by profile and budget, then scores recorded concern, suitability and available ingredient-function evidence. The routine optimizer chooses cleanser and moisturiser combinations within budget; generic sunscreen guidance is separate from the catalog budget.

```mermaid
sequenceDiagram
 participant U as User
 participant R as React
 participant F as FastAPI
 participant E as GlowCare engine
 participant O as Ollama
 U->>R: Question or profile
 R->>F: POST /sessions (new session)
 F-->>R: Session ID
 R->>F: POST /chat
 F->>E: Resolve intent and update memory
 E->>E: Retrieve evidence or rank products
 opt Generation needed
 E->>O: Structured prompt
 O-->>E: JSON answer and source IDs
 end
 E-->>F: Structured result
 F-->>R: Answer, cards, comparison or routine
 R-->>U: Display result
```

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend health |
| POST | `/sessions` | Create session |
| POST | `/chat` | Conversational interaction |
| DELETE | `/sessions/{session_id}` | Delete session |
| POST | `/recommend` | Personalized recommendations |
| POST | `/conseil` | Product usage advice |
| GET | `/product/{product_name}` | Product lookup |

Sessions reside in memory and reset on restart. This is a local research application, not a production service.

### Application demonstration

The following screenshots were captured during local GlowCare V2 development and testing. They illustrate the actual interface and its integration with the recommendation and conversational engines, rather than simulated mockups. Some captures precede the final price and layout refinements. They demonstrate functionality, not clinical efficacy or independent answer validation.

**Homepage — original visual identity preserved**

![GlowCare homepage](docs/screenshots/homepage.jpg)

**Personalized recommendations — catalog prices and graceful image fallback**

![Recommendation carousel](docs/screenshots/recommendations.jpg)

**Generated product advice — integrated into the original recommendation cards**

![AI-generated advice](docs/screenshots/product-advice.jpg)

| Conversational assistant | Structured product lookup |
|:---:|:---:|
| <img src="docs/screenshots/assistant.jpg" alt="GlowCare assistant" width="300"> | <img src="docs/screenshots/product-lookup.jpg" alt="Product lookup" width="300"> |

| Morning routine excerpt | Evening routine excerpt | Product comparison |
|:---:|:---:|:---:|
| <img src="docs/screenshots/routine-morning.jpg" alt="Morning routine" width="240"> | <img src="docs/screenshots/routine-evening.jpg" alt="Evening routine" width="240"> | <img src="docs/screenshots/comparison.jpg" alt="Product comparison" width="240"> |

These interfaces demonstrate the practical application of the research pipeline: profile-based ranking, structured evidence, conversational context, routine selection and comparison of recorded product attributes. Product prices reflect the catalog snapshot; generated advice requires further semantic and safety evaluation.

## 6. Stack and repository

Python · Pandas · NumPy · NetworkX · FAISS · BGE-M3 · Qwen 2.5 · Ollama · FastAPI · React · Jupyter · WSL

```text
├── assistant/glowcare_engine.py
├── backend/main.py
├── frontend/
├── taxonomies/          # Four JSON hierarchies
├── docs/diagrams/       # Research figures
└── research/            # Selected experimental summaries
    ├── taxonomy/
    ├── retrieval/
    └── generation/
```

## 7. Reproducibility and execution

**A fresh clone cannot run the backend alone.** The engine restores selected definitions and cell statements from local notebooks 06, 07 and 08; reads six enriched CSV tables; and loads the FAISS index, document collection, embeddings, graph and frozen retrieval configuration. These resources are not publicly included pending redistribution and publication review. Current paths assume `~/GlowCare_RAG`.

For the author's existing configured environment only:

```bash
conda activate glowcare-rag
cd ~/GlowCare_RAG
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

In a separate terminal:

```bash
cd ~/GlowCare_RAG/frontend
npm ci
npm start
```

Ollama must be running with the configured BGE-M3 model and local `qwen-lite` model. React proxies requests to port 8000. These commands are not a complete fresh-install recipe.

## 8. Limitations and future work

- Independent held-out evaluation and human semantic review.
- Independent validation of taxonomy groupings and ingredient identity matching.
- Local inference optimization and improved conversational context handling.
- Replacement of legacy hardcoded frontend performance metrics with documented research results.
- Decoupling the runtime from research notebooks, dependency pinning and licensed resource reconstruction.
- Expanded application demonstrations, end-to-end tests and production security controls.

## Author and responsible use

**Rajae — Big Data Engineering, Université Euromed de Fès (UEMF).**

GlowCare demonstrates the integration of domain knowledge modeling, information retrieval, recommendation algorithms and generative AI in an end-to-end application. It is an academic prototype, not a medical device. Catalog labels, prices and cosmetic functions do not establish clinical suitability, efficacy or ingredient compatibility. Third-party data and assets retain their respective rights; public visibility does not grant redistribution permission.
