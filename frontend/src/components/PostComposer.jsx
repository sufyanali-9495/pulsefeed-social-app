import { useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Send, X } from 'lucide-react';
import Avatar from './Avatar';
import { compressImageFile } from '../utils/formatters';
import { isValidHttpUrl } from '../utils/validators';

const MAX_POST_CHARS = 2000;

export default function PostComposer({ user, inputRef, onCreatePost, onRequireAuth }) {
  const [text, setText] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadedDataUrl, setUploadedDataUrl] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const activeImage = uploadedDataUrl || imageUrlInput.trim();
  const remaining = MAX_POST_CHARS - text.length;

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setCompressing(true);
    try {
      const dataUrl = await compressImageFile(file);
      setUploadedDataUrl(dataUrl);
      setImageUrlInput('');
      setShowUrlField(false);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    } finally {
      setCompressing(false);
    }
  }

  function clearImage() {
    setUploadedDataUrl('');
    setImageUrlInput('');
    setShowUrlField(false);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) {
      onRequireAuth('login');
      return;
    }

    setError('');
    const trimmedText = text.trim();
    const trimmedUrl = imageUrlInput.trim();

    if (!uploadedDataUrl && trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setError('Please enter a valid image URL starting with https:// or http://.');
      return;
    }

    const finalImage = uploadedDataUrl || trimmedUrl;
    if (!trimmedText && !finalImage) {
      setError('Write a message or attach an image before posting.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreatePost({ text: trimmedText, imageUrl: finalImage });
      setText('');
      clearImage();
    } catch (err) {
      setError(err.message || 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) {
    return (
      <section className="welcome-banner" aria-label="Welcome to PulseFeed">
        <div>
          <h1 className="welcome-title">Welcome to the Social Feed</h1>
          <p className="welcome-desc">
            Share text updates or images, like posts, and join conversations with everyone.
          </p>
        </div>
        <div className="welcome-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onRequireAuth('signup')}
          >
            Sign up free
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onRequireAuth('login')}
          >
            Log in
          </button>
        </div>
      </section>
    );
  }

  return (
    <form className="card composer-card" onSubmit={handleSubmit} aria-label="Create a post">
      <div className="composer-top">
        <Avatar username={user.username} size="md" />
        <textarea
          ref={inputRef}
          className="composer-textarea"
          placeholder={`What's on your mind, @${user.username}?`}
          maxLength={MAX_POST_CHARS}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          aria-label="Post content"
        />
      </div>

      {showUrlField && !uploadedDataUrl && (
        <div className="composer-url-row">
          <input
            type="url"
            className="composer-url-input"
            placeholder="Paste an image URL (https://...)"
            value={imageUrlInput}
            onChange={(e) => {
              setImageUrlInput(e.target.value);
              if (error) setError('');
            }}
            aria-label="Image URL"
          />
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearImage}>
            Cancel
          </button>
        </div>
      )}

      {activeImage && isValidHttpUrl(imageUrlInput.trim()) && (
        <div className="composer-preview">
          <img
            src={activeImage}
            alt="Post attachment preview"
            onError={() => {
              if (!uploadedDataUrl) {
                setError('That image URL could not be loaded. Please check the link.');
              }
            }}
          />
          <button
            type="button"
            className="composer-preview-remove"
            onClick={clearImage}
            aria-label="Remove image"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}

      <div className="composer-footer">
        <div className="composer-tools">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={handleFileSelect}
            aria-label="Upload image file"
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={compressing || submitting}
          >
            {compressing ? <Loader2 size={16} className="spinner" /> : <ImagePlus size={16} color="#10b981" />}
            <span>{compressing ? 'Optimizing...' : 'Upload Image'}</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setUploadedDataUrl('');
              setShowUrlField((prev) => !prev);
            }}
            disabled={submitting}
          >
            <Link2 size={16} color="#2563eb" />
            <span>Image URL</span>
          </button>
        </div>

        <div className="composer-meta">
          {text.length > 0 && (
            <span className={`char-counter ${remaining < 120 ? 'warn' : ''}`}>
              {remaining} left
            </span>
          )}
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={submitting || compressing || (!text.trim() && !activeImage)}
          >
            {submitting ? <Loader2 size={15} className="spinner" /> : <Send size={15} />}
            <span>{submitting ? 'Posting...' : 'Post'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
