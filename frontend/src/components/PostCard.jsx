import { useState } from 'react';
import { Heart, MessageCircle, Trash2 } from 'lucide-react';
import Avatar from './Avatar';
import CommentSection from './CommentSection';
import { formatLikesSummary, formatRelativeTime } from '../utils/formatters';

export default function PostCard({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onDeletePost,
  onOpenLightbox,
  onRequireAuth,
}) {
  const [commentsOpen, setCommentsOpen] = useState(post.commentsCount > 0 && post.commentsCount <= 2);
  const [showLikers, setShowLikers] = useState(false);
  const [likePop, setLikePop] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = currentUser && currentUser.id === post.authorId;
  const likesSummary = formatLikesSummary(
    post.likedBy || [],
    post.likedByMe,
    currentUser?.username
  );

  function handleLikeClick() {
    if (!currentUser) {
      onRequireAuth('login');
      return;
    }
    setLikePop(true);
    setTimeout(() => setLikePop(false), 300);
    onToggleLike(post.id);
  }

  async function handleDelete() {
    const confirmed = window.confirm('Delete this post permanently?');
    if (!confirmed) return;
    setDeleting(true);
    try {
      await onDeletePost(post.id);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article className="card post-card">
      <div className="post-header">
        <div className="post-author">
          <Avatar username={post.authorUsername} size="md" />
          <div>
            <div className="post-author-name">@{post.authorUsername}</div>
            <div className="post-timestamp">{formatRelativeTime(post.createdAt)}</div>
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={handleDelete}
            disabled={deleting}
            aria-label="Delete post"
            title="Delete post"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {post.text && <p className="post-body">{post.text}</p>}

      {post.imageUrl && (
        <div
          className="post-image-wrap"
          role="button"
          tabIndex={0}
          aria-label="View full image"
          onClick={() => onOpenLightbox(post.imageUrl)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenLightbox(post.imageUrl);
            }
          }}
        >
          <img
            src={post.imageUrl}
            alt={`Shared by ${post.authorUsername}`}
            className="post-image"
            loading="lazy"
          />
        </div>
      )}

      {(post.likesCount > 0 || post.commentsCount > 0) && (
        <div className="post-stats-row">
          <div>
            {post.likesCount > 0 && (
              <button
                type="button"
                className="likers-summary-btn"
                onClick={() => setShowLikers((prev) => !prev)}
                title="View everyone who liked this post"
              >
                <span className="heart-dot" aria-hidden="true">
                  <Heart size={10} fill="#ffffff" strokeWidth={2.5} />
                </span>
                <span>{likesSummary || `${post.likesCount} likes`}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="likers-summary-btn"
            onClick={() => setCommentsOpen((prev) => !prev)}
          >
            {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
          </button>
        </div>
      )}

      {showLikers && post.likedBy && post.likedBy.length > 0 && (
        <div className="likers-chips-panel" aria-label="Users who liked this post">
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
            Liked by:
          </span>
          {post.likedBy.map((name) => (
            <span key={name} className="liker-chip">
              @{name}
            </span>
          ))}
        </div>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={`post-action-btn ${post.likedByMe ? 'liked' : ''}`}
          onClick={handleLikeClick}
          aria-pressed={post.likedByMe}
        >
          <Heart
            size={18}
            fill={post.likedByMe ? '#e11d48' : 'none'}
            className={likePop ? 'animate-pop' : ''}
          />
          <span>
            {post.likedByMe ? 'Liked' : 'Like'} ({post.likesCount})
          </span>
        </button>

        <button
          type="button"
          className={`post-action-btn ${commentsOpen ? 'active' : ''}`}
          onClick={() => setCommentsOpen((prev) => !prev)}
          aria-expanded={commentsOpen}
        >
          <MessageCircle size={18} />
          <span>Comment ({post.commentsCount})</span>
        </button>
      </div>

      {commentsOpen && (
        <CommentSection
          post={post}
          currentUser={currentUser}
          onAddComment={onAddComment}
          onDeleteComment={onDeleteComment}
          onRequireAuth={onRequireAuth}
        />
      )}
    </article>
  );
}
