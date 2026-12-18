# LANPASU Cloud Save v001

## Player entry
Open `LANPASU_Cloud.html` on the existing GitHub Pages site. Finalb, Finalb SaveGuard, the character library and the Phase F creator now route to this entry when opened directly. Runtime HTML files are exact copies of the original blobs; old experimental versions are untouched. The unified entry loads the existing game or character library in a same-origin iframe only after account sign-in and cloud recovery.

## Save system
- Existing Save Vault V1 collects character profiles/roster/ownership, persistent local records, world mirror and economy ledger. Authentication tokens are stored under a different non-LANPASU namespace and are never included.
- Verified email authentication. Supabase email-link/code verification is initiated inside the game. Paste the original verification URL (before opening it) or OTP into the game's input. This avoids dependence on dashboard redirect allow-list settings. The default Supabase email service may be restricted to project team emails during testing.
- The nine recovered starter characters are private server data, claimable only by the verified owner's email. No character data or private email are committed here.
- Autosave collects changes after storage events (3s debounce), at 30s intervals, on reconnect, and on visibility changes; a Save Now button is also available. Successful saves are server-acknowledged, not merely local writes. Offline progress cannot be guaranteed until synchronized. Browser backgrounding may interrupt requests.
- PostgreSQL uses row-level authorization, atomic version writes, expected-revision conflict checks, protection for essential records, empty-library and regressive world/economy detection. Latest 12 revisions and one daily revision per UTC day for the last 14 days are retained; users can download recovery versions without overwriting their active saves.
- Account changes and conflicting local/cloud copies are not silently merged. If different saves exist, download the local copy before loading cloud. Initial local library migration only occurs if unambiguous.
- Browser/Safari clearing removes the login and local cache, not acknowledged server snapshots. Sign in again on a blank browser to recover. Only saved gameplay records are synchronized, not disposable/re-downloadable mesh/asset caches nor unsaved in-memory state.
- Free project limitations: database inactivity pausing, quotas, and no managed daily backups. Before public distribution, configure independent backups and a durable production plan.

## Tests
`node LANPASU_CloudSave_logic_test.cjs` exercises client behavior using a mocked cloud API and vault restoration: starting library, character/world/coin state, blank browser recovery, reconnect, and concurrent-write rejection.
The deployed database additionally passed transactional SQL checks for revision creation, stale writes, empty library protection, RLS isolation, seed privacy, and no direct client UPDATE.
Full mobile Safari gameplay/auth verification is still required. The old simulation code is preserved byte-for-byte in the runtime aliases. Direct runtime URLs are for diagnostics only and are not cloud-protected without the launcher.
