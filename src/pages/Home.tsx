import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { ProductScene } from '../components/three/ProductScene';
import { Hero } from '../components/hero/Hero';
import { Storytelling } from '../components/storytelling/Storytelling';
import { Catalog } from '../components/catalog/Catalog';
import { KitBuilder } from '../components/kit/KitBuilder';
import { AboutTeaser, Benefits, Campaigns, InstagramBlog, Numbers, Presence } from '../components/institutional/Sections';
import { ResellerForm } from '../components/institutional/ResellerForm';
import { Reviews } from '../components/institutional/Reviews';
import { LINKS } from '../data/brand';
import { href, usePageMeta } from '../lib/router';
import { asset } from '../lib/assets';

export default function Home() {
  usePageMeta('', 'Sucos integrais, água de coco, sodas naturais e chá funcional em garrafas de vidro. Bebidas premium naturais feitas com frutas de diferentes regiões do Brasil.');

  useEffect(() => {
    // imagens e fontes tardias mudam alturas: mantém os pins precisos
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh);
    const id = window.setTimeout(refresh, 900);
    return () => { window.removeEventListener('load', refresh); window.clearTimeout(id); };
  }, []);

  return (
    <>
      <ProductScene />
      <Hero />
      <Benefits />
      <Storytelling />
      <section id="catalogo" className="section section--cream" aria-label="Catálogo">
        <div className="container">
          <Catalog syncFeatured />
          <div className="catalog-more">
            <a className="btn btn--ghost" href={href('/produtos')}>Abrir catálogo completo <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </section>
      <section id="kit" className="section section--paper" aria-label="Monte seu kit">
        <div className="container"><KitBuilder /></div>
      </section>
      <Campaigns />
      <Numbers />
      <Presence />
      <AboutTeaser />
      <section id="revenda" className="resellers" aria-labelledby="resellers-title">
        <div className="container resellers-grid">
          <div className="resellers-side">
            <p className="eyebrow eyebrow--light">Revendedores</p>
            <h2 id="resellers-title" className="display-lg">Leve a Mitto para o seu negócio.</h2>
            <p className="lead">Mercados, empórios, restaurantes, hotéis e distribuidores: bebidas naturais premium em garrafas de vidro, com atendimento comercial direto.</p>
            <figure className="resellers-figure">
              <img src={asset('assets/campaigns/maracuja-md.webp')} alt="" loading="lazy" width={820} height={461} />
            </figure>
            <ol className="resellers-steps">
              <li><span>01</span> Conte sobre o seu negócio no formulário.</li>
              <li><span>02</span> A mensagem abre pronta no WhatsApp comercial.</li>
              <li><span>03</span> O time da Mitto responde com as condições.</li>
            </ol>
            <a className="resellers-direct" href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Prefere conversar direto? {LINKS.whatsappDisplay}</a>
          </div>
          <ResellerForm />
        </div>
      </section>
      <Reviews />
      <InstagramBlog />
    </>
  );
}
