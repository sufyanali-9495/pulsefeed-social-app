import { useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import Avatar from './Avatar';
import { formatRelativeTime } from '../utils/formatters';

export default function CommentSection({
  post,
  currentUser,
  onAddComment,
  onDeleteComment,
  onRequireAuth,
}) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isPostOwner = currentUser && currentUser.id === post.authorId;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('login');
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      await onAddComment(post.id, trimmed);
      setText('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="comments-section">
      {post.comments.length > 0 ? (
        <div className="comment-list">
          {post.comments.map((comment) => {
            const canDelete =
              currentUser && (currentUser.id === comment.userId || isPostOwner);
            return (
              <div key={comment.id} className="comment-item">
                <Avatar username={comment.username} size="sm" />
                <div className="comment-bubble">
                  <div className="comment-head">
                    <div>
                      <span className="comment-author">@{comment.username}</span>{' '}
                      <span className="comment-time">{formatRelativeTime(comment.createdAt)}</span>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        className="comment-delete-btn"
                        onClick={() => onDeleteComment(post.id, comment.id)}
                        aria-label={`Delete comment by ${comment.username}`}
                        title="Delete comment"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <p className="comment-text">{comment.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="comments-empty">No comments yet. Start the conversation!</p>
      )}

      <form className="comment-form" onSubmit={handleSubmit}>
        <Avatar username={currentUser ? currentUser.username : 'G'} size="sm" />
        <input
          type="text"
          className="comment-input"
          placeholder={
            currentUser ? 'Write a comment...' : 'Log in to write a comment...'
          }
          maxLength={500}
          value={text}
          onFocus={() => {
            if (!currentUser) onRequireAuth('login');
          }}
          onChange={(e) => setText(e.target.value)}
          aria-label="Add a comment"
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={submitting || !text.trim()}
          aria-label="Submit comment"
        >
          {submitting ? <Loader2 size={15} className="spinner" /> : <Send size={15} />}
        </button>
      </form>
    </div>
  );
}
