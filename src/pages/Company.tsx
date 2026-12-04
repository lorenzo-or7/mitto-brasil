import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, MapPin, MessageCircle, Package, ShieldCheck, Truck } from 'lucide-react';
import { BRAND, LINKS } from '../data/brand';
import { TIMELINE, VALUES } from '../data/content';
import { HERO_FLAVORS } from '../data/heroFlavors';
import { asset } from '../lib/assets';
import { href, usePageMeta } from '../lib/router';
import { prefersReducedMotion } from '../lib/motion';
import { ResellerForm } from '../components/institutional/ResellerForm';
import { BlogBanner, Numbers } from '../components/institutional/Sections';
import { ClientsMarquee } from '../components/institutional/Clients';
import { BenefitIcon } from '../components/ui/BenefitIcon';
import { Reveal } from '../components/ui/Reveal';
import { Rule, Star } from '../components/ui/Star';

gsap.registerPlugin(ScrollTrigger);

/** Selo circular "Desde 2002" (texto em caminho, ornamento da marca no centro). */
function SinceSeal({ size = 132 }: { size?: number }) {
  return (
    <span className="seal" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <defs><path id="seal-path" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
        <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeOpacity=".55" />
        <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeOpacity=".3" />
        <text fontSize="9.6" letterSpacing="3.4" fill="currentColor"><textPath href="#seal-path">MITTO BRASIL · BEBIDAS NATURAIS · DESDE 2002 ·</textPath></text>
      </svg>
      <span className="seal__core"><small>Desde</small>{BRAND.since}</span>
    </span>
  );
}

/** Linha do tempo com progresso ligado à rolagem (scrub); estática com movimento reduzido. */
function Timeline() {
  const ref = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) { el?.classList.add('is-static'); return; }
    const ctx = gsap.context(() => {
      const fill = el.querySelector<HTMLElement>('.tl-fill');
      const items = el.querySelectorAll<HTMLElement>('.tl-item');
      const st = ScrollTrigger.create({
        trigger: el, start: 'top 78%', end: 'bottom 55%', scrub: 0.6,
        onUpdate: (self) => {
          if (fill) fill.style.setProperty("--p", self.progress.toFixed(4));
          items.forEach((it, i) => it.classList.toggle('is-reached', self.progress >= i / Math.max(1, items.length - 1) - 0.02));
        },
      });
      return () => st.kill();
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <ol className="tl" ref={ref}>
      <span className="tl-line" aria-hidden="true"><span className="tl-fill" /></span>
      {TIMELINE.map((t) => (
        <li key={t.year} className="tl-item">
          <span className="tl-dot" aria-hidden="true" />
          <span className="tl-year">{t.year}</span>
          <span className="tl-title">{t.title}</span>
          <span className="tl-text">{t.text}</span>
        </li>
      ))}
    </ol>
  );
}

