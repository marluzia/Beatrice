
export const num = (s) => {
  if (typeof s === "number") return Number.isFinite(s) ? s : 0;
  const v = parseFloat(String(s ?? "").replace(",", "."));
  return Number.isFinite(v) ? v : 0;
};

export const reais = (v) =>
  (Math.abs(v) < 0.005 ? 0 : v).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const tarifa = (v) =>
  v.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });

let contador = 0;
export const novoId = (prefixo) =>
  `${prefixo}${++contador}${Math.random().toString(36).slice(2, 6)}`;

export const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

// As cores das pessoas, na ordem: as mesmas dos avatares das telas novas.
export const PALETA = [
  "#B4432F", "#2F6A95", "#C9962A", "#23633F", "#6B5B95",
  "#1F7A7A", "#8C6A3D", "#A34F76", "#4A7C2F", "#8A4B7D",
];

export const corDe = (indice) => PALETA[(indice ?? 0) % PALETA.length];

export const nomeOu = (nome, indice) => nome?.trim() || `Pessoa ${(indice ?? 0) + 1}`;

/** Para `sort`: em ordem alfabética pelo nome, sem contar acento nem maiúscula. */
export const porNome = (a, b) => String(a?.nome ?? "").localeCompare(String(b?.nome ?? ""), "pt", { sensitivity: "base" });
