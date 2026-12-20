# Phase 37 — Publication wizard & account saved searches

## Publication wizard (`/account/properties/new`)

Multi-step `AccountPropertyWizard`:

1. Transaction type  
2. Property type  
3. Location (city, neighborhood, address)  
4. Specifications (beds, baths, m², floor, year, furnished, amenities)  
5. Price  
6. Description (title + body)  
7. Photos  
8. Contact  
9. Preview → publish  

- **Save draft** → `status=draft`, `marketplace_visible=false`, persists `propertyId` for resume.  
- **Publish** → full validation, `status=active`, public marketplace when eligible.  
- Draft listings reopen the wizard from `/account/properties/[id]/edit`.

Server: `submitAccountPropertyWizardAction` with `wizardIntent=draft|publish`.

## Account saved searches (`/account/saved-searches`)

- Migration `0020_saved_search_user_id.sql` — optional `user_id` on `marketplace_saved_searches`.
- Authenticated users get **active** searches immediately (same alert matcher as guests).
- Dashboard overview shows listings, drafts, saved-search count.

## Files

- `src/components/account/account-property-wizard.tsx`
- `src/lib/marketplace/account-saved-searches.ts`
- `src/lib/validation/account-property-wizard.ts`