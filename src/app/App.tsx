import { lazy, Suspense, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from '../components/layout/Navbar';
import { Footer, WhatsAppFloat } from '../components/layout/Footer';
import { CartDrawer } from '../components/cart/CartDrawer';
import { useRoute } from '../lib/router';
import { store, useStore } from '../lib/store';
import { journey } from '../lib/journey';
import { cancelAllFlights } from '../lib/flyToCart';
import Home from '../pages/Home';
import NotFound from '../pages/NotFound';

gsap.registerPlugin(ScrollTrigger);

const Products = lazy(() => import('../pages/Products'));
const ProductDetail = lazy(() => import('../pages/ProductDetail'));
const Kit = lazy(() => import('../pages/Kit'));
const Cart = lazy(() => import('../pages/Cart'));
const About = lazy(() => import('../pages/Company').then((m) => ({ default: m.About })));
const Sustainability = lazy(() => import('../pages/Institutional').then((m) => ({ default: m.Sustainability })));
const Resellers = lazy(() => import('../pages/Company').then((m) => ({ default: m.Resellers })));
const Blog = lazy(() => import('../pages/Institutional').then((m) => ({ default: m.Blog })));
const Account = lazy(() => import('../pages/Company').then((m) => ({ default: m.Account })));
const Contact = lazy(() => import('../pages/Institutional').then((m) => ({ default: m.Contact })));
const Policy = lazy(() => import('../pages/Institutional').then((m) => ({ default: m.Policy })));

function Routes() {
  const { path, parts } = useRoute();
  if (path === '/') return <Home />;
  if (path === '/produtos') return <Products />;
  if (parts[0] === 'produto' && parts[1]) return <ProductDetail slug={parts[1]} />;
  if (path === '/monte-seu-kit') return <Kit />;
  if (path === '/sobre') return <About />;
  if (path === '/sustentabilidade') return <Sustainability />;
  if (path === '/revendedores') return <Resellers />;
  if (path === '/blog') return <Blog />;
  if (path === '/minha-conta') return <Account />;
  if (path === '/carrinho') return <Cart />;
  if (path === '/contato' || path === '/faq') return <Contact />;
  if (parts[0] === 'politicas' && parts[1]) return <Policy slug={parts[1]} />;
  return <NotFound />;
}

export default function App() {
  const route = useRoute();
  const announce = useStore((s) => s.announce);
  const overlays = useStore((s) => s.cartOpen || s.menuOpen || s.searchOpen);

  // troca de rota: topo da página, overlays fechados, pins recalculados
  useEffect(() => {
    cancelAllFlights();
    window.scrollTo(0, 0);
    store.setMenuOpen(false);
    store.setSearchOpen(false);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [route.path]);

  useEffect(() => { journey.overlayOpen = overlays; }, [overlays]);

  const skip = (e: React.MouseEvent) => {
    e.preventDefault();
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView();
  };

  return (
    <>
      <a className="skip-link" href="#main" onClick={skip}>Pular para o conteúdo</a>
      <Navbar />
      <main id="main" tabIndex={-1} key={route.path === '/' ? 'home' : route.path}>
        <Suspense fallback={<div className="page page-loading" aria-busy="true" />}>
          <Routes />
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloat />
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
    </>
  );
}
