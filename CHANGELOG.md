# Changelog

All notable changes to this project will be documented in this file.

## v1.0.0 (Unreleased)

- Fixed lottery titles and descriptions to use DEPLOY_AT metadata per AT address (name, description, tags), replacing generic defaults.
- Wired Enter button on Active list to send exact QORT entry via Hub; added preflight checks to prevent duplicate entries.
- Corrected QORT send bridge to use qortal() accessor; normalized amount precision to 8 decimals.
- Added bounded concurrency (limit=4) for enrichment to improve responsiveness and reduce node load.
- Introduced TTL cache for primary names (10m) to reduce duplicate lookups.
- Added skeleton placeholders for Active and History; switched to MUI Skeletons.
- Decoupled History load from Active; both sections load independently with their own errors/retries.
- Time/amount formatting improvements: absolute + relative + TZ for times; tidy list precision + full precision tooltips for amounts.
- Standardized status presentation and added MUI Chips for statuses; labels polished (e.g., “Minimum Entry”).
- Added tooltips for creator/winner/address fields to reveal full addresses.
- Added partial-enrichment hint (info icon with tooltip) on both Active and History cards when some fields are still loading.
- Migrated list UI to MUI components (Buttons, Chips, Alerts, Skeletons); added ThemeProvider.
- Upgraded toaster to MUI Snackbar/Alert with timed dismissal.
- Centralized card layout via `LotteryCard` and `LotteryCardHeader` for consistent styling.
- Deploy: migrated to MUI (inputs/buttons/alerts); fixed tag format to `lottery,<min>`; kept en‑dash in title; sentence‑case description.
- Fetch de‑dup: in‑flight GET requests with identical URLs are collapsed to a single network call.
