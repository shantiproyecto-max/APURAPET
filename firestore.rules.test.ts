// Dirty Dozen Security Rule Verification Cases for ApuraPet Firestore
// Validates negative expectations (PERMISSION_DENIED) for identity, integrity, and state laws.

export const DIRTY_DOZEN_CASES = [
  { name: "Cross-user profile read", path: "/users/bob", operation: "get", uid: "alice" },
  { name: "Unscoped users list query", path: "/users", operation: "list", uid: "alice" },
  {
    name: "Shadow role field injection",
    path: "/users/alice",
    operation: "create",
    uid: "alice",
    payload: { uid: "alice", isAdmin: true },
  },
  {
    name: "Owner ID spoofing on pet create",
    path: "/users/alice/pets/pet1",
    operation: "create",
    uid: "alice",
    payload: { ownerId: "bob", name: "Toby" },
  },
  {
    name: "Path variable length poisoning",
    path: `/users/alice/pets/${"x".repeat(150)}`,
    operation: "create",
    uid: "alice",
  },
  {
    name: "SVG script image URL injection in pet photo",
    path: "/users/alice/pets/pet2",
    operation: "create",
    uid: "alice",
    payload: { ownerId: "alice", photoDataUrl: "data:image/svg+xml;base64,PHN2Zz4=" },
  },
  {
    name: "Client-forged createdAt timestamp",
    path: "/users/alice/addresses/addr1",
    operation: "create",
    uid: "alice",
    payload: { ownerId: "alice", createdAt: "2020-01-01T00:00:00Z" },
  },
  {
    name: "Immutable ownerId mutation on update",
    path: "/users/alice/addresses/addr1",
    operation: "update",
    uid: "alice",
    payload: { ownerId: "bob" },
  },
  {
    name: "Prohibited full PAN / CVV storage in paymentMethods",
    path: "/users/alice/paymentMethods/pm1",
    operation: "create",
    uid: "alice",
    payload: { ownerId: "alice", last4: "4242424242424242", cvv: "123", isDemo: true },
  },
  {
    name: "Non-demo order spoofing",
    path: "/users/alice/orders/ord1",
    operation: "create",
    uid: "alice",
    payload: { ownerId: "alice", orderNumber: "AP-100001", isDemo: false },
  },
  {
    name: "Oversized favoriteIds array DoS",
    path: "/users/alice",
    operation: "update",
    uid: "alice",
    payload: { favoriteIds: Array.from({ length: 60 }, (_, i) => `prod-${i}`) },
  },
  {
    name: "Terminal order state tampering",
    path: "/users/alice/orders/ord1",
    operation: "update",
    uid: "alice",
    payload: { status: "en_camino" },
  },
];
