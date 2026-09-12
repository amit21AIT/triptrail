# TripTrail product refinement

## Product direction

Help travelers move from an idea to a usable plan, carry reservations and costs through the journey, and keep memories afterward. Keep access free. Future willingness to pay must be validated with real usage; adding more screens alone does not establish it.

## Implemented in this pass

- A compact planner overview with actual planned-day coverage, saved bookings, recorded expenses, and actionable planning prompts.
- Review empty days, activity-heavy days (more than eight hours excluding accommodation), and spending above the entered budget.
- Detect older itineraries with missing day containers and create the missing days without changing existing activities.
- Consolidated booking organizer linked back to each reservation's day.
- Download an all-day iCalendar snapshot, without exposing booking references, attachments, or private notes in calendar descriptions.
- Search saved trips by title, destination, or country, with sorting by last update, departure date, or name.
- Clear Planner and Itinerary navigation labels on desktop and mobile.
- Correct Atlas-sharing hook order so toggling the modal does not violate React hook rules.

## Existing capability map

- LandingPage and LandingScreen create manual or AI-assisted trips and manage saved collections.
- PlannerPage and PlannerWorkspace manage days, activities, route maps, bookings, and activity expenses.
- ItineraryPage presents a travel itinerary. ExpensesPage handles costs and splits. MemoriesPage provides the memory-book experience.
- MyAtlas tracks destinations; public share routes present itineraries, memories, and atlases.
- TripContext and storage.ts manage per-user local trips with asynchronous API saves. Express, Prisma, and the trip controller provide database persistence.

## Findings to resolve before claiming enterprise readiness

These are code-review findings, not verified production incidents:

1. Cloud sync currently replaces the local trip collection. Failed background writes need a durable queue, visible sync state, and conflict handling before depending on multi-device editing.
2. API failures resolve as success:false objects, while background storage calls rely on catch handlers. Failed saves therefore need explicit handling and user-visible recovery.
3. Expense storage differs between frontend and database: splitCount and activityId are not represented in the current Prisma Expense model. Round-trip persistence needs a migration and integration tests.
4. Currency is primarily selected from the user profile. Trips need an explicit base currency and recorded conversion details before promising reliable multi-currency accounting.
5. Public sharing and local public registries need a dedicated privacy review, including reservation attachments and personal expense data. The new overview is mounted only in the authenticated planner.
6. Production OAuth, database recovery, backups, access-control tests, and real provider generation require live integration validation. Local builds do not certify them.

## Next product increments

Prioritize trustworthy save/sync and trip currency first. Then introduce persisted departure checklists with owners and due dates, followed by invitation-based group planning with explicit permissions. Measure completed plans, repeat use, booking capture, and successful expense settlement before introducing paid tiers. No monetization or access limits were added in this pass.

## Verification

Frontend and backend production builds passed. Lint completes with existing warnings. Calendar checks cover year rollover, escaped text, UTF-8 line folding, missing dates, and one event per saved day. Browser checks cover saved-trip search and the planner overview; production provider flows are separate validation gates.
