import { eq, sql } from "drizzle-orm";

import { client, db } from "./index";
import {
  categories,
  coupons,
  products,
  productVariants,
  recommendationGroupItems,
  recommendationGroups,
} from "./schema";

const images = {
  nikeRed: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&h=800&fit=crop&auto=format",
  nikeGray: "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&h=800&fit=crop&auto=format",
  nikeOnRoad: "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=800&h=800&fit=crop&auto=format",
  trackPants: "https://images.unsplash.com/photo-1715532098035-a343b26eaeaa?w=800&h=800&fit=crop&auto=format",
  yogaMat: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&h=800&fit=crop&auto=format",
  gymBag: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&h=800&fit=crop&auto=format",
  fitnessTracker: "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=800&h=800&fit=crop&auto=format",
  proteinShaker: "https://images.unsplash.com/photo-1622484211850-cc5a0d8cbb39?w=800&h=800&fit=crop&auto=format",
  foamRoller: "https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=800&h=800&fit=crop&auto=format",
  headphones: "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&h=800&fit=crop&auto=format",
  sportsWatch: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&h=800&fit=crop&auto=format",
  dumbbells: "https://images.unsplash.com/photo-1576678927484-cc907957088c?w=800&h=800&fit=crop&auto=format",
  resistanceBands: "https://images.unsplash.com/photo-1598289431512-b97b0917affc?w=800&h=800&fit=crop&auto=format",
  tennisRacket: "https://images.unsplash.com/photo-1622163642998-1ea32b0bbc67?w=800&h=800&fit=crop&auto=format",
  basketBall: "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&h=800&fit=crop&auto=format",
  swimmingGoggles: "https://images.unsplash.com/photo-1576610616656-d3aa5d1f4534?w=800&h=800&fit=crop&auto=format",
  waterBottle: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800&h=800&fit=crop&auto=format",
  backpack: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&h=800&fit=crop&auto=format",
  jumpRope: "https://images.unsplash.com/photo-1584735175315-9d5df23860bc?w=800&h=800&fit=crop&auto=format",
  cyclingGloves: "https://images.unsplash.com/photo-1558862107-d49ef2a04d72?w=800&h=800&fit=crop&auto=format",
};

const categorySeed: (typeof categories.$inferInsert)[] = [
  { id: "footwear", name: "Footwear", slug: "footwear", description: "Running and training shoes." },
  { id: "apparel", name: "Apparel", slug: "apparel", description: "Technical clothing for movement." },
  { id: "yoga", name: "Yoga", slug: "yoga", description: "Mats and supports for studio practice." },
  { id: "bags", name: "Bags", slug: "bags", description: "Gym bags and everyday sports carry." },
  { id: "wearables", name: "Wearables", slug: "wearables", description: "Training watches and fitness trackers." },
  { id: "hydration", name: "Hydration", slug: "hydration", description: "Bottles and shakers." },
  { id: "recovery", name: "Recovery", slug: "recovery", description: "Tools for mobility and recovery." },
  { id: "audio", name: "Audio", slug: "audio", description: "Headphones built for active days." },
  { id: "accessories", name: "Accessories", slug: "accessories", description: "Training essentials and add-ons." },
  { id: "racket-sports", name: "Racket Sports", slug: "racket-sports", description: "Equipment for the court." },
  { id: "team-sports", name: "Team Sports", slug: "team-sports", description: "Equipment for match day." },
  { id: "swimming", name: "Swimming", slug: "swimming", description: "Pool and open-water essentials." },
];

type SeedProduct = Omit<typeof products.$inferInsert, "price" | "originalPrice"> & {
  price: number;
  originalPrice?: number;
};

