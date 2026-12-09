"use client";
export function PrintButton() {
  return (
    <button type="button" className="btn-accent-pill" onClick={() => window.print()}>
      ⎙ Imprimir cupom
    </button>
  );
}
