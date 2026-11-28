# 0.3.2 — story and presentation update

## Changes

- App heading: **The story behind it**.
- Subtitle: **Why Stefano Roman Gunness built Just Server It, in 3 steps.**
- Narrative: **Reclaim your focus → Move with confidence → Build on your terms**.
- App and README contain matching step headings/paragraphs. The tone is inspirational, proactive and professional, with no invented biography, attributed quotes, productivity metrics or guaranteed outcomes.
- In-app call to action uses the existing connection workflow, not a new service or registration.
- Fresh screenshot retained at `docs/screenshots/creator-story-0.3.2.png`. Earlier gallery images and finished app packages are not overwritten.
- No changes to file-transfer, credential, account-storage or security logic.

## Observed local verification

- `npm test`: **34 passed, 0 failed**.
- `npm run test:ui`: all four suites passed, including the eight review regressions.
- Aurora browser assertions verify the new heading/subtitle, exact three step headings, app/README paragraph equality, and working Connect your storage action. Existing section checks exercise 1480/768/375px layouts; no horizontal page overflow.
- Actual dark-mode story screenshot captured and visually inspected. An initial capture attempt found the aggregate test server already shut down; started a separate preview and captured successfully. No existing screenshot replaced.
- `npm run dist:mac`: 0.3.2 Apple Silicon package built. Bundle version checked and `codesign --verify --deep --strict` passed (ad-hoc signature only).
- Package/lockfile versions aligned and README local links verified. Working changes pass `git diff --check`.

Output: `release/0.3.2/mac-arm64/JUST SERVER SERVICE.app`. This story change does not claim a new packaged Keychain/old-vault compatibility test, production provider test, FUSE test or Apple notarization. Hosted CI results must be read separately, not inferred from local checks.

Installed the updated app at `~/Applications/JUST SERVER SERVICE.app` for the requested in-app delivery after confirming it was not running. Preserved 0.3.1 at `release/installed-backups/0.3.1-20261127-220655/JUST SERVER SERVICE.app`. Installed version/archive match the verified 0.3.2 build; no vault/settings migration or forced close. Requested normal launch. This is installation verification, not certification of every packaged runtime/Keychain path.
