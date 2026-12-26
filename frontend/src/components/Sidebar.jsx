import { Flame, Home, PenSquare, TrendingUp, Trophy, UserCheck, Users } from 'lucide-react';
import Avatar from './Avatar';

export function LeftSidebar({ user, activeTab, onSelectTab, onCreateClick, onOpenAuth }) {
  return (
    <aside className="left-sidebar">
      <div className="sidebar-sticky">
        <div className="card profile-card">
          <div className="profile-card-banner" />
          {user ? (
            <>
              <Avatar username={user.username} size="lg" className="profile-card-avatar" />
              <h2 className="profile-card-name">@{user.username}</h2>
              <p className="profile-card-email">{user.email}</p>
              <span className="profile-badge">
                <Users size={12} />
                Active Member
              </span>
              <button
                type="button"
                className="btn btn-primary btn-block btn-sm"
                onClick={onCreateClick}
              >
                <PenSquare size={15} />
                New Post
              </button>
            </>
          ) : (
            <>
              <div
                className="avatar avatar-lg profile-card-avatar"
                style={{ background: 'linear-gradient(135deg, #2563eb, #10b981)' }}
              >
                PF
              </div>
              <h2 className="profile-card-name">Join PulseFeed</h2>
              <p className="profile-card-email">
                Create an account to post updates, like, and comment with the community.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-sm"
                  onClick={() => onOpenAuth('signup')}
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-block btn-sm"
                  onClick={() => onOpenAuth('login')}
                >
                  Log in
                </button>
              </div>
            </>
          )}
        </div>

        <nav className="card side-nav" aria-label="Feed navigation">
          <button
            type="button"
            className={`side-nav-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => onSelectTab('all')}
          >
            <Home size={18} />
            Public Feed
          </button>
          <button
            type="button"
            className={`side-nav-btn ${activeTab === 'popular' ? 'active' : ''}`}
            onClick={() => onSelectTab('popular')}
          >
            <Flame size={18} />
            Most Liked
          </button>
          <button
            type="button"
            className={`side-nav-btn ${activeTab === 'mine' ? 'active' : ''}`}
            onClick={() => (user ? onSelectTab('mine') : onOpenAuth('login'))}
          >
            <UserCheck size={18} />
            My Posts
          </button>
        </nav>
      </div>
    </aside>
  );
}

export function RightSidebar({ meta }) {
  const contributors = meta?.topContributors || [];

  return (
    <aside className="right-sidebar">
      <div className="sidebar-sticky">
        <div className="card stats-card">
          <div className="card-title-row">
            <h2 className="card-title">
              <TrendingUp size={16} color="#2563eb" />
              Community Pulse
            </h2>
          </div>
          <div className="stats-grid">
            <div className="stat-tile">
              <div className="stat-value">{meta?.totalUsers ?? 0}</div>
              <div className="stat-label">Members</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value">{meta?.totalPosts ?? 0}</div>
              <div className="stat-label">Total Posts</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value">{meta?.totalLikes ?? 0}</div>
              <div className="stat-label">Likes Given</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value">{meta?.totalComments ?? 0}</div>
              <div className="stat-label">Comments</div>
            </div>
          </div>
        </div>

        <div className="card stats-card">
          <div className="card-title-row">
            <h2 className="card-title">
              <Trophy size={16} color="#f59e0b" />
              Top Contributors
            </h2>
          </div>
          {contributors.length > 0 ? (
            <div className="contributor-list">
              {contributors.map((person, index) => (
                <div key={person.username} className="contributor-row">
                  <Avatar username={person.username} size="sm" />
                  <div className="contributor-info">
                    <div className="contributor-name">@{person.username}</div>
                    <div className="contributor-meta">
                      {person.postsCount} {person.postsCount === 1 ? 'post' : 'posts'} &bull;{' '}
                      {person.likesReceived} {person.likesReceived === 1 ? 'like' : 'likes'}
                    </div>
                  </div>
                  <span className={`rank-pill ${index === 0 ? 'rank-1' : ''}`}>#{index + 1}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              Publish the first post to appear on the community leaderboard!
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
