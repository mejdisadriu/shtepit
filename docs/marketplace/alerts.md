# Marketplace saved-search alerts (Phase 5b)

Visitors save criteria on `/marketplace` with **email only**. Alerts stay **pending** until they confirm via email (link valid **7 days**).

When a listing becomes **publicly eligible for the first time** (active, marketplace visible, org opted in), NEXA runs the same **`hybrid-v1` matching engine** used for CRM client matches. Email alerts send when:

- `hardPass === true`
- `score >= 70`

Re-publishing or price edits on an already-public listing do **not** send again; `(saved_search_id, property_id)` is unique in `marketplace_saved_search_alerts`.

Unsubscribe links in alert emails use a signed token derived from the saved search id. Confirmation emails use a one-time random token (hashed at rest).
