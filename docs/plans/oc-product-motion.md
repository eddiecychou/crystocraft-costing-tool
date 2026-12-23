# Product motion

Product GIFs remain the originals for downloads, print, exports, and image selection. The admin and buyer cards, product galleries, lightboxes and featured products request MP4 only for eligible Firebase GIFs. Moving offscreen, hiding the tab or enabling reduced motion pauses playback. Existing homepage posters remain first. Original GIFs are the fallback if video is unavailable.

Every ten minutes the production worker checks Storage for missing derivatives and picks one file. No browser or open laptop is needed. It lists product GIFs and the private derivative prefix only, with no Firestore reads. It never changes the source. A generation-specific retry marker allows other items to proceed after a failure. The next attempt is eligible after 24 hours. Limits are 25 MiB, 600 frames, 4,096,000 pixels per frame and 240 million frame pixels in total. Oversize or malformed GIFs keep their fallback. Transparency is composited on white.

Access requires the existing product URL's current download token, with a signed read link for the specific derivative lasting 15 minutes. No derivative listing is returned. Deleting or replacing the source prevents generating fresh links to the old video. Storage rules, customer screening, source tokens and original files stay unchanged.

For batch conversion run `node scripts/product-motion.mjs` with SA_KEY_PATH in a trusted environment. Review the dry run before adding --apply. Optional OC_MOTION_MASTERS points to a private directory of reviewed silent H.264 files named by the original GIF SHA-256 plus .mp4. Verify the visual match, loop, duration and size before use. The converter cannot recover motion missing from a GIF. Keep the native CAD turntable or original camera footage to produce smoother clips.

Test with `node --test qa/product-motion.test.mjs qa/customer-homepage-ui.test.mjs`. Check desktop and mobile card navigation, viewport pause, hidden tabs, reduced motion, fallback, original downloads and access before release.
