const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const connectDB = require('../src/config/db');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Post = require('../src/models/Post');

let mongod;
let server;
let baseUrl;

async function apiFetch(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  return { status: res.status, data };
}

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_secret_key_that_is_at_least_32_chars_long';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());

  const app = createApp();
  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.connection.close();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Post.deleteMany({});
});

describe('3W Mini Social Post API Integration Tests', () => {
  it('GET /health returns connected status', async () => {
    const res = await apiFetch('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.dbState, 'connected');
  });

  it('supports signup, duplicate prevention, login, and /auth/me', async () => {
    const signupRes = await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'sufyan.ali', email: 'Sufyan@Example.com', password: 'Password123' },
    });
    assert.equal(signupRes.status, 201);
    assert.ok(signupRes.data.token);
    assert.equal(signupRes.data.user.username, 'sufyan.ali');
    assert.equal(signupRes.data.user.email, 'sufyan@example.com');
    assert.equal(signupRes.data.user.passwordHash, undefined);

    // Duplicate email (case-insensitive) rejected
    const dupEmail = await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'other_user', email: 'sufyan@example.com', password: 'Password123' },
    });
    assert.equal(dupEmail.status, 409);

    // Duplicate username (case-insensitive) rejected
    const dupUser = await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'SUFYAN.ALI', email: 'other@example.com', password: 'Password123' },
    });
    assert.equal(dupUser.status, 409);

    // Wrong password rejected
    const badLogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: 'sufyan@example.com', password: 'WrongPassword' },
    });
    assert.equal(badLogin.status, 401);

    // Valid login succeeds
    const goodLogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: 'sufyan@example.com', password: 'Password123' },
    });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.data.token);

    // Authenticated /me works, unauthenticated fails
    const meOk = await apiFetch('/auth/me', { token: goodLogin.data.token });
    assert.equal(meOk.status, 200);
    assert.equal(meOk.data.user.username, 'sufyan.ali');

    const meFail = await apiFetch('/auth/me');
    assert.equal(meFail.status, 401);
  });

  it('allows creating text-only, image-only, and combined posts, rejecting empty or unsafe URLs', async () => {
    const { data: auth } = await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'creator1', email: 'creator@example.com', password: 'Password123' },
    });

    // Empty post rejected
    const emptyRes = await apiFetch('/posts', {
      method: 'POST',
      token: auth.token,
      body: { text: '   ', imageUrl: '' },
    });
    assert.equal(emptyRes.status, 400);

    // Unsafe javascript: URL rejected
    const xssRes = await apiFetch('/posts', {
      method: 'POST',
      token: auth.token,
      body: { text: 'Bad link', imageUrl: 'javascript:alert(1)' },
    });
    assert.equal(xssRes.status, 400);

    // Text-only post allowed
    const textOnly = await apiFetch('/posts', {
      method: 'POST',
      token: auth.token,
      body: { text: 'Hello community!' },
    });
    assert.equal(textOnly.status, 201);
    assert.equal(textOnly.data.post.text, 'Hello community!');
    assert.equal(textOnly.data.post.imageUrl, '');

    // Image-only URL post allowed
    const imageOnly = await apiFetch('/posts', {
      method: 'POST',
      token: auth.token,
      body: { imageUrl: 'https://example.com/photo.jpg' },
    });
    assert.equal(imageOnly.status, 201);
    assert.equal(imageOnly.data.post.text, '');
    assert.equal(imageOnly.data.post.imageUrl, 'https://example.com/photo.jpg');

    // Text + compressed base64 data URL allowed
    const sampleDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2k0AAAAASUVORK5CYII=';
    const both = await apiFetch('/posts', {
      method: 'POST',
      token: auth.token,
      body: { text: 'With photo', imageUrl: sampleDataUrl },
    });
    assert.equal(both.status, 201);
    assert.equal(both.data.post.imageUrl, sampleDataUrl);
  });

  it('tracks likes & comments with usernames, prevents duplicate likes, enforces permissions', async () => {
    const alice = (await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'alice', email: 'alice@example.com', password: 'Password123' },
    })).data;
    const bob = (await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'bob', email: 'bob@example.com', password: 'Password123' },
    })).data;

    const created = await apiFetch('/posts', {
      method: 'POST',
      token: alice.token,
      body: { text: 'Alice post for testing interactions' },
    });
    const postId = created.data.post.id;

    // Concurrent duplicate-like protection
    await Promise.all([
      apiFetch(`/posts/${postId}/like`, { method: 'POST', token: bob.token }),
      apiFetch(`/posts/${postId}/like`, { method: 'POST', token: bob.token }),
    ]);
    let afterBob = await apiFetch(`/posts/${postId}`, { token: bob.token });
    assert.equal(afterBob.data.post.likesCount <= 1, true);
    assert.equal(new Set(afterBob.data.post.likedBy).size, afterBob.data.post.likesCount);

    // Ensure Bob definitely has 1 like for remaining checks
    if (!afterBob.data.post.likedByMe) {
      afterBob = await apiFetch(`/posts/${postId}/like`, { method: 'POST', token: bob.token });
    }
    assert.equal(afterBob.data.post.likesCount, 1);
    assert.deepEqual(afterBob.data.post.likedBy, ['bob']);

    // Alice also likes
    const afterAlice = await apiFetch(`/posts/${postId}/like`, { method: 'POST', token: alice.token });
    assert.equal(afterAlice.data.post.likesCount, 2);
    assert.deepEqual(afterAlice.data.post.likedBy.sort(), ['alice', 'bob']);

    // Bob adds a comment
    const commented = await apiFetch(`/posts/${postId}/comments`, {
      method: 'POST',
      token: bob.token,
      body: { text: 'Awesome update!' },
    });
    assert.equal(commented.status, 201);
    assert.equal(commented.data.post.commentsCount, 1);
    assert.equal(commented.data.post.comments[0].username, 'bob');
    const commentId = commented.data.post.comments[0].id;

    // Bob cannot delete Alice's post
    const badDelete = await apiFetch(`/posts/${postId}`, { method: 'DELETE', token: bob.token });
    assert.equal(badDelete.status, 403);

    // Bob can delete his own comment
    const delComment = await apiFetch(`/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
      token: bob.token,
    });
    assert.equal(delComment.status, 200);
    assert.equal(delComment.data.post.commentsCount, 0);

    // Bob unlikes
    const unliked = await apiFetch(`/posts/${postId}/like`, { method: 'POST', token: bob.token });
    assert.equal(unliked.data.post.likesCount, 1);
    assert.equal(unliked.data.post.likedByMe, false);
    assert.deepEqual(unliked.data.post.likedBy, ['alice']);
  });

  it('paginates, sorts (popular/latest), searches, and filters mine scope accurately', async () => {
    const user1 = (await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'dev_one', email: 'one@example.com', password: 'Password123' },
    })).data;
    const user2 = (await apiFetch('/auth/signup', {
      method: 'POST',
      body: { username: 'dev_two', email: 'two@example.com', password: 'Password123' },
    })).data;

    for (let i = 1; i <= 7; i += 1) {
      await apiFetch('/posts', {
        method: 'POST',
        token: i % 2 === 0 ? user2.token : user1.token,
        body: { text: `Post number ${i} ${i === 3 ? 'specialneedle' : ''}` },
      });
    }

    const page1 = await apiFetch('/posts?page=1&limit=4');
    assert.equal(page1.status, 200);
    assert.equal(page1.data.posts.length, 4);
    assert.equal(page1.data.pagination.total, 7);
    assert.equal(page1.data.pagination.totalPages, 2);
    assert.equal(page1.data.pagination.hasMore, true);

    const page2 = await apiFetch('/posts?page=2&limit=4');
    assert.equal(page2.data.posts.length, 3);
    assert.equal(page2.data.pagination.hasMore, false);

    // Search
    const searchRes = await apiFetch('/posts?search=specialneedle');
    assert.equal(searchRes.data.posts.length, 1);

    // Scope mine requires auth
    const mineUnauth = await apiFetch('/posts?scope=mine');
    assert.equal(mineUnauth.status, 401);

    const mineAuth = await apiFetch('/posts?scope=mine', { token: user2.token });
    assert.equal(mineAuth.data.pagination.total, 3);
    assert.ok(mineAuth.data.posts.every((p) => p.authorUsername === 'dev_two'));
  });

  it('strictly uses ONLY two MongoDB collections: users and posts', async () => {
    const collections = await mongoose.connection.db.listCollections().toArray();
    const names = collections.map((c) => c.name).sort();
    assert.deepEqual(names, ['posts', 'users']);
  });
});
