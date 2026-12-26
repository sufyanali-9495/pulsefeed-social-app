const express = require('express');
const {
  getPosts,
  getPostById,
  createPost,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
} = require('../controllers/postController');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Public feed (auth optional so `likedByMe` is accurate for signed-in users)
router.get('/', optionalAuth, getPosts);
router.get('/:id', optionalAuth, getPostById);

// Authenticated actions
router.post('/', requireAuth, createPost);
router.delete('/:id', requireAuth, deletePost);
router.post('/:id/like', requireAuth, toggleLike);
router.post('/:id/comments', requireAuth, addComment);
router.delete('/:id/comments/:commentId', requireAuth, deleteComment);

module.exports = router;
