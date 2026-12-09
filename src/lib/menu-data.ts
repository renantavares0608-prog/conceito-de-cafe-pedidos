// Conceito de Café — cardápio.
// Fonte: site https://conceitodecafe.vercel.app/ (lido em 2026-12-08) e foto
// do cardápio impresso enviada pelo dono no mesmo dia.
// Correções da foto: tapioca nº 20 = tucumã e queijo R$ 10,00; nº 27 = R$ 20,00.
// Na foto enviada em 2026-12-09 o cardápio impresso repete o nº 50 dos pães
// (dois "50") e não traz o nº 54; o segundo "50" (ovo e presunto, R$ 8,00)
// foi atribuído ao nº 54. Todos os 36 pães (40–75) têm preço verificado.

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
  // Preços e recheios verificados pela foto do cardápio oficial enviada
  // pelo dono em 2026-12-09. A foto tem um erro de numeração: o nº 50
  // aparece duas vezes ("Tucumã e queijo" R$ 11,00 e "Ovo e presunto"
  // R$ 8,00) e o nº 54 não aparece. O segundo "50" (ovo e presunto)
  // foi atribuído ao nº 54, que era o número vago — assim cada linha
  // da foto casa com exatamente um item 40–75 e os nº 55, 74 e 75
  // (já confirmados antes) seguem alinhados.
  { code: "PAO-40", category: "paes", name: "Pão nº 40 — Manteiga", priceCents: R(4) },
  { code: "PAO-41", category: "paes", name: "Pão nº 41 — Ovo", priceCents: R(6) },
  { code: "PAO-42", category: "paes", name: "Pão nº 42 — Queijo", priceCents: R(7) },
  { code: "PAO-43", category: "paes", name: "Pão nº 43 — Queijo e presunto", priceCents: R(8) },
  { code: "PAO-44", category: "paes", name: "Pão nº 44 — Queijo, presunto e ovo", priceCents: R(9) },
  { code: "PAO-45", category: "paes", name: "Pão nº 45 — Banana", priceCents: R(7) },
  { code: "PAO-46", category: "paes", name: "Pão nº 46 — Tucumã e banana", priceCents: R(11) },
  { code: "PAO-47", category: "paes", name: "Pão nº 47 — Banana, queijo e tucumã", priceCents: R(12) },
  { code: "PAO-48", category: "paes", name: "Pão nº 48 — Banana, queijo, tucumã e ovo", priceCents: R(14) },
  { code: "PAO-49", category: "paes", name: "Pão nº 49 — Banana e queijo", priceCents: R(9) },
  { code: "PAO-50", category: "paes", name: "Pão nº 50 — Tucumã e queijo", priceCents: R(11) },
  { code: "PAO-51", category: "paes", name: "Pão nº 51 — Tucumã", priceCents: R(12) },
  { code: "PAO-52", category: "paes", name: "Pão nº 52 — Tucumã, queijo e ovo", priceCents: R(13) },
  { code: "PAO-53", category: "paes", name: "Pão nº 53 — Ovo, queijo, tucumã e presunto", priceCents: R(14) },
  { code: "PAO-54", category: "paes", name: "Pão nº 54 — Ovo e presunto", description: "Na foto do cardápio impresso este item aparece numerado como um segundo nº 50; atribuído ao nº 54, que não aparecia na foto.", priceCents: R(8) },
  { code: "PAO-55", category: "paes", name: "Pão nº 55 — Misto Duplo (carne de hambúrguer)", priceCents: R(14) },
  { code: "PAO-56", category: "paes", name: "Pão nº 56 — Presunto", priceCents: R(6) },
  { code: "PAO-57", category: "paes", name: "Pão nº 57 — Ovo e queijo", priceCents: R(9) },
  { code: "PAO-58", category: "paes", name: "Pão nº 58 — Banana, queijo e ovo", priceCents: R(11) },
  { code: "PAO-59", category: "paes", name: "Pão nº 59 — Ovo e hambúrguer", priceCents: R(11) },
  { code: "PAO-60", category: "paes", name: "Pão nº 60 — Tucumã, ovo, presunto, banana e queijo", priceCents: R(16) },
  { code: "PAO-61", category: "paes", name: "Pão nº 61 — Queijo, presunto e banana", priceCents: R(12) },
  { code: "PAO-62", category: "paes", name: "Pão nº 62 — Queijo, tucumã, banana e presunto", description: "Marcado como NOVO! no cardápio impresso.", priceCents: R(14) },
  { code: "PAO-63", category: "paes", name: "Pão nº 63 — Tucumã, queijo e ovo", priceCents: R(13) },
  { code: "PAO-64", category: "paes", name: "Pão nº 64 — Banana e ovo", priceCents: R(9) },
  { code: "PAO-65", category: "paes", name: "Pão nº 65 — Carne", priceCents: R(18) },
  { code: "PAO-66", category: "paes", name: "Pão nº 66 — Tucumã e carne", priceCents: R(20) },
  { code: "PAO-67", category: "paes", name: "Pão nº 67 — Banana e carne", priceCents: R(18) },
  { code: "PAO-68", category: "paes", name: "Pão nº 68 — Carne, queijo e presunto", priceCents: R(19) },
  { code: "PAO-69", category: "paes", name: "Pão nº 69 — Carne, queijo, presunto e ovo", priceCents: R(20) },
  { code: "PAO-70", category: "paes", name: "Pão nº 70 — Carne e ovo", priceCents: R(18) },
  { code: "PAO-71", category: "paes", name: "Pão nº 71 — Carne e presunto", priceCents: R(18) },
  { code: "PAO-72", category: "paes", name: "Pão nº 72 — Carne e queijo", priceCents: R(18) },
  { code: "PAO-73", category: "paes", name: "Pão nº 73 — Carne, queijo e banana", priceCents: R(20) },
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
