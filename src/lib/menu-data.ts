// Conceito de Café — cardápio.
// Fonte: site https://conceitodecafe.vercel.app/ (lido em 2026-12-08) e foto
// do cardápio impresso enviada pelo dono no mesmo dia.
// Correções da foto: tapioca nº 20 = tucumã e queijo R$ 10,00; nº 27 = R$ 20,00.
// O cardápio impresso repete alguns números de pães (dois "50", dois "62",
// faltam 54 e 64); aqui a numeração é sequencial 40–75, como no app original.
// Itens com priceCents null e needsConfirmation=true NÃO tiveram preço/recheio
// verificados — nenhum valor foi inventado. Eles aparecem como
// "Preço a confirmar" e não podem entrar em pedidos até o dono corrigir
// na Área do dono.

export interface MenuItemSeed {
  code: string;
  category: string;
  name: string;
  description?: string;
  /** Preço em centavos. null = a confirmar. */
  priceCents: number | null;
  needsConfirmation?: boolean;
}

const R = (reais: number) => Math.round(reais * 100);

export const MENU_ITEMS: MenuItemSeed[] = [
  // ---- X-Caboquinho ----
  { code: "XCAB", category: "destaques", name: "X-Caboquinho Tradicional", description: "Pão francês com tucumã fresco laminado, queijo coalho tostado e banana pacovã frita. Patrimônio do Amazonas.", priceCents: R(15) },

  // ---- Tapiocas nº 01–29 ----
  { code: "TAP-01", category: "tapiocas", name: "Tapioca nº 01 — Manteiga", priceCents: R(5) },
  { code: "TAP-02", category: "tapiocas", name: "Tapioca nº 02 — Queijo", priceCents: R(7) },
  { code: "TAP-03", category: "tapiocas", name: "Tapioca nº 03 — Queijo e presunto", priceCents: R(8) },
  { code: "TAP-04", category: "tapiocas", name: "Tapioca nº 04 — Ovo", priceCents: R(7) },
  { code: "TAP-05", category: "tapiocas", name: "Tapioca nº 05 — Ovo e queijo", priceCents: R(8) },
  { code: "TAP-06", category: "tapiocas", name: "Tapioca nº 06 — Queijo, ovo e presunto", priceCents: R(10) },
  { code: "TAP-07", category: "tapiocas", name: "Tapioca nº 07 — Ovo e presunto", priceCents: R(8) },
  { code: "TAP-08", category: "tapiocas", name: "Tapioca nº 08 — Tucumã", priceCents: R(11) },
  { code: "TAP-09", category: "tapiocas", name: "Tapioca nº 09 — Tucumã e queijo", priceCents: R(11) },
  { code: "TAP-10", category: "tapiocas", name: "Tapioca nº 10 — Tucumã, queijo e presunto", priceCents: R(12) },
  { code: "TAP-11", category: "tapiocas", name: "Tapioca nº 11 — Tucumã e banana", priceCents: R(10) },
  { code: "TAP-12", category: "tapiocas", name: "Tapioca nº 12 — Tucumã, queijo e banana", priceCents: R(12) },
  { code: "TAP-13", category: "tapiocas", name: "Tapioca nº 13 — Banana", priceCents: R(8) },
  { code: "TAP-14", category: "tapiocas", name: "Tapioca nº 14 — Banana e queijo", priceCents: R(9) },
  { code: "TAP-15", category: "tapiocas", name: "Tapioca nº 15 — Banana, queijo e presunto", priceCents: R(12) },
  { code: "TAP-16", category: "tapiocas", name: "Tapioca nº 16 — Banana e presunto", priceCents: R(9) },
  { code: "TAP-17", category: "tapiocas", name: "Tapioca nº 17 — Castanha", priceCents: R(8) },
  { code: "TAP-18", category: "tapiocas", name: "Tapioca nº 18 — Presunto", priceCents: R(6) },
  { code: "TAP-19", category: "tapiocas", name: "Tapioca nº 19 — Queijo, ovo e tucumã", priceCents: R(13) },
  { code: "TAP-20", category: "tapiocas", name: "Tapioca nº 20 — Tucumã e queijo", description: "Preço corrigido pela foto do cardápio oficial.", priceCents: R(10) },
  { code: "TAP-21", category: "tapiocas", name: "Tapioca nº 21 — Banana, queijo, tucumã e ovo", priceCents: R(14) },
  { code: "TAP-22", category: "tapiocas", name: "Tapioca nº 22 — Banana e ovo", priceCents: R(10) },
  { code: "TAP-23", category: "tapiocas", name: "Tapioca nº 23 — Carne e queijo", priceCents: R(19) },
  { code: "TAP-24", category: "tapiocas", name: "Tapioca nº 24 — Carne, queijo e presunto", priceCents: R(21) },
  { code: "TAP-25", category: "tapiocas", name: "Tapioca nº 25 — Carne, presunto e ovo", priceCents: R(21) },
  { code: "TAP-26", category: "tapiocas", name: "Tapioca nº 26 — Carne e tucumã", priceCents: R(20) },
  { code: "TAP-27", category: "tapiocas", name: "Tapioca nº 27 — Carne, tucumã, banana e queijo", description: "Preço corrigido pela foto do cardápio oficial (não R$ 22,00).", priceCents: R(20) },
  { code: "TAP-28", category: "tapiocas", name: "Tapioca nº 28 — Carne e ovo", priceCents: R(20) },
  { code: "TAP-29", category: "tapiocas", name: "Tapioca nº 29 — Carne", priceCents: R(20) },

  // ---- Tapiocas estilo pizza nº 30–38 (8 fatias, servem 3–4 pessoas) ----
  { code: "PIZ-30", category: "pizza", name: "Tapioca pizza nº 30 — Queijo, tucumã e banana", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(38) },
  { code: "PIZ-31", category: "pizza", name: "Tapioca pizza nº 31 — Queijo e banana", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(34) },
  { code: "PIZ-32", category: "pizza", name: "Tapioca pizza nº 32 — Tucumã e banana", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(36) },
  { code: "PIZ-33", category: "pizza", name: "Tapioca pizza nº 33 — Queijo e tucumã", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(37) },
  { code: "PIZ-34", category: "pizza", name: "Tapioca pizza nº 34 — Queijo e carne", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(45) },
  { code: "PIZ-35", category: "pizza", name: "Tapioca pizza nº 35 — Queijo, banana, tucumã e carne", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(48) },
  { code: "PIZ-36", category: "pizza", name: "Tapioca pizza nº 36 — Queijo e ovo", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(35) },
  { code: "PIZ-37", category: "pizza", name: "Tapioca pizza nº 37 — Queijo, banana, tucumã e castanha", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(42) },
  { code: "PIZ-38", category: "pizza", name: "Tapioca pizza nº 38 — Queijo, banana, tucumã e ovo", description: "8 fatias, serve 3 a 4 pessoas.", priceCents: R(45) },

  // ---- Pães recheados nº 40–75 ----
  // Apenas os itens abaixo tiveram nome/preço verificados. Os demais entram
  // como TODO (recheio e preço a confirmar pelo dono na Área do dono).
  { code: "PAO-40", category: "paes", name: "Pão nº 40 — Manteiga", priceCents: R(4) },
  { code: "PAO-41", category: "paes", name: "Pão recheado nº 41", priceCents: null, needsConfirmation: true },
  { code: "PAO-42", category: "paes", name: "Pão nº 42 — Queijo", priceCents: R(7) },
  { code: "PAO-43", category: "paes", name: "Pão recheado nº 43", priceCents: null, needsConfirmation: true },
  { code: "PAO-44", category: "paes", name: "Pão recheado nº 44", priceCents: null, needsConfirmation: true },
  { code: "PAO-45", category: "paes", name: "Pão recheado nº 45", priceCents: null, needsConfirmation: true },
  { code: "PAO-46", category: "paes", name: "Pão recheado nº 46", priceCents: null, needsConfirmation: true },
  { code: "PAO-47", category: "paes", name: "Pão nº 47 — Banana, queijo e tucumã", priceCents: R(12) },
  { code: "PAO-48", category: "paes", name: "Pão nº 48 — Banana, queijo, tucumã e ovo", priceCents: R(14) },
  { code: "PAO-49", category: "paes", name: "Pão recheado nº 49", priceCents: null, needsConfirmation: true },
  { code: "PAO-50", category: "paes", name: "Pão recheado nº 50", priceCents: null, needsConfirmation: true },
  { code: "PAO-51", category: "paes", name: "Pão recheado nº 51", priceCents: null, needsConfirmation: true },
  { code: "PAO-52", category: "paes", name: "Pão recheado nº 52", priceCents: null, needsConfirmation: true },
  { code: "PAO-53", category: "paes", name: "Pão recheado nº 53", priceCents: null, needsConfirmation: true },
  { code: "PAO-54", category: "paes", name: "Pão recheado nº 54", priceCents: null, needsConfirmation: true },
  { code: "PAO-55", category: "paes", name: "Pão nº 55 — Misto Duplo (carne de hambúrguer)", priceCents: R(14) },
  { code: "PAO-56", category: "paes", name: "Pão recheado nº 56", priceCents: null, needsConfirmation: true },
  { code: "PAO-57", category: "paes", name: "Pão recheado nº 57", priceCents: null, needsConfirmation: true },
  { code: "PAO-58", category: "paes", name: "Pão recheado nº 58", priceCents: null, needsConfirmation: true },
  { code: "PAO-59", category: "paes", name: "Pão recheado nº 59", priceCents: null, needsConfirmation: true },
  { code: "PAO-60", category: "paes", name: "Pão recheado nº 60", priceCents: null, needsConfirmation: true },
  { code: "PAO-61", category: "paes", name: "Pão recheado nº 61", priceCents: null, needsConfirmation: true },
  { code: "PAO-62", category: "paes", name: "Pão recheado nº 62", priceCents: null, needsConfirmation: true },
  { code: "PAO-63", category: "paes", name: "Pão recheado nº 63", priceCents: null, needsConfirmation: true },
  { code: "PAO-64", category: "paes", name: "Pão recheado nº 64", priceCents: null, needsConfirmation: true },
  { code: "PAO-65", category: "paes", name: "Pão recheado nº 65", priceCents: null, needsConfirmation: true },
  { code: "PAO-66", category: "paes", name: "Pão recheado nº 66", priceCents: null, needsConfirmation: true },
  { code: "PAO-67", category: "paes", name: "Pão recheado nº 67", priceCents: null, needsConfirmation: true },
  { code: "PAO-68", category: "paes", name: "Pão recheado nº 68", priceCents: null, needsConfirmation: true },
  { code: "PAO-69", category: "paes", name: "Pão recheado nº 69", priceCents: null, needsConfirmation: true },
  { code: "PAO-70", category: "paes", name: "Pão recheado nº 70", priceCents: null, needsConfirmation: true },
  { code: "PAO-71", category: "paes", name: "Pão recheado nº 71", priceCents: null, needsConfirmation: true },
  { code: "PAO-72", category: "paes", name: "Pão recheado nº 72", priceCents: null, needsConfirmation: true },
  { code: "PAO-73", category: "paes", name: "Pão recheado nº 73", priceCents: null, needsConfirmation: true },
  { code: "PAO-74", category: "paes", name: "Pão nº 74 — Carne, queijo, tucumã e banana", priceCents: R(22) },
  { code: "PAO-75", category: "paes", name: "Pão nº 75 — Carne de hambúrguer", priceCents: R(8) },

  // ---- Bebidas e sucos ----
  { code: "BEB-CL-300", category: "bebidas", name: "Café com leite — 300 ml", priceCents: R(5) },
  { code: "BEB-CL-500", category: "bebidas", name: "Café com leite — 500 ml", priceCents: R(8) },
  { code: "BEB-CL-1000", category: "bebidas", name: "Café com leite — 1 litro", priceCents: R(16) },
  { code: "BEB-CP-300", category: "bebidas", name: "Café preto — 300 ml", priceCents: R(5) },
  { code: "BEB-CP-500", category: "bebidas", name: "Café preto — 500 ml", priceCents: R(8) },
  { code: "BEB-CP-1000", category: "bebidas", name: "Café preto — 1 litro", priceCents: R(16) },
  { code: "BEB-NQ-300", category: "bebidas", name: "Nescau quente — 300 ml", priceCents: R(6) },
  { code: "BEB-NQ-500", category: "bebidas", name: "Nescau quente — 500 ml", priceCents: R(10) },
  { code: "BEB-NQ-1000", category: "bebidas", name: "Nescau quente — 1 litro", priceCents: R(20) },
  { code: "BEB-NG-300", category: "bebidas", name: "Nescau gelado — 300 ml", priceCents: R(8) },
  { code: "BEB-NG-500", category: "bebidas", name: "Nescau gelado — 500 ml", priceCents: R(12) },
  { code: "BEB-NG-1000", category: "bebidas", name: "Nescau gelado — 1 litro", priceCents: R(24) },
  { code: "BEB-CUP-300", category: "bebidas", name: "Suco de cupuaçu — 300 ml", priceCents: R(8) },
  { code: "BEB-CUP-500", category: "bebidas", name: "Suco de cupuaçu — 500 ml", priceCents: R(13) },
  { code: "BEB-CUP-1000", category: "bebidas", name: "Suco de cupuaçu — 1 litro", priceCents: R(20) },
  { code: "BEB-GOI-300", category: "bebidas", name: "Suco de goiaba — 300 ml", priceCents: R(8) },
  { code: "BEB-GOI-500", category: "bebidas", name: "Suco de goiaba — 500 ml", priceCents: R(12) },
  { code: "BEB-GOI-1000", category: "bebidas", name: "Suco de goiaba — 1 litro", priceCents: R(20) },
  { code: "BEB-TAP-300", category: "bebidas", name: "Suco de tapereba — 300 ml", priceCents: R(8) },
  { code: "BEB-TAP-500", category: "bebidas", name: "Suco de tapereba — 500 ml", priceCents: R(12) },
  { code: "BEB-TAP-1000", category: "bebidas", name: "Suco de tapereba — 1 litro", priceCents: R(20) },
  { code: "BEB-ACE-300", category: "bebidas", name: "Suco de acerola — 300 ml", priceCents: R(8) },
  { code: "BEB-ACE-500", category: "bebidas", name: "Suco de acerola — 500 ml", priceCents: R(13) },
  { code: "BEB-MAR-300", category: "bebidas", name: "Suco de maracujá — 300 ml", priceCents: R(10) },
  { code: "BEB-MAR-500", category: "bebidas", name: "Suco de maracujá — 500 ml", priceCents: R(14) },
  { code: "BEB-MAR-1000", category: "bebidas", name: "Suco de maracujá — 1 litro", priceCents: R(24) },
  { code: "BEB-GRA-300", category: "bebidas", name: "Suco de graviola — 300 ml", priceCents: R(10) },
  { code: "BEB-GRA-500", category: "bebidas", name: "Suco de graviola — 500 ml", priceCents: R(14) },
  { code: "BEB-GRA-1000", category: "bebidas", name: "Suco de graviola — 1 litro", priceCents: R(24) },

  // ---- Refrigerantes e água ----
  { code: "REF-LATA", category: "bebidas", name: "Refrigerante lata — 350 ml", priceCents: R(5) },
  { code: "REF-1L", category: "bebidas", name: "Refrigerante — 1 litro", priceCents: R(10) },
  { code: "REF-15L", category: "bebidas", name: "Refrigerante — 1,5 litro", priceCents: R(12) },
  { code: "REF-2L", category: "bebidas", name: "Refrigerante — 2 litros", priceCents: R(15) },
  { code: "REF-MINI", category: "bebidas", name: "Mini refrigerante", priceCents: R(3) },
  { code: "REF-KAPO", category: "bebidas", name: "Kapo", priceCents: R(4) },
  { code: "AGUA-500", category: "bebidas", name: "Água — 500 ml", priceCents: R(4) },
  { code: "AGUA-2L", category: "bebidas", name: "Água — 2 litros", priceCents: R(6) },
];

export const CATEGORIES: { slug: string; name: string }[] = [
  { slug: "destaques", name: "Destaques" },
  { slug: "tapiocas", name: "Tapiocas" },
  { slug: "pizza", name: "Tapiocas estilo pizza" },
  { slug: "paes", name: "Pães recheados" },
  { slug: "bebidas", name: "Bebidas e sucos" },
];

export function formatBRL(cents: number): string {
  // toLocaleString usa espaço inquebrável após "R$"; normalizar para espaço comum.
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00A0/g, " ");
}