const productSeed: SeedProduct[] = [
  // Footwear
  { id: "pegasus-40", slug: "nike-air-zoom-pegasus-40", categoryId: "footwear", name: "Nike Air Zoom Pegasus 40", brand: "Nike", description: "A responsive everyday road-running shoe with balanced cushioning and dependable support.", price: 8995, originalPrice: 10995, rating: 48, reviewCount: 2341, imageUrl: images.nikeRed },
  { id: "cb1", slug: "nike-air-zoom-pegasus-41", categoryId: "footwear", name: "Nike Air Zoom Pegasus 41", brand: "Nike", description: "An updated daily trainer with responsive Air Zoom cushioning for road miles.", price: 9995, originalPrice: 12995, rating: 47, reviewCount: 2341, imageUrl: images.nikeGray },
  { id: "hy1", slug: "nike-react-infinity-run-4", categoryId: "footwear", name: "Nike React Infinity Run 4", brand: "Nike", description: "Supportive road shoe with plush ReactX foam for comfortable daily mileage.", price: 11495, rating: 48, reviewCount: 1876, imageUrl: images.nikeOnRoad },
  { id: "asics-gel-kayano-30", slug: "asics-gel-kayano-30", categoryId: "footwear", name: "Asics GEL-Kayano 30", brand: "Asics", description: "Maximum stability daily trainer with advanced PureGEL cushioning for smooth long runs.", price: 13999, originalPrice: 15999, rating: 48, reviewCount: 1520, imageUrl: images.nikeGray },
  { id: "adidas-ultraboost-light", slug: "adidas-ultraboost-light", categoryId: "footwear", name: "Adidas Ultraboost Light", brand: "Adidas", description: "Lightweight, high-energy return running shoe with Continental rubber grip.", price: 14999, originalPrice: 17999, rating: 47, reviewCount: 1890, imageUrl: images.nikeRed },
  { id: "hoka-clifton-9", slug: "hoka-clifton-9", categoryId: "footwear", name: "Hoka Clifton 9", brand: "Hoka", description: "Ultra-cushioned, lightweight daily trainer engineered for plush road mileage.", price: 12999, rating: 49, reviewCount: 2150, imageUrl: images.nikeOnRoad },
  { id: "puma-velocity-nitro-3", slug: "puma-velocity-nitro-3", categoryId: "footwear", name: "Puma Velocity Nitro 3", brand: "Puma", description: "Versatile running shoe featuring NITRO foam for responsive cushioning on all runs.", price: 9999, originalPrice: 11999, rating: 46, reviewCount: 940, imageUrl: images.nikeGray },
  { id: "decathlon-kalenji-run-support", slug: "decathlon-kalenji-run-support", categoryId: "footwear", name: "Kalenji Run Support Running Shoes", brand: "Decathlon", description: "Budget-friendly cushioned running shoe built for beginner runners easing into regular mileage.", price: 2499, rating: 43, reviewCount: 1240, imageUrl: images.nikeGray },
  { id: "adidas-duramo-sl", slug: "adidas-duramo-sl-running-shoes", categoryId: "footwear", name: "Adidas Duramo SL Running Shoes", brand: "Adidas", description: "Lightweight entry-level trainer with responsive Lightstrike cushioning for everyday runs.", price: 3499, originalPrice: 3999, rating: 44, reviewCount: 980, imageUrl: images.nikeRed },
  { id: "asics-patriot-13", slug: "asics-patriot-13-running-shoes", categoryId: "footwear", name: "Asics Patriot 13 Running Shoes", brand: "Asics", description: "Affordable neutral running shoe offering reliable cushioning for new runners building a habit.", price: 3999, rating: 45, reviewCount: 860, imageUrl: images.nikeOnRoad },
  { id: "nike-revolution-7", slug: "nike-revolution-7-running-shoes", categoryId: "footwear", name: "Nike Revolution 7 Running Shoes", brand: "Nike", description: "Soft foam midsole and breathable mesh upper for an easy, budget-friendly daily run.", price: 4499, originalPrice: 4999, rating: 44, reviewCount: 1560, imageUrl: images.nikeGray },
  { id: "yonex-power-cushion-65z3", slug: "yonex-power-cushion-65-z3-badminton-shoes", categoryId: "footwear", name: "Yonex Power Cushion 65 Z3 Badminton Shoes", brand: "Yonex", description: "Court shoe with Power Cushion midsole for shock absorption during rapid lateral movement.", price: 5999, originalPrice: 6999, rating: 47, reviewCount: 410, imageUrl: images.nikeOnRoad },
  { id: "nike-alphafly-3", slug: "nike-alphafly-3-racing-shoes", categoryId: "footwear", name: "Nike Alphafly 3 Racing Shoes", brand: "Nike", description: "Elite carbon-plated racing shoe with dual Zoom Air pods for marathon-day speed.", price: 22999, originalPrice: 24999, rating: 49, reviewCount: 320, imageUrl: images.nikeRed },
  { id: "hoka-rocket-x2", slug: "hoka-rocket-x-2-racing-shoes", categoryId: "footwear", name: "Hoka Rocket X 2 Racing Shoes", brand: "Hoka", description: "Carbon-plated PEBA racing shoe built for personal-best efforts on race day.", price: 19999, rating: 48, reviewCount: 275, imageUrl: images.nikeOnRoad },

  // Apparel
  { id: "cb2", slug: "nike-dri-fit-training-top", categoryId: "apparel", name: "Nike Dri-FIT Training Top", brand: "Nike", description: "Lightweight sweat-wicking training top for high-output sessions.", price: 2495, rating: 45, reviewCount: 1123, imageUrl: images.trackPants },
  { id: "ua-heatgear-tee", slug: "under-armour-heatgear-compression-tee", categoryId: "apparel", name: "Under Armour HeatGear Compression Tee", brand: "Under Armour", description: "Ultra-tight compression shirt built for maximum muscle support during workout sessions.", price: 1999, originalPrice: 2499, rating: 46, reviewCount: 1450, imageUrl: images.trackPants },
  { id: "adidas-run-shorts", slug: "adidas-own-the-run-shorts", categoryId: "apparel", name: "Adidas Own the Run Shorts", brand: "Adidas", description: "Breathable 7-inch running shorts with sweat-wicking AEROREADY technology.", price: 1799, originalPrice: 2299, rating: 45, reviewCount: 890, imageUrl: images.trackPants },
  { id: "puma-fit-joggers", slug: "puma-fit-tapered-joggers", categoryId: "apparel", name: "Puma FIT Tapered Joggers", brand: "Puma", description: "Comfortable moisture-wicking training pants designed for gym workouts and warm-ups.", price: 2999, originalPrice: 3499, rating: 47, reviewCount: 670, imageUrl: images.trackPants },

  // Yoga
  { id: "cb3", slug: "adidas-yoga-mat-premium", categoryId: "yoga", name: "Adidas Yoga Mat Premium", brand: "Adidas", description: "Cushioned non-slip mat designed for stable studio practice.", price: 2999, originalPrice: 3999, rating: 46, reviewCount: 876, imageUrl: images.yogaMat },
  { id: "ac1", slug: "liforme-yoga-mat-original", categoryId: "yoga", name: "Liforme Yoga Mat Original", brand: "Liforme", description: "Grippy alignment-marked mat with generous cushioning for daily practice.", price: 4999, rating: 48, reviewCount: 654, imageUrl: images.yogaMat },
  { id: "ah1", slug: "manduka-yoga-blocks-set", categoryId: "yoga", name: "Manduka Yoga Blocks Set", brand: "Manduka", description: "Stable high-density blocks that support alignment and deeper poses.", price: 1299, rating: 47, reviewCount: 2109, imageUrl: images.yogaMat },
  { id: "gaiam-yoga-strap", slug: "gaiam-align-yoga-strap", categoryId: "yoga", name: "Gaiam Align 8ft Yoga Strap", brand: "Gaiam", description: "Durable cotton strap with D-ring buckle to assist flexibility and pose depth.", price: 799, rating: 46, reviewCount: 1120, imageUrl: images.yogaMat },
  { id: "manduka-eko-mat", slug: "manduka-eko-lite-yoga-mat", categoryId: "yoga", name: "Manduka eKO Lite 4mm Yoga Mat", brand: "Manduka", description: "Eco-friendly natural tree rubber yoga mat offering exceptional grip and joint protection.", price: 5499, originalPrice: 6499, rating: 48, reviewCount: 940, imageUrl: images.yogaMat },

  // Bags
  { id: "cb4", slug: "puma-gym-duffle-bag-40l", categoryId: "bags", name: "Puma Gym Duffle Bag 40L", brand: "Puma", description: "A durable 40-litre duffle with separated storage for training gear.", price: 3499, rating: 44, reviewCount: 654, imageUrl: images.gymBag },
  { id: "aoc2", slug: "decathlon-gym-backpack-30l", categoryId: "bags", name: "Decathlon Gym Backpack 30L", brand: "Decathlon", description: "Practical 30-litre pack with dedicated training and shoe compartments.", price: 1999, originalPrice: 2499, rating: 44, reviewCount: 987, imageUrl: images.backpack },
  { id: "nike-brasilia-duffle", slug: "nike-brasilia-95-duffle-60l", categoryId: "bags", name: "Nike Brasilia 9.5 Medium Duffle 60L", brand: "Nike", description: "Spacious 60-litre gear bag with ventilated shoe compartment and padded shoulder strap.", price: 2795, originalPrice: 3295, rating: 47, reviewCount: 1560, imageUrl: images.gymBag },
  { id: "ua-undeniable-duffle", slug: "under-armour-undeniable-5-duffle", categoryId: "bags", name: "Under Armour Undeniable 5.0 Small Duffle", brand: "Under Armour", description: "Water-repellent UA Storm technology duffle built to handle daily athletic transport.", price: 3299, rating: 46, reviewCount: 1230, imageUrl: images.backpack },
  { id: "lining-badminton-kit-bag", slug: "li-ning-badminton-kit-bag", categoryId: "bags", name: "Li-Ning Badminton Kit Bag", brand: "Li-Ning", description: "Dedicated racket-sport bag with padded compartments for rackets, shoes, and shuttles.", price: 1999, rating: 44, reviewCount: 280, imageUrl: images.backpack },

  // Wearables
  { id: "col1", slug: "fitbit-charge-6-tracker", categoryId: "wearables", name: "Fitbit Charge 6 Tracker", brand: "Fitbit", description: "Compact fitness tracker with heart-rate, activity, and recovery insights.", price: 12999, originalPrice: 14999, rating: 46, reviewCount: 3210, imageUrl: images.fitnessTracker },
  { id: "hy2", slug: "garmin-forerunner-265", categoryId: "wearables", name: "Garmin Forerunner 265", brand: "Garmin", description: "GPS running watch with a bright AMOLED display and adaptive training metrics.", price: 34999, originalPrice: 39999, rating: 49, reviewCount: 987, imageUrl: images.sportsWatch },
  { id: "apple-watch-ultra-2", slug: "apple-watch-ultra-2-gps", categoryId: "wearables", name: "Apple Watch Ultra 2 GPS", brand: "Apple", description: "Rugged titanium multisport watch with dual-frequency GPS and up to 36 hours battery life.", price: 89900, originalPrice: 94900, rating: 49, reviewCount: 3410, imageUrl: images.sportsWatch },
  { id: "coros-pace-3", slug: "coros-pace-3-sport-watch", categoryId: "wearables", name: "Coros Pace 3 Sport Watch", brand: "Coros", description: "Featherlight GPS watch with next-gen heart-rate sensor and extended battery performance.", price: 22999, rating: 48, reviewCount: 870, imageUrl: images.fitnessTracker },

  // Hydration
  { id: "col2", slug: "blenderbottle-pro-series", categoryId: "hydration", name: "BlenderBottle Pro Series", brand: "BlenderBottle", description: "Leak-resistant shaker with a rounded base for smoother mixing.", price: 899, rating: 47, reviewCount: 5432, imageUrl: images.proteinShaker },
  { id: "aoc1", slug: "hydro-flask-water-bottle-32oz", categoryId: "hydration", name: "Hydro Flask Water Bottle 32oz", brand: "Hydro Flask", description: "Vacuum-insulated stainless bottle that keeps drinks cold through long sessions.", price: 2999, rating: 48, reviewCount: 3210, imageUrl: images.waterBottle },
  { id: "ah3", slug: "optimum-nutrition-shaker", categoryId: "hydration", name: "Optimum Nutrition Shaker", brand: "Optimum", description: "Compact marked shaker for supplements and post-training drinks.", price: 599, originalPrice: 799, rating: 46, reviewCount: 3456, imageUrl: images.proteinShaker },
  { id: "camelbak-podium", slug: "camelbak-podium-chill-24oz-bottle", categoryId: "hydration", name: "CamelBak Podium Chill 24oz Bottle", brand: "CamelBak", description: "Double-walled insulated bike bottle keeping water twice as cold.", price: 1499, rating: 47, reviewCount: 2890, imageUrl: images.waterBottle },
  { id: "yeti-rambler-half-gallon", slug: "yeti-rambler-half-gallon-jug", categoryId: "hydration", name: "Yeti Rambler Half Gallon Jug", brand: "Yeti", description: "Heavy-duty stainless vacuum jug with magnetic cap for extreme hydration needs.", price: 8999, originalPrice: 9999, rating: 49, reviewCount: 1670, imageUrl: images.proteinShaker },
  { id: "camelbak-ultra-handheld", slug: "camelbak-ultra-handheld-running-bottle", categoryId: "hydration", name: "CamelBak Ultra Handheld Running Bottle 500ml", brand: "CamelBak", description: "Ergonomic handheld flask with adjustable strap for hands-free running hydration.", price: 1999, rating: 46, reviewCount: 340, imageUrl: images.waterBottle },

  // Recovery
  { id: "col3", slug: "triggerpoint-foam-roller", categoryId: "recovery", name: "TriggerPoint Foam Roller", brand: "TriggerPoint", description: "Textured recovery roller for targeted muscle release and mobility work.", price: 2499, rating: 45, reviewCount: 1876, imageUrl: images.foamRoller },
  { id: "ah4", slug: "hyperice-foam-roller-mini", categoryId: "recovery", name: "Hyperice Foam Roller Mini", brand: "Hyperice", description: "Travel-sized recovery roller for focused muscle release anywhere.", price: 3999, rating: 48, reviewCount: 876, imageUrl: images.foamRoller },
  { id: "theragun-prime", slug: "theragun-prime-massage-gun", categoryId: "recovery", name: "Theragun Prime Percussive Therapy Device", brand: "Theragun", description: "Deep muscle treatment device engineered to release tension, soreness, and speed recovery.", price: 24999, originalPrice: 28999, rating: 49, reviewCount: 2540, imageUrl: images.foamRoller },
  { id: "hyperice-normatec-3", slug: "hyperice-normatec-3-legs-system", categoryId: "recovery", name: "Hyperice Normatec 3 Leg System", brand: "Hyperice", description: "Dynamic air compression leg boots designed to boost circulation and decrease fatigue.", price: 79999, rating: 48, reviewCount: 680, imageUrl: images.foamRoller },

  // Audio
  { id: "col4", slug: "sony-wh-1000xm5-sports", categoryId: "audio", name: "Sony WH-1000XM5 Sports", brand: "Sony", description: "Premium wireless headphones with adaptive noise cancellation.", price: 24999, originalPrice: 29999, rating: 48, reviewCount: 2109, imageUrl: images.headphones },
  { id: "aoc3", slug: "powerbeats-pro-wireless", categoryId: "audio", name: "PowerBeats Pro Wireless", brand: "Beats", description: "Secure-fit wireless earphones designed for movement and long workouts.", price: 14999, rating: 46, reviewCount: 1543, imageUrl: images.headphones },
  { id: "shokz-openrun-pro", slug: "shokz-openrun-pro-headphones", categoryId: "audio", name: "Shokz OpenRun Pro Headphones", brand: "Shokz", description: "Open-ear bone conduction headphones designed for situational awareness during road runs.", price: 14999, originalPrice: 16999, rating: 48, reviewCount: 3120, imageUrl: images.headphones },
  { id: "jabra-elite-8", slug: "jabra-elite-8-active-earbuds", categoryId: "audio", name: "Jabra Elite 8 Active Earbuds", brand: "Jabra", description: "Military-grade durable wireless earbuds with Dolby Audio and adaptive noise cancellation.", price: 17999, originalPrice: 19999, rating: 47, reviewCount: 1840, imageUrl: images.headphones },

  // Accessories
  { id: "hy3", slug: "nike-performance-socks-3-pack", categoryId: "accessories", name: "Nike Performance Socks 3pk", brand: "Nike", description: "Three pairs of cushioned training socks with sweat-wicking fabric.", price: 699, rating: 47, reviewCount: 5432, imageUrl: images.dumbbells },
  { id: "hy4", slug: "theraband-resistance-bands-set-pro", categoryId: "accessories", name: "Resistance Bands Set Pro", brand: "TheraBand", description: "Progressive resistance set for strength, mobility, and warm-up work.", price: 1599, rating: 46, reviewCount: 2341, imageUrl: images.resistanceBands },
  { id: "aoc4", slug: "rogue-speed-jump-rope-pro", categoryId: "accessories", name: "Speed Jump Rope Pro", brand: "Rogue", description: "Fast-bearing adjustable rope for conditioning and double-under practice.", price: 1499, rating: 45, reviewCount: 765, imageUrl: images.jumpRope },
  { id: "ah2", slug: "under-armour-cycling-gloves", categoryId: "accessories", name: "Under Armour Cycling Gloves", brand: "Under Armour", description: "Breathable padded gloves for grip and comfort on longer rides.", price: 1799, rating: 45, reviewCount: 654, imageUrl: images.cyclingGloves },
  { id: "harbinger-lifting-belt", slug: "harbinger-4-inch-leather-belt", categoryId: "accessories", name: "Harbinger 4-Inch Leather Lifting Belt", brand: "Harbinger", description: "Contoured leather belt providing solid lumbar support for heavy squats and deadlifts.", price: 2499, rating: 46, reviewCount: 1340, imageUrl: images.dumbbells },
  { id: "bowflex-selecttech-551", slug: "bowflex-selecttech-551-dumbbells", categoryId: "accessories", name: "Bowflex SelectTech 551 Adjustable Pair", brand: "Bowflex", description: "Rapid dial-adjustable dumbbell set replacing 15 pairs of weights in a compact footprint.", price: 34999, originalPrice: 39999, rating: 49, reviewCount: 2890, imageUrl: images.resistanceBands },
  { id: "yonex-mavis-350-shuttlecocks", slug: "yonex-mavis-350-shuttlecocks", categoryId: "accessories", name: "Yonex Mavis 350 Nylon Shuttlecocks (Tube of 6)", brand: "Yonex", description: "Durable nylon shuttlecocks with consistent flight, tuned for club-level badminton play.", price: 899, rating: 45, reviewCount: 730, imageUrl: images.dumbbells },
  { id: "nike-running-cap", slug: "nike-running-cap", categoryId: "accessories", name: "Nike Running Cap", brand: "Nike", description: "Lightweight sweat-wicking cap with reflective trim for low-light runs.", price: 899, rating: 44, reviewCount: 610, imageUrl: images.dumbbells },
  { id: "spibelt-running-hydration-belt", slug: "spibelt-running-hydration-belt", categoryId: "accessories", name: "SPIbelt Running Hydration Belt", brand: "SPIbelt", description: "No-bounce belt with expandable pouch for a phone, gels, and a soft flask.", price: 1499, rating: 45, reviewCount: 520, imageUrl: images.resistanceBands },
  { id: "2xu-compression-running-socks", slug: "2xu-compression-running-socks", categoryId: "accessories", name: "2XU Compression Running Socks", brand: "2XU", description: "Graduated compression socks that improve circulation on long training runs.", price: 1299, rating: 46, reviewCount: 480, imageUrl: images.cyclingGloves },
  { id: "bodyglide-anti-chafe-balm", slug: "bodyglide-anti-chafe-balm", categoryId: "accessories", name: "Body Glide Anti-Chafe Balm", brand: "Body Glide", description: "Skin-safe balm that prevents chafing and blisters during long runs and races.", price: 599, rating: 47, reviewCount: 910, imageUrl: images.jumpRope },

  // Racket Sports
  { id: "ac2", slug: "wilson-tennis-racket-pro", categoryId: "racket-sports", name: "Wilson Tennis Racket Pro", brand: "Wilson", description: "Balanced performance racket built for controlled power from the baseline.", price: 8999, originalPrice: 10999, rating: 46, reviewCount: 432, imageUrl: images.tennisRacket },
  { id: "babolat-pure-drive", slug: "babolat-pure-drive-2024-racket", categoryId: "racket-sports", name: "Babolat Pure Drive 2024 Tennis Racket", brand: "Babolat", description: "Iconic power racket engineered for explosive baseline winners and spin control.", price: 17999, originalPrice: 19999, rating: 48, reviewCount: 1560, imageUrl: images.tennisRacket },
  { id: "yonex-astrox-99", slug: "yonex-astrox-99-pro-badminton-racket", categoryId: "racket-sports", name: "Yonex Astrox 99 Pro Badminton Racket", brand: "Yonex", description: "Head-heavy power racket for steep, relentless overhead smashes.", price: 15499, originalPrice: 17499, rating: 49, reviewCount: 2410, imageUrl: images.tennisRacket },
  { id: "head-speed-mp", slug: "head-speed-mp-tennis-racket", categoryId: "racket-sports", name: "HEAD Speed MP Tennis Racket", brand: "HEAD", description: "Versatile racket featuring Auxetic technology for enhanced feel and swift maneuverability.", price: 16999, rating: 47, reviewCount: 980, imageUrl: images.tennisRacket },
  { id: "yonex-arcsaber-lite-3i", slug: "yonex-arcsaber-lite-3i-badminton-racket", categoryId: "racket-sports", name: "Yonex Arcsaber Lite 3i Badminton Racket", brand: "Yonex", description: "Lightweight, head-light racket built for fast swing speed and control at the net.", price: 3999, rating: 45, reviewCount: 520, imageUrl: images.tennisRacket },
  { id: "lining-xp-80", slug: "li-ning-xp-80-badminton-racket", categoryId: "racket-sports", name: "Li-Ning XP 80 Badminton Racket", brand: "Li-Ning", description: "Entry-level aluminium-graphite racket suited to casual and beginner play.", price: 1499, rating: 42, reviewCount: 610, imageUrl: images.tennisRacket },
  { id: "wilson-beginner-tennis-racket", slug: "wilson-beginner-tennis-racket", categoryId: "racket-sports", name: "Wilson Beginner Tennis Racket", brand: "Wilson", description: "Forgiving, larger sweet-spot racket designed for players learning the game.", price: 3499, rating: 43, reviewCount: 390, imageUrl: images.tennisRacket },

  // Team Sports
  { id: "ac3", slug: "spalding-basketball-official", categoryId: "team-sports", name: "Spalding Basketball Official", brand: "Spalding", description: "Official-size basketball with a durable all-surface composite cover.", price: 2499, rating: 45, reviewCount: 876, imageUrl: images.basketBall },
  { id: "adidas-ucl-pro-ball", slug: "adidas-pro-official-ucl-match-ball", categoryId: "team-sports", name: "Adidas Pro Official UCL Match Football", brand: "Adidas", description: "FIFA Quality Pro seamless match ball with thermally bonded surface for predictable flight.", price: 7999, originalPrice: 8999, rating: 48, reviewCount: 1890, imageUrl: images.basketBall },
  { id: "gilbert-rugby-ball", slug: "gilbert-g-tr4000-training-rugby-ball", categoryId: "team-sports", name: "Gilbert G-TR4000 Training Rugby Ball", brand: "Gilbert", description: "Durable grip-textured rugby training ball designed for club and school practice.", price: 2199, rating: 46, reviewCount: 740, imageUrl: images.basketBall },
  { id: "mikasa-volleyball", slug: "mikasa-v200w-indoor-match-volleyball", categoryId: "team-sports", name: "Mikasa V200W Indoor Match Volleyball", brand: "Mikasa", description: "Aerodynamic 18-panel dimpled design for superior ball control and flight accuracy.", price: 5499, rating: 49, reviewCount: 1120, imageUrl: images.basketBall },

  // Swimming
  { id: "ac4", slug: "speedo-swimming-goggles", categoryId: "swimming", name: "Speedo Swimming Goggles", brand: "Speedo", description: "Low-profile anti-fog goggles with an adjustable secure fit.", price: 1299, rating: 47, reviewCount: 1234, imageUrl: images.swimmingGoggles },
  { id: "speedo-fastskin-hyper", slug: "speedo-fastskin-hyper-elite-goggles", categoryId: "swimming", name: "Speedo Fastskin Hyper Elite Mirror Goggles", brand: "Speedo", description: "Hydrodynamic racing goggles engineered for maximum speed and leak-free security.", price: 4999, originalPrice: 5999, rating: 48, reviewCount: 1430, imageUrl: images.swimmingGoggles },
  { id: "arena-cobra-ultra", slug: "arena-cobra-ultra-swipe-mirror-goggles", categoryId: "swimming", name: "Arena Cobra Ultra Swipe Mirror Racing Goggles", brand: "Arena", description: "Ultra-sleek competition goggles featuring revolutionary anti-fog Swipe technology.", price: 5499, rating: 49, reviewCount: 1650, imageUrl: images.swimmingGoggles },
  { id: "tyr-pull-buoy", slug: "tyr-ergonomic-training-pull-buoy", categoryId: "swimming", name: "TYR Ergonomic Training Pull Buoy", brand: "TYR", description: "EVA foam training buoy designed to isolate leg movement and elevate upper body technique.", price: 1499, rating: 46, reviewCount: 820, imageUrl: images.swimmingGoggles },
];

