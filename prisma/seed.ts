import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const books = [
  {
    title: "Stand Firm! Like Hezekiah",
    slug: "stand-firm-like-hezekiah",
    author: "Andrew D. Umoren",
    description: "Standing strong in faith when the enemy surrounds you. A powerful study of Hezekiah's unwavering trust in God during one of the most dangerous moments in Israel's history.",
    longDescription: "What do you do when the enemy surrounds you, his threats are real, and deliverance seems impossible? You Stand Firm. In this powerful book, Andrew D. Umoren walks us through one of the most dramatic moments in the Bible — the story of King Hezekiah, surrounded by the most powerful army the world had ever seen. Through rich biblical exposition and practical application, discover what it means to Stand Firm when your back is against the wall. This book will strengthen your faith, sharpen your spiritual posture, and teach you how to trust God completely — even when the odds are impossible.",
    price: 12.99,
    digitalPrice: 7.99,
    coverImage: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop",
    category: "Faith & Devotion",
    tags: ["Biblical Truth", "Spiritual Warfare", "Faith"],
    isNewRelease: false,
    isFeatured: true,
    hasDigital: true,
    hasPhysical: true,
    stock: 100,
    pages: 182,
  },
  {
    title: "The Double-Minded Man",
    slug: "the-double-minded-man",
    author: "Andrew D. Umoren",
    description: "The danger of divided loyalties and how to make up your mind. A deep dive into the power of wholehearted devotion to God.",
    longDescription: "James 1:8 says, 'A double-minded man is unstable in all his ways.' But what exactly is double-mindedness, and why is it so dangerous? In The Double-Minded Man, Andrew D. Umoren takes a piercing look at the danger of divided loyalties — people who say they believe God but consistently choose the world, people who pray for God's will but then do their own. With biblical clarity, real-life illustrations, and practical steps, this book will challenge you to choose your side, make up your mind, and walk in the kind of undivided commitment that releases God's full power in your life. A Call to Clarity. A Life of Purpose.",
    price: 12.99,
    digitalPrice: 7.99,
    coverImage: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop",
    category: "Discipleship",
    tags: ["Biblical Truth", "Practical Steps", "Life-Changing"],
    isNewRelease: true,
    isFeatured: true,
    hasDigital: true,
    hasPhysical: true,
    stock: 100,
    pages: 204,
  },
  {
    title: "Mephibosheth",
    slug: "mephibosheth",
    author: "Andrew D. Umoren",
    description: "The story of undeserved grace and a seat at the King's table. How Mephibosheth foreshadowed Christ and the gospel.",
    longDescription: "Hidden in one of the most overlooked stories in the Old Testament is one of the most stunning pictures of grace ever recorded. Mephibosheth — crippled, forgotten, hiding in a desolate place — is suddenly summoned to the King's table. Not because of what he did. Not because of who he was. But because of a covenant. In this book, Andrew D. Umoren unpacks the extraordinary story of Mephibosheth and reveals how his life is a type and shadow of every believer's story. You were broken. You were hiding. But the King remembered you — and He has set a place for you at His table.",
    price: 12.99,
    digitalPrice: 7.99,
    coverImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=600&fit=crop",
    category: "Faith & Devotion",
    tags: ["Grace", "Biblical Truth", "Encouragement"],
    isNewRelease: true,
    isFeatured: true,
    hasDigital: true,
    hasPhysical: true,
    stock: 100,
    pages: 156,
  },
  {
    title: "Those Who Don't Please God",
    slug: "those-who-dont-please-god",
    author: "Andrew D. Umoren",
    description: "Lessons from Israel's wilderness for our walk today. From 1 Corinthians 10:1-12 — lessons every believer must learn.",
    longDescription: "The children of Israel had everything. They had God's presence, His provision, His protection — and they still failed. In 1 Corinthians 10, Paul holds up their example and says: 'These things happened as examples for us.' In Those Who Don't Please God, Andrew D. Umoren examines the specific sins that caused an entire generation to fall in the wilderness, and draws startling, sobering lessons for modern believers. This is not a book about condemnation — it is a book about warning. A book that will cause you to examine your heart, recalibrate your walk, and choose to be the kind of believer who pleases God.",
    price: 12.99,
    digitalPrice: 7.99,
    coverImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=600&fit=crop",
    category: "Spiritual Growth",
    tags: ["Spiritual Growth", "Warning", "Biblical Truth"],
    isNewRelease: false,
    isFeatured: true,
    hasDigital: true,
    hasPhysical: true,
    stock: 100,
    pages: 178,
  },
  {
    title: "Just a Little...",
    slug: "just-a-little",
    author: "Andrew D. Umoren",
    description: "Small choices. Eternal consequences. How the smallest decisions can change generations.",
    longDescription: "We have been deceived into thinking that big sin is the main problem. But what about the little ones? The little compromise. The little lie. The little shortcut. The little lukewarmness. In Just a Little..., Andrew D. Umoren unearths the devastating power of small decisions and shows how history has been changed — for better and for worse — by moments that seemed insignificant at the time. This book is a call to take seriously the small things in your walk with God, because small decisions have eternal consequences. Small choices change generations.",
    price: 10.99,
    digitalPrice: 6.99,
    coverImage: "https://images.unsplash.com/photo-1550399105-c4db5fb85c18?w=400&h=600&fit=crop",
    category: "Christian Living",
    tags: ["Practical Wisdom", "Life-Changing", "Eternal Impact"],
    isNewRelease: false,
    isFeatured: true,
    hasDigital: true,
    hasPhysical: true,
    stock: 100,
    pages: 142,
  },
];

async function main() {
  console.log("🌱 Seeding Stand Firm Publishing database...");

  // Upsert books (won't fail if they already exist)
  for (const book of books) {
    await prisma.book.upsert({
      where: { slug: book.slug },
      update: book,
      create: book,
    });
    console.log(`✅ Seeded: ${book.title}`);
  }

  console.log("✨ Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
