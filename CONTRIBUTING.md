# Contributing to HABIB AI

Thank you for helping HABIB World grow.

## Workflow

1. Open or pick an issue. Every change must link to an issue.
2. Branch from `main`: `feat/<short-name>` or `fix/<short-name>`.
3. Keep changes small and focused. One feature or fix per pull request.
4. Run the checks before you open the pull request:
   - `cd server && npm test`
   - `cd web && npm run build`
   - In Unreal: compile `HABIB_AIEditor` and test the changed map or Blueprint in PIE.
5. Ask for one review. Do not merge your own pull request.

## Code rules

- Gameplay rules live in C++ / shared modules, not in UI code or Blueprints that duplicate logic.
- Mission rewards, prices and progression numbers are data, not hard-coded in many places.
- Every new player-facing string goes in `web/src/i18n.js` with both `en` and `ar`.
- Every screen must work in LTR and RTL.
- Never put API keys, tokens or personal data in the repository, the client, logs or screenshots.
- Do not add real-money purchases, ads or pay-to-win mechanics.

## Commit messages

Short imperative sentence that says what changed and why. Example:
`Add restock cost check to café inventory`.

## Testing

Update `Documentation/Testing/TEST_REPORT.md` when you add a test or find a bug.
A feature is "done" only when its acceptance criteria in the test report are checked.
