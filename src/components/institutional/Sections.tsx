import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BENEFITS, NUMBERS, TIMELINE } from '../../data/content';
import { BenefitIcon } from '../ui/BenefitIcon';
import { ClientsMarquee } from './Clients';
import { HERO_FLAVORS } from '../../data/heroFlavors';
import { byId } from '../../data/products';
import { BRAND, LINKS } from '../../data/brand';
import { asset } from '../../lib/assets';
import { href } from '../../lib/router';
import { useStore } from '../../lib/store';
import { Counter } from '../ui/Counter';
import { Reveal } from '../ui/Reveal';
import { Rule, Star } from '../ui/Star';

/**
 * Benefícios (V2, item 18): bloco azul-marinho logo após a hero, ícones de linha dourada próprios,
 * 4 / 2 / 1 colunas e entrada escalonada. A garrafa da hero passa por trás dele no caminho
 * para o storytelling. Condições da loja oficial, sem simular desconto.
 */
export function Benefits() {
  return (
    <section id="beneficios" className="benefits" aria-labelledby="benefits-title">
      <div className="container">
        <h2 id="benefits-title" className="sr-only">Por que comprar Mitto</h2>
        <ul className="benefits-list">
          {BENEFITS.map((b, i) => (
            <Reveal as="li" key={b.title} delay={i * 90} className="benefit">
              <span className="benefit-mark"><BenefitIcon kind={b.icon} /></span>
              <p className="benefit-title">{b.title}</p>
              <p className="benefit-text">{b.text}</p>
            </Reveal>
          ))}
        </ul>
        <p className="benefits-note">Condições da loja oficial, aplicadas na finalização da compra.</p>
      </div>
    </section>
  );
}

/**
 * Campanhas (V2, item 10): a peça 16:9 inteira, sem corte, com título e abas na mesma tela.
 * O quadro é dimensionado pela altura útil (svh) e nunca passa da largura do container. Só a
 * campanha ativa e as vizinhas são carregadas; as demais entram quando forem pedidas.
 */
export function Campaigns() {
  const activeHero = useStore((s) => s.activeHero);
  const [sel, setSel] = useState(activeHero);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([activeHero]));
  useEffect(() => setSel(activeHero), [activeHero]);
  useEffect(() => {
    const n = HERO_FLAVORS.length;
    setLoaded((s) => {
      const next = new Set(s);
      [sel, (sel + 1) % n, (sel - 1 + n) % n].forEach((i) => next.add(i));
      return next.size === s.size ? s : next;
    });
  }, [sel]);
  const f = HERO_FLAVORS[sel];
  const p = byId(f.productId)!;
  return (
    <section className="campaigns" aria-labelledby="campaigns-title" style={{ '--f-bg': f.colors.bg, '--f-deep': f.colors.deep } as React.CSSProperties}>
      <div className="container campaigns-head">
        <div>
          <p className="eyebrow eyebrow--light">Campanhas</p>
          <h2 id="campaigns-title" className="display-lg">Sabor em primeiro plano.</h2>
        </div>
        <div className="campaign-tabs" role="tablist" aria-label="Campanha por sabor">
          {HERO_FLAVORS.map((h, i) => (
            <button key={h.id} type="button" role="tab" aria-selected={i === sel} className={i === sel ? 'is-active' : ''} onClick={() => setSel(i)}>
              {h.word}
            </button>
          ))}
        </div>
      </div>
      <div className="container">
        <figure className="campaign-frame" role="tabpanel" aria-label={`Campanha ${f.word}`}>
          {HERO_FLAVORS.map((h, i) => loaded.has(i) && (
            <img
              key={h.id}
              className={i === sel ? 'is-on' : ''}
              src={asset(h.campaignMd)}
              srcSet={`${asset(h.campaignMd)} 820w, ${asset(h.campaign)} 1600w`}
              sizes="(max-width: 1200px) 100vw, 1200px"
              alt={i === sel ? `Campanha Mitto ${h.word}: garrafa entre frutas e respingos` : ''}
              aria-hidden={i === sel ? undefined : true}
              decoding="async"
              width={1600}
              height={900}
            />
          ))}
        </figure>
        <div className="campaign-caption">
          <span className="campaign-caption__word">{f.word}</span>
          <span className="campaign-caption__note">{f.note}</span>
          <a className="btn btn--light" href={href(`/produto/${p.slug}`)}>Ver {p.short.toLowerCase()} <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}

