import { Flame, Home, UserCheck } from 'lucide-react';

export default function FeedTabs({ user, activeTab, totalCount, onSelectTab, onRequireAuth }) {
  return (
    <div className="feed-tabs-bar">
      <div className="feed-tabs" role="tablist" aria-label="Filter feed">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          className={`feed-tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => onSelectTab('all')}
        >
          <Home size={14} />
          All Posts
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'popular'}
          className={`feed-tab ${activeTab === 'popular' ? 'active' : ''}`}
          onClick={() => onSelectTab('popular')}
        >
          <Flame size={14} />
          Popular
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'mine'}
          className={`feed-tab ${activeTab === 'mine' ? 'active' : ''}`}
          onClick={() => (user ? onSelectTab('mine') : onRequireAuth('login'))}
        >
          <UserCheck size={14} />
          My Posts
        </button>
      </div>
      <span className="feed-count-label">
        {totalCount} {totalCount === 1 ? 'post' : 'posts'}
      </span>
    </div>
  );
}
