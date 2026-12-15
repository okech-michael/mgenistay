import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Bath, BedDouble,
  Check, CheckCircle2, ChevronDown, CircleHelp, Compass, CreditCard, Heart, House, KeyRound,
  LoaderCircle, LogIn, LogOut, MapPin, Menu, MessageCircle, PawPrint, Plus, Search,
  ShieldCheck, SlidersHorizontal, Sparkles, Sprout, X,
} from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api } from './api';
import type { Booking, PageResult, Payment, Property, User } from './types';

type AuthContextValue = {
  user: User | null;
  setSession: (data: { user: User; accessToken: string }) => Promise<void>;
  setUser: (user: User) => void;
  signOut: () => void;
};
const AuthContext = createContext<AuthContextValue | null>(null);
const emptyImage = 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85';

function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthContext is not available.');
  return context;
}

function money(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount);
}

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
}

function readGuestSaves(): string[] {
  try {
    return JSON.parse(localStorage.getItem('mgenistay-saved') || '[]') as string[];
  } catch {
    return [];
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(readGuestSaves);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('mgenistay-token');
    if (!token) {
      setSessionReady(true);
      return;
    }
    api<User>('/auth/me').then(setUser).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 401) {
        localStorage.removeItem('mgenistay-token');
        setUser(null);
      } else {
        setNotice(error instanceof Error ? error.message : 'Your profile could not be loaded.');
      }
    }).finally(() => setSessionReady(true));
  }, []);

  useEffect(() => {
    if (!user) {
      setSavedIds(readGuestSaves());
      return;
    }
    api<PageResult<{ propertyId: string }>>('/saved?limit=50')
      .then((result) => {
        const ids = result.data.map((item) => item.propertyId);
        setSavedIds(ids);
        localStorage.setItem('mgenistay-saved', JSON.stringify(ids));
      })
      .catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Saved homes could not be loaded.'));
  }, [user]);

  async function setSession(data: { user: User; accessToken: string }) {
    localStorage.setItem('mgenistay-token', data.accessToken);
    setUser(data.user);
    const guestSaves = readGuestSaves();
    if (guestSaves.length) {
      try {
        await Promise.all(guestSaves.map((id) => api(`/saved/${encodeURIComponent(id)}`, { method: 'POST' })));
      } catch {
        setNotice('You’re signed in, but some saved homes could not be synced. Please save them again.');
      }
    }
  }

  function signOut() {
    localStorage.removeItem('mgenistay-token');
    setUser(null);
    setSavedIds(readGuestSaves());
  }

  async function toggleSaved(propertyId: string) {
    const wasSaved = savedIds.includes(propertyId);
    const next = wasSaved ? savedIds.filter((id) => id !== propertyId) : [...savedIds, propertyId];
    setSavedIds(next);
    localStorage.setItem('mgenistay-saved', JSON.stringify(next));
    if (!user) return;
    try {
      await api(`/saved/${encodeURIComponent(propertyId)}`, { method: wasSaved ? 'DELETE' : 'POST' });
    } catch (error) {
      setSavedIds(savedIds);
      localStorage.setItem('mgenistay-saved', JSON.stringify(savedIds));
      setNotice(error instanceof Error ? error.message : 'Your saved list could not be updated.');
    }
  }

  const authValue = useMemo(() => ({ user, setSession, setUser, signOut }), [user]);

  return (
    <AuthContext.Provider value={authValue}>
      <div className="app-shell">
        <Navigation savedCount={savedIds.length} />
        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button></div>}
        {!sessionReady ? <div className="page-loading"><LoaderCircle className="spin" /> Getting your profile ready…</div> : (
          <Routes>
            <Route path="/" element={<HomePage savedIds={savedIds} onToggleSaved={toggleSaved} />} />
            <Route path="/homes/:id" element={<PropertyPage savedIds={savedIds} onToggleSaved={toggleSaved} />} />
            <Route path="/saved" element={<SavedPage savedIds={savedIds} onToggleSaved={toggleSaved} />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/profile" element={user ? <ProfilePage /> : <Navigate to="/login" replace />} />
            <Route path="/requests" element={user ? <RequestsPage /> : <Navigate to="/login" replace />} />
            <Route path="/owner" element={user ? <OwnerPage /> : <Navigate to="/login" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}
        <Footer />
      </div>
    </AuthContext.Provider>
  );
}

function Navigation({ savedCount }: { savedCount: number }) {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <header className="topbar">
      <div className="nav-wrap">
        <Link className="brand" to="/" aria-label="Mgenistay home">
          <span className="brand-mark"><House size={18} strokeWidth={2.5} /></span>
          <span>mgeni<span className="brand-accent">stay</span></span>
        </Link>
        <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
          <Link to="/">Find a home</Link>
          <Link to="/saved" className="nav-saved"><Heart size={16} /> Saved {savedCount > 0 && <span className="saved-count">{savedCount}</span>}</Link>
          {user ? (
            <>
              <Link to="/requests">My requests</Link>
              <Link to={user.role === 'OWNER' ? '/owner' : '/profile'}>{user.role === 'OWNER' ? 'Host dashboard' : 'My profile'}</Link>
              <button className="nav-text-button" onClick={signOut}><LogOut size={15} /> Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-sign-in">Sign in</Link>
              <Link to="/register" className="button button-small">Create an account <ArrowUpRight size={15} /></Link>
            </>
          )}
        </nav>
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

function HomePage({ savedIds, onToggleSaved }: { savedIds: string[]; onToggleSaved: (id: string) => void }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const [location, setLocation] = useState('');
  const [minRent, setMinRent] = useState('');
  const [maxRent, setMaxRent] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [availableFrom, setAvailableFrom] = useState('');
  const [furnished, setFurnished] = useState(false);
  const [petsAllowed, setPetsAllowed] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  async function loadListings(nextPage = 1, locationOverride?: string) {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(nextPage), limit: '9' });
    const searchLocation = locationOverride ?? location;
    if (searchLocation.trim()) params.set('location', searchLocation.trim());
    if (minRent) params.set('minRent', minRent);
    if (maxRent) params.set('maxRent', maxRent);
    if (bedrooms) params.set('bedrooms', bedrooms);
    if (availableFrom) params.set('availableFrom', new Date(`${availableFrom}T00:00:00`).toISOString());
    if (furnished) params.set('furnished', 'true');
    if (petsAllowed) params.set('petsAllowed', 'true');
    try {
      const result = await api<PageResult<Property>>(`/properties?${params.toString()}`);
      setProperties(result.data);
      setTotal(result.total);
      setPage(result.page);
    } catch (cause) {
      setProperties([]);
      setError(cause instanceof Error ? cause.message : 'Homes could not be loaded right now.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadListings(); }, []);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    void loadListings(1);
    document.getElementById('homes')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main>
      <section className="hero">
        <div className="hero-photo" aria-hidden="true" />
        <div className="hero-content">
          <div className="eyebrow eyebrow-light"><Sparkles size={14} /> A softer landing starts here</div>
          <h1>New city.<br /><span>Your kind of home.</span></h1>
          <p>Find a place that feels right, with the details you need to make a confident move.</p>
          <form className="search-panel" onSubmit={submitSearch}>
            <label className="search-location">
              <MapPin size={19} />
              <span><small>Where to?</small><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Neighbourhood or city" aria-label="Search by area or city" /></span>
            </label>
            <span className="search-divider" />
            <button type="button" className="filter-toggle" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={17} /> Filters <ChevronDown size={15} /></button>
            <button type="submit" className="button search-button"><Search size={17} /> Explore homes</button>
            {showFilters && <div className="filter-popover">
              <FilterFields minRent={minRent} setMinRent={setMinRent} maxRent={maxRent} setMaxRent={setMaxRent} bedrooms={bedrooms} setBedrooms={setBedrooms} availableFrom={availableFrom} setAvailableFrom={setAvailableFrom} furnished={furnished} setFurnished={setFurnished} petsAllowed={petsAllowed} setPetsAllowed={setPetsAllowed} />
              <button type="submit" className="button button-full">Show homes <ArrowRight size={16} /></button>
            </div>}
          </form>
          <div className="hero-note"><ShieldCheck size={16} /> Clear costs. Useful details. No pressure.</div>
        </div>
        <div className="hero-side-note"><span className="note-line" /> ROOM TO BEGIN AGAIN <span>01 / FIND YOUR PLACE</span></div>
      </section>

      <section className="welcome-strip">
        <span className="welcome-icon"><Compass size={21} /></span>
        <p><strong>New around here?</strong> Find a home and get to know the neighbourhood at your own pace.</p>
        <a href="#how-it-works">How it works <ArrowRight size={16} /></a>
      </section>

      <section className="homes-section content-wrap" id="homes">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot" /> MADE FOR YOUR NEXT CHAPTER</div>
            <h2>Places to feel at home</h2>
            <p className="section-subtitle">A few thoughtful finds to start your search.</p>
          </div>
          <button className="text-button desktop-filter" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={17} /> All filters</button>
        </div>
        <div className="neighbourhood-chips" aria-label="Popular Nairobi neighbourhoods">
          {['Kilimani', 'Westlands', 'Kileleshwa', 'Lavington', 'Parklands'].map((area) => (
            <button key={area} onClick={() => { setLocation(area); void loadListings(1, area); }}>{area}<ArrowUpRight size={13} /></button>
          ))}
        </div>
        <div className="listing-toolbar"><span>{loading ? 'Finding your next place…' : `${total} ${total === 1 ? 'home' : 'homes'} to explore`}</span><button className="sort-button" onClick={() => void loadListings(page)}>Recently added <ChevronDown size={15} /></button></div>
        {error ? <ErrorPanel message={error} retry={() => void loadListings(page)} /> : loading ? (
          <div className="listing-grid">{[1, 2, 3].map((item) => <PropertySkeleton key={item} />)}</div>
        ) : properties.length ? (
          <>
            <div className="listing-grid">
              {properties.map((property, index) => <PropertyCard key={property.id} property={property} saved={savedIds.includes(property.id)} onToggleSaved={onToggleSaved} index={index} />)}
            </div>
            <div className="pagination">
              <span>Showing {properties.length} of {total}</span>
              <div><button disabled={page <= 1} onClick={() => void loadListings(page - 1)} aria-label="Previous page"><ArrowLeft size={17} /></button><button disabled={properties.length < 9 || page * 9 >= total} onClick={() => void loadListings(page + 1)} aria-label="Next page"><ArrowRight size={17} /></button></div>
            </div>
          </>
        ) : (
          <div className="empty-state"><span className="empty-icon"><House size={24} /></span><h3>No homes match just yet</h3><p>Try a nearby area or loosen a filter. Your next place may be one click away.</p><button className="button button-outline" onClick={() => { setLocation(''); setMinRent(''); setMaxRent(''); setBedrooms(''); setFurnished(false); setPetsAllowed(false); setAvailableFrom(''); void loadListings(1); }}>Clear filters</button></div>
        )}
      </section>

      <section className="how-section" id="how-it-works">
        <div className="content-wrap how-inner">
          <div className="how-intro">
            <div className="eyebrow"><span className="eyebrow-dot" /> A LITTLE LESS OVERWHELM</div>
            <h2>Move at your<br /><em>own pace.</em></h2>
            <p>Starting somewhere new is a big enough adventure. We make the home search feel more human, one clear step at a time.</p>
            <Link to="/register" className="text-button">Start exploring <ArrowRight size={16} /></Link>
          </div>
          <div className="how-steps">
            <Step number="01" icon={<Search size={18} />} title="Find your fit" text="Browse homes by area, budget and what matters to you." />
            <Step number="02" icon={<MessageCircle size={18} />} title="Get to know the place" text="Ask the owner a question or request a viewing. No pressure." />
            <Step number="03" icon={<KeyRound size={18} />} title="Move forward clearly" text="See the agreed payment before checkout. Confirmation comes only after payment clears." />
          </div>
          <div className="sdg-card"><span><Sprout size={20} /></span><div><strong>Good homes build good cities.</strong><p>We’re here to support inclusive, sustainable communities—one neighbourly start at a time.</p></div></div>
        </div>
      </section>
    </main>
  );
}

function FilterFields(props: {
  minRent: string; setMinRent: (value: string) => void; maxRent: string; setMaxRent: (value: string) => void;
  bedrooms: string; setBedrooms: (value: string) => void; availableFrom: string; setAvailableFrom: (value: string) => void;
  furnished: boolean; setFurnished: (value: boolean) => void; petsAllowed: boolean; setPetsAllowed: (value: boolean) => void;
}) {
  return (
    <div className="filter-fields">
      <label>Minimum monthly rent<input type="number" min="0" inputMode="numeric" placeholder="Any" value={props.minRent} onChange={(event) => props.setMinRent(event.target.value)} /></label>
      <label>Maximum monthly rent<input type="number" min="1" inputMode="numeric" placeholder="Any" value={props.maxRent} onChange={(event) => props.setMaxRent(event.target.value)} /></label>
      <label>Bedrooms<select value={props.bedrooms} onChange={(event) => props.setBedrooms(event.target.value)}><option value="">Any number</option><option value="1">1 or more</option><option value="2">2 or more</option><option value="3">3 or more</option></select></label>
      <label>Available by<input type="date" value={props.availableFrom} onChange={(event) => props.setAvailableFrom(event.target.value)} /></label>
      <label className="check-option"><input type="checkbox" checked={props.furnished} onChange={(event) => props.setFurnished(event.target.checked)} /> Furnished</label>
      <label className="check-option"><input type="checkbox" checked={props.petsAllowed} onChange={(event) => props.setPetsAllowed(event.target.checked)} /> Pets allowed</label>
    </div>
  );
}

function PropertyCard({ property, saved, onToggleSaved, index }: { property: Property; saved: boolean; onToggleSaved: (id: string) => void; index?: number }) {
  const image = property.images[0];
  return (
    <article className={`property-card card-reveal delay-${(index ?? 0) % 3}`}>
      <Link to={`/homes/${property.id}`} className="property-image-link">
        <div className="property-image-wrap">
          <img src={image?.url || emptyImage} alt={image?.alt || property.title} loading="lazy" onError={(event) => { event.currentTarget.src = emptyImage; }} />
          <span className="availability-pill"><span /> Available {dateLabel(property.availableFrom)}</span>
        </div>
      </Link>
      <button className={saved ? 'save-button is-saved' : 'save-button'} aria-label={saved ? 'Remove from saved homes' : 'Save this home'} onClick={() => onToggleSaved(property.id)}>
        <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
      </button>
      <Link to={`/homes/${property.id}`} className="property-info">
        <div className="property-location"><MapPin size={13} /> {property.area}, {property.city}</div>
        <h3>{property.title}</h3>
        <div className="property-specs"><span><BedDouble size={15} /> {property.bedrooms} bed{property.bedrooms === 1 ? '' : 's'}</span><span><Bath size={15} /> {property.bathrooms} bath</span><span className="card-furnished">{property.furnished ? 'Furnished' : 'Unfurnished'}</span></div>
        <div className="property-price"><strong>{money(property.monthlyRent)}</strong><span> / month</span><span className="card-view">View home <ArrowUpRight size={14} /></span></div>
      </Link>
    </article>
  );
}

function PropertySkeleton() {
  return <div className="skeleton-card"><div className="skeleton-image" /><div className="skeleton-line short" /><div className="skeleton-line" /><div className="skeleton-line medium" /></div>;
}

function PropertyPage({ savedIds, onToggleSaved }: { savedIds: string[]; onToggleSaved: (id: string) => void }) {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [moveIn, setMoveIn] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setLoading(true);
    api<Property>(`/properties/${encodeURIComponent(id)}`).then(setProperty).catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : 'This home could not be loaded.');
    }).finally(() => setLoading(false));
  }, [id]);

  async function sendRequest(event: FormEvent) {
    event.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/homes/${id}` } });
      return;
    }
    setSending(true);
    setError('');
    try {
      await api(`/properties/${encodeURIComponent(id)}/requests`, {
        method: 'POST',
        body: JSON.stringify({ message, requestedMoveIn: new Date(`${moveIn}T00:00:00`).toISOString() }),
      });
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your request could not be sent.');
    } finally {
      setSending(false);
    }
  }

  if (loading) return <div className="page-loading"><LoaderCircle className="spin" /> Loading home details…</div>;
  if (error && !property) return <main className="content-wrap detail-error"><ErrorPanel message={error} retry={() => navigate('/')} /><Link to="/">Back to search</Link></main>;
  if (!property) return null;
  const saved = savedIds.includes(property.id);

  return (
    <main className="detail-page content-wrap">
      <Link to="/" className="back-link"><ArrowLeft size={16} /> Back to homes</Link>
      <div className="detail-topline"><div><div className="property-location"><MapPin size={14} /> {property.area}, {property.city}</div><h1>{property.title}</h1></div><button className={saved ? 'detail-save saved' : 'detail-save'} onClick={() => onToggleSaved(property.id)}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save home'}</button></div>
      <div className="detail-gallery">
        <div className="detail-main-image"><img src={property.images[0]?.url || emptyImage} alt={property.images[0]?.alt || property.title} /></div>
        <div className="detail-side-images"><img src={property.images[1]?.url || property.images[0]?.url || emptyImage} alt={`${property.area} home interior`} /><div className="gallery-caption"><span><MapPin size={16} /></span><div><b>Explore {property.area}</b><small>{property.city}, Kenya</small></div></div></div>
      </div>
      <div className="detail-columns">
        <div className="detail-main">
          <div className="home-highlights"><span><BedDouble /> {property.bedrooms} bedrooms</span><span><Bath /> {property.bathrooms} bathrooms</span><span><House /> {property.furnished ? 'Furnished' : 'Unfurnished'}</span>{property.petsAllowed && <span><PawPrint /> Pets welcome</span>}</div>
          <section className="detail-block"><div className="block-kicker">A PLACE TO BEGIN</div><h2>Make yourself at home</h2><p className="detail-description">{property.description}</p></section>
          <section className="detail-block"><div className="block-kicker">THE LITTLE THINGS</div><h2>What this home offers</h2><div className="amenity-grid">{property.amenities.map((amenity) => <span key={amenity}><Check size={15} /> {amenity}</span>)}</div></section>
          <section className="detail-block location-block"><div className="block-kicker">GETTING YOUR BEARINGS</div><h2>In {property.area}</h2><p className="detail-description">{property.address}, {property.area}, {property.city}. Ask the owner about nearby transport, grocery options and other essentials that matter to your move.</p><div className="address-card"><MapPin size={18} /><div><strong>{property.address}</strong><span>{property.area}, {property.city}</span></div></div></section>
          <section className="detail-block host-card"><span className="host-avatar">{property.owner.name.slice(0, 1).toUpperCase()}</span><div><div className="block-kicker">YOUR LOCAL CONTACT</div><h3>{property.owner.name}</h3><p>Property owner · Reply through a viewing request</p></div><MessageCircle size={19} className="host-badge" /></section>
        </div>
        <aside className="booking-card">
          <div className="booking-price"><strong>{money(property.monthlyRent)}</strong><span> / month</span></div>
          <div className="availability-line"><CheckCircle2 size={16} /> Available from {dateLabel(property.availableFrom)}</div>
          <div className="cost-breakdown"><div><span>Monthly rent</span><strong>{money(property.monthlyRent)}</strong></div><div><span>Refundable deposit <small>(paid once)</small></span><strong>{money(property.depositAmount)}</strong></div><div className="cost-total"><span>Deposit to get started</span><strong>{money(property.depositAmount)}</strong></div><small>The owner confirms the final terms before you pay.</small></div>
          {sent ? <div className="success-panel"><CheckCircle2 size={22} /><div><strong>Your request is on its way</strong><span>The owner can now respond. Follow it in your requests.</span><Link to="/requests">View my requests <ArrowRight size={14} /></Link></div></div> : (
            <form className="request-form" onSubmit={sendRequest}>
              <label>When are you hoping to move?<input type="date" min={new Date().toISOString().slice(0, 10)} required value={moveIn} onChange={(event) => setMoveIn(event.target.value)} /></label>
              <label>Say hello to the owner<textarea minLength={10} maxLength={1200} required placeholder="A little about you and what you’d like to know…" value={message} onChange={(event) => setMessage(event.target.value)} /></label>
              {error && <p className="inline-error">{error}</p>}
              <button className="button button-full" disabled={sending}>{sending ? <LoaderCircle className="spin" size={17} /> : <MessageCircle size={17} />} Request a viewing</button>
              <small className="form-trust"><ShieldCheck size={14} /> No payment now. The owner replies to your request.</small>
            </form>
          )}
          <div className="booking-note"><CircleHelp size={15} /><span>Questions first? Send a viewing request and ask the owner directly.</span></div>
        </aside>
      </div>
    </main>
  );
}

function SavedPage({ savedIds, onToggleSaved }: { savedIds: string[]; onToggleSaved: (id: string) => void }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  useEffect(() => {
    if (!savedIds.length) { setProperties([]); setLoading(false); return; }
    setLoading(true);
    const request = user
      ? api<PageResult<{ property: Property }>>('/saved?limit=50').then((result) => result.data.map((item) => item.property))
      : Promise.all(savedIds.map((id) => api<Property>(`/properties/${encodeURIComponent(id)}`)));
    request.then(setProperties).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Saved homes could not be loaded.')).finally(() => setLoading(false));
  }, [savedIds.join(','), user?.id]);

  return <main className="content-wrap subpage"><div className="eyebrow"><span className="eyebrow-dot" /> YOUR SHORTLIST</div><h1>Saved homes</h1><p className="subpage-intro">{user ? 'Your favourite places, all in one spot.' : 'Saved on this device, so you can come back when you’re ready.'}</p>
    {loading ? <div className="listing-grid">{[1, 2, 3].map((item) => <PropertySkeleton key={item} />)}</div>
      : error ? <ErrorPanel message={error} retry={() => window.location.reload()} />
        : properties.length ? <div className="listing-grid">{properties.map((property, index) => <PropertyCard key={property.id} property={property} saved onToggleSaved={onToggleSaved} index={index} />)}</div>
          : <div className="empty-state"><span className="empty-icon"><Heart size={24} /></span><h3>A little list for later</h3><p>Save the homes that catch your eye. They’ll stay here while you decide what feels right.</p><Link to="/" className="button button-outline">Explore homes <ArrowRight size={15} /></Link></div>}
  </main>;
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setSession } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const isRegister = mode === 'register';
  const nextPath = (location.state as { from?: string } | null)?.from;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api<{ user: User; accessToken: string }>(`/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        body: JSON.stringify(isRegister ? { name, email, password } : { email, password }),
      });
      await setSession(result);
      navigate(nextPath || '/profile', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not sign you in.');
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-page content-wrap"><div className="auth-art"><div className="eyebrow eyebrow-light"><Sparkles size={14} /> YOUR NEXT CHAPTER</div><h1>Somewhere new<br />can feel like <em>home.</em></h1><p>Keep your favourite places close and take the next step when you’re ready.</p><span className="auth-art-bottom"><Sprout size={18} /> Thoughtful moves, stronger communities.</span></div><div className="auth-form-wrap"><Link to="/" className="back-link"><ArrowLeft size={16} /> Back to exploring</Link><div className="auth-form-heading"><span className="auth-icon"><KeyRound size={20} /></span><h2>{isRegister ? 'Let’s get you settled' : 'Welcome back'}</h2><p>{isRegister ? 'Create your free account to save homes and contact owners.' : 'Sign in to pick up where you left off.'}</p></div>
    <form className="auth-form" onSubmit={submit}>{isRegister && <label>Your name<input autoComplete="name" minLength={2} maxLength={80} required value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we greet you?" /></label>}<label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><label>Password<input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 10 : 1} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? 'At least 10 characters' : 'Your password'} /></label>{error && <p className="inline-error">{error}</p>}<button className="button button-full" disabled={loading}>{loading ? <LoaderCircle size={17} className="spin" /> : <LogIn size={17} />}{isRegister ? 'Create my account' : 'Sign in'}</button><p className="auth-consent">By continuing, you agree to keep things kind and respectful with your hosts and neighbours.</p></form><p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to Mgenistay?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p></div></main>;
}

function ProfilePage() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <main className="content-wrap subpage profile-page"><div className="eyebrow"><span className="eyebrow-dot" /> YOUR ACCOUNT</div><h1>Good to have you, {user.name.split(' ')[0]}.</h1><p className="subpage-intro">Your Mgenistay details. You’re in control of your next move.</p><div className="profile-card"><div className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</div><div><span className="block-kicker">YOUR PROFILE</span><h2>{user.name}</h2><p>{user.email}</p>{user.phone && <p>{user.phone}</p>}<span className="role-pill">{user.role === 'OWNER' ? 'Property owner' : 'Renter account'}</span></div></div><div className="profile-actions"><Link to="/requests" className="profile-action"><MessageCircle size={20} /><span><b>My requests</b><small>See viewing and rental request updates.</small></span><ArrowRight size={16} /></Link><Link to="/saved" className="profile-action"><Heart size={20} /><span><b>Saved homes</b><small>Keep your shortlist close.</small></span><ArrowRight size={16} /></Link>{user.role === 'OWNER' ? <Link to="/owner" className="profile-action"><House size={20} /><span><b>Host dashboard</b><small>Manage your homes and requests.</small></span><ArrowRight size={16} /></Link> : <Link to="/owner" className="profile-action"><KeyRound size={20} /><span><b>List a home</b><small>Set up an owner account and create your first listing.</small></span><ArrowRight size={16} /></Link>}</div></main>;
}

