import { Flame, Home, Plus, User, UserCheck } from 'lucide-react';

export default function MobileNav({ user, activeTab, onSelectTab, onCreateClick, onOpenAuth }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'all' ? 'active' : ''}`}
        onClick={() => onSelectTab('all')}
      >
        <Home size={19} />
        <span>Feed</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'popular' ? 'active' : ''}`}
        onClick={() => onSelectTab('popular')}
      >
        <Flame size={19} />
        <span>Popular</span>
      </button>

      <button
        type="button"
        className="mobile-nav-fab"
        onClick={onCreateClick}
        aria-label="Create a post"
      >
        <Plus size={22} strokeWidth={2.5} />
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'mine' ? 'active' : ''}`}
        onClick={() => (user ? onSelectTab('mine') : onOpenAuth('login'))}
      >
        <UserCheck size={19} />
        <span>My Posts</span>
      </button>

      <button
        type="button"
        className="mobile-nav-item"
        onClick={() => (user ? onSelectTab('mine') : onOpenAuth('signup'))}
      >
        <User size={19} />
        <span>{user ? 'Profile' : 'Join'}</span>
      </button>
    </nav>
  );
}
