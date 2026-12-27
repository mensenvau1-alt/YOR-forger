import React, { useEffect, useMemo, useState } from 'react';
import { Search, Play, Plus, ChevronRight, Home, Compass, Clock3, Heart, UserRound, Menu, X, CheckCircle2 } from 'lucide-react';

const isOngoing = status => ['ongoing', 'davom etmoqda'].includes(String(status || '').trim().toLowerCase());

function Poster({ item, large = false }) {
  return <div className={`poster-art ${large ? 'poster-large' : ''}`}>
    {item.id && <img className="poster-photo" src={'/api/poster/' + item.id} alt={item.title} loading="lazy" />}
    {!item.id && <span className="poster-mark">Y</span>}
    <div className="poster-grain" />
    <div className="poster-bottom"><span>YOR FORGER ORIGINAL</span><strong>{item.title}</strong></div>
  </div>;
}

function App() {
  const [active, setActive] = useState('Bosh sahifa');
  const [anime, setAnime] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem('yor-favorites') || '[]'); } catch { return []; }
  });
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [currentEpisode, setCurrentEpisode] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  const loadAnime = async () => {
    try {
      setError('');
      const response = await fetch('/api/anime');
      if (!response.ok) throw new Error('Katalogni yuklab bo‘lmadi.');
      const data = await response.json();
      setAnime(Array.isArray(data) ? data : []);
    } catch (e) { setError(e.message || 'Server bilan aloqa yo‘q.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadAnime(); }, []);
  useEffect(() => { localStorage.setItem('yor-favorites', JSON.stringify(saved)); }, [saved]);
  useEffect(() => {
    if (!selected?.id) { setDetail(null); setCurrentEpisode(null); return; }
    let cancelled = false;
    fetch('/api/anime/' + selected.id)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (!cancelled) { setDetail(data); setCurrentEpisode(data?.episodes?.[0] || null); } })
      .catch(() => { if (!cancelled) setDetail(null); });
    return () => { cancelled = true; };
  }, [selected?.id]);

  const toggleSave = id => setSaved(list => list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  const nav = [
    { label: 'Bosh sahifa', icon: Home },
    { label: 'Katalog', icon: Compass },
    { label: 'Davom etmoqda', icon: Clock3 },
    { label: 'Yakunlangan', icon: CheckCircle2 },
    { label: 'Sevimlilar', icon: Heart }
  ];
  const visibleAnime = useMemo(() => {
    let list = anime;
    if (active === 'Davom etmoqda') list = list.filter(a => isOngoing(a.status));
    if (active === 'Yakunlangan') list = list.filter(a => a.status === 'completed');
    if (active === 'Sevimlilar') list = list.filter(a => saved.includes(a.id));
    if (query.trim()) list = list.filter(a => a.title.toLowerCase().includes(query.trim().toLowerCase()));
    return list;
  }, [anime, active, saved, query]);
  const featured = anime[0] || null;
  const ongoing = anime.filter(a => isOngoing(a.status));

  const openSection = label => { setActive(label); setMobileMenu(false); };

  return <div className="app-shell">
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <header className="topbar">
      <button className="mobile-menu icon-btn" aria-label="Menyu" onClick={() => setMobileMenu(v => !v)}>{mobileMenu ? <X size={20}/> : <Menu size={20}/>}</button>
      <a className="brand" href="#" onClick={e => { e.preventDefault(); openSection('Bosh sahifa'); }}><span className="brand-symbol">Y</span><span>YOR<span className="brand-accent"> FORGER</span><small>ANIME UNIVERSE</small></span></a>
      <nav className="desktop-nav">{nav.map(n => <button key={n.label} className={active === n.label ? 'nav-link active' : 'nav-link'} onClick={() => openSection(n.label)}>{n.label}</button>)}</nav>
      <div className="top-actions">
        {searchOpen && <input className="search-input" autoFocus placeholder="Anime qidirish..." value={query} onChange={e => setQuery(e.target.value)} />}
        <button className="icon-btn" aria-label="Qidirish" onClick={() => { setSearchOpen(v => !v); setActive('Katalog'); }}><Search size={19}/></button>
        <button className="avatar" aria-label="Profil" onClick={() => openSection('Profil')}>Y</button>
      </div>
    </header>

    {mobileMenu && <div className="mobile-drawer">{nav.map(n => <button key={n.label} onClick={() => openSection(n.label)}>{n.label}</button>)}</div>}

    <main>
      {active === 'Bosh sahifa' && <section className="hero">
        <div className="hero-wall">
          {anime.slice(0, 6).map((a, i) => <div key={a.id} className={`wall-tile wall-${i}`}><Poster item={a}/></div>)}
          <div className="wall-shade" />
        </div>
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-line"/> YANGI OLAM, YANGI HIKOYA</div>
          <div className="hero-kicker">YOR FORGER ANIME KUTUBXONASI</div>
          <h1>ANIME<br/><em>OLAMIGA</em><br/>XUSH KELIBSIZ.</h1>
          <p className="hero-description">Sevimli hikoyalaringiz, yangi qismlar va anime olami — barchasi bir joyda.</p>
          <div className="hero-buttons">
            {featured ? <button className="primary-btn" onClick={() => setSelected(featured)}><Play size={17} fill="currentColor"/> Tomosha qilish</button> : <button className="primary-btn" onClick={() => openSection('Katalog')}>Katalogni ko‘rish <ChevronRight size={17}/></button>}
            {featured && <button className="secondary-btn" onClick={() => toggleSave(featured.id)}><Plus size={18}/> {saved.includes(featured.id) ? 'Ro‘yxatdan olish' : 'Ro‘yxatga qo‘shish'}</button>}
          </div>
          <div className="hero-meta"><span> <i className="meta-dot"/> {anime.length} TA ANIME</span><span>•</span><span>{ongoing.length} TA DAVOM ETMOQDA</span></div>
        </div>
        <div className="hero-index"><span>01</span><i/><span>{String(Math.max(anime.length, 1)).padStart(2, '0')}</span></div>
        <div className="hero-caption">YOR FORGER <span>— YOUR NEXT ANIME OBSESSION</span></div>
      </section>}

      <section className="stats-strip">
        <div><span className="meta-dot"/> <span>{active === 'Bosh sahifa' ? 'ANIME KUTUBXONASI' : active.toUpperCase()}</span></div>
        <p>{loading ? 'Katalog yuklanmoqda...' : error || 'Kanal orqali yuklangan anime va qismlar'}</p>
        <button className="strip-right refresh-btn" onClick={loadAnime}>YANGILASH ↻</button>
      </section>

      <section className="content-section">
        <div className="section-heading"><div><span className="section-overline">{active === 'Sevimlilar' ? 'SIZ SAQLAGAN' : 'YOR FORGER KUTUBXONASI'}</span><h2>{active === 'Bosh sahifa' ? <>Barcha <em>anime</em></> : <>{active} <em>anime</em></>}</h2></div>
          <button className="see-all" onClick={() => { setActive('Katalog'); setQuery(''); }}>Barchasi <ChevronRight size={16}/></button>
        </div>
        <div className="anime-grid">{visibleAnime.map((a, i) => <article className="anime-card" key={a.id} onClick={() => setSelected(a)}>
          <div className="card-poster"><Poster item={a}/><span className="card-tag">{isOngoing(a.status) ? 'DAVOM ETMOQDA' : 'YAKUNLANGAN'}</span>
            <button className={saved.includes(a.id) ? 'save-btn saved' : 'save-btn'} aria-label="Sevimlilarga saqlash" onClick={e => { e.stopPropagation(); toggleSave(a.id); }}><Heart size={16} fill={saved.includes(a.id) ? 'currentColor' : 'none'}/></button>
            <button className="card-play" aria-label="Tomosha qilish"><Play size={18} fill="currentColor"/></button>
          </div>
          <div className="card-info"><div><h3>{a.title}</h3><p>{isOngoing(a.status) ? 'Davom etmoqda' : 'Yakunlangan'} <span>·</span> {a.episodeCount || 0} qism</p></div><span className="card-number">{String(i + 1).padStart(2, '0')}</span></div>
        </article>)}</div>
        {!loading && !visibleAnime.length && <div className="empty-state">{error ? 'Katalogni yuklashda xatolik.' : active === 'Sevimlilar' ? 'Hozircha sevimlilarga anime qo‘shilmagan.' : 'Bu bo‘limda hozircha anime yo‘q. Anime yuklash uchun Telegram botdan foydalaning.'}</div>}
      </section>

      {active === 'Bosh sahifa' && <section className="ongoing-section">
        <div className="section-heading"><div><span className="section-overline">YANGI QISMLAR CHIQMOQDA</span><h2>Davom <em>etmoqda</em></h2></div><button className="see-all" onClick={() => openSection('Davom etmoqda')}>Barchasi <ChevronRight size={16}/></button></div>
        <div className="ongoing-grid">{ongoing.slice(0, 4).map(a => <article className="ongoing-card" key={a.id} onClick={() => setSelected(a)}><div className="ongoing-art"><span>Y</span><small>YOR FORGER</small></div><div className="ongoing-info"><strong>{a.title}</strong><span>{a.episodeCount || 0} qism</span><div className="progress"><i style={{width:'100%'}}/></div></div><span className="live-dot"/></article>)}</div>
        {!ongoing.length && <p className="empty-state">Hozircha davom etayotgan anime yo‘q.</p>}
      </section>}

      {active === 'Profil' && <section className="content-section profile-section"><div className="section-heading"><div><span className="section-overline">YOR FORGER</span><h2>Foydalanuvchi <em>profili</em></h2></div></div><p>Sevimli anime ro‘yxatingiz ushbu qurilmada saqlanadi.</p><p>Sevimlilar: {saved.length} ta</p></section>}
      {active === 'Bosh sahifa' && <section className="quote-banner"><div className="quote-symbol">“</div><div><span className="section-overline">YOR FORGER MANIFESTI</span><h2>Har bir hikoya — <em>yangi dunyo.</em></h2><p>O‘zingizga munosib sarguzashtni toping.</p></div><span className="quote-kanji">物語</span></section>}
    </main>

    <footer><a className="brand footer-brand" href="#"><span className="brand-symbol">Y</span><span>YOR<span className="brand-accent"> FORGER</span><small>ANIME UNIVERSE</small></span></a><p>© 2026 YOR FORGER. BARCHA HIKOYA VAQTIDAN TASHQARI.</p><div><a href="#">Telegram</a><a href="#">Aloqa</a></div></footer>
    <nav className="mobile-nav">{nav.slice(0, 4).map(n => {const Icon=n.icon; return <button key={n.label} className={active===n.label?'mobile-active':''} onClick={()=>openSection(n.label)}><Icon size={19}/><span>{n.label}</span></button>})}<button onClick={() => openSection('Sevimlilar')}><Heart size={19}/><span>Sevimlilar</span></button></nav>

    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="detail-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)}><X size={20}/></button><Poster item={selected} large/><div className="modal-copy"><span className="section-overline">ANIME MA’LUMOTI</span><h2>{selected.title}</h2><p>{isOngoing(selected.status) ? 'Davom etmoqda' : 'Yakunlangan'} · {detail?.episodes?.length || selected.episodeCount || 0} qism</p>
      {currentEpisode && <video className="episode-player" controls playsInline preload="metadata" src={'/api/anime/' + selected.id + '/episodes/' + currentEpisode.id + '/video'} />}
      {detail?.episodes?.length > 0 ? <div className="episode-list"><strong>QISMLAR</strong>{detail.episodes.map(ep => <button key={ep.id} className={currentEpisode?.id === ep.id ? 'episode-item episode-active' : 'episode-item'} onClick={() => setCurrentEpisode(ep)}>{ep.number}-qism <span>{ep.caption}</span></button>)}</div> : <p>Hozircha qismlar yuklanmagan yoki ma’lumot olinmoqda.</p>}
    </div></div></div>}
  </div>;
}
export default App;
