import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { REVIEWS } from '../../data/content';

/**
 * Quem prova, recomenda (V2, item 17). Seis avaliações selecionadas do Google, com o texto
 * original (inclusive grafia). Sem foto dos avaliadores (só iniciais), sem nota agregada, sem
 * datas e sem link enquanto o endereço oficial das avaliações não for confirmado.
 * Carrossel manual: rolagem com snap + botões anterior/próximo; nada se move sozinho.
 */
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

function Stars() {
  return (
    <span className="review-stars" role="img" aria-label="5 de 5 estrelas">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.47 5.3 5.8.68-4.3 3.97 1.16 5.73L10 14.6l-5.13 2.88 1.16-5.73-4.3-3.97 5.8-.68z" fill="currentColor" /></svg>
      ))}
    </span>
  );
}

export function Reviews() {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = () => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const page = (d: number) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector('li');
    const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || '0') : el.clientWidth;
    el.scrollBy({ left: d * step, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  return (
    <section className="reviews" aria-labelledby="reviews-title" aria-roledescription="carrossel">
      <div className="container">
        <div className="reviews-head">
          <div>
            <p className="eyebrow">Avaliações</p>
            <h2 id="reviews-title" className="display-lg">Quem prova, recomenda.</h2>
            <p className="reviews-note">Avaliações selecionadas, publicadas por clientes no Google.</p>
          </div>
          <div className="reviews-nav">
            <button type="button" className="icon-btn" onClick={() => page(-1)} disabled={edge.start} aria-label="Avaliações anteriores"><ChevronLeft size={20} aria-hidden="true" /></button>
            <button type="button" className="icon-btn" onClick={() => page(1)} disabled={edge.end} aria-label="Próximas avaliações"><ChevronRight size={20} aria-hidden="true" /></button>
          </div>
        </div>
        <ul className="reviews-track" ref={track} onScroll={update} tabIndex={0} aria-label="Avaliações de clientes">
          {REVIEWS.map((r, i) => (
            <li key={r.name} aria-roledescription="avaliação" aria-label={`${i + 1} de ${REVIEWS.length}`}>
              <article className="review">
                <Stars />
                <blockquote className="review-text">
                  {r.text.split('\n').map((line, k) => <p key={k}>{line}</p>)}
                </blockquote>
                <footer className="review-author">
                  <span className="review-initials" aria-hidden="true">{initials(r.name)}</span>
                  <span>
                    <span className="review-name">{r.name}</span>
                    <span className="review-source">Avaliação no Google</span>
                  </span>
                </footer>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
