import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, ImageOff, X } from 'lucide-react';
import { mediaOf, type MediaItem, type MediaKind } from '../../data/productMedia';
import { asset } from '../../lib/assets';
import { Packshot } from './Packshot';

/**
 * Galeria da página de produto (V2, item 05), lida do manifesto único (data/productMedia.ts).
 * Frente → detalhe → campanha, só com arquivos que existem; o que falta aparece como slot
 * pendente, sem foto emprestada de outro sabor. Miniaturas, anterior/próxima, arraste no toque,
 * setas do teclado e ampliação em diálogo nativo (Esc fecha, foco volta ao botão).
 */
const LABEL: Record<MediaKind, string> = { frente: 'Frente', detalhe: 'Detalhe do rótulo', campanha: 'Campanha' };

export interface GalleryHandle {
  /** garrafa visível para o voo ao carrinho: a frente no palco ou, fora dela, a miniatura */
  flightSource(): HTMLImageElement | null;
}

export const ProductGallery = forwardRef<GalleryHandle, { id: string; name: string }>(function ProductGallery({ id, name }, ref) {
  const media = mediaOf(id);
  const items = media.gallery;
  const [i, setI] = useState(0);
  const stageImg = useRef<HTMLImageElement>(null);
  const thumbImg = useRef<HTMLImageElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const zoomBtn = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);

  useEffect(() => setI(0), [id]);
  useImperativeHandle(ref, () => ({ flightSource: () => (i === 0 ? stageImg.current : thumbImg.current) }), [i]);

  // vizinhos pré-carregados: trocar de foto nunca espera a rede
  useEffect(() => {
    for (const k of [i - 1, i + 1]) {
      const it = items[(k + items.length) % items.length];
      if (it && it !== items[i]) { const im = new Image(); im.decoding = 'async'; im.src = asset(it.srcSm ?? it.src); }
    }
  }, [i, items]);

  const n = items.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const cur = items[Math.min(i, n - 1)];
  const alt = (it: MediaItem) => `${name}: ${LABEL[it.kind].toLowerCase()}`;

  const onKey = (e: React.KeyboardEvent) => {
    if (n < 2) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const onDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  };
  const openZoom = () => dialog.current?.showModal();
  const closeZoom = () => { dialog.current?.close(); zoomBtn.current?.focus(); };

  const render = (it: MediaItem, big: boolean) =>
    it.fit === 'packshot'
      ? <Packshot ref={big ? stageImg : thumbImg} id={id} size={big ? 'lg' : 'sm'} eager={big} alt={big ? alt(it) : ''} />
      : <img src={asset(big ? it.src : (it.srcSm ?? it.src))} alt={big ? alt(it) : ''} width={it.w} height={it.h} decoding="async" draggable={false} />;

  return (
    <div className="gallery" aria-roledescription="galeria" aria-label={`Fotos de ${name}`}>
      <div className={`gallery-stage is-${cur.fit}`} tabIndex={n > 1 ? 0 : -1} onKeyDown={onKey} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)}>
        <div className="gallery-frame" key={cur.src}>{render(cur, true)}</div>
        <p className="gallery-count" aria-live="polite"><span>{LABEL[cur.kind]}</span> {i + 1}/{n}</p>
        {n > 1 && (
          <>
            <button type="button" className="gallery-nav gallery-nav--prev" onClick={() => go(-1)} aria-label="Foto anterior"><ChevronLeft size={20} aria-hidden="true" /></button>
            <button type="button" className="gallery-nav gallery-nav--next" onClick={() => go(1)} aria-label="Próxima foto"><ChevronRight size={20} aria-hidden="true" /></button>
          </>
        )}
        <button type="button" className="gallery-zoom" ref={zoomBtn} onClick={openZoom} aria-label={`Ampliar ${LABEL[cur.kind].toLowerCase()}`}><Expand size={17} aria-hidden="true" /></button>
      </div>

      <ul className="gallery-thumbs" aria-label="Escolher foto">
        {items.map((it, k) => (
          <li key={it.src}>
            <button type="button" className={`gallery-thumb is-${it.fit} ${k === i ? 'is-active' : ''}`} aria-pressed={k === i} aria-label={LABEL[it.kind]} onClick={() => setI(k)}>
              {it.fit === 'packshot' ? <Packshot ref={thumbImg} id={id} /> : <img src={asset(it.srcSm ?? it.src)} alt="" loading="lazy" decoding="async" />}
            </button>
          </li>
        ))}
        {media.pending.map((k) => (
          <li key={k}>
            <span className="gallery-thumb is-pending" title={`${LABEL[k]}: foto em produção`}>
              <ImageOff size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{LABEL[k]}<br />em produção</span>
            </span>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="gallery-dialog" aria-label={`${alt(cur)}, ampliada`} onClose={() => zoomBtn.current?.focus()} onClick={(e) => { if (e.target === dialog.current) closeZoom(); }}>
        <img src={asset(cur.src)} alt={alt(cur)} className={`is-${cur.fit}`} />
        <button type="button" className="gallery-dialog__close" onClick={closeZoom} aria-label="Fechar ampliação"><X size={20} aria-hidden="true" /></button>
      </dialog>
    </div>
  );
});