function RequestsPage() {
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const location = useLocation();

  function reload() {
    setLoading(true);
    api<PageResult<Booking>>('/requests/mine?limit=50').then((result) => setRequests(result.data)).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Your requests could not be loaded.')).finally(() => setLoading(false));
  }
  useEffect(() => { reload(); }, []);

  return <main className="content-wrap subpage requests-page"><div className="eyebrow"><span className="eyebrow-dot" /> YOUR NEXT STEPS</div><h1>My requests</h1><p className="subpage-intro">Every conversation and update, right where you left it.</p>{new URLSearchParams(location.search).get('payment') === 'return' && <div className="payment-return"><CreditCard size={19} /><span>Your checkout was returned. We’ll show payment as complete only after the provider confirms it here.</span><button onClick={reload}>Refresh status</button></div>}{error && <ErrorPanel message={error} retry={reload} />}
    {loading ? <div className="request-loading"><LoaderCircle className="spin" /> Loading your requests…</div> : !requests.length ? <div className="empty-state"><span className="empty-icon"><MessageCircle size={24} /></span><h3>Your move starts with a hello</h3><p>Request a viewing from a home that feels promising. You can follow the conversation here.</p><Link to="/" className="button button-outline">Find a home <ArrowRight size={15} /></Link></div> : <div className="request-list">{requests.map((booking) => <RenterRequestCard key={booking.id} booking={booking} />)}</div>}
  </main>;
}

