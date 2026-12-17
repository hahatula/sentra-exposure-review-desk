# Local acceptance

Open [Exposure Review Desk](http://127.0.0.1:5180/). Start with Northstar Labs and Balanced. Use npm run dev if the preview has stopped.

- [ ] Confirm “Synthetic demo data” and 25,000 assets. Select Payment and Public. Expect 1,211 matches. Open the first row and verify 95 = 50 + 35 + 0 + 10.
- [ ] Select Access first. Expect 100 = 30 + 60 + 0 + 10. Close with Escape. Check the filters, scroll position, next and previous pages.
- [ ] Switch to Cobalt Systems. Confirm different assets, unchanged filters and page one. Try a name search, a provider and an owner.
- [ ] Reopen a filtered URL. Confirm it uses the current organization. Open Diagnostics and refresh. Check service health, counters, two plans and matching row counts.
- [ ] Repeat at mobile width. Check the controls, readable rows, drawer and close action without horizontal scrolling.

## Candidate review result

The candidate confirmed completion of the three requested manual checks and authorized publication:

- [x] Filter Payment + Public and open an asset.
- [x] Switch scoring policies and inspect the explanation.
- [x] Switch organizations, try pagination and open Diagnostics.

The expanded checklist above remains available for regression review; mobile and URL behavior passed automated browser checks, but were not separately confirmed by the candidate. Repeat the primary workflow after deployment, including a cold public visit.

## Public verification

All four automated browser checks passed against https://exposure-review-desk-jgjm.onrender.com on December 17, 2026, including desktop and mobile. Both services reported healthy and the public API returned 1,211 Payment + Public assets. Actual idle wake-up timing remains unmeasured.
