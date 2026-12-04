import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { BRAND, COPYRIGHT_YEAR, LINKS } from '../../data/brand';
import { href } from '../../lib/router';
import { asset } from '../../lib/assets';
import { Rule } from '../ui/Star';

const GROUPS = [
  { title: 'Produtos', links: [{ to: '/produtos', label: 'Todos os produtos' }, { to: '/monte-seu-kit', label: 'Monte seu kit' }] },
  { title: 'A Mitto', links: [{ to: '/sobre', label: 'Sobre' }, { to: '/sustentabilidade', label: 'Compensação ambiental' }, { ext: LINKS.careers, label: 'Trabalhe conosco' }, { to: '/revendedores', label: 'Revendedores' }, { to: '/blog', label: 'Blog' }] },
  { title: 'Atendimento', links: [{ to: '/contato', label: 'Contato e FAQ' }, { to: '/minha-conta', label: 'Minha conta' }, { to: '/politicas/entrega', label: 'Política de entrega' }] },
  { title: 'Políticas', links: [{ to: '/politicas/trocas-e-devolucoes', label: 'Trocas e devoluções' }, { to: '/politicas/privacidade', label: 'Privacidade' }, { to: '/politicas/termos-e-condicoes', label: 'Termos e condições' }] },
] as const;

export function Footer() {
  return (
    <footer className="footer" id="rodape">
      <div className="container footer-top">
        <div className="footer-brand">
          <img src={asset(BRAND.logo.light)} alt="Mitto Brasil" width={132} height={96} loading="lazy" />
          <p className="footer-tagline">{BRAND.tagline}</p>
          <div className="footer-contact">
            <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> {LINKS.whatsappDisplay}</a>
            <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer">Instagram {LINKS.instagramHandle} <ArrowUpRight size={14} aria-hidden="true" /></a>
          </div>
        </div>
        <nav className="footer-nav" aria-label="Rodapé">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="footer-h">{g.title}</p>
              <ul>
                {g.links.map((l) => (
                  <li key={l.label}>
                    {'ext' in l ? (
                      <a href={l.ext} target="_blank" rel="noopener noreferrer">{l.label} <ArrowUpRight size={12} aria-hidden="true" /></a>
                    ) : (
                      <a href={href(l.to)}>{l.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <Rule className="footer-rule" />
      <div className="container footer-bottom">
        <p>© {COPYRIGHT_YEAR} Mitto Brasil. Todos os direitos reservados.</p>
      </div>
      <div className="container footer-sign">
        <a className="footer-or7" href={LINKS.or7} target="_blank" rel="noopener noreferrer">
          <img src={asset('assets/or7/marca-dagua-or7.webp')} alt="OR7, design e desenvolvimento do site (abre em nova aba)" width={720} height={97} loading="lazy" decoding="async" />
        </a>
      </div>
    </footer>
  );
}

export function WhatsAppFloat() {
  return (
    <a className="wa-float" href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Falar com a Mitto pelo WhatsApp">
      <MessageCircle size={22} strokeWidth={1.7} aria-hidden="true" />
    </a>
  );
}
