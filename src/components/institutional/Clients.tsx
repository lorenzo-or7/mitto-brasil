import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import clients from '../../data/clients.json';
import { asset } from '../../lib/assets';

/**
 * Clientes atendidos (V2, item 11): faixa lenta e contínua com os logotipos fornecidos.
 *  · Para no hover e no foco; botão de pausa visível (WCAG 2.2.2).
 *  · Movimento reduzido: lista estática em grade, sem animação.
 *  · Leitores de tela leem a lista uma única vez; a cópia que fecha o loop é aria-hidden.
 * A faixa só afirma relação de fornecimento: nada de "parceiro" ou "patrocinador".
 */
type Client = (typeof clients)[number];

function Logo({ c }: { c: Client }) {
  return (
    <span className={`client client--${c.shape}`}>
      <img src={asset(c.src)} alt={c.name} width={c.w} height={c.h} loading="lazy" decoding="async" draggable={false} />
    </span>
  );
}

export function ClientsMarquee({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className={`clients clients--${tone} ${paused ? 'is-paused' : ''}`}>
      <div className="clients-viewport">
        <div className="clients-track">
          <ul className="clients-list" aria-label="Alguns dos clientes que servem Mitto">
            {clients.map((c) => <li key={c.id}><Logo c={c} /></li>)}
          </ul>
          <ul className="clients-list clients-list--dup" aria-hidden="true">
            {clients.map((c) => <li key={c.id}><span className={`client client--${c.shape}`}><img src={asset(c.src)} alt="" width={c.w} height={c.h} loading="lazy" decoding="async" draggable={false} /></span></li>)}
          </ul>
        </div>
      </div>
      <button type="button" className="clients-toggle" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        <span>{paused ? 'Retomar faixa' : 'Pausar faixa'}</span>
      </button>
    </div>
  );
}
