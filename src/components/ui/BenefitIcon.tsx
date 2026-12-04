/**
 * Ícones de linha dourada desenhados para os benefícios (V2, item 18): traço único 1.4,
 * cantos arredondados, mesma caixa 40×40 e o mesmo peso óptico. Sem biblioteca genérica.
 */
export type BenefitKind = 'pix' | 'truck' | 'leaf' | 'bottle';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function BenefitIcon({ kind, size = 40 }: { kind: BenefitKind; size?: number }) {
  return (
    <svg className="benefit-icon" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      {kind === 'pix' && (
        <g {...P}>
          {/* losango do pagamento instantâneo com o selo de porcentagem */}
          <path d="M20 4.5 35.5 20 20 35.5 4.5 20Z" />
          <path d="M14.5 25.5 25.5 14.5" />
          <circle cx="15.2" cy="15.6" r="2.1" />
          <circle cx="24.8" cy="24.4" r="2.1" />
        </g>
      )}
      {kind === 'truck' && (
        <g {...P}>
          <path d="M4.5 11.5h18v15h-18z" />
          <path d="M22.5 16.5h7l5 5.2v4.8h-12" />
          <circle cx="11" cy="28.5" r="2.8" />
          <circle cx="28.5" cy="28.5" r="2.8" />
          <path d="M8 16h8M8 20h5" />
        </g>
      )}
      {kind === 'leaf' && (
        <g {...P}>
          <path d="M9 31C8 18 15.5 9.2 32 8.5c.6 15.8-8.6 23.4-23 22.5Z" />
          <path d="M9 31c5.2-7.4 10.6-12.6 17-16.5" />
          <path d="M16.5 23.2l-.4-5.4M21.6 19.2l5 .2" />
        </g>
      )}
      {kind === 'bottle' && (
        <g {...P}>
          {/* silhueta da garrafa Mitto: tampa, gargalo curto, ombro largo */}
          <path d="M16.5 4.5h7v3.2h-7z" />
          <path d="M17 7.7v4.2c0 2.2-4.5 3.6-4.5 7V33a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5V18.9c0-3.4-4.5-4.8-4.5-7V7.7" />
          <path d="M12.5 21.5h15M12.5 29h15" />
        </g>
      )}
    </svg>
  );
}
