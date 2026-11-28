# Just Server It — Aurora identity

## Source, not a lookalike

User-supplied `/Downloads/just server it logo.jpeg`, copied self-contained as `assets/brand/original.jpeg`. Cropped from 2752×1536 to the central app artwork; original pixels retained, outer checkerboard removed and rounded-corner alpha mask applied. No generative model or paid service used.

`scripts/prepare-brand.py` rebuilds `logo.png`, `app-icon.png` and `app.icns` with installed Pillow/macOS iconutil. The UI loads its logo with a relative build import; electron-builder uses the `.icns` for native packaging. Packaged assets are local and self-contained.

## Visual system

- Deep navy surfaces: `#0c1222`, `#141e33`, `#0f182b` in dark Aurora.
- Cyan action/focus: `#88d9ff` on dark, `#175c88` on light.
- Violet folders and amber accents echo the source without placing bright gradients behind body text.
- Warm off-white/light blue alternative for daylight work. Text and button contrast is measured for all six themes in both modes.
- System sans-serif typography, compact control labels, small intentional accent lines, quiet shadows. No external font or image requests.
- Reduced-motion CSS remains respected. Controls retain text alternatives when sidebar labels collapse.

## Voice

Helpful, plain, lightly playful. “Your storage, in orbit.” Not “revolutionary”, “perfect”, “unbreakable” or “military-grade”. Jokes decorate the introduction, not destructive confirmations. Safety messages stay direct.

## Names and continuity

Visible logo/brand: **Just Server It**. Creator copy uses the spelling requested for this edition: **Stefano Roman Gunness**. Existing bundle ID, application data path and Keychain service remain **JUST SERVER SERVICE**; no silent migration from the distinct older JUST SERVER IT product is attempted.

Creator story: **Reclaim your focus → Move with confidence → Build on your terms**. Inspirational, proactive, professional and modern: lead with the value of focused work, connect that value to concrete workflows, then invite the user to connect their own storage. This is a product-purpose narrative, not biographical evidence or a direct quote. Do not invent founder anecdotes, testimonials, guaranteed productivity gains or security claims.
