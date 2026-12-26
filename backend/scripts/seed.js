require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Post = require('../src/models/Post');

/**
 * Optional seed script for populating demo accounts and sample social feed posts.
 * Usage: npm run seed
 */
async function seed() {
  await connectDB(process.env.MONGODB_URI);

  const demoPasswordHash = await bcrypt.hash('Demo@1234', 10);
  const demoUsers = [
    { username: 'aarav.dev', email: 'aarav@demo.local', bio: 'Frontend developer exploring clean UI systems.' },
    { username: 'meera.k', email: 'meera@demo.local', bio: 'Product designer & community builder.' },
    { username: 'rohan_ui', email: 'rohan@demo.local', bio: 'Building fast web experiences with React.' },
  ];

  const userDocs = [];
  for (const data of demoUsers) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create({
        ...data,
        usernameLower: data.username.toLowerCase(),
        passwordHash: demoPasswordHash,
      });
    }
    userDocs.push(user);
  }

  const existingPosts = await Post.countDocuments();
  if (existingPosts > 0) {
    console.log(`[Seed] Skipping posts (${existingPosts} posts already exist).`);
  } else {
    const [aarav, meera, rohan] = userDocs;
    const now = Date.now();
    await Post.insertMany([
      {
        authorId: aarav._id,
        authorUsername: aarav.username,
        text: 'Welcome to the PulseFeed Social Board! Share project updates, screenshots, ideas, or quick wins with the community.',
        imageUrl: '',
        likes: [
          { userId: meera._id, username: meera.username, createdAt: new Date(now - 3600000) },
          { userId: rohan._id, username: rohan.username, createdAt: new Date(now - 3200000) },
        ],
        likesCount: 2,
        comments: [
          {
            userId: meera._id,
            username: meera.username,
            text: 'Love how clean and responsive this feed feels!',
            createdAt: new Date(now - 3000000),
          },
        ],
        commentsCount: 1,
        createdAt: new Date(now - 7200000),
      },
      {
        authorId: meera._id,
        authorUsername: meera.username,
        text: 'Wrapped up the morning design sprint — crisp card spacing and instant feedback make social feeds so much nicer to browse on mobile.',
        imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1080&q=80',
        likes: [
          { userId: aarav._id, username: aarav.username, createdAt: new Date(now - 1800000) },
        ],
        likesCount: 1,
        comments: [
          {
            userId: rohan._id,
            username: rohan.username,
            text: 'Totally agree! Pure CSS layout without bloat keeps it super snappy.',
            createdAt: new Date(now - 1500000),
          },
        ],
        commentsCount: 1,
        createdAt: new Date(now - 3600000),
      },
      {
        authorId: rohan._id,
        authorUsername: rohan.username,
        text: 'Quick tip for anyone deploying full-stack apps: storing compressed images or URLs reliably ensures your feed never shows broken photos after server restarts.',
        imageUrl: '',
        likes: [],
        likesCount: 0,
        comments: [],
        commentsCount: 0,
        createdAt: new Date(now - 1200000),
      },
    ]);
    console.log('[Seed] Inserted 3 sample posts.');
  }

  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log('[Seed] Collections present:', collections.map((c) => c.name));
  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
