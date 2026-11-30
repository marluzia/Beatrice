import { MESES } from "./formato.js";

/**
 * Os meses da tela Ver: a barra de Mês/Ano que filtra o que aparece. Cada mês
 * é uma janela [de, ate), com o dia 1 dele e o dia 1 do seguinte.
 */

const doisDigitos = (n) => String(n).padStart(2, "0");

/** O mês de { mes, ano } como janela: { chave: "2026-11", de, ate, rotulo: "Nov/2026" }. */
export function janelaDoMes({ mes, ano }) {
  const proximo = mes === 12 ? { mes: 1, ano: ano + 1 } : { mes: mes + 1, ano };
  return {
    chave: `${ano}-${doisDigitos(mes)}`,
    mes,
    ano,
    de: `${ano}-${doisDigitos(mes)}-01`,
    ate: `${proximo.ano}-${doisDigitos(proximo.mes)}-01`,
    rotulo: `${MESES[mes - 1].charAt(0).toUpperCase()}${MESES[mes - 1].slice(1, 3)}/${ano}`,
  };
}

const mesDe = (dia) => ({ ano: Number(dia.slice(0, 4)), mes: Number(dia.slice(5, 7)) });
const antes = (a, b) => a.ano < b.ano || (a.ano === b.ano && a.mes < b.mes);
const seguinte = ({ mes, ano }) => (mes === 12 ? { mes: 1, ano: ano + 1 } : { mes: mes + 1, ano });

/**
 * Do mês mais antigo com alguma data até doze meses depois do atual, em ordem. `datas` são dias ISO (o que não for data é ignorado).
 */
export function mesesParaVer(datas, atual, mesesDepois = 12) {
  const validos = datas.filter((d) => typeof d === "string" && /^\d{4}-\d{2}/.test(d)).map(mesDe);
  let primeiro = atual;
  // A barra vai até doze meses depois do mês atual (ou mais, se houver data lá).
  let ultimo = atual;
  for (let i = 0; i < mesesDepois; i += 1) ultimo = seguinte(ultimo);
  for (const m of validos) {
    if (antes(m, primeiro)) primeiro = m;
    if (antes(ultimo, m)) ultimo = m;
  }
  const lista = [];
  // Um teto, por garantia contra uma data absurda (ano 1900, ano 3000).
  for (let m = primeiro; !antes(ultimo, m) && lista.length < 240; m = seguinte(m)) lista.push(janelaDoMes(m));
  return lista;
}

/**
 * O dia cai na janela? Sem janela, tudo passa. Sem dia (o que não tem data),
 * só aparece no mês atual, para não sumir da tela.
 */
export function naJanela(dia, janela) {
  if (!janela) return true;
  const d = typeof dia === "string" ? dia.slice(0, 10) : "";
  if (!d) return Boolean(janela.atual);
  return d >= janela.de && d < janela.ate;
}

/** Sem acento e em minúsculas, para a busca. */
export const normal = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
