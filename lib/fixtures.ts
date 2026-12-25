import type { Book } from "@prisma/client";

/**
 * Optional local preview for empty or unavailable data sources.
 * Production must never substitute sample books for the live catalogue.
 */
export const PREVIEW_ENABLED =
  process.env.NODE_ENV !== "production" && process.env.SFP_PREVIEW_DATA === "1";

const base = {
  subtitle:null,language:null,releaseBackground:null,extraImages:[],
  mixamPrintLink:null,mixamHardbackLink:null,amazonLink:null,appleBooksLink:null,googleBooksLink:null,visibility:"published",
  author: "Andrew D. Umoren",
  coverImage: "",
  hasDigital: true,
  hasPhysical: true,
  digitalFileUrl: null,
  stock: 100,
  isbn: null,
  publishedAt: new Date("2025-09-01"),
  createdAt: new Date("2025-09-01"),
  updatedAt: new Date("2025-09-01"),
  longDescription: null,
  heroPosition: null,
};

export const PREVIEW_BOOKS: Book[] = [
  {
    ...base,
    id: "px1",
    title: "Stand Firm! Like Hezekiah",
    slug: "stand-firm-like-hezekiah",
    coverImage: "/hezekiah.webp",
    description:
      "Standing strong in faith when the enemy surrounds you. A study of Hezekiah's unwavering trust in God during one of the most dangerous moments in Israel's history.",
    longDescription:
      "What do you do when the enemy surrounds you, his threats are real, and deliverance seems impossible? You stand firm. Andrew D. Umoren walks through one of the most dramatic moments in Scripture — King Hezekiah, surrounded by the most powerful army the world had seen. Through rich biblical exposition and practical application, discover what it means to stand firm when your back is against the wall.",
    price: 12.99,
    digitalPrice: 7.99,
    category: "Faith & Devotion",
    tags: ["Biblical Truth", "Spiritual Warfare", "Faith"],
    isNewRelease: false,
    isFeatured: true,
    pages: 182,
    publishedAt: new Date("2024-04-12"),
    createdAt: new Date("2024-04-12"),
  },
  {
    ...base,
    id: "px2",
    title: "The Double-Minded Man",
    slug: "the-double-minded-man",
    coverImage: "/double-minded.webp",
    heroPosition: 3,
    description:
      "The danger of divided loyalties and how to make up your mind. A deep dive into the power of wholehearted devotion to God.",
    longDescription:
      "James 1:8 says a double-minded man is unstable in all his ways. But what exactly is double-mindedness, and why is it so dangerous? A piercing look at divided loyalties — people who say they believe God but consistently choose the world. With biblical clarity, real-life illustration and practical steps, this book will challenge you to choose your side and walk in undivided commitment.",
    price: 12.99,
    digitalPrice: 7.99,
    category: "Discipleship",
    tags: ["Biblical Truth", "Practical Steps", "Life-Changing"],
    isNewRelease: true,
    isFeatured: true,
    pages: 204,
    publishedAt: new Date("2026-05-20"),
    createdAt: new Date("2026-05-20"),
  },
  {
    ...base,
    id: "px3",
    title: "Mephibosheth",
    slug: "mephibosheth",
    coverImage: "/mephibosheth.webp",
    heroPosition: 1,
    description:
      "The story of undeserved grace and a seat at the King's table — how Mephibosheth foreshadowed Christ and the gospel.",
    longDescription:
      "Hidden in one of the most overlooked stories in the Old Testament is one of the most stunning pictures of grace ever recorded. Mephibosheth — crippled, forgotten, hiding in a desolate place — is suddenly summoned to the King's table. Not because of what he did, but because of a covenant.",
    price: 12.99,
    digitalPrice: 7.99,
    category: "Faith & Devotion",
    tags: ["Grace", "Biblical Truth", "Encouragement"],
    isNewRelease: true,
    isFeatured: true,
    pages: 156,
    publishedAt: new Date("2026-03-02"),
    createdAt: new Date("2026-03-02"),
  },
  {
    ...base,
    id: "px4",
    title: "Those Who Don't Please God",
    slug: "those-who-dont-please-god",
    description:
      "Lessons from Israel's wilderness for our walk today, drawn from 1 Corinthians 10:1-12.",
    longDescription:
      "The children of Israel had everything — God's presence, His provision, His protection — and they still failed. In 1 Corinthians 10, Paul holds up their example and says these things happened as examples for us. A sober examination of the sins that caused a generation to fall in the wilderness.",
    price: 12.99,
    digitalPrice: 7.99,
    category: "Spiritual Growth",
    tags: ["Spiritual Growth", "Warning", "Biblical Truth"],
    isNewRelease: false,
    isFeatured: true,
    pages: 178,
    publishedAt: new Date("2025-08-18"),
    createdAt: new Date("2025-08-18"),
  },
  {
    ...base,
    id: "px5",
    title: "Just a Little...",
    slug: "just-a-little",
    description:
      "Small choices, eternal consequences — how the smallest decisions can change generations.",
    longDescription:
      "We have been deceived into thinking that big sin is the main problem. But what about the little ones? The little compromise. The little lie. The little lukewarmness. This book unearths the devastating power of small decisions and shows how history has been changed by moments that seemed insignificant at the time.",
    price: 10.99,
    digitalPrice: 6.99,
    category: "Christian Living",
    tags: ["Practical Wisdom", "Life-Changing", "Eternal Impact"],
    isNewRelease: false,
    isFeatured: true,
    pages: 142,
    publishedAt: new Date("2025-01-30"),
    createdAt: new Date("2025-01-30"),
  },
  {
    ...base,
    id: "preview-labour",
    title: "Stand Firm: Your Labour Is Not in Vain",
    slug: "stand-firm-your-labour-is-not-in-vain",
    description: "Jesus said those who endure to the end will be saved — but real endurance is far harder than it sounds.\n\nStand Firm reveals what weakens faith, reminds believers that nothing done for God is ever wasted, and shows how to truly endure with the Spirit’s help.\n\nThrough the stories of Müller, Perpetua and Felicity, William Booth, and others, it guides you toward hearing, “Well done, thou good and faithful servant.”",
    category: "Spiritual Growth",
    tags: [],
    heroPosition: 2,
    coverImage: "/stand-firm-labour.webp",
    hasPhysical: false,
    price: 0,
    digitalPrice: 0,
    isNewRelease: false,
    isFeatured: true,
    pages: 95,
    publishedAt: new Date("2026-07-25"),
  },
];
