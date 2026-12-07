import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Plus, Search } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import StaffNotifications from './StaffNotifications';

interface SearchItem {
  to: string;
  label: string;
}

export default function StaffHeader({
  searchItems,
  onLogout,
}: {
  searchItems: SearchItem[];
  onLogout: () => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const matches = searchItems.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const roleTitle = {
    ADMIN: 'Administrator',
    RECEPTIONIST: 'Receptionist',
    HOUSEKEEPING: 'Housekeeping',
    GUEST: 'Guest',
  }[user?.role ?? 'RECEPTIONIST'];
  const initials = (user?.username ?? 'User')
    .split(/[\s._@-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date());

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const selectPage = (item: SearchItem) => {
    navigate(item.to);
    setQuery('');
    setSearchOpen(false);
    searchRef.current?.blur();
  };

  return (
    <header className="sticky top-0 z-30 flex min-h-19 flex-wrap items-center gap-3 border-b border-border bg-background/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6 lg:flex-nowrap lg:gap-5 lg:px-7">
      <div className="hidden shrink-0 items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-2 text-sm text-primary sm:flex">
        <span className="h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-primary/15" />
        <span className="font-mono font-medium">{dateLabel} · HOTEL OPS</span>
      </div>

      <div
        className="relative order-3 w-full lg:order-0 lg:mx-auto lg:max-w-110 lg:flex-1"
        onMouseEnter={() => setSearchOpen(true)}
        onMouseLeave={() => setSearchOpen(false)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setSearchOpen(false);
          }
        }}
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSearchOpen(true);
          }}
          onFocus={() => setSearchOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && matches[0]) {
              event.preventDefault();
              selectPage(matches[0]);
            } else if (event.key === 'Escape') {
              setSearchOpen(false);
            }
          }}
          placeholder="Search pages…"
          aria-label="Search management pages"
          aria-expanded={searchOpen}
          className="h-11 w-full rounded-xl border border-input bg-background pl-11 pr-16 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-input bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
          ⌘K
        </kbd>
        {searchOpen && (
          <div
            role="listbox"
            aria-label="Pages"
            className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-xl"
          >
            {matches.length > 0 ? (
              matches.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  role="option"
                  aria-selected="false"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectPage(item)}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                >
                  {item.label}
                </button>
              ))
            ) : (
              <p className="px-3 py-2 text-sm text-muted-foreground">No matching pages.</p>
            )}
          </div>
        )}
      </div>

      <div className="order-2 ml-auto flex shrink-0 items-center gap-3 lg:order-0 lg:ml-0">
        {user?.role !== 'HOUSEKEEPING' && (
          <button
            type="button"
            onClick={() => navigate('/reservations')}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 sm:px-4"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Add Reservation</span>
            <span className="sm:hidden">Add</span>
          </button>
        )}
        <div className="rounded-xl border border-border bg-card p-1">
          <StaffNotifications />
        </div>
        <div className="hidden h-10 w-px bg-border sm:block" />
        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block">
            <p className="max-w-36 truncate font-serif text-base font-semibold leading-tight text-foreground">
              {user?.username || 'Staff'}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
              {roleTitle}
            </p>
          </div>
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] border-primary/30 bg-primary/10 font-serif text-sm font-semibold text-primary"
            aria-label={`${user?.username || 'Staff'} avatar`}
          >
            {initials || 'U'}
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
