# ApuraPet Firestore Security Specification (Phase 0)

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`pets`, `addresses`, `paymentMethods`, `orders`) is strictly private PII/user state accessible only when `request.auth != null && request.auth.uid == userId`.
2. Subcollection documents must reference a valid existing parent `/users/{userId}` document on single-document operations (`create`, `update`) and carry an immutable `ownerId == userId`.
3. `paymentMethods` may only store `last4` (max 4 digits) and alias metadata (`isDemo == true`) — full PANs, CVV, or expiry secrets are rejected by schema and key allowlists.
4. `orders` must carry `isDemo == true`, `orderNumber` matching `^AP-[0-9]+$`, valid total/subtotal bounds, and bounded `items` (`1..30`). Terminal order states (`entregado`, `cancelado`) are immutable.
5. `pets.photoDataUrl` accepts only empty string or validated base64 `jpeg`/`png`/`webp` image data URLs capped at 140,000 characters (blocking `svg+xml`, `javascript:`, or oversized payloads).
6. Collection `list` queries never invoke `get()`/`exists()` and always enforce `resource.data.ownerId == request.auth.uid`.

## Dirty Dozen Adversarial Payloads (Expect PERMISSION_DENIED)
1. Cross-user profile read (`GET /users/otherUid` as `alice`).
2. Users collection listing (`LIST /users` as `alice`).
3. Shadow field injection on profile create (`{ ..., isAdmin: true }`).
4. Identity spoofing on pet create (`/users/alice/pets/p1` with `ownerId: "bob"`).
5. Oversized ID poisoning (`PUT /users/alice/pets/${"a".repeat(200)}`).
6. Invalid pet photo XSS payload (`photoDataUrl: "data:image/svg+xml;base64,..."`).
7. Timestamp spoofing (`createdAt` != `request.time`).
8. Immutable `ownerId` mutation on address update.
9. Full card PAN or CVV shadow field in paymentMethods (`{ ..., cardNumber: "4242424242424242", cvv: "123" }`).
10. Non-demo payment/order injection (`isDemo: false`).
11. Unbounded favorites array (`favoriteIds` length > 50).
12. Terminal order status reversal (`status: "entregado"` -> `"en_camino"`).
