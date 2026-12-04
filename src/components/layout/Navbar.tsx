import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, ShoppingBag, User, X, ArrowUpRight } from 'lucide-react';
import { BRAND, LINKS } from '../../data/brand';
import { HERO_FLAVORS } from '../../data/heroFlavors';
import { PRODUCTS } from '../../data/products';
import { shownBoxes, store, useStore } from '../../lib/store';
import { Packshot } from '../catalog/Packshot';
import { href, navigate, useRoute } from '../../lib/router';
import { asset } from '../../lib/assets';
import { normalize } from '../../lib/format';
import { useFocusTrap, useInert } from '../ui/useFocusTrap';

export const NAV = [
  { to: '/', label: 'Início' },
  { to: '/produtos', label: 'Produtos' },
  { to: '/monte-seu-kit', label: 'Monte seu kit' },
  { to: '/sobre', label: 'A Mitto' },
  { to: '/revendedores', label: 'Revendedores' },
];
const SECONDARY = [
  { to: '/sustentabilidade', label: 'Compensação ambiental' },
  { to: '/blog', label: 'Blog' },
  { to: '/contato', label: 'Contato e FAQ' },
  { to: '/minha-conta', label: 'Minha conta' },
];

export function Navbar() {
  const route = useRoute();
  const boxes = useStore(shownBoxes);
  const pulse = useStore((s) => s.cartPulse);
  const activeHero = useStore((s) => s.heroShown);
  const menuOpen = useStore((s) => s.menuOpen);
  const searchOpen = useStore((s) => s.searchOpen);
  const [overHero, setOverHero] = useState(route.path === '/');
  const countRef = useRef<HTMLSpanElement>(null);
  const isHome = route.path === '/';

  // contraste adaptativo: transparente sobre a hero, institucional depois dela
  useEffect(() => {
    if (!isHome) { setOverHero(false); return; }
    let raf = 0;
    const update = () => {
      raf = 0;
      const hero = document.getElementById('hero');
      setOverHero(!!hero && hero.getBoundingClientRect().bottom > 72);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [isHome]);

  useEffect(() => {
    const el = countRef.current;
    if (!el || !pulse) return;
    el.classList.remove('is-bump');
    void el.offsetWidth;
    el.classList.add('is-bump');
  }, [pulse]);

  const ink = overHero ? HERO_FLAVORS[activeHero].colors.ink : null;
  const lightInk = overHero && ink?.toUpperCase() === '#F3EFE4';
  const logo = lightInk ? BRAND.logo.light : BRAND.logo.dark;
  const isActive = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to) || (to === '/produtos' && route.path.startsWith('/produto/')));

  return (
    <>
      <header className={`navbar ${overHero ? 'is-over-hero' : 'is-solid'} ${lightInk ? 'is-light' : ''}`} style={ink ? ({ '--nav-ink': ink } as React.CSSProperties) : undefined}>
        <a className="nav-logo" href={href('/')} aria-label="Mitto Brasil, página inicial">
          <img src={asset(logo)} alt="" width={96} height={70} />
        </a>
        <nav className="nav-links" aria-label="Principal">
          {NAV.map((l) => (
            <a key={l.to} href={href(l.to)} className={isActive(l.to) ? 'is-active' : ''} aria-current={isActive(l.to) ? 'page' : undefined}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <button type="button" className="nav-icon" onClick={() => store.setSearchOpen(true)} aria-label="Buscar produtos">
            <Search size={19} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <a className="nav-icon nav-icon--desk" href={href('/minha-conta')} aria-label="Minha conta">
            <User size={19} strokeWidth={1.6} aria-hidden="true" />
          </a>
          <button type="button" className="nav-cart" data-cart-target onClick={() => store.setCartOpen(true)} aria-label={`Abrir carrinho, ${boxes} ${boxes === 1 ? 'caixa' : 'caixas'}`}>
            <ShoppingBag size={19} strokeWidth={1.6} aria-hidden="true" />
            <span className={`nav-cart__count ${boxes ? 'has-items' : ''}`} ref={countRef} aria-hidden="true">{boxes}</span>
          </button>
          <button type="button" className="nav-icon nav-burger" onClick={() => store.setMenuOpen(true)} aria-label="Abrir menu" aria-expanded={menuOpen} aria-controls="mobile-menu">
            <Menu size={22} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </header>
      <MobileMenu open={menuOpen} isActive={isActive} />
      <SearchOverlay open={searchOpen} />
    </>
  );
}

function MobileMenu({ open, isActive }: { open: boolean; isActive: (to: string) => boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const close = useMemo(() => () => store.setMenuOpen(false), []);
  useFocusTrap(ref, open, close);
  useInert(root, !open);
  useEffect(() => { document.documentElement.classList.toggle('is-locked', open); }, [open]);
  return (
    <div className={`menu ${open ? 'is-open' : ''}`} ref={root} id="mobile-menu">
      <div className="menu-panel" ref={ref} role="dialog" aria-modal="true" aria-label="Menu">
        <div className="menu-top">
          <img src={asset(BRAND.logo.light)} alt="Mitto Brasil" width={88} height={64} />
          <button type="button" className="icon-btn icon-btn--on-dark" onClick={close} aria-label="Fechar menu">
            <X size={22} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Menu principal">
          <ol className="menu-main">
            {NAV.map((l, i) => (
              <li key={l.to}>
                <a href={href(l.to)} onClick={close} aria-current={isActive(l.to) ? 'page' : undefined}>
                  <span className="menu-num">{String(i + 1).padStart(2, '0')}</span>
                  {l.label}
                </a>
              </li>
            ))}
          </ol>
          <ul className="menu-sub">
            {SECONDARY.map((l) => (
              <li key={l.to}><a href={href(l.to)} onClick={close}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
        <div className="menu-foot">
          <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer">Instagram {LINKS.instagramHandle} <ArrowUpRight size={14} aria-hidden="true" /></a>
          <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp {LINKS.whatsappDisplay} <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </div>
    </div>
  );
}

function SearchOverlay({ open }: { open: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const close = useMemo(() => () => store.setSearchOpen(false), []);
  useFocusTrap(ref, open, close);
  useInert(root, !open);
  const results = useMemo(() => {
    const n = normalize(q);
    return n ? PRODUCTS.filter((p) => normalize(`${p.name} ${p.short}`).includes(n)).slice(0, 6) : [];
  }, [q]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    close();
    navigate(`/produtos?q=${encodeURIComponent(q)}`);
  };
  return (
    <div className={`search ${open ? 'is-open' : ''}`} ref={root}>
      <div className="search-scrim" onClick={close} />
      <div className="search-panel" ref={ref} role="dialog" aria-modal="true" aria-label="Buscar produtos">
        <form onSubmit={submit} className="search-form" role="search">
          <Search size={22} strokeWidth={1.5} aria-hidden="true" />
          <label className="sr-only" htmlFor="site-search">Buscar produtos</label>
          <input id="site-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar sabor ou linha" autoComplete="off" />
          <button type="button" className="icon-btn icon-btn--quiet" onClick={close} aria-label="Fechar busca"><X size={20} aria-hidden="true" /></button>
        </form>
        {q && (
          <ul className="search-results" aria-live="polite">
            {results.length ? results.map((p) => (
              <li key={p.id}>
                <a href={href(`/produto/${p.slug}`)} onClick={close}>
                  <Packshot id={p.id} className="ps--thumb" />
                  <span>{p.name}</span>
                </a>
              </li>
            )) : <li className="search-none">Nada encontrado para “{q}”.</li>}
          </ul>
        )}
      </div>
    </div>
  );
}
