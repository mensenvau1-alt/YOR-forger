import { useState, useEffect } from 'react';
import { Search, Bell, Play, Plus, ChevronRight, Home, Compass, Clock3, Heart, UserRound, Flame, Sparkles, Menu, X } from 'lucide-react';

const anime = [
  { title: 'Solo Leveling', sub: 'Soya ichidagi daraja', genre: 'Action · Fantasy', year: '2024', tag: 'TRENDDA', tone: 'solo', mark: '影' },
  { title: 'Demon Slayer', sub: 'Kimetsu no Yaiba', genre: 'Action · Adventure', year: '2024', tag: 'TOP', tone: 'demon', mark: '滅' },
  { title: 'Jujutsu Kaisen', sub: 'La’natlangan kuchlar', genre: 'Dark fantasy', year: '2023', tag: 'MASHHUR', tone: 'jujutsu', mark: '呪' },
  { title: 'Spy × Family', sub: 'Soxta oila, haqiqiy sarguzasht', genre: 'Comedy · Action', year: '2024', tag: 'TAVSIYA', tone: 'spy', mark: 'WISE' },
  { title: 'Attack on Titan', sub: 'So‘nggi jang', genre: 'Drama · Action', year: '2023', tag: 'YAKUNLANGAN', tone: 'titan', mark: '進撃' },
  { title: 'Blue Lock', sub: 'G‘alaba instinkti', genre: 'Sport · Drama', year: '2024', tag: 'YANGI', tone: 'blue', mark: '青' }
];

const ongoing = [
  { title: 'One Piece', episodes: '1122 qism', tone: 'onepiece', mark: '海' },
  { title: 'My Hero Academia', episodes: '8-mavsum', tone: 'hero', mark: 'PLUS' },
  { title: 'Dr. Stone', episodes: '4-mavsum', tone: 'stone', mark: '石' },
  { title: 'Chainsaw Man', episodes: 'Yangi qismlar', tone: 'chainsaw', mark: 'CHAIN' }
];

function Poster({ item, large = false }) {
  return <div className={`poster-art ${item.tone} ${large ? 'poster-large' : ''}`}>
    {item.id && <img className="poster-photo" src={'/api/poster/' + item.id} alt={item.title} loading="lazy" />}
    <div className="poster-grain" />
    <span className="poster-mark">{item.mark}</span>
    <div className="poster-bottom"><span>YOR FORGER ORIGINAL</span><strong>{item.title}</strong></div>
  </div>;
}

