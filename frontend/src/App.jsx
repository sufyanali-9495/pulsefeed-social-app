import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquarePlus, RefreshCw, X } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api/client';
import Navbar from './components/Navbar';
import MobileNav from './components/MobileNav';
import { LeftSidebar, RightSidebar } from './components/Sidebar';
import AuthModal from './components/AuthModal';
import PostComposer from './components/PostComposer';
import FeedTabs from './components/FeedTabs';
import PostCard from './components/PostCard';
import PostSkeleton from './components/PostSkeleton';
import ToastContainer from './components/Toast';

const PAGE_SIZE = 6;

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'popular' | 'mine'
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1, hasMore: false });
  const [meta, setMeta] = useState({
    totalUsers: 0,
    totalPosts: 0,
    totalLikes: 0,
    totalComments: 0,
    topContributors: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');

  const [lightboxUrl, setLightboxUrl] = useState('');
  const [toasts, setToasts] = useState([]);
  const composerInputRef = useRef(null);

  const pushToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  // Debounce search input so we don't hit the API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 320);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Restore saved session on initial load
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthReady(true);
      return;
    }

    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, []);

  const fetchFeed = useCallback(
    async ({ page = 1, append = false } = {}) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setFeedError('');
      }

      try {
        const sort = activeTab === 'popular' ? 'popular' : 'latest';
        const scope = activeTab === 'mine' ? 'mine' : 'all';
        const data = await api.getPosts({
          page,
          limit: PAGE_SIZE,
          sort,
          scope,
          search: debouncedSearch,
        });

        setPosts((prev) => {
          if (!append) return data.posts;
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...data.posts.filter((p) => !seen.has(p.id))];
        });
        setPagination(data.pagination);
        if (data.meta) setMeta(data.meta);
      } catch (err) {
        if (err.status === 401 && activeTab === 'mine') {
          setActiveTab('all');
          setAuthModal({ open: true, mode: 'login' });
        } else {
          setFeedError(err.message || 'Could not load feed.');
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeTab, debouncedSearch]
  );

  // Refetch feed whenever auth settles, tab changes, or search updates
  useEffect(() => {
    if (!authReady) return;
    fetchFeed({ page: 1, append: false });
  }, [authReady, user?.id, fetchFeed]);

  // Close lightbox with Escape
  useEffect(() => {
    if (!lightboxUrl) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxUrl('');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxUrl]);

  function openAuth(mode = 'login') {
    setAuthModal({ open: true, mode });
  }

  function handleAuthSuccess(result, mode) {
    setStoredToken(result.token);
    setUser(result.user);
    setAuthModal({ open: false, mode: 'login' });
    pushToast(
      mode === 'signup'
        ? `Welcome to PulseFeed, @${result.user.username}!`
        : `Welcome back, @${result.user.username}!`,
      'success'
    );
  }

  function handleLogout() {
    setStoredToken('');
    setUser(null);
    if (activeTab === 'mine') setActiveTab('all');
    pushToast('You have been logged out.', 'info');
  }

  function focusComposer() {
    if (!user) {
      openAuth('login');
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => composerInputRef.current?.focus(), 220);
  }

  async function handleCreatePost(payload) {
    const res = await api.createPost(payload);
    setPosts((prev) => [res.post, ...prev]);
    setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
    setMeta((prev) => ({
      ...prev,
      totalPosts: prev.totalPosts + 1,
    }));
    if (activeTab !== 'all' && activeTab !== 'mine') {
      setActiveTab('all');
    }
    pushToast('Post published!', 'success');
    // Refresh leaderboard/meta silently
    fetchFeed({ page: 1, append: false });
  }

  async function handleDeletePost(postId) {
    try {
      await api.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      setMeta((prev) => ({ ...prev, totalPosts: Math.max(0, prev.totalPosts - 1) }));
      pushToast('Post deleted.', 'info');
    } catch (err) {
      pushToast(err.message || 'Could not delete post.', 'error');
    }
  }

  async function handleToggleLike(postId) {
    if (!user) {
      openAuth('login');
      return;
    }

    // Optimistic UI update for instant feedback
    const snapshot = posts;
    const metaSnapshot = meta;
    const myUsername = user.username;
    const targetPost = posts.find((p) => p.id === postId);
    const targetAuthor = targetPost?.authorUsername;
    let delta = 0;

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const alreadyLiked = post.likedByMe;
        delta = alreadyLiked ? -1 : 1;
        const nextLikedBy = alreadyLiked
          ? post.likedBy.filter((u) => u !== myUsername)
          : [...post.likedBy, myUsername];
        return {
          ...post,
          likedByMe: !alreadyLiked,
          likesCount: Math.max(0, post.likesCount + delta),
          likedBy: nextLikedBy,
        };
      })
    );
    setMeta((prev) => ({
      ...prev,
      totalLikes: Math.max(0, prev.totalLikes + delta),
      topContributors: (prev.topContributors || [])
        .map((person) =>
          person.username === targetAuthor
            ? { ...person, likesReceived: Math.max(0, person.likesReceived + delta) }
            : person
        )
        .sort((a, b) => b.likesReceived - a.likesReceived || b.postsCount - a.postsCount),
    }));

    try {
      const res = await api.toggleLike(postId);
      setPosts((prev) => prev.map((post) => (post.id === postId ? res.post : post)));
    } catch (err) {
      // Roll back cleanly on failure
      setPosts(snapshot);
      setMeta(metaSnapshot);
      pushToast(err.message || 'Could not update like.', 'error');
    }
  }

  async function handleAddComment(postId, text) {
    try {
      const res = await api.addComment(postId, text);
      setPosts((prev) => prev.map((post) => (post.id === postId ? res.post : post)));
      setMeta((prev) => ({ ...prev, totalComments: prev.totalComments + 1 }));
      pushToast('Comment added.', 'success');
    } catch (err) {
      pushToast(err.message || 'Could not add comment.', 'error');
      throw err;
    }
  }

  async function handleDeleteComment(postId, commentId) {
    try {
      const res = await api.deleteComment(postId, commentId);
      setPosts((prev) => prev.map((post) => (post.id === postId ? res.post : post)));
      setMeta((prev) => ({ ...prev, totalComments: Math.max(0, prev.totalComments - 1) }));
      pushToast('Comment deleted.', 'info');
    } catch (err) {
      pushToast(err.message || 'Could not delete comment.', 'error');
    }
  }

  function handleResetHome() {
    setActiveTab('all');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <Navbar
        user={user}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
        onResetHome={handleResetHome}
      />

      <div className="app-shell">
        <LeftSidebar
          user={user}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onCreateClick={focusComposer}
          onOpenAuth={openAuth}
        />

        <main className="feed-column">
          <PostComposer
            user={user}
            inputRef={composerInputRef}
            onCreatePost={handleCreatePost}
            onRequireAuth={openAuth}
          />

          <FeedTabs
            user={user}
            activeTab={activeTab}
            totalCount={pagination.total}
            onSelectTab={setActiveTab}
            onRequireAuth={openAuth}
          />

          {loading ? (
            <>
              <PostSkeleton />
              <PostSkeleton />
            </>
          ) : feedError ? (
            <div className="card empty-card" role="alert">
              <h2 className="empty-title">Could not load posts</h2>
              <p className="empty-desc">{feedError}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fetchFeed({ page: 1, append: false })}
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div className="card empty-card">
              <div className="empty-icon">
                <MessageSquarePlus size={24} />
              </div>
              <h2 className="empty-title">
                {debouncedSearch
                  ? 'No matching posts found'
                  : activeTab === 'mine'
                    ? 'You have not posted yet'
                    : 'No posts in the feed yet'}
              </h2>
              <p className="empty-desc">
                {debouncedSearch
                  ? `We couldn't find anything for "${debouncedSearch}". Try another keyword.`
                  : 'Be the first to share a quick update or photo with the community!'}
              </p>
              {debouncedSearch ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSearchQuery('')}
                >
                  Clear search
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={focusComposer}>
                  Create first post
                </button>
              )}
            </div>
          ) : (
            <>
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={user}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                  onDeleteComment={handleDeleteComment}
                  onDeletePost={handleDeletePost}
                  onOpenLightbox={setLightboxUrl}
                  onRequireAuth={openAuth}
                />
              ))}

              <div className="pagination-wrap">
                <span className="pagination-meta">
                  Showing {posts.length} of {pagination.total}{' '}
                  {pagination.total === 1 ? 'post' : 'posts'}
                </span>
                {pagination.hasMore && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={loadingMore}
                    onClick={() => fetchFeed({ page: pagination.page + 1, append: true })}
                  >
                    {loadingMore && <Loader2 size={16} className="spinner" />}
                    {loadingMore ? 'Loading more...' : 'Load more posts'}
                  </button>
                )}
              </div>
            </>
          )}
        </main>

        <RightSidebar meta={meta} />
      </div>

      <MobileNav
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onCreateClick={focusComposer}
        onOpenAuth={openAuth}
      />

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSuccess={handleAuthSuccess}
      />

      {lightboxUrl && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightboxUrl('')}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightboxUrl('')}
            aria-label="Close image preview"
          >
            <X size={20} />
          </button>
          <img
            src={lightboxUrl}
            alt="Expanded post attachment"
            className="lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <ToastContainer toasts={toasts} />
    </>
  );
}
