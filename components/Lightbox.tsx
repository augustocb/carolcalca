"use client";
import { useEffect, type ReactNode } from "react";

/*
 * Foto ampliada. No computador fecha ao clicar em qualquer lugar; no celular, só no ×
 * (para não fechar com um toque sem querer). Esc também fecha.
 * `extra` aparece abaixo da foto (card no celular).
 */
const CELULAR = "(max-width: 700px), (pointer: coarse) and (max-height: 500px)";   // em pé ou deitado

export type Zoom = { src: string; alt: string; extra?: ReactNode } | null;

export default function Lightbox({ zoom, onClose }: { zoom: Zoom; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className={`lightbox${zoom ? " open" : ""}`} role="dialog" aria-modal="true"
      onClick={() => { if (!matchMedia(CELULAR).matches) onClose(); }}>
      <button type="button" className="lightbox-fechar" aria-label="fechar"
        onClick={(e) => { e.stopPropagation(); onClose(); }}>×</button>
      {zoom && <img src={zoom.src} alt={zoom.alt} />}
      {zoom?.extra}
    </div>
  );
}
