"use client";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";

/*
 * Foto ampliada, com navegação entre as fotos da página.
 * Computador: setas nas laterais ou no teclado; fecha ao clicar fora das setas ou com Esc.
 * Celular: arrastar para os lados desliza foto e card, já mostrando a vizinha; fecha só no ×
 * (para não fechar sem querer).
 * `extra` é o card de preço: no celular aparece abaixo da foto; no computador, ao passar o
 * mouse na sacola do canto da foto, o quadrado cresce e vira o card.
 */
const CELULAR = "(max-width: 700px), (pointer: coarse) and (max-height: 500px)";   // em pé ou deitado
const ARRASTO_MINIMO = 50;   // px para trocar de foto
const DESLIZE = 280;         // ms para a foto terminar de deslizar depois de solta

export type FotoAmpliada = { src: string; alt: string; extra?: (retrato: boolean) => ReactNode };
export type Zoom = { fotos: FotoAmpliada[]; i: number } | null;

const Seta = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 48" width="18" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={d} />
  </svg>
);

/* Uma foto com o seu card. Só a atual tem a sacola (computador). */
function Slide({ foto, posicao }: { foto: FotoAmpliada; posicao: number }) {
  const [retrato, setRetrato] = useState(false);
  const medir = (img: HTMLImageElement | null) => {
    if (img?.naturalWidth) setRetrato(img.naturalHeight > img.naturalWidth);
  };
  const card = foto.extra?.(retrato);
  const atual = posicao === 0;
  return (
    <div className={`lightbox-slide${atual ? " atual" : ""}`} style={{ transform: `translateX(${posicao * 100}%)` }}
      aria-hidden={!atual} inert={!atual}>
      <div className="lightbox-foto">
        <img src={foto.src} alt={foto.alt} ref={medir} onLoad={(e) => medir(e.currentTarget)} />
        {atual && card && (
          // foto sem card (não está à venda): o CSS esconde a sacola
          <div className="lightbox-sacola" onClick={(e) => e.stopPropagation()}>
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
      {card}
    </div>
  );
}

export default function Lightbox({ zoom, onMudar, onClose }: {
  zoom: Zoom; onMudar: (zoom: Zoom) => void; onClose: () => void;
}) {
  const total = zoom?.fotos.length || 0;
  const [arrasto, setArrasto] = useState(0);                       // quanto o conteúdo está deslocado
  const [deslizando, setDeslizando] = useState(false);             // animando depois de solto
  const toque = useRef<{ x: number; y: number; eixo?: "x" | "y" } | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  const parar = () => {
    clearTimeout(espera.current);
    toque.current = null;
    setArrasto(0);
    setDeslizando(false);
  };
  const ir = (passo: number) => {                                  // depois da última volta à primeira
    parar();
    if (zoom && total > 1) onMudar({ ...zoom, i: (zoom.i + passo + total) % total });
  };
  useEffect(() => { if (!zoom) parar(); }, [zoom]);
  useEffect(() => () => clearTimeout(espera.current), []);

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

  // arrastar com um dedo só; com dois (ou com a página ampliada) é zoom, não troca de foto
  const comecar = (e: TouchEvent) => {
    const ampliada = (window.visualViewport?.scale || 1) > 1.01;
    if (e.touches.length !== 1 || total < 2 || ampliada) return parar();
    if (deslizando) return;                                        // espera a troca terminar
    toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const mover = (e: TouchEvent) => {
    const de = toque.current;
    if (!de) return;
    const dx = e.touches[0].clientX - de.x, dy = e.touches[0].clientY - de.y;
    if (!de.eixo && Math.max(Math.abs(dx), Math.abs(dy)) > 8) de.eixo = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (de.eixo === "x") setArrasto(dx);
  };
  const soltar = (e: TouchEvent) => {
    const de = toque.current;
    toque.current = null;
    if (!de || de.eixo !== "x") return;
    const dx = e.changedTouches[0].clientX - de.x;
    const passo = Math.abs(dx) < ARRASTO_MINIMO ? 0 : dx < 0 ? 1 : -1;
    setDeslizando(true);                                           // termina o movimento (ou volta)
    setArrasto(-passo * e.currentTarget.clientWidth);
    espera.current = setTimeout(() => (passo ? ir(passo) : parar()), DESLIZE);
  };

  // anterior, atual e próxima ficam lado a lado (já carregadas)
  const slides = !zoom ? [] : (total > 1 ? [-1, 0, 1] : [0]).map((posicao) => {
    const j = (zoom.i + posicao + total) % total;
    // a chave segue a foto, para o elemento ser reaproveitado na troca (com 2 fotos ela se repete)
    return <Slide key={total > 2 ? j : `${j} ${posicao}`} foto={zoom.fotos[j]} posicao={posicao} />;
  });

  return (
    <div className={`lightbox${zoom ? " open" : ""}`} role="dialog" aria-modal="true"
      onClick={() => { if (!matchMedia(CELULAR).matches) onClose(); }}
      onTouchStart={comecar} onTouchMove={mover} onTouchEnd={soltar}
      onTouchCancel={parar}>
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
      <div className={`lightbox-trilho${deslizando ? " deslizando" : ""}`}
        style={{ transform: `translateX(${arrasto}px)` }}>
        {slides}
      </div>
    </div>
  );
}