function App() {
  const [active, setActive] = useState('Bosh sahifa');
  const [remoteAnime, setRemoteAnime] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [currentEpisode, setCurrentEpisode] = useState(null);
  useEffect(() => { fetch('/api/anime').then(r => r.ok ? r.json() : []).then(data => { if (Array.isArray(data)) setRemoteAnime(data); }).catch(() => {}); }, []);
  useEffect(() => { if (!selected?.id) { setSelectedDetail(null); setCurrentEpisode(null); return; } fetch('/api/anime/' + selected.id).then(r => r.ok ? r.json() : null).then(data => { setSelectedDetail(data); setCurrentEpisode(data?.episodes?.[0] || null); }).catch(() => {}); }, [selected?.id]);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [saved, setSaved] = useState([]);
  const [selected, setSelected] = useState(null);
  const catalogItems = remoteAnime.length ? remoteAnime.map(a => ({ ...a, sub: '', genre: a.status === 'ongoing' ? 'Davom etmoqda' : 'Yakunlangan', year: '', tag: a.status === 'ongoing' ? 'ONGOING' : 'YAKUNLANGAN', tone: 'solo', mark: 'Y' })) : anime;
  const ongoingItems = remoteAnime.length ? catalogItems.filter(a => a.status === 'ongoing') : ongoing;
  const filtered = catalogItems.filter(a => a.title.toLowerCase().includes(query.toLowerCase()));

  const toggleSave = title => setSaved(s => s.includes(title) ? s.filter(x => x !== title) : [...s, title]);
  const nav = [
    { label: 'Bosh sahifa', icon: Home }, { label: 'Katalog', icon: Compass },
    { label: 'Davom etmoqda', icon: Clock3 }, { label: 'Sevimlilar', icon: Heart }
  ];

  return <div className="app-shell">
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <header className="topbar">
      <button className="mobile-menu icon-btn" aria-label="Menyu"><Menu size={20}/></button>
      <a className="brand" href="#"><span className="brand-symbol">Y</span><span>YOR<span className="brand-accent"> FORGER</span><small>ANIME UNIVERSE</small></span></a>
      <nav className="desktop-nav">{nav.map(n => <button key={n.label} className={active === n.label ? 'nav-link active' : 'nav-link'} onClick={() => setActive(n.label)}>{n.label}</button>)}</nav>
      <div className="top-actions">
        {searchOpen && <input className="search-input" autoFocus placeholder="Anime qidirish..." value={query} onChange={e => setQuery(e.target.value)} />}
        <button className="icon-btn" aria-label="Qidirish" onClick={() => setSearchOpen(v => !v)}><Search size={19}/></button>
        <button className="icon-btn notification" aria-label="Bildirishnomalar"><Bell size={19}/><i /></button>
        <button className="avatar">Y</button>
      </div>
    </header>

    <main>
      <section className="hero">
        <div className="hero-wall">
          {catalogItems.slice(0, 6).map((a, i) => <div key={a.title} className={`wall-tile wall-${i}`}><Poster item={a}/></div>)}
          <div className="wall-shade" />
        </div>
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-line"/> YANGI OLAM, YANGI HIKOYA</div>
          <div className="hero-kicker"><Sparkles size={14}/> HAFTANING TAVSIYASI</div>
          <h1>ANIME<br/><em>OLAMIGA</em><br/>XUSH KELIBSIZ.</h1>
          <p className="hero-description">Sevimli qahramonlaringiz, unutilmas sarguzashtlar va cheksiz hikoyalar — barchasi bir joyda.</p>
          <div className="hero-buttons">
            <button className="primary-btn" onClick={() => setSelected(anime[0])}><Play size={17} fill="currentColor"/> Tomosha qilish</button>
            <button className="secondary-btn" onClick={() => toggleSave('Solo Leveling')}><Plus size={18}/> Ro‘yxatga qo‘shish</button>
          </div>
          <div className="hero-meta"><span><i className="meta-dot"/> HD SIFAT</span><span>•</span><span>SUB / DUB</span><span>•</span><span>2026 TANLOVI</span></div>
        </div>
        <div className="hero-index"><span>01</span><i/><span>04</span></div>
        <div className="hero-caption">YOR FORGER <span>— YOUR NEXT ANIME OBSESSION</span></div>
      </section>

      <section className="stats-strip">
        <div><Flame size={16}/><span>BUGUNGI TRENDLAR</span></div><p>Anime olamidagi eng sara tanlovlar</p><span className="strip-right">01 / 06</span>
      </section>

      <section className="content-section">
        <div className="section-heading"><div><span className="section-overline">SIZ UCHUN TANLANDI</span><h2>Ommabop <em>anime</em></h2></div><button className="see-all" onClick={() => setActive('Katalog')}>Barchasi <ChevronRight size={16}/></button></div>
        <div className="anime-grid">{(query ? filtered : catalogItems).map((a, i) => <article className="anime-card" key={a.title} onClick={() => setSelected(a)}>
          <div className="card-poster"><Poster item={a}/><span className="card-tag">{a.tag}</span><button className={saved.includes(a.title) ? 'save-btn saved' : 'save-btn'} aria-label="Saqlash" onClick={e => {e.stopPropagation(); toggleSave(a.title)}}><Heart size={16} fill={saved.includes(a.title) ? 'currentColor' : 'none'}/></button><button className="card-play"><Play size={18} fill="currentColor"/></button></div>
          <div className="card-info"><div><h3>{a.title}</h3><p>{a.genre} <span>·</span> {a.year}</p></div><span className="card-number">0{i+1}</span></div>
        </article>)}</div>
        {query && filtered.length === 0 && <p className="empty-state">Bu nomdagi anime topilmadi.</p>}
      </section>

      <section className="ongoing-section">
        <div className="section-heading"><div><span className="section-overline">YANGI QISMLAR CHIQMOQDA</span><h2>Davom <em>etmoqda</em></h2></div><button className="see-all" onClick={() => setActive('Davom etmoqda')}>Barchasi <ChevronRight size={16}/></button></div>
        <div className="ongoing-grid">{ongoingItems.map((a, i) => <article className="ongoing-card" key={a.title}><div className={`ongoing-art ${a.tone}`}><span>{a.mark}</span><small>YOR FORGER</small></div><div className="ongoing-info"><strong>{a.title}</strong><span>{a.episodes}</span><div className="progress"><i style={{width: [72, 48, 85, 30][i] + '%'}}/></div></div><span className="live-dot"/></article>)}</div>
      </section>

      <section className="quote-banner"><div className="quote-symbol">“</div><div><span className="section-overline">YOR FORGER MANIFESTI</span><h2>Har bir hikoya — <em>yangi dunyo.</em></h2><p>O‘zingizga munosib sarguzashtni toping.</p></div><span className="quote-kanji">物語</span></section>
    </main>

    <footer><a className="brand footer-brand" href="#"><span className="brand-symbol">Y</span><span>YOR<span className="brand-accent"> FORGER</span><small>ANIME UNIVERSE</small></span></a><p>© 2026 YOR FORGER. BARCHA HIKOYA VAQTIDAN TASHQARI.</p><div><a href="#">Telegram</a><a href="#">Aloqa</a></div></footer>

    <nav className="mobile-nav">{nav.map(n => {const Icon=n.icon; return <button key={n.label} className={active===n.label?'mobile-active':''} onClick={()=>setActive(n.label)}><Icon size={19}/><span>{n.label}</span></button>})}<button><UserRound size={19}/><span>Profil</span></button></nav>

    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="detail-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)}><X size={20}/></button><Poster item={selected} large/><div className="modal-copy"><span className="section-overline">ANIME MA’LUMOTI</span><h2>{selected.title}</h2><p>{selected.sub || (selected.status === 'ongoing' ? 'Davom etmoqda' : 'Anime katalogi')} · {selectedDetail?.episodes?.length || selected.episodeCount || 0} qism</p>{currentEpisode && <video className="episode-player" controls playsInline src={'/api/anime/' + selected.id + '/episodes/' + currentEpisode.id + '/video'} />}{selectedDetail?.episodes?.length > 0 ? <div className="episode-list"><strong>QISMLAR</strong>{selectedDetail.episodes.map(ep => <button key={ep.id} className={currentEpisode?.id === ep.id ? 'episode-item episode-active' : 'episode-item'} onClick={() => setCurrentEpisode(ep)}>{ep.number}-qism <span>{ep.caption}</span></button>)}</div> : <p>Hozircha qismlar yuklanmagan.</p>}</div></div></div>}
  </div>;
}

export default App;