function RenterRequestCard({ booking }: { booking: Booking }) {
  const [purpose, setPurpose] = useState<'DEPOSIT' | 'FIRST_MONTH'>('DEPOSIT');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const amount = purpose === 'DEPOSIT' ? booking.property.depositAmount : booking.property.monthlyRent;
  const latestPayment = booking.payments[0];
  const canPay = booking.status === 'ACCEPTED' || booking.status === 'PAYMENT_PENDING';
  async function checkout() {
    setBusy(true);
    setError('');
    try {
      const result = await api<{ checkoutUrl: string }>(`/payments/${booking.id}/checkout`, { method: 'POST', body: JSON.stringify({ purpose }) });
      window.location.assign(result.checkoutUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Secure checkout could not be started.');
      setBusy(false);
    }
  }
  return <article className="request-card"><Link to={`/homes/${booking.property.id}`} className="request-photo"><img src={booking.property.images[0]?.url || emptyImage} alt="" /></Link><div className="request-body"><div className="request-title-row"><div><span className="property-location"><MapPin size={13} /> {booking.property.area}</span><h2>{booking.property.title}</h2></div><StatusPill status={booking.status} /></div><div className="request-meta"><span>Requested {dateLabel(booking.createdAt)}</span><span>Hoping to move {dateLabel(booking.requestedMoveIn)}</span></div><p className="request-message">“{booking.message}”</p>{canPay && <div className="checkout-box"><div className="checkout-heading"><ShieldCheck size={17} /><div><strong>Owner accepted your request</strong><span>Choose your agreed first payment. Checkout is secured by Stripe.</span></div></div><div className="checkout-controls"><label>Payment purpose<select value={purpose} onChange={(event) => setPurpose(event.target.value as 'DEPOSIT' | 'FIRST_MONTH')}><option value="DEPOSIT">Rental deposit — {money(booking.property.depositAmount)}</option><option value="FIRST_MONTH">First month rent — {money(booking.property.monthlyRent)}</option></select></label><div className="checkout-pay"><span>{money(amount)}</span><button className="button" onClick={() => void checkout()} disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <CreditCard size={16} />} Continue to secure checkout</button></div></div>{error && <p className="inline-error">{error}</p>}<small>You’ll review the amount again before paying. No card details are stored by Mgenistay.</small></div>}{latestPayment && <div className="payment-record"><CreditCard size={16} /><span>{latestPayment.purpose === 'DEPOSIT' ? 'Deposit' : 'First month rent'} · {money(latestPayment.amount)}</span><StatusPill status={latestPayment.status} /><small>{dateLabel(latestPayment.createdAt)}</small></div>}{booking.status === 'CONFIRMED' && latestPayment?.status === 'PAID' && <div className="confirmed-note"><CheckCircle2 size={17} /> Payment confirmed by the provider. Your booking is confirmed.</div>}</div></article>;
}