const shoeIds = new Set([
  "pegasus-40",
  "cb1",
  "hy1",
  "asics-gel-kayano-30",
  "adidas-ultraboost-light",
  "hoka-clifton-9",
  "puma-velocity-nitro-3",
  "decathlon-kalenji-run-support",
  "adidas-duramo-sl",
  "asics-patriot-13",
  "nike-revolution-7",
  "yonex-power-cushion-65z3",
  "nike-alphafly-3",
  "hoka-rocket-x2",
]);

const couponSeed: (typeof coupons.$inferInsert)[] = [
  {
    id: "festival-sale",
    code: "FESTIVAL20",
    description: "Festival Sale — 20% off, up to ₹1,500.",
    discountType: "percent",
    discountValue: 20,
    minSubtotal: 200000,
    maxDiscount: 150000,
  },
  {
    id: "freedom-sale",
    code: "FREEDOM15",
    description: "Your special offer — flat ₹1,500 off orders over ₹4,999.",
    discountType: "fixed",
    discountValue: 150000,
    minSubtotal: 499900,
    maxDiscount: null,
  },
];

const freedomSaleProductIds = ["col4", "hy2", "hy1", "col1"];

const groupDefinitions = [
  { id: "home-content", strategy: "content", placement: "home", sortOrder: 1, products: ["ac1", "ac2", "ac3", "ac4"] },
  { id: "home-collaborative", strategy: "collaborative", placement: "home", sortOrder: 2, products: ["aoc1", "aoc2", "aoc3", "aoc4"] },
  { id: "home-hybrid", strategy: "hybrid", placement: "home", sortOrder: 3, products: ["ah1", "ah2", "ah3", "ah4"] },
  { id: "product-content", strategy: "content", placement: "product", sortOrder: 1, products: ["ac1", "ac2", "ac3", "ac4"] },
  { id: "product-collaborative", strategy: "collaborative", placement: "product", sortOrder: 2, products: ["aoc1", "aoc2", "aoc3", "aoc4"] },
  { id: "product-hybrid", strategy: "hybrid", placement: "product", sortOrder: 3, products: ["ah1", "ah2", "ah3", "ah4"] },
  { id: "cart-hybrid", strategy: "hybrid", placement: "cart", sortOrder: 1, products: ["ah1", "ah2", "ah3", "ah4"] },
  { id: "cart-collaborative", strategy: "collaborative", placement: "cart", sortOrder: 2, products: ["aoc1", "aoc2", "aoc3", "aoc4"] },
  { id: "cart-content", strategy: "content", placement: "cart", sortOrder: 3, products: ["ac1", "ac2", "ac3", "ac4"] },
  { id: "products-content", strategy: "content", placement: "products", sortOrder: 1, products: ["ac1", "ac2", "ac3", "ac4"] },
  { id: "products-collaborative", strategy: "collaborative", placement: "products", sortOrder: 2, products: ["aoc1", "aoc2", "aoc3", "aoc4"] },
  { id: "products-hybrid", strategy: "hybrid", placement: "products", sortOrder: 3, products: ["ah1", "ah2", "ah3", "ah4"] },
] as const;

