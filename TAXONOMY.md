# GlowCare — Taxonomy construction methodology

## Purpose

GlowCare separates product classification, cosmetic functions, concerns and skin types into four explicit hierarchies. A taxonomy organizes concepts using broader–narrower relations. The knowledge graph extends these hierarchies with cross-domain associations such as product containment and documented ingredient function. This distinction allows the retrieval engine to navigate both hierarchical and associative relationships.

## Construction pipeline

```mermaid
flowchart TD
 A[Catalog and historical reference] --> B[Normalize labels and preserve identifiers]
 B --> C[Explore automatic product clustering]
 B --> D[Exact ingredient matching]
 B --> E[Map concern and skin labels]
 C --> F[Curate product hierarchy]
 D --> G[Parse reference function labels and curate groups]
 E --> H[Concern and skin type hierarchies]
 F --> I[Structural and referential integrity checks]
 G --> I
 H --> I
 I --> J[JSON taxonomies and enriched tables]
 J --> K[Knowledge documents and graph]
 K --> L[Hybrid retrieval and application]
```

The methodology combines exploratory data-driven grouping with curated domain concepts. It is not a fully automated taxonomy induction algorithm, and the curated grouping has not yet undergone independent expert semantic review.

## Product classification

The product hierarchy contains 27 concepts: a root, five categories, seven subcategories and fourteen product types. The original product types are retained rather than replaced by opaque cluster IDs. See [product taxonomy](../taxonomies/product_taxonomy.json).

| Category | Subcategories and product types |
|---|---|
| Cleansing and exfoliation | Cleansing: Cleanser, Body Wash; Exfoliation: Exfoliator, Peel |
| Moisturising and conditioning | Moisturising formats: Moisturiser, Balm, Oil |
| Treatment and supplementary care | Targeted care: Serum, Eye Care; Supplementary care: Mask |
| Toning and refreshing | Liquid care formats: Mist, Toner |
| Bath care | Bath additives: Bath Oil, Bath Salts |

The automatic clustering baseline has six groups and silhouette 0.190698. The five-group curated hierarchy has silhouette 0.093020. The curated hierarchy sacrifices geometric separation in favor of interpretability; the scores do not demonstrate semantic superiority. Both scores suggest weak geometric separation.

![Dendrogram](diagrams/product_dendrogram.png)

## Functional ingredient hierarchy

The [ingredient taxonomy](../taxonomies/ingredient_taxonomy.json) includes 80 historical reference functions, 12 constructed groups, one constructed parent and one root. The JSON explicitly records manual grouping and reference-label parsing as construction methods for relationships. An example is the constructed SKIN CONDITIONING parent and its four reference functions.

```mermaid
flowchart TD
 A[SKIN CARE FUNCTIONS] --> B[SKIN CONDITIONING]
 A --> C[HUMECTANT]
 A --> D[MOISTURISING]
 B --> E[SKIN CONDITIONING - EMOLLIENT]
 B --> F[SKIN CONDITIONING - HUMECTANT]
 B --> G[SKIN CONDITIONING - MISCELLANEOUS]
 B --> H[SKIN CONDITIONING - OCCLUSIVE]
```

![Complete functional taxonomy](diagrams/ingredient_function_taxonomy.svg)

The underlying historical third-party CosIng CSV is dated 2023-06-13 at its latest recorded update. Exact matches are used for enrichment. Fuzzy, semantic and hybrid candidates are exploratory rather than verified identity assignments. Similar names do not establish chemical equivalence.

Of 2,405 ingredient names, 75.18% have matched identities and 74.64% have documented functions. Occurrence-weighted coverage is 84.37% and 84.04%, respectively. These are coverage measures, not precision estimates. Missing functions and unresolved identities remain unknown.

## Concern and suitability taxonomies

The [concern taxonomy](../taxonomies/concern_taxonomy.json) contains a root, six categories and six concern concepts. Original labels are retained as metadata to support normalization (for example, taches → Dark spots, rougeurs → Redness, rides → Wrinkles). All observed concern labels are mapped, but only 77.50% of products have recorded concern associations.

The [skin type taxonomy](../taxonomies/skin_type_taxonomy.json) contains the root Skin types and four children: Dry skin, Oily skin, Combination skin and Normal skin. Catalog suitability associations are separate from the hierarchy and are not clinically validated.

## Machine-readable representation

Each published JSON includes name, version, semantic_validation, roots, statistics, concepts and relationships. Concept records include id, name and concept_type; relationships include parent, child and relationship. The functional taxonomy also records construction_method. Concern leaves preserve original_label. The current version is 1.0-draft with semantic validation pending.

```json
{
  "parent": "Cleansing",
  "child": "Cleanser",
  "relationship": "broader_narrower"
}
```

## Validation

All four hierarchies passed acyclicity, connectivity, single-root and reachability tests. The dataset integrity checks report preserved product records, unique identifiers, valid association endpoints and mapped product/suitability labels. See [structural validation](../research/taxonomy/structural_validation.csv), [dataset integrity](../research/taxonomy/dataset_integrity.csv) and [coverage results](../research/taxonomy/coverage_metrics.csv).

![Coverage](diagrams/taxonomy_coverage_evaluation.png)

## Valorization in RAG

Taxonomy concepts become knowledge documents and graph nodes. Broader/narrower relationships allow hierarchical navigation, while cross-domain associations connect products to ingredients, concerns and documented functions. Graph relevance complements vector similarity, particularly for relationship-oriented questions.

On the development set, association Recall@5 increases from 29.17% for semantic-only retrieval to 90.00% for graph-enhanced retrieval. The full hybrid system achieves 98.33% overall Recall@5 versus 88.19% for the baseline. The graph ablation ties the full hybrid method on aggregate development metrics. These observations motivate further held-out evaluation; they do not isolate the effect of each individual taxonomy or establish clinical effectiveness.

[Retrieval ablation results](../research/retrieval/development_ablation_summary.csv) · [Association ablation](../research/retrieval/development_association_ablation.csv)

## Remaining scientific work

Independent semantic review, ingredient identity validation, source licensing review and held-out retrieval/generation evaluation are required. The historical reference must not be treated as current regulatory guidance. The published hierarchies are research artifacts rather than a clinical ontology or validated medical decision system.