function StatusPill({ status }: { status: string }) {
  const labels: Record<string, string> = { REQUESTED: 'Awaiting owner', ACCEPTED: 'Accepted', DECLINED: 'Declined', CANCELLED: 'Cancelled', PAYMENT_PENDING: 'Payment pending', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', PENDING: 'Pending', PAID: 'Paid', FAILED: 'Failed', REFUNDED: 'Refunded' };
  return <span className={`status-pill status-${status.toLowerCase()}`}>{labels[status] || status.replaceAll('_', ' ').toLowerCase()}</span>;
}

function OwnerPage() {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState<'homes' | 'requests' | 'payments'>('homes');
  const [properties, setProperties] = useState<Property[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<(Payment & { booking: Booking })[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Property | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState('');

  async function refresh() {
    if (user?.role !== 'OWNER') return;
    setLoading(true);
    setError('');
    try {
      const [homes, requests, records] = await Promise.all([
        api<PageResult<Property>>('/owner/properties?limit=50'),
        api<PageResult<Booking>>('/owner/requests?limit=50'),
        api<PageResult<Payment & { booking: Booking }>>('/owner/payments?limit=50'),
      ]);
      setProperties(homes.data);
      setBookings(requests.data);
      setPayments(records.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your owner dashboard could not be loaded.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void refresh(); }, [user?.id, user?.role]);

  async function onboard() {
    setBusyId('onboarding');
    try {
      const result = await api<{ user: User; accessToken: string }>('/auth/owner-onboarding', { method: 'POST' });
      localStorage.setItem('mgenistay-token', result.accessToken);
      setUser(result.user);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Owner setup could not be completed.');
    } finally {
      setBusyId('');
    }
  }

  async function decide(id: string, decision: 'ACCEPTED' | 'DECLINED') {
    setBusyId(id);
    setError('');
    try {
      await api(`/owner/requests/${id}`, { method: 'PATCH', body: JSON.stringify({ decision }) });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This request could not be updated.');
    } finally {
      setBusyId('');
    }
  }

  async function changeStatus(property: Property) {
    const status = property.status === 'PUBLISHED' ? 'UNPUBLISHED' : 'PUBLISHED';
    setBusyId(property.id);
    setError('');
    try {
      await api(`/owner/properties/${property.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The listing could not be updated.');
    } finally {
      setBusyId('');
    }
  }

  async function removeProperty(property: Property) {
    if (!window.confirm(`Remove “${property.title}”? Listings with booking history can only be unpublished.`)) return;
    setBusyId(property.id);
    setError('');
    try {
      await api(`/owner/properties/${property.id}`, { method: 'DELETE' });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The listing could not be removed.');
    } finally {
      setBusyId('');
    }
  }

  if (!user) return <Navigate to="/login" replace />;
  return <main className="content-wrap owner-page"><div className="owner-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR HOST SPACE</div><h1>Host dashboard</h1><p>Make every move a little more welcoming.</p></div><span className="owner-welcome"><span className="profile-avatar">{user.name.slice(0, 1)}</span> {user.name}</span></div>
    {error && <ErrorPanel message={error} retry={() => void refresh()} />}
    {user.role !== 'OWNER' ? <div className="onboarding-card"><span className="empty-icon"><KeyRound size={23} /></span><h2>Welcome, future host</h2><p>Set up an owner profile to publish your place, respond to viewing requests and see payment records.</p><button className="button" onClick={() => void onboard()} disabled={busyId === 'onboarding'}>{busyId === 'onboarding' ? <LoaderCircle size={16} className="spin" /> : <House size={17} />} Set up my owner account</button></div> : <>
      <div className="owner-stats"><Stat label="Your homes" value={properties.length} icon={<House size={18} />} /><Stat label="New requests" value={bookings.filter((booking) => booking.status === 'REQUESTED').length} icon={<MessageCircle size={18} />} /><Stat label="Payment records" value={payments.length} icon={<CreditCard size={18} />} /></div>
      <div className="dashboard-tabs" role="tablist"><button role="tab" aria-selected={tab === 'homes'} className={tab === 'homes' ? 'active' : ''} onClick={() => setTab('homes')}>My homes</button><button role="tab" aria-selected={tab === 'requests'} className={tab === 'requests' ? 'active' : ''} onClick={() => setTab('requests')}>Viewing requests <span>{bookings.filter((item) => item.status === 'REQUESTED').length}</span></button><button role="tab" aria-selected={tab === 'payments'} className={tab === 'payments' ? 'active' : ''} onClick={() => setTab('payments')}>Payment records</button></div>
      {loading ? <div className="request-loading"><LoaderCircle className="spin" /> Loading your dashboard…</div> : tab === 'homes' ? <section className="owner-content"><div className="owner-section-head"><div><h2>Homes you’re sharing</h2><p>Keep your listing details and availability up to date.</p></div><button className="button" onClick={() => { setCreating(true); setEditing(null); }}><Plus size={17} /> Add a home</button></div>{properties.length ? <div className="owner-property-list">{properties.map((property) => <OwnerPropertyRow key={property.id} property={property} busy={busyId === property.id} onEdit={() => { setEditing(property); setCreating(false); }} onToggle={() => void changeStatus(property)} onRemove={() => void removeProperty(property)} />)}</div> : <div className="empty-dashboard"><House size={25} /><h3>Your first listing starts here</h3><p>Add the practical details that help someone new feel at home.</p><button className="button button-outline" onClick={() => setCreating(true)}><Plus size={16} /> Create a listing</button></div>}</section>
        : tab === 'requests' ? <section className="owner-content"><div className="owner-section-head"><div><h2>People hoping to find a home</h2><p>Take a moment to reply. Moving somewhere new is a big step.</p></div></div>{bookings.length ? <div className="owner-request-list">{bookings.map((booking) => <OwnerRequestCard key={booking.id} booking={booking} busy={busyId === booking.id} onDecision={(decision) => void decide(booking.id, decision)} />)}</div> : <div className="empty-dashboard"><MessageCircle size={25} /><h3>No requests yet</h3><p>When someone reaches out about your place, you’ll find it here.</p></div>}</section>
          : <section className="owner-content"><div className="owner-section-head"><div><h2>Payment records</h2><p>Provider-confirmed records for requests on your homes. Mgenistay does not hold funds or process payouts.</p></div></div>{payments.length ? <div className="payment-table-wrap"><table className="payment-table"><thead><tr><th>Payment</th><th>Home & renter</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td>{payment.purpose === 'DEPOSIT' ? 'Rental deposit' : 'First month rent'}<small>Request {payment.booking.id.slice(-6)}</small></td><td>{payment.booking.property.title}<small>{payment.booking.renter?.name || 'Renter'}</small></td><td>{money(payment.amount)}</td><td><StatusPill status={payment.status} /></td><td>{dateLabel(payment.createdAt)}</td></tr>)}</tbody></table></div> : <div className="empty-dashboard"><CreditCard size={25} /><h3>No payment records yet</h3><p>Records will appear once a renter completes checkout and the provider confirms it.</p></div>}</section>}
    </>}
    {(creating || editing) && <PropertyEditor property={editing} onClose={() => { setCreating(false); setEditing(null); }} onSaved={async () => { setCreating(false); setEditing(null); await refresh(); }} />}
  </main>;
}

function Stat({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return <div className="stat-card"><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></div>;
}

function OwnerPropertyRow({ property, busy, onEdit, onToggle, onRemove }: { property: Property; busy: boolean; onEdit: () => void; onToggle: () => void; onRemove: () => void }) {
  return <article className="owner-property-row"><img src={property.images[0]?.url || emptyImage} alt="" /><div className="owner-property-info"><div><StatusPill status={property.status} /><span className="owner-location"><MapPin size={13} /> {property.area}</span></div><h3>{property.title}</h3><p>{money(property.monthlyRent)} / month · {property.bedrooms} bed · Available {dateLabel(property.availableFrom)}</p></div><div className="owner-row-actions"><button onClick={onEdit} disabled={busy}>Edit</button><button onClick={onToggle} disabled={busy}>{busy ? 'Saving…' : property.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</button><button className="remove-action" onClick={onRemove} disabled={busy}>Remove</button></div></article>;
}

function OwnerRequestCard({ booking, busy, onDecision }: { booking: Booking; busy: boolean; onDecision: (decision: 'ACCEPTED' | 'DECLINED') => void }) {
  return <article className="owner-request-card"><div className="owner-request-top"><div className="renter-initial">{booking.renter?.name.slice(0, 1) || 'R'}</div><div className="owner-request-person"><strong>{booking.renter?.name || 'Renter'}</strong><span>{booking.renter?.email}</span></div><StatusPill status={booking.status} /></div><p className="owner-request-message">“{booking.message}”</p><div className="owner-request-meta"><span><House size={14} /> {booking.property.title}</span><span><MapPin size={14} /> {booking.property.area}</span><span>Move-in {dateLabel(booking.requestedMoveIn)}</span></div>{booking.status === 'REQUESTED' && <div className="request-decision"><button className="button button-outline" disabled={busy} onClick={() => onDecision('DECLINED')}><X size={15} /> Decline</button><button className="button" disabled={busy} onClick={() => onDecision('ACCEPTED')}><Check size={15} /> {busy ? 'Saving…' : 'Accept request'}</button></div>}</article>;
}

function PropertyEditor({ property, onClose, onSaved }: { property: Property | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: property?.title || '',
    description: property?.description || '',
    address: property?.address || '',
    area: property?.area || '',
    city: property?.city || 'Nairobi',
    monthlyRent: String(property?.monthlyRent || ''),
    depositAmount: String(property?.depositAmount || ''),
    bedrooms: String(property?.bedrooms ?? 1),
    bathrooms: String(property?.bathrooms ?? 1),
    furnished: property?.furnished || false,
    petsAllowed: property?.petsAllowed || false,
    availableFrom: property?.availableFrom.slice(0, 10) || '',
    amenities: property?.amenities.join(', ') || '',
    imageUrl: property?.images[0]?.url || '',
  });
  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      title: form.title,
      description: form.description,
      address: form.address,
      area: form.area,
      city: form.city,
      monthlyRent: Number(form.monthlyRent),
      depositAmount: Number(form.depositAmount),
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      furnished: form.furnished,
      petsAllowed: form.petsAllowed,
      availableFrom: new Date(`${form.availableFrom}T00:00:00`).toISOString(),
      amenities: form.amenities.split(',').map((item) => item.trim()).filter(Boolean),
      images: [{ url: form.imageUrl, alt: `${form.title} in ${form.area}` }],
    };
    try {
      await api(property ? `/owner/properties/${property.id}` : '/owner/properties', { method: property ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      await onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your listing could not be saved.');
    } finally {
      setBusy(false);
    }
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="listing-modal" role="dialog" aria-modal="true" aria-labelledby="listing-form-title"><div className="modal-heading"><div><div className="block-kicker">{property ? 'KEEP IT CURRENT' : 'A WELCOMING FIRST IMPRESSION'}</div><h2 id="listing-form-title">{property ? 'Edit your home' : 'Share your home'}</h2><p>Clear details help people arriving in a new area choose with confidence.</p></div><button className="icon-button" onClick={onClose} aria-label="Close form"><X /></button></div><form onSubmit={submit} className="listing-form"><label>Listing title<input required minLength={8} maxLength={120} value={form.title} onChange={(event) => set('title', event.target.value)} placeholder="e.g. Light-filled home near the park" /></label><label>Description<textarea required minLength={30} maxLength={5000} value={form.description} onChange={(event) => set('description', event.target.value)} placeholder="Tell people what makes the home and area feel special…" /></label><div className="form-grid"><label>Street / address<input required value={form.address} onChange={(event) => set('address', event.target.value)} /></label><label>Neighbourhood<input required value={form.area} onChange={(event) => set('area', event.target.value)} /></label><label>City<input required value={form.city} onChange={(event) => set('city', event.target.value)} /></label><label>Monthly rent (KSh)<input type="number" min="100" required value={form.monthlyRent} onChange={(event) => set('monthlyRent', event.target.value)} /></label><label>Deposit (KSh)<input type="number" min="0" required value={form.depositAmount} onChange={(event) => set('depositAmount', event.target.value)} /></label><label>Available from<input type="date" required value={form.availableFrom} onChange={(event) => set('availableFrom', event.target.value)} /></label><label>Bedrooms<input type="number" min="0" max="20" required value={form.bedrooms} onChange={(event) => set('bedrooms', event.target.value)} /></label><label>Bathrooms<input type="number" min="1" max="20" required value={form.bathrooms} onChange={(event) => set('bathrooms', event.target.value)} /></label></div><label>Photo URL<input type="url" required value={form.imageUrl} onChange={(event) => set('imageUrl', event.target.value)} placeholder="https://…" /><small>Use a photo URL you own or have permission to share.</small></label><label>Amenities <small>Separate each with a comma.</small><input value={form.amenities} onChange={(event) => set('amenities', event.target.value)} placeholder="Balcony, secure entry, laundry" /></label><div className="editor-checks"><label className="check-option"><input type="checkbox" checked={form.furnished} onChange={(event) => set('furnished', event.target.checked)} /> Furnished</label><label className="check-option"><input type="checkbox" checked={form.petsAllowed} onChange={(event) => set('petsAllowed', event.target.checked)} /> Pets allowed</label></div>{error && <p className="inline-error">{error}</p>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button className="button" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}{property ? 'Save changes' : 'Save as draft'}</button></div></form></section></div>;
}

function Step({ number, icon, title, text }: { number: string; icon: ReactNode; title: string; text: string }) {
  return <div className="step-card"><div className="step-icon">{icon}</div><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div><ArrowDown size={16} className="step-arrow" /></div>;
}

function ErrorPanel({ message, retry }: { message: string; retry: () => void }) {
  return <div className="error-panel"><span className="error-icon"><CircleHelp size={19} /></span><div><strong>We hit a small snag</strong><p>{message}</p><button className="text-button" onClick={retry}>Try again <ArrowRight size={15} /></button></div></div>;
}

function NotFoundPage() {
  return <main className="content-wrap not-found"><span className="empty-icon"><Compass size={24} /></span><div className="eyebrow"><span className="eyebrow-dot" /> A LITTLE DETOUR</div><h1>This path doesn’t lead to a home.</h1><p>The page may have moved. Let’s find your way back to the good stuff.</p><Link to="/" className="button">Back to home <ArrowRight size={16} /></Link></main>;
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="content-wrap footer-inner">
        <div className="footer-main">
          <div className="footer-about">
            <Link className="brand footer-brand" to="/">
              <span className="brand-mark"><House size={17} strokeWidth={2.5} /></span>
              <span>mgeni<span className="brand-accent">stay</span></span>
            </Link>
            <p>Find a place. Find your footing.</p>
            <span>Thoughtful moves, stronger communities.</span>
          </div>
          <nav className="footer-column" aria-label="Explore">
            <h2>Explore</h2>
            <Link to="/">Find a home</Link>
            <Link to="/saved">Saved homes</Link>
            <Link to="/#how-it-works">How it works</Link>
          </nav>
          <nav className="footer-column" aria-label="Your account">
            <h2>Your account</h2>
            <Link to="/register">Create an account</Link>
            <Link to="/login">Sign in</Link>
            <Link to="/owner">List a home</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Mgenistay</span>
          <span>Made for welcoming moves · Advancing UN SDG 11</span>
        </div>
      </div>
    </footer>
  );
}
