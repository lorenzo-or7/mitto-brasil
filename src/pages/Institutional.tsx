import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { PageHeader } from './PageHeader';
import { LINKS } from '../data/brand';
import { FAQ, PENDING_CLAIMS, SUSTAINABILITY } from '../data/content';
import { href, usePageMeta } from '../lib/router';
import { BlogBanner } from '../components/institutional/Sections';
import { Reveal } from '../components/ui/Reveal';
import NotFound from './NotFound';

export function Sustainability() {
  usePageMeta('Compensação ambiental', 'Vidro, origem e cuidado ambiental na Mitto Brasil.');
  return (
    <div className="page">
      <PageHeader eyebrow="Compensação ambiental" title="Cuidado que vai além da garrafa." lead="Vidro reciclável, atenção às emissões e uma cadeia produtiva mais eficiente, da fruta à entrega." />
      <section className="section section--paper">
        <div className="container sust-grid">
          {SUSTAINABILITY.map((s, i) => (
            <Reveal as="article" className="sust-item" key={s.title} delay={i * 60}>
              <span className="sust-num">{String(i + 1).padStart(2, '0')}</span>
              <h2 className="sust-title">{s.title}</h2>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="section section--cream">
        <div className="container two-col">
          <div>
            <p className="eyebrow">Transparência</p>
            <h2 className="display-md">Declarações em validação</h2>
          </div>
          <div className="prose">
            <p>Estas informações constam dos materiais institucionais e só serão publicadas com evidência, período e escopo definidos:</p>
            <ul className="pending">{PENDING_CLAIMS.map((c) => <li key={c}>{c}</li>)}</ul>
            <p className="fine">A ISO 26000 é uma norma de orientação em responsabilidade social e não é certificável.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function Blog() {
  usePageMeta('Blog', 'Conteúdo da Mitto Brasil.');
  return (
    <div className="page">
      <PageHeader eyebrow="Blog" title="Histórias da fruta à garrafa." />
      <section className="section section--paper">
        <div className="container blog-list">
          <a className="blog-card blog-card--wide" href={LINKS.blogPost} target="_blank" rel="noopener noreferrer">
            <span className="blog-card__media"><BlogBanner /></span>
            <span className="blog-card__body">
              <span className="eyebrow">Institucional</span>
              <span className="blog-card__title">Conheça a Mitto Brasil</span>
              <span className="blog-card__more">Ler no blog oficial <ArrowUpRight size={15} aria-hidden="true" /></span>
            </span>
          </a>
          <p className="fine">O blog oficial tem, hoje, uma publicação. Novos artigos entram aqui pela integração com o site atual.</p>
        </div>
      </section>
    </div>
  );
}

export function Contact() {
  usePageMeta('Contato e FAQ', 'Fale com a Mitto Brasil pelo WhatsApp e veja as perguntas frequentes.');
  return (
    <div className="page">
      <PageHeader eyebrow="Atendimento" title="Fale com a Mitto." lead="O atendimento acontece pelo WhatsApp oficial. Para revenda, use também o formulário de revendedores." />
      <section className="section section--paper">
        <div className="container contact-grid">
          <a className="contact-card" href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={26} strokeWidth={1.4} aria-hidden="true" />
            <span className="contact-card__label">WhatsApp</span>
            <span className="contact-card__value">{LINKS.whatsappDisplay}</span>
          </a>
          <a className="contact-card" href={LINKS.instagram} target="_blank" rel="noopener noreferrer">
            <ArrowUpRight size={26} strokeWidth={1.4} aria-hidden="true" />
            <span className="contact-card__label">Instagram</span>
            <span className="contact-card__value">{LINKS.instagramHandle}</span>
          </a>
          <a className="contact-card" href={href('/revendedores')}>
            <ArrowUpRight size={26} strokeWidth={1.4} aria-hidden="true" />
            <span className="contact-card__label">Revenda</span>
            <span className="contact-card__value">Formulário comercial</span>
          </a>
        </div>
      </section>
      <section className="section section--cream" aria-labelledby="faq-title">
        <div className="container two-col">
          <div><p className="eyebrow">FAQ</p><h2 id="faq-title" className="display-md">Perguntas frequentes</h2></div>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

const POLICIES: Record<string, { title: string; summary: string[] }> = {
  entrega: {
    title: 'Política de entrega',
    summary: [
      'Entregas em território nacional, de segunda a sexta, em horário comercial; sábados podem ser avaliados para algumas capitais.',
      'O frete depende de peso, dimensões e endereço e é exibido antes da finalização.',
      'Após três tentativas de entrega sem sucesso, o pedido pode ser cancelado.',
    ],
  },
  'trocas-e-devolucoes': {
    title: 'Trocas e devoluções',
    summary: [
      'Direito de arrependimento em até 7 dias após o recebimento, conforme o Código de Defesa do Consumidor.',
      'Trocas sujeitas à análise e à disponibilidade de estoque.',
      'Reembolso conforme a forma de pagamento.',
    ],
  },
  privacidade: {
    title: 'Política de privacidade',
    summary: ['Tratamento de dados conforme a LGPD, com canal de atendimento ao titular.', 'Uso de cookies e compartilhamento descritos no documento oficial.'],
  },
  'termos-e-condicoes': {
    title: 'Termos e condições',
    summary: ['Condições de compra, pagamento, entrega e atendimento da loja oficial.'],
  },
};

export function Policy({ slug }: { slug: string }) {
  const p = POLICIES[slug];
  usePageMeta(p?.title ?? 'Política');
  if (!p) return <NotFound />;
  return (
    <div className="page">
      <PageHeader eyebrow="Políticas" title={p.title} lead="Resumo de leitura. O texto legal vigente e integral é o publicado na loja oficial." />
      <section className="section section--paper">
        <div className="container two-col">
          <div><p className="demo-pill">Conteúdo legal oficial: consulte o link</p></div>
          <div className="prose">
            <ul>{p.summary.map((s) => <li key={s}>{s}</li>)}</ul>
            <a className="btn btn--primary" href={LINKS.policies[slug]} target="_blank" rel="noopener noreferrer">Ler a política completa <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