/* ============================================================== A Mitto (V2, item 15) */
export function About() {
  usePageMeta('A Mitto', 'Desde 2002, a Mitto atua em bebidas premium saudáveis e funcionais, com foco em qualidade, pesquisa e origem.');
  const hero = HERO_FLAVORS[0];
  return (
    <div className="page about">
      <header className="about-hero">
        <div className="container about-hero__grid">
          <div className="about-hero__copy">
            <p className="eyebrow eyebrow--light">A Mitto</p>
            <h1 className="about-hero__title">A natureza, <em>em sua melhor versão.</em></h1>
            <p className="lead">{BRAND.description} Uma história que começa na fruta e termina no vidro.</p>
            <div className="row-actions">
              <a className="btn btn--light" href={href('/produtos')}>Conheça os produtos <ArrowUpRight size={16} aria-hidden="true" /></a>
              <a className="btn btn--ghost-light" href="#historia-mitto">Nossa história</a>
            </div>
          </div>
          <div className="about-hero__art" aria-hidden="true">
            <span className="about-hero__halo" />
            {[1, 3, 5].map((k, i) => <img key={k} className={`about-hero__fruit f${i}`} src={asset(`assets/fruits/${hero.id}-0${k}.webp`)} alt="" decoding="async" />)}
            <img className="about-hero__bottle" src={asset(hero.bottle.image)} alt="" decoding="async" />
            <SinceSeal />
          </div>
        </div>
      </header>

      <section className="about-origin" aria-labelledby="origin-title">
        <div className="container about-origin__grid">
          <Reveal className="about-origin__copy">
            <p className="eyebrow">01 · Origem</p>
            <h2 id="origin-title" className="display-lg">Frutas de diferentes regiões do Brasil.</h2>
            <p className="lead">Cada sabor nasce de uma escolha: a fruta certa, na região certa, no ponto certo de colheita.</p>
          </Reveal>
          <Reveal className="about-brix" delay={120}>
            <p className="about-brix__mark" aria-hidden="true">°Bx</p>
            <div>
              <p className="eyebrow">02 · Grau Brix</p>
              <p className="about-brix__text">As frutas são selecionadas pelo Grau Brix, o índice de açúcares naturais que indica o ponto de colheita.</p>
            </div>
          </Reveal>
          <Reveal className="about-origin__photo" delay={200}>
            <figure>
              <span className="about-origin__media"><BlogBanner /></span>
              <figcaption>Colheita de uva · imagem publicada no blog oficial da Mitto</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section id="historia-mitto" className="about-history" aria-labelledby="history-title">
        <div className="container">
          <div className="about-history__head">
            <p className="eyebrow eyebrow--light">03 · História</p>
            <h2 id="history-title" className="display-lg">De 2002 até hoje.</h2>
          </div>
          <Timeline />
        </div>
      </section>

      <section className="about-quality" aria-labelledby="quality-title">
        <div className="container about-quality__grid">
          <div>
            <p className="eyebrow">04 · Pesquisa e qualidade</p>
            <h2 id="quality-title" className="display-lg">O cuidado está no processo.</h2>
            <p className="lead">A Mitto atua no mercado de bebidas premium saudáveis e funcionais, com trabalho apoiado em cinco frentes.</p>
          </div>
          <ol className="pillars">
            {['Qualidade', 'Pesquisa e desenvolvimento de produtos', 'Modernização da produção', 'Qualificação de pessoas', 'Excelência de gestão'].map((t, i) => (
              <Reveal as="li" key={t} delay={i * 70}><span>{String(i + 1).padStart(2, '0')}</span>{t}</Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="about-mvv" aria-labelledby="mvv-title">
        <div className="container">
          <h2 id="mvv-title" className="sr-only">Missão, visão e valores</h2>
          <div className="mvv">
            <Reveal className="mvv-item"><p className="eyebrow">05 · Missão</p><p className="mvv-text">Oferecer bebidas premium saudáveis e naturais, com qualidade, inovação e sustentabilidade.</p></Reveal>
            <Reveal className="mvv-item" delay={80}><p className="eyebrow">Visão</p><p className="mvv-text">Ser referência em bebidas naturais no Brasil e no mundo.</p></Reveal>
            <Reveal className="mvv-item" delay={160}>
              <p className="eyebrow">Valores</p>
              <ul className="values">{VALUES.map((v) => <li key={v}><Star size={8} /> {v}</li>)}</ul>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="about-presence" aria-labelledby="about-presence-title">
        <div className="container presence-head">
          <p className="eyebrow">06 · Presença</p>
          <h2 id="about-presence-title" className="display-lg">Presente em <em>24 estados</em> e em mercados internacionais.</h2>
        </div>
        <ClientsMarquee />
      </section>
      <Numbers />

      <section className="about-sust" aria-labelledby="sust-title">
        <div className="container about-sust__grid">
          <figure className="about-sust__media">
            <img src={asset(HERO_FLAVORS[3].campaignMd)} alt={`Campanha Mitto ${HERO_FLAVORS[3].word}`} loading="lazy" width={820} height={461} />
          </figure>
          <div>
            <p className="eyebrow eyebrow--light">07 · Sustentabilidade</p>
            <h2 id="sust-title" className="display-lg">Cuidado que vai além da garrafa.</h2>
            <p className="lead">Vidro reciclável, atenção às emissões e uma cadeia produtiva mais eficiente, da fruta à entrega.</p>
            <div className="row-actions">
              <a className="btn btn--light" href={href('/sustentabilidade')}>Compensação ambiental <ArrowUpRight size={16} aria-hidden="true" /></a>
              <a className="btn btn--ghost-light" href={href('/produtos')}>Ver produtos</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ======================================================= Revendedores (V2, item 16) */
const SEGMENTS = ['Mercados', 'Empórios', 'Hotéis', 'Restaurantes', 'Distribuidores'];
const STEPS = [
  { t: 'Conte sobre o seu negócio', d: 'Tipo de operação, cidade e linhas de interesse, no formulário abaixo.' },
  { t: 'A mensagem abre no WhatsApp', d: 'Seus dados chegam prontos ao comercial oficial; você revisa e envia.' },
  { t: 'Conversa com o comercial', d: 'Condições, mix e entrega são tratados diretamente com o time da Mitto.' },
];

export function Resellers() {
  usePageMeta('Revendedores', 'Leve a Mitto para o seu negócio: mercados, empórios, hotéis, restaurantes e distribuidores.');
  const camp = HERO_FLAVORS[1];
  return (
    <div className="page rv">
      <header className="rv-hero">
        <div className="container rv-hero__grid">
          <div className="rv-hero__copy">
            <p className="eyebrow eyebrow--light">Revendedores</p>
            <h1 className="rv-hero__title">Leve a Mitto para o seu negócio.</h1>
            <p className="lead">Bebidas premium naturais em garrafas de vidro, com atendimento comercial direto.</p>
            <div className="row-actions">
              <a className="btn btn--light" href="#interesse">Quero revender <ArrowUpRight size={16} aria-hidden="true" /></a>
              <a className="btn btn--ghost-light" href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> {LINKS.whatsappDisplay}</a>
            </div>
          </div>
          <figure className="rv-hero__media">
            <img src={asset(camp.campaign)} srcSet={`${asset(camp.campaignMd)} 820w, ${asset(camp.campaign)} 1600w`} sizes="(max-width: 1023px) 100vw, 55vw" alt={`Campanha Mitto ${camp.word}: garrafa entre frutas`} width={1600} height={900} />
          </figure>
        </div>
        <div className="container">
          <ul className="rv-segments" aria-label="Segmentos atendidos">
            {SEGMENTS.map((s, i) => <li key={s}><span>{String(i + 1).padStart(2, '0')}</span>{s}</li>)}
          </ul>
        </div>
      </header>

      <section className="rv-why" aria-labelledby="why-title">
        <div className="container rv-why__grid">
          <div>
            <p className="eyebrow">Por que Mitto</p>
            <h2 id="why-title" className="display-lg">Uma linha completa, desde {BRAND.since}.</h2>
            <p className="lead">Sucos integrais e naturais, água de coco, sodas naturais, chá funcional e bebida proteica, vendidos em caixas de 6 × 1 L ou 12 × 300 ml, conforme o produto.</p>
          </div>
          <ul className="rv-facts">
            <Reveal as="li"><BenefitIcon kind="leaf" size={34} /><strong>100% naturais</strong><span>Frutas selecionadas, sem aditivos artificiais, conforme linha aplicável.</span></Reveal>
            <Reveal as="li" delay={80}><BenefitIcon kind="bottle" size={34} /><strong>Em garrafas de vidro</strong><span>Sabor preservado em cada entrega.</span></Reveal>
            <Reveal as="li" delay={160}><MapPin size={30} strokeWidth={1.3} aria-hidden="true" /><strong>24 estados</strong><span>Presença nacional e em mercados internacionais.</span></Reveal>
          </ul>
        </div>
      </section>

      <section className="rv-proof" aria-labelledby="proof-title">
        <div className="container presence-head">
          <p className="eyebrow">Quem já serve Mitto</p>
          <h2 id="proof-title" className="display-md">Hotéis, restaurantes e empórios de referência.</h2>
        </div>
        <ClientsMarquee />
      </section>

      <section className="rv-steps" aria-labelledby="steps-title">
        <div className="container">
          <p className="eyebrow">Como funciona</p>
          <h2 id="steps-title" className="display-lg">Três passos até o comercial.</h2>
          <ol className="rv-stepper">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.t} delay={i * 110}>
                <span className="rv-stepper__n">{String(i + 1).padStart(2, '0')}</span>
                <strong>{s.t}</strong>
                <span>{s.d}</span>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section id="interesse" className="resellers rv-form" aria-labelledby="form-title">
        <div className="container resellers-grid">
          <div className="resellers-side">
            <p className="eyebrow eyebrow--light">Interesse comercial</p>
            <h2 id="form-title" className="display-lg">Fale com o comercial.</h2>
            <p className="lead">Preencha os dados para preparar sua mensagem. O envio acontece pelo WhatsApp oficial, quando você confirmar.</p>
            <a className="btn btn--light" href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> WhatsApp {LINKS.whatsappDisplay}</a>
            <p className="rv-note">Integração do formulário com o atendimento da Mitto pendente: por enquanto, nenhum dado é armazenado por este site.</p>
          </div>
          <ResellerForm />
        </div>
      </section>
    </div>
  );
}

/* ======================================================== Minha conta (V2, item 14) */
export function Account() {
  usePageMeta('Minha conta', 'Acesse pedidos, rastreio e endereços na conta oficial da Mitto.');
  return (
    <div className="page account">
      <div className="container account-wrap">
        <section className="account-panel" aria-labelledby="account-title">
          <img className="account-mark" src={asset(BRAND.logo.monogram)} alt="" width={56} height={56} />
          <p className="eyebrow">Minha conta</p>
          <h1 id="account-title" className="account-title">Seus pedidos estão na conta oficial.</h1>
          <p className="account-lead">Entre na loja oficial da Mitto para acompanhar pedidos, rastrear entregas e atualizar seus endereços.</p>
          <a className="btn btn--primary btn--lg btn--block" href={LINKS.account} target="_blank" rel="noopener noreferrer">Entrar na conta oficial <ArrowUpRight size={17} aria-hidden="true" /></a>
          <p className="account-safe"><ShieldCheck size={15} aria-hidden="true" /> O acesso acontece no site oficial, em nova aba. Este site não pede nem guarda senhas.</p>
          <Rule className="account-rule" />
          <ul className="account-list">
            <li><Package size={20} strokeWidth={1.5} aria-hidden="true" /><span><strong>Pedidos</strong>Histórico e status de cada compra.</span></li>
            <li><Truck size={20} strokeWidth={1.5} aria-hidden="true" /><span><strong>Rastreio</strong>Código enviado pela loja após o despacho.</span></li>
            <li><MapPin size={20} strokeWidth={1.5} aria-hidden="true" /><span><strong>Endereços</strong>Entrega e cobrança cadastrados na conta.</span></li>
          </ul>
        </section>
        <p className="account-help">
          Precisa de ajuda com um pedido? <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">Fale no WhatsApp {LINKS.whatsappDisplay}</a> · <a href={href('/politicas/entrega')}>Política de entrega</a>
        </p>
      </div>
    </div>
  );
}
