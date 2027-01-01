import { MESES } from "./formato.js";

const doisDigitos = (n) => String(n).padStart(2, "0");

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

export function mesesParaVer(datas, atual, mesesDepois = 12) {
  const validos = datas.filter((d) => typeof d === "string" && /^\d{4}-\d{2}/.test(d)).map(mesDe);
  let primeiro = atual;
  let ultimo = atual;
  for (let i = 0; i < mesesDepois; i += 1) ultimo = seguinte(ultimo);
  for (const m of validos) {
    if (antes(m, primeiro)) primeiro = m;
    if (antes(ultimo, m)) ultimo = m;
  }
  const lista = [];
  for (let m = primeiro; !antes(ultimo, m) && lista.length < 240; m = seguinte(m)) lista.push(janelaDoMes(m));
  return lista;
}

export function naJanela(dia, janela) {
  if (!janela) return true;
  const d = typeof dia === "string" ? dia.slice(0, 10) : "";
  if (!d) return Boolean(janela.atual);
  return d >= janela.de && d < janela.ate;
}

