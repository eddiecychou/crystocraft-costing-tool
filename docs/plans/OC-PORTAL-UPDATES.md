# Portal Updates · publication and QA

Editors with Marketing access use Marketing → Portal Updates. Choose New update, enter buyer-safe text, select a category and audience, optionally pin and link up to two portal destinations. Preview and save a draft or publish immediately. The effective date labels the notice. It never schedules publication or sends mail. Archive to withdraw a notice. Editing an already published notice retains its original publication time. Archive and republish if a new announcement is intended.

Approved customers see the latest matching pin and can dismiss it per browser and account. Opening Updates advances only their own read marker to the newest displayed publication. Both catalogue lanes are currently accessible to approved buyers. If OC introduces restricted lanes, change the route permissions, matching query and Firestore read rule together before enabling them. The audience field currently organises content within the approved buyer portal. Never include confidential text, costs or supplier names. Creator and editor IDs are audit fields in the published document.

## Expiry

Set **Expiry date** to the last day buyers should see a notice, in Hong Kong time. A blank date keeps the existing behaviour. At the next midnight the shared OC clock removes the notice from the drawer, unread calculation and homepage, including when a sleeping tab resumes. The next eligible pinned notice can then appear. Staff can find the original under **Expired**, extend the date, clear it or archive it.

Expiry controls presentation in the updated portal. It does not delete or rewrite the record, revoke Firestore access to published content or send an email. Use Archive to withdraw a publication from all clients, including older browser builds. No database migration or scheduled job is needed. For the 2027 Chinese New Year notice, the confirmed last visible date is 20 February 2027. Set it through the editor after the rules and app release, without republishing or resetting read history.

## Verification

- Run node --test qa/portal-updates.test.mjs qa/customer-homepage-ui.test.mjs qa/access-contracts.test.mjs and npm run test:oc-time.
- Use a disposable demo-portal-updates project with Firebase Auth on 127.0.0.1 port 19198 and Firestore on port 18198 using the checked-out rules. Run FIRESTORE_EMULATOR_HOST=127.0.0.1:18198 node qa/portal-updates-emulator.mjs then node qa/portal-updates-ui.mjs from the repo with local Chrome and the repo QA Playwright installation. The browser test uses a loopback Vite server on port 15198, fictional accounts, and blocks external requests.
- After both required jobs pass on the same commit and attempt, publish Firestore rules first and verify exact ruleset contents. Use the release workflow for candidate and production sign-ins. Preview and cancel in admin. Verify the buyer drawer, homepage, catalogue navigation and access separation without publishing test content. Never invoke mail functions.