const strategyCopy = {
  content: {
    title: "Explore Across Sports",
    subtitle: "A curated mix from distinct activities and categories",
    signal: "Curated from category context and catalog attributes",
    helpText: "This collection is maintained by the store team and intentionally spans multiple sports.",
  },
  collaborative: {
    title: "Useful Training Companions",
    subtitle: "Practical gear selected to support active routines",
    signal: "Curated accessory and equipment relationships",
    helpText: "This is a curated collection, not behavioral tracking or user-profile scoring.",
  },
  hybrid: {
    title: "Complete Your Kit",
    subtitle: "Complementary essentials for training and recovery",
    signal: "Curated complementary product rules",
    helpText: "Products are paired by their practical use together, without collecting personal history.",
  },
} as const;

await db.transaction(async (tx) => {
  await tx.insert(categories).values(categorySeed).onConflictDoNothing().run();

  await tx.insert(products)
    .values(
      productSeed.map((product) => ({
        ...product,
        price: product.price * 100,
        originalPrice: product.originalPrice ? product.originalPrice * 100 : null,
      })),
    )
    .onConflictDoNothing()
    .run();

  const variants: (typeof productVariants.$inferInsert)[] = [];
  for (const product of productSeed) {
    const sizes = shoeIds.has(product.id) ? ["UK 7", "UK 8", "UK 9", "UK 10", "UK 11"] : ["One Size"];
    for (const [index, size] of sizes.entries()) {
      variants.push({
        id: `${product.id}-${index + 1}`,
        productId: product.id,
        sku: `${product.id.toUpperCase()}-${index + 1}`,
        size,
        color: product.id === "pegasus-40" ? "Red" : "Default",
        stock: 25,
      });
    }
  }
  await tx.insert(productVariants).values(variants).onConflictDoNothing().run();

  await tx.insert(coupons).values(couponSeed).onConflictDoNothing().run();

  for (const group of groupDefinitions) {
    const copy = strategyCopy[group.strategy];
    await tx.insert(recommendationGroups)
      .values({
        id: group.id,
        strategy: group.strategy,
        placement: group.placement,
        sortOrder: group.sortOrder,
        title: copy.title,
        subtitle: copy.subtitle,
        signal: copy.signal,
        helpText: copy.helpText,
        contextProductId: group.placement === "product" ? "pegasus-40" : null,
      })
      .onConflictDoNothing()
      .run();

    await tx.insert(recommendationGroupItems)
      .values(
        group.products.map((productId, index) => ({
          groupId: group.id,
          productId,
          sortOrder: index + 1,
          tag: group.strategy === "hybrid" && index < 2 ? "Kit Pick" : null,
          tagColor: group.strategy === "hybrid" && index < 2 ? "#f59e0b" : null,
        })),
      )
      .onConflictDoNothing()
      .run();
  }

  await tx.insert(recommendationGroups)
    .values({
      id: "home-freedom-sale",
      strategy: "collaborative",
      placement: "home",
      sortOrder: 4,
      title: "Freedom Sale",
      subtitle: "Flat ₹1,500 off orders over ₹4,999 with code FREEDOM15",
      signal: "Curated premium picks eligible for the Freedom Sale discount",
      helpText: "This collection highlights higher-value gear where the flat Freedom Sale discount goes furthest. Apply code FREEDOM15 at checkout.",
      contextProductId: null,
    })
    .onConflictDoNothing()
    .run();

  await tx.insert(recommendationGroupItems)
    .values(
      freedomSaleProductIds.map((productId, index) => ({
        groupId: "home-freedom-sale",
        productId,
        sortOrder: index + 1,
        tag: "FREEDOM15",
        tagColor: "#f59e0b",
      })),
    )
    .onConflictDoNothing()
    .run();
});

const [{ count: productCount }] = await db.select({ count: sql<number>`count(*)` }).from(products).all();
const [{ count: groupCount }] = await db
  .select({ count: sql<number>`count(*)` })
  .from(recommendationGroups)
  .where(eq(recommendationGroups.active, true))
  .all();

console.log(`Seed complete: ${productCount} products, ${groupCount} recommendation groups.`);
client.close();
