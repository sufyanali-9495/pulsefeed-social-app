const mongoose = require('mongoose');

/**
 * Embedded sub-schema for likes inside a Post document.
 * Storing liker usernames directly avoids creating a separate `likes` collection.
 */
const likeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/**
 * Embedded sub-schema for comments inside a Post document.
 * Storing comments directly avoids creating a separate `comments` collection.
 */
const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Collection 2 of 2: `posts`
 * Stores post content (text, image, or both) along with denormalized counts
 * and embedded liker/commenter usernames for fast single-query feed rendering.
 */
const postSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    authorUsername: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    likes: {
      type: [likeSchema],
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'posts',
    timestamps: true,
    versionKey: false,
  }
);

// Indexes tuned for public feed pagination and sorting
postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1, createdAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });

/**
 * Formats a post document for API consumers, including viewer-specific `likedByMe`.
 */
postSchema.methods.toPublicJSON = function toPublicJSON(viewerId = null) {
  const viewerStr = viewerId ? viewerId.toString() : null;
  const likes = this.likes || [];
  const comments = this.comments || [];

  return {
    id: this._id.toString(),
    authorId: this.authorId.toString(),
    authorUsername: this.authorUsername,
    text: this.text || '',
    imageUrl: this.imageUrl || '',
    likesCount: typeof this.likesCount === 'number' ? this.likesCount : likes.length,
    likedByMe: viewerStr ? likes.some((entry) => entry.userId.toString() === viewerStr) : false,
    likedBy: likes.map((entry) => entry.username),
    commentsCount: typeof this.commentsCount === 'number' ? this.commentsCount : comments.length,
    comments: comments
      .slice()
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((entry) => ({
        id: entry._id.toString(),
        userId: entry.userId.toString(),
        username: entry.username,
        text: entry.text,
        createdAt: entry.createdAt,
      })),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('Post', postSchema);
