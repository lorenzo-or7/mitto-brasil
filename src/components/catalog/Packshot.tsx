import { forwardRef } from 'react';
import { mediaOf } from '../../data/productMedia';
import { byId } from '../../data/products';
import { asset } from '../../lib/assets';

/**
 * Packshot único do catálogo (V2, item 04): garrafa com alpha real dentro do quadro 400×625,
 * base sempre na mesma linha (95%), sombra de contato desenhada em CSS. O quadro tem a proporção
 * exata do arquivo, então a caixa da garrafa (data-box) vale em pixels de tela: o voo ao carrinho
 * e a caixa do kit recortam só a garrafa, nunca o vazio ao redor.
 *
 * `volume`: quando a linha é de um volume que a foto NÃO documenta (ex.: caixa de 300 ml de um
 * sabor fotografado só em 1 L), mostra a silhueta neutra daquele volume na cor do sabor, em vez de
 * reaproveitar a foto de outra embalagem.
 */
type Volume = '1l' | '300ml';
interface Props {
  id: string;
  size?: 'sm' | 'lg';
  eager?: boolean;
  sizes?: string;
  className?: string;
  alt?: string;
  volume?: Volume;
}

const HEIGHT: Record<Volume, number> = { '1l': 0.9, '300ml': 0.7 };
const sil = new Map<string, { src: string; box: string; bw: number }>();

/** silhueta da garrafa Mitto (tampa, gargalo, ombro, corpo) no mesmo quadro e base dos packshots */
function silhouette(tone: string, volume: Volume) {
  const k = `${tone}|${volume}`;
  let s = sil.get(k);
  if (s) return s;
  const H = 625 * HEIGHT[volume], sc = H / 280, x = 200 - 50 * sc, y = 625 * 0.95 - H;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 625"><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(4)})"><path d="M32 22H68V58C68 80 100 92 100 118V266Q100 280 86 280H14Q0 280 0 266V118C0 92 32 80 32 58Z" fill="${tone}" fill-opacity=".2" stroke="${tone}" stroke-opacity=".55" stroke-width="1.6"/><rect x="28" y="0" width="44" height="24" rx="4" fill="#1B1A38" fill-opacity=".55"/><rect x="0" y="138" width="100" height="86" fill="#1B1A38" fill-opacity=".14"/></g></svg>`;
  const bw = (100 * sc) / 400;
  s = { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, box: `${(x / 400).toFixed(4)},${(y / 625).toFixed(4)},${bw.toFixed(4)},${HEIGHT[volume]}`, bw };
  sil.set(k, s);
  return s;
}

export const Packshot = forwardRef<HTMLImageElement, Props>(function Packshot({ id, size = 'sm', eager = false, sizes, className = '', alt = '', volume }, ref) {
  const m = mediaOf(id);
  if (volume && volume !== m.frontVolume) {
    const s = silhouette(byId(id)?.tone ?? '#C9A24F', volume);
    return (
      <span className={`ps ps--${volume} ps--sil ${className}`} style={{ '--bw': s.bw } as React.CSSProperties} title="Foto desta embalagem em produção">
        <img ref={ref} src={s.src} width={400} height={625} alt={alt} draggable={false} data-box={s.box} />
      </span>
    );
  }
  const b = m.box;
  return (
    <span className={`ps ps--${m.frontVolume} ${className}`} style={{ '--bw': b.w } as React.CSSProperties}>
      <img
        ref={ref}
        src={asset(size === 'lg' ? m.front.src : m.front.srcSm!)}
        srcSet={sizes ? `${asset(m.front.srcSm!)} 220w, ${asset(m.front.src)} 400w` : undefined}
        sizes={sizes}
        width={m.front.w}
        height={m.front.h}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        data-box={`${b.x},${b.y},${b.w},${b.h}`}
      />
    </span>
  );
});
