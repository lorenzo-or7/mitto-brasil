/** Estrela de quatro pontas inspirada no fio da marca (ornamento editorial, não substitui a logo). */
export function Star({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={`star ${className}`} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M10 0 L11.6 8.4 L20 10 L11.6 11.6 L10 20 L8.4 11.6 L0 10 L8.4 8.4 Z" fill="currentColor" />
    </svg>
  );
}

/** Fio dourado com estrela central, como na assinatura da marca. */
export function Rule({ className = '' }: { className?: string }) {
  return (
    <span className={`gold-rule ${className}`} aria-hidden="true">
      <span />
      <Star size={9} />
      <span />
    </span>
  );
}
