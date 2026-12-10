"use client";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";

/*
 * Foto ampliada, com navegação entre as fotos da página.
 * Computador: setas nas laterais ou no teclado; fecha ao clicar fora das setas ou com Esc.
 * Celular: arrastar para os lados troca de foto; fecha só no × (para não fechar sem querer).
 * `extra` é o card de preço: no celular aparece abaixo da foto; no computador, ao passar o
 * mouse na sacola do canto da foto, o quadrado cresce e vira o card.
 */
const CELULAR = "(max-width: 700px), (pointer: coarse) and (max-height: 500px)";   // em pé ou deitado
const ARRASTO_MINIMO = 50;   // px para trocar de foto

export type FotoAmpliada = { src: string; alt: string; extra?: (retrato: boolean) => ReactNode };
export type Zoom = { fotos: FotoAmpliada[]; i: number } | null;

const Seta = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 48" width="18" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function Lightbox({ zoom, onMudar, onClose }: {
  zoom: Zoom; onMudar: (zoom: Zoom) => void; onClose: () => void;
}) {
  const foto = zoom?.fotos[zoom.i];
  const total = zoom?.fotos.length || 0;
  const [retrato, setRetrato] = useState(false);
  const [arrasto, setArrasto] = useState(0);                       // quanto a foto acompanha o dedo
  const toque = useRef<{ x: number; y: number } | null>(null);

  const ir = (passo: number) => {                                  // depois da última volta à primeira
    if (zoom && total > 1) onMudar({ ...zoom, i: (zoom.i + passo + total) % total });
  };

  useEffect(() => {
    if (!zoom) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        ir(e.key === "ArrowLeft" ? -1 : 1);
      }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [zoom, onClose]);

  // já busca a anterior e a próxima, para a troca ser imediata
  useEffect(() => {
    if (!zoom || total < 2) return;
    for (const passo of [1, -1]) new Image().src = zoom.fotos[(zoom.i + passo + total) % total].src;
  }, [zoom, total]);

  const medir = (img: HTMLImageElement | null) => {
    if (img?.naturalWidth) setRetrato(img.naturalHeight > img.naturalWidth);
  };

  // arrastar com um dedo só; com dois (ou com a página ampliada) é zoom, não troca de foto
  const comecar = (e: TouchEvent) => {
    const ampliada = (window.visualViewport?.scale || 1) > 1.01;
    toque.current = e.touches.length === 1 && total > 1 && !ampliada
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    setArrasto(0);
  };
  const mover = (e: TouchEvent) => {
    if (toque.current) setArrasto(e.touches[0].clientX - toque.current.x);
  };
  const soltar = (e: TouchEvent) => {
    const de = toque.current;
    toque.current = null;
    setArrasto(0);
    if (!de) return;
    const dx = e.changedTouches[0].clientX - de.x, dy = e.changedTouches[0].clientY - de.y;
    if (Math.abs(dx) >= ARRASTO_MINIMO && Math.abs(dx) > Math.abs(dy)) ir(dx < 0 ? 1 : -1);
  };

  const card = foto?.extra?.(retrato);

  return (
    <div className={`lightbox${zoom ? " open" : ""}`} role="dialog" aria-modal="true"
      onClick={() => { if (!matchMedia(CELULAR).matches) onClose(); }}
      onTouchStart={comecar} onTouchMove={mover} onTouchEnd={soltar}
      onTouchCancel={() => { toque.current = null; setArrasto(0); }}>
      <button type="button" className="lightbox-fechar" aria-label="fechar"
        onClick={(e) => { e.stopPropagation(); onClose(); }}>×</button>
      {total > 1 && (
        <>
          <button type="button" className="lightbox-seta anterior" aria-label="foto anterior"
            onClick={(e) => { e.stopPropagation(); ir(-1); }}><Seta d="M19 2 L3 24 L19 46" /></button>
          <button type="button" className="lightbox-seta proxima" aria-label="próxima foto"
            onClick={(e) => { e.stopPropagation(); ir(1); }}><Seta d="M5 2 L21 24 L5 46" /></button>
        </>
      )}
      {foto && (
        <div className="lightbox-foto">
          <img key={foto.src} src={foto.src} alt={foto.alt} ref={medir} onLoad={(e) => medir(e.currentTarget)}
            style={arrasto ? { transform: `translateX(${arrasto}px)`, transition: "none" } : undefined} />
          {card && (
            // foto sem card (não está à venda): o CSS esconde a sacola
            <div className="lightbox-sacola" key={`sacola ${foto.src}`}onClick={(e) => e.stopPropagation()}>
              <button type="button" aria-label="ver preço e solicitar impressão">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M5 8h14l-1 13H6L5 8Z" />
                  <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
                </svg>
              </button>
              {card}
            </div>
          )}
        </div>
      )}
      {card}
    </div>
  );
}
