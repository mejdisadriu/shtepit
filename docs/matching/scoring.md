# Hybrid matching — how scores are calculated

NEXA matches **clients** to **properties** with a deterministic hybrid engine.
No LLM chooses whether a pair fits. The same client and property always produce
the same score for a given algorithm version.

Algorithm version: **`hybrid-v1`** (see `MATCH_ALGORITHM_VERSION` in code).

## Pipeline

1. **Eligibility** — Closed clients (`won`, `lost`) and inactive listings
   (`sold`, `rented`, `archived`) are excluded. Draft listings still match so
   agents can preview interest before publishing.

2. **Hard constraints** — Explicit mismatches **fail** the pair (score `0`,
   `hardPass: false`). If the client or listing has **no data** for a criterion,
   that criterion is **`unknown`** and does **not** fail the pair.

3. **Soft preferences** — Parking, furnished, amenities, size hints in free text,
   and neighborhood overlap contribute to the percentage when they can be evaluated.

4. **Semantic layer (prepared, not active)** — Text is normalized into
   `match_search_text` for future embedding search. Until an embedding provider
   is configured, `semanticStatus` is `not_configured` and semantic score is
   omitted from the headline percentage.

## Hard constraints

| Criterion | Client signal | Property signal | Fail when |
| --- | --- | --- | --- |
| Transaction | `desiredTransactionType` | `transactionType` | Both set and differ |
| Property type | `propertyTypes[]` non-empty | `propertyType` | Type set and not in client list |
| Budget | `budgetMin` / `budgetMax` | `price` | Price outside range when both sides known |
| Bedrooms | `bedroomsMin` / `bedroomsMax` | `bedrooms` | Count outside range when both sides known |
| Location | `preferredLocations[]` non-empty | city, neighborhood, address | No preferred string matches any location field |

## Soft criteria

| Criterion | How it is inferred | Pass / partial / fail |
| --- | --- | --- |
| Parking | Client `requirements` mentions parking/garage | Property has `parking` text |
| Furnished | Requirements mention furnished/unfurnished | Matches `property.furnished` |
| Amenities | Amenity tokens mentioned in requirements | All mentioned amenities on property |
| Size | `NN m²` / `sqm` in requirements | Within ±15% of property `sizeSqm` (partial if slightly low) |
| Neighborhood | Preferred locations overlap neighborhood/city | Extra overlap beyond hard location |
| Requirements text | Token overlap requirements ↔ description | Ratio of shared meaningful tokens |

Each criterion has a fixed weight in code (`CRITERION_WEIGHTS`). Unknown criteria
are listed in the explanation but **excluded from the score denominator**.

## Score formula

```
score = round(100 × Σ(weight × multiplier) / Σ(weight))
```

- `multiplier` is `1` for **pass**, `0.5` for **partial**, `0` for **fail**
- Only criteria with status **pass**, **partial**, or **fail** count toward the denominator
- **Unknown** criteria appear in the UI but do not change the percentage

The UI shows:

- **Strengths** — pass lines (e.g. “Price ✓”)
- **Potential mismatches** — partial/fail soft lines
- **Unknown** — criteria with insufficient data (never invented)

## Marketplace saved-search alerts (Phase 5b)

Anonymous saved searches on the public marketplace reuse this same rule-based score.
Alert emails require **`hardPass`** and **`score >= 70`**. See [marketplace/alerts.md](../marketplace/alerts.md).

## Regeneration

Matches recompute automatically when:

- A property is created or updated
- A client is created or updated

Results upsert into `property_client_matches`. Pairs that hard-fail are removed.

## Future: embeddings

When semantic search is enabled, `semantic_score` (0–100) will blend with the
rule score using fixed weights documented in a future algorithm version. Until
then, the dashboard shows “Semantic matching not configured.”