export function Numbers() {
  return (
    <section className="numbers" aria-labelledby="numbers-title">
      <div className="container">
        <div className="numbers-head">
          <p className="eyebrow">Mitto em números</p>
          <h2 id="numbers-title" className="display-md">Uma marca que cresce em vidro.</h2>
        </div>
        <ul className="numbers-list">
          {NUMBERS.map((n, i) => (
            <Reveal as="li" key={n.label} delay={i * 70}>
              <p className="numbers-value"><Counter value={n.value} decimals={'decimals' in n ? n.decimals : 0} prefix={'prefix' in n ? n.prefix : ''} suffix={n.suffix} /></p>
              <p className="numbers-label">{n.label}</p>
            </Reveal>
          ))}
        </ul>
        <p className="fine numbers-source"><Star size={8} /> Declarações institucionais da Mitto, em validação de período e metodologia antes da publicação.</p>
      </div>
    </section>
  );
}

/** Presença + clientes atendidos (V2, item 11). Os números continuam na seção própria. */
export function Presence() {
  return (
    <section className="presence" aria-labelledby="presence-title">
      <div className="container presence-head">
        <p className="eyebrow">Onde a Mitto é servida</p>
        <h2 id="presence-title" className="display-lg">Presente em <em>24 estados</em> e em mercados internacionais.</h2>
        <p className="lead">Hotéis, restaurantes e empórios que escolhem Mitto para servir aos seus clientes.</p>
      </div>
      <ClientsMarquee />
    </section>
  );
}

export function AboutTeaser() {
  return (
    <section className="about-teaser" aria-labelledby="about-title">
      <div className="container about-grid">
        <Reveal className="about-copy">
          <p className="eyebrow">Desde {BRAND.since}</p>
          <h2 id="about-title" className="display-lg">{BRAND.headline}</h2>
          <p className="lead">{BRAND.description} Qualidade, pesquisa e cuidado com a origem em cada garrafa de vidro.</p>
          <div className="row-actions">
            <a className="btn btn--primary" href={href('/sobre')}>Conheça a Mitto</a>
            <a className="btn btn--ghost" href={href('/sustentabilidade')}>Compensação ambiental</a>
          </div>
        </Reveal>
        <ol className="timeline">
          {TIMELINE.map((t, i) => (
            <Reveal as="li" key={t.year} delay={i * 90}>
              <span className="timeline-year">{t.year}</span>
              <span className="timeline-title">{t.title}</span>
              <span className="timeline-text">{t.text}</span>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function InstagramBlog() {
  return (
    <section className="social" aria-labelledby="social-title">
      <div className="container social-grid">
        <div className="social-ig">
          <p className="eyebrow">Acompanhe a Mitto</p>
          <h2 id="social-title" className="display-md">{LINKS.instagramHandle}</h2>
          <p className="lead">Colheitas, lançamentos e os bastidores da fruta à garrafa.</p>
          <a className="btn btn--primary" href={LINKS.instagram} target="_blank" rel="noopener noreferrer">Seguir no Instagram <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
        <a className="blog-card" href={href('/blog')}>
          <span className="blog-card__media"><BlogBanner /></span>
          <span className="blog-card__body">
            <span className="eyebrow">Blog</span>
            <span className="blog-card__title">Conheça a Mitto Brasil</span>
            <span className="blog-card__more">Ler no blog <ArrowUpRight size={15} aria-hidden="true" /></span>
          </span>
        </a>
      </div>
    </section>
  );
}

/** Banner oficial do blog (servido pelo site da Mitto); se indisponível, composição neutra. */
export function BlogBanner() {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="blog-fallback"><Rule /></span>;
  return <img src={LINKS.blogBanner} alt="Colheita de uva, banner do blog da Mitto" loading="lazy" onError={() => setFailed(true)} referrerPolicy="no-referrer" />;
}
