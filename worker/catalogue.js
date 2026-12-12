// Optional `mrp` (integer paise): the real printed MRP. When it is higher than `price`, the product page shows it struck through with the % off.
// Only set an MRP the piece is genuinely sold at or labelled with — an invented "was" price is misleading under Indian consumer law.
// Optional `mrp` (integer paise): the real printed MRP. When it is higher than `price`, the product page shows it struck through with the % off.
// Only set an MRP the piece is genuinely sold at or labelled with — an invented "was" price is misleading under Indian consumer law.
// Every piece: brass base with an anti-tarnish gold-tone finish (not solid gold). Override `material` per piece if one differs.
// TODO(owner): ids 12–17 are NEVIQUE's own photographed earrings; names and prices are placeholders to confirm.
export const catalogue = [
  {
    "id": 0,
    "name": "The Twist Hoops",
    "category": "Earrings",
    "price": 79900,
    "image": "hero",
    "label": "THE EVERYDAY EDIT",
    "description": "Sculptural twists, a warm golden finish, and just the right amount of statement. Pair with an undone bun and your favourite white shirt.",
    "slug": "twist-hoops",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "festive"
    ],
    "stock": 24,
    "sku": "NV-ER-001",
    "badge": "Signature"
  },
  {
    "id": 1,
    "name": "The Emerald Muse",
    "category": "Necklaces",
    "price": 219000,
    "image": "necklace",
    "label": "A LITTLE COLOUR",
    "description": "A deep green centrepiece that catches the light. Wear solo for a quiet statement or layer with your everyday chain.",
    "slug": "emerald-muse",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 24,
    "sku": "NV-NK-002",
    "badge": "Signature"
  },
  {
    "id": 2,
    "name": "The Everyday Band",
    "category": "Rings",
    "price": 189000,
    "image": "rings",
    "label": "YOUR SIGNATURE",
    "description": "A simple, polished band in a warm golden finish. Wear it alone or stack it with your everyday favourites.",
    "slug": "forever-ring",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "party",
      "wedding"
    ],
    "stock": 24,
    "sku": "NV-RG-003",
    "badge": "Signature"
  },
  {
    "id": 3,
    "name": "The Golden Loop",
    "category": "Bracelets",
    "price": 169000,
    "image": "bracelet",
    "label": "STACK IT YOUR WAY",
    "description": "A polished finishing touch for your wrist. Let it shine on its own, or give your favourite stack a new companion.",
    "slug": "golden-loop",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 24,
    "sku": "NV-BR-004",
    "badge": "Signature"
  },
  {
    "id": 4,
    "name": "The Sculpted Drops",
    "category": "Earrings",
    "price": 249000,
    "image": "https://images.unsplash.com/photo-1727990865600-91f8cb8b0168?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "THE EVERYDAY EDIT",
    "description": "Softly sculpted drops that move as you do. Light enough for a full day, considered enough for the evening.",
    "slug": "sculpted-drops",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 18,
    "sku": "NV-ER-005",
    "badge": "New in"
  },
  {
    "id": 5,
    "name": "The Morning Studs",
    "category": "Earrings",
    "price": 189000,
    "image": "https://images.unsplash.com/photo-1701777892740-88419a701472?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "THE EVERYDAY EDIT",
    "description": "Small, polished and quietly confident. The pair you put on first and forget to take off.",
    "slug": "morning-studs",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "festive"
    ],
    "stock": 18,
    "sku": "NV-ER-006",
    "badge": "New in"
  },
  {
    "id": 6,
    "name": "The Fine Chain",
    "category": "Necklaces",
    "price": 229000,
    "image": "https://images.unsplash.com/photo-1611107683227-e9060eccd846?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "LAYER IT UP",
    "description": "A fine, fluid chain that rests just below the collarbone. Wear it alone, or as the first layer of many.",
    "slug": "fine-chain",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 18,
    "sku": "NV-NK-007",
    "badge": "New in"
  },
  {
    "id": 7,
    "name": "The Layered Muse",
    "category": "Necklaces",
    "price": 349000,
    "image": "https://images.unsplash.com/photo-1625792508553-5e66a81659fa?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "LAYER IT UP",
    "description": "A necklace with presence. Made for open necklines, long dinners and the photographs that follow.",
    "slug": "layered-muse",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 18,
    "sku": "NV-NK-008",
    "badge": "New in"
  },
  {
    "id": 8,
    "name": "The Signet",
    "category": "Rings",
    "price": 269000,
    "image": "https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "YOUR SIGNATURE",
    "description": "A modern take on a classic signet, with a smooth, weighty face. Made to be worn on any finger, every day.",
    "slug": "the-signet",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 18,
    "sku": "NV-RG-009",
    "badge": "New in"
  },
  {
    "id": 9,
    "name": "The Heirloom Ring",
    "category": "Rings",
    "price": 299000,
    "image": "https://images.unsplash.com/photo-1729101913526-e97b1462c3ea?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "YOUR SIGNATURE",
    "description": "A ring with the feel of something passed down. Detailed, warm and made for the moments worth remembering.",
    "slug": "heirloom-ring",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 18,
    "sku": "NV-RG-010",
    "badge": "New in"
  },
  {
    "id": 10,
    "name": "The Wrist Chain",
    "category": "Bracelets",
    "price": 219000,
    "image": "https://images.unsplash.com/photo-1744472457504-f99a96ecbd3e?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "STACK IT YOUR WAY",
    "description": "A delicate chain that catches the light with every gesture. Stack it, or let it stand alone.",
    "slug": "wrist-chain",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 18,
    "sku": "NV-BR-011",
    "badge": "New in"
  },
  {
    "id": 11,
    "name": "The Heritage Bangles",
    "category": "Bracelets",
    "price": 489000,
    "image": "https://images.unsplash.com/photo-1758995116383-f51775896add?auto=format&fit=crop&w=1000&h=1250&q=80",
    "label": "STACK IT YOUR WAY",
    "description": "Ornate bangles with a festive glow, made for mehendi nights, wedding mornings and every celebration in between.",
    "slug": "heritage-bangles",
    "finish": "Gold tone",
    "occasions": [
      "festive",
      "wedding"
    ],
    "stock": 18,
    "sku": "NV-BR-012",
    "badge": "New in"
  },
  {
    "id": 12,
    "name": "The Petal Bloom Studs",
    "category": "Earrings",
    "price": 129900,
    "image": "nv-petal",
    "gallery": [
      "nv-petal",
      "nv-petal-model",
      "nv-petal-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "description": "A five-petal bloom in mirror-polished gold tone, each petal gently curved so it catches the light from every angle.",
    "slug": "petal-bloom-studs",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-013",
    "badge": "Signature"
  },
  {
    "id": 13,
    "name": "The Molten Disc Studs",
    "category": "Earrings",
    "price": 149900,
    "image": "nv-disc",
    "gallery": [
      "nv-disc",
      "nv-disc-model",
      "nv-disc-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "description": "A softly rippled disc, half high-polish and half hammered texture, so the light moves across it as you turn.",
    "slug": "molten-disc-studs",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-014",
    "badge": "Signature"
  },
  {
    "id": 14,
    "name": "The Twin Dome Studs",
    "category": "Earrings",
    "price": 119900,
    "image": "nv-dome",
    "gallery": [
      "nv-dome",
      "nv-dome-model",
      "nv-dome-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "description": "Two plump, polished domes side by side. Bold enough to wear alone, easy enough for every day.",
    "slug": "twin-dome-studs",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-015",
    "badge": "New in"
  },
  {
    "id": 15,
    "name": "The Doorknocker Drops",
    "category": "Earrings",
    "price": 159900,
    "image": "nv-knocker",
    "gallery": [
      "nv-knocker",
      "nv-knocker-model",
      "nv-knocker-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "description": "A rounded tab and a soft-cornered frame that swings as you move. A modern take on the classic doorknocker drop.",
    "slug": "doorknocker-drops",
    "finish": "Gold tone",
    "occasions": [
      "party",
      "festive",
      "wedding"
    ],
    "stock": 20,
    "sku": "NV-ER-016",
    "badge": "Signature"
  },
  {
    "id": 16,
    "name": "The Puffed Heart Studs",
    "category": "Earrings",
    "price": 99900,
    "image": "nv-heart",
    "gallery": [
      "nv-heart",
      "nv-heart-model",
      "nv-heart-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "description": "A full, puffed heart in a high-shine golden finish. Sweet on its own, lovely as a gift.",
    "slug": "puffed-heart-studs",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "office",
      "party"
    ],
    "stock": 20,
    "sku": "NV-ER-017",
    "badge": "New in"
  },
  {
    "id": 17,
    "name": "The Hammered Leaf Studs",
    "category": "Earrings",
    "price": 139900,
    "image": "nv-crumple",
    "gallery": [
      "nv-crumple",
      "nv-crumple-model",
      "nv-crumple-box"
    ],
    "label": "THE NEVIQUE EDIT",
    "description": "A rectangle of hand-hammered texture with soft, uneven edges, so no two angles look the same.",
    "slug": "hammered-leaf-studs",
    "finish": "Gold tone",
    "occasions": [
      "daily",
      "party",
      "festive"
    ],
    "stock": 20,
    "sku": "NV-ER-018",
    "badge": "New in"
  }
].map(p => ({material: 'Brass base, anti-tarnish gold-tone finish', ...p}));
