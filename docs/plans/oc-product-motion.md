# Product motion

Product GIFs remain the originals for downloads, print, exports, and image selection. The admin and buyer cards, product galleries, lightboxes and featured products request MP4 only for eligible Firebase GIFs. Moving offscreen, hiding the tab or enabling reduced motion pauses playback. Existing homepage posters remain first. Original GIFs are the fallback if video is unavailable.

Every ten minutes the production worker checks Storage for missing derivatives and picks one file. No browser or open laptop is needed. It lists product GIFs and the private derivative prefix only, with no Firestore reads. It never changes the source. A generation-specific retry marker allows other items to proceed after a failure. The next attempt is eligible after 24 hours. Limits are 25 MiB, 600 frames, 4,096,000 pixels per frame and 240 million frame pixels in total. Oversize or malformed GIFs keep their fallback. Transparency is composited on white.

Access requires the existing product URL's current download token, with a signed read link for the specific derivative lasting 15 minutes. No derivative listing is returned. Deleting or replacing the source prevents generating fresh links to the old video. Storage rules, customer screening, source tokens and original files stay unchanged.

For batch conversion run `node scripts/product-motion.mjs` with SA_KEY_PATH in a trusted environment. Review the dry run before adding --apply. Optional OC_MOTION_MASTERS points to a private directory of reviewed silent H.264 files named by the original GIF SHA-256 plus .mp4. Verify the visual match, loop, duration and size before use. The converter cannot recover motion missing from a GIF. Keep the native CAD turntable or original camera footage to produce smoother clips.

Test with `node --test qa/product-motion.test.mjs qa/customer-homepage-ui.test.mjs`. Check desktop and mobile card navigation, viewport pause, hidden tabs, reduced motion, fallback, original downloads and access before release.

## MP4-first product heroes

Range gallery and Corporate Gifts product images accept a browser-decodable MP4 up to 25 MiB. Use a silent H.264 clip for cross-browser playback. The uploader preserves the file, including any audio track, and the player is muted. Set the Corporate Gifts hero or move the Range clip to position one. Explicit finish and colour choices retain their own pictures.

The gallery stores a first-frame JPEG reference ending in .video.jpg for static image consumers. The playback service requires that JPEG's current token and the recorded generation of its exact sibling .video.mp4. The signed URL pins that generation. Never put expiring URLs in catalogue records. Older GIFs still use the original conversion path. When a backed-up animation is retired, its legacy URL may serve JPEG bytes with image/jpeg. Keep the token, check the new generation's video and poster and verify downloads before retiring the prior derivatives. The conversion worker skips JPEG objects.
