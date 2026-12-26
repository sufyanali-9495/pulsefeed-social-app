const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const { validateImageUrl, escapeRegex } = require('../utils/validators');

const DEFAULT_PAGE_SIZE = 6;
const MAX_PAGE_SIZE = 20;

/**
 * GET /api/posts
 * Returns paginated public feed posts with support for sorting, filtering, and search.
 * Query params: page, limit, sort (latest|popular), scope (all|mine), search
 */
async function getPosts(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(req.query.limit, 10) || DEFAULT_PAGE_SIZE));
    const sortMode = req.query.sort === 'popular' ? 'popular' : 'latest';
    const scope = req.query.scope === 'mine' ? 'mine' : 'all';
    const search = String(req.query.search || '').trim();

    const filter = {};
    if (scope === 'mine') {
      if (!req.user) {
        return res.status(401).json({ error: 'Please log in to view your own posts.' });
      }
      filter.authorId = req.user._id;
    }

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { text: pattern },
        { authorUsername: pattern },
        { 'comments.text': pattern },
      ];
    }

    const sortSpec =
      sortMode === 'popular'
        ? { likesCount: -1, commentsCount: -1, createdAt: -1 }
        : { createdAt: -1 };

    const skip = (page - 1) * limit;
    const viewerId = req.user ? req.user._id : null;

    const [posts, total, totalUsers, totalPostsCount, aggregateStats, topContributors] =
      await Promise.all([
        Post.find(filter).sort(sortSpec).skip(skip).limit(limit),
        Post.countDocuments(filter),
        User.countDocuments(),
        Post.countDocuments(),
        Post.aggregate([
          {
            $group: {
              _id: null,
              totalLikes: { $sum: '$likesCount' },
              totalComments: { $sum: '$commentsCount' },
            },
          },
        ]),
        Post.aggregate([
          {
            $group: {
              _id: '$authorUsername',
              postsCount: { $sum: 1 },
              likesReceived: { $sum: '$likesCount' },
            },
          },
          { $sort: { likesReceived: -1, postsCount: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 0,
              username: '$_id',
              postsCount: 1,
              likesReceived: 1,
            },
          },
        ]),
      ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const stats = aggregateStats[0] || { totalLikes: 0, totalComments: 0 };

    return res.status(200).json({
      posts: posts.map((post) => post.toPublicJSON(viewerId)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
      meta: {
        totalUsers,
        totalPosts: totalPostsCount,
        totalLikes: stats.totalLikes || 0,
        totalComments: stats.totalComments || 0,
        topContributors,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/posts/:id
 * Fetches a single post by ID.
 */
async function getPostById(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    return res.status(200).json({
      post: post.toPublicJSON(req.user ? req.user._id : null),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/posts
 * Creates a new post containing text, image, or both (at least one is required).
 */
async function createPost(req, res, next) {
  try {
    const text = String(req.body?.text || '').trim();
    const imageCheck = validateImageUrl(req.body?.imageUrl);

    if (!imageCheck.valid) {
      return res.status(400).json({ error: imageCheck.message });
    }

    const imageUrl = imageCheck.value;

    if (!text && !imageUrl) {
      return res.status(400).json({
        error: 'Please write some text or attach an image to create a post.',
      });
    }

    if (text.length > 2000) {
      return res.status(400).json({ error: 'Post text cannot exceed 2000 characters.' });
    }

    const post = await Post.create({
      authorId: req.user._id,
      authorUsername: req.user.username,
      text,
      imageUrl,
    });

    return res.status(201).json({
      message: 'Post published successfully.',
      post: post.toPublicJSON(req.user._id),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/posts/:id
 * Allows only the original author to delete their own post.
 */
async function deletePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only delete your own posts.' });
    }

    await post.deleteOne();
    return res.status(200).json({
      message: 'Post deleted successfully.',
      deletedId: post._id.toString(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/posts/:id/like
 * Atomically toggles the authenticated user's like on a post.
 * Stores both userId and username directly inside the `posts` document.
 */
async function toggleLike(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid post ID format.' });
    }

    const userId = req.user._id;
    const username = req.user.username;

    // Try adding like atomically only if user hasn't already liked
    let updatedPost = await Post.findOneAndUpdate(
      { _id: id, 'likes.userId': { $ne: userId } },
      {
        $push: { likes: { userId, username, createdAt: new Date() } },
        $inc: { likesCount: 1 },
      },
      { new: true }
    );

    if (updatedPost) {
      return res.status(200).json({
        message: 'Post liked.',
        post: updatedPost.toPublicJSON(userId),
      });
    }

    // Otherwise try removing existing like atomically
    updatedPost = await Post.findOneAndUpdate(
      { _id: id, 'likes.userId': userId },
      {
        $pull: { likes: { userId } },
        $inc: { likesCount: -1 },
      },
      { new: true }
    );

    if (!updatedPost) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Guard against any negative count drift
    if (updatedPost.likesCount < 0 || updatedPost.likesCount !== updatedPost.likes.length) {
      updatedPost.likesCount = updatedPost.likes.length;
      await updatedPost.save();
    }

    return res.status(200).json({
      message: 'Like removed.',
      post: updatedPost.toPublicJSON(userId),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/posts/:id/comments
 * Appends a comment with the commenter's username directly inside the `posts` document.
 */
async function addComment(req, res, next) {
  try {
    const text = String(req.body?.text || '').trim();
    if (!text) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }
    if (text.length > 500) {
      return res.status(400).json({ error: 'Comment cannot exceed 500 characters.' });
    }

    const updatedPost = await Post.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          comments: {
            userId: req.user._id,
            username: req.user.username,
            text,
            createdAt: new Date(),
          },
        },
        $inc: { commentsCount: 1 },
      },
      { new: true, runValidators: true }
    );

    if (!updatedPost) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    return res.status(201).json({
      message: 'Comment added.',
      post: updatedPost.toPublicJSON(req.user._id),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/posts/:id/comments/:commentId
 * Allows a comment's author (or the post's author) to delete the comment.
 */
async function deleteComment(req, res, next) {
  try {
    const { id, commentId } = req.params;
    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    const viewerStr = req.user._id.toString();
    const isCommentAuthor = comment.userId.toString() === viewerStr;
    const isPostAuthor = post.authorId.toString() === viewerStr;

    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ error: 'You do not have permission to delete this comment.' });
    }

    comment.deleteOne();
    post.commentsCount = post.comments.length;
    await post.save();

    return res.status(200).json({
      message: 'Comment deleted.',
      post: post.toPublicJSON(req.user._id),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPosts,
  getPostById,
  createPost,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
};
