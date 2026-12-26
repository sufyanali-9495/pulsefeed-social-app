import { LogOut, Search, Sparkles, X } from 'lucide-react';
import Avatar from './Avatar';

export default function Navbar({
  user,
  searchQuery,
  onSearchChange,
  onOpenAuth,
  onLogout,
  onResetHome,
}) {
  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <button type="button" className="brand" onClick={onResetHome} aria-label="PulseFeed Home">
            <span className="brand-mark">
              <Sparkles size={19} strokeWidth={2.4} />
            </span>
            <span className="brand-text">
              <span className="brand-name">PulseFeed</span>
              <span className="brand-sub">Social Community</span>
            </span>
          </button>

          <div className="nav-search" role="search">
            <Search size={16} className="nav-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="nav-search-input"
              placeholder="Search posts, users, or comments..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search posts"
            />
            {searchQuery && (
              <button
                type="button"
                className="nav-search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="nav-actions">
            {user ? (
              <>
                <div className="nav-user-chip" title={`Signed in as @${user.username}`}>
                  <Avatar username={user.username} size="xs" />
                  <span className="nav-user-name">@{user.username}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onLogout}
                  aria-label="Log out"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onOpenAuth('login')}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onOpenAuth('signup')}
                >
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mobile-search-bar">
        <div className="nav-search" style={{ display: 'block', maxWidth: 'none' }} role="search">
          <Search size={16} className="nav-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="nav-search-input"
            placeholder="Search posts or users..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search posts"
          />
          {searchQuery && (
            <button
              type="button"
              className="nav-search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
