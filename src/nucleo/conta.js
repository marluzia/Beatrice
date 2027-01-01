const OPERACOES = new Set(["+", "−", "×", "÷", "^"]);

function pedacos(texto) {
  const lista = [];
  let numero = "";
  for (const c of String(texto ?? "")) {
    if (/[0-9,]/.test(c)) numero += c;
    else if (OPERACOES.has(c)) {
      if (c === "−" && numero === "" && (lista.length === 0 || OPERACOES.has(lista[lista.length - 1]))) {
        numero = "-";
        continue;
      }
      if (numero !== "") lista.push(Number(numero.replace(",", ".")));
      numero = "";
      lista.push(c);
    }
  }
  if (numero !== "" && numero !== "-") lista.push(Number(numero.replace(",", ".")));
  while (lista.length && OPERACOES.has(lista[lista.length - 1])) lista.pop();
  return lista;
}

export const CASAS_DO_DINHEIRO = 2;
export const CASAS_DA_QUANTIDADE = 4;

export function resolverConta(texto, casas = CASAS_DO_DINHEIRO) {
  const p = pedacos(texto);
  if (p.length === 0 || p.some((x) => typeof x === "number" && !Number.isFinite(x))) return null;
  if (typeof p[0] !== "number") return null;
  const q = [p[0]];
  for (let i = 1; i < p.length; i += 2) {
    if (p[i] === "^") q[q.length - 1] = q[q.length - 1] ** p[i + 1];
    else q.push(p[i], p[i + 1]);
  }
  const somas = [q[0]];
  for (let i = 1; i < q.length; i += 2) {
    const op = q[i];
    const n = q[i + 1];
    if (op === "×") somas[somas.length - 1] *= n;
    else if (op === "÷") {
      if (n === 0) return null;
      somas[somas.length - 1] /= n;
    } else somas.push(op, n);
  }
  let total = somas[0];
  for (let i = 1; i < somas.length; i += 2) total = somas[i] === "+" ? total + somas[i + 1] : total - somas[i + 1];
  return Number.isFinite(total) ? Math.round(total * 10 ** casas) / 10 ** casas : null;
}

export const contaNoCampo = (n) => (n === null ? "" : n.toFixed(CASAS_DO_DINHEIRO).replace(".", ","));

export const quantidadeNoCampo = (n) => (n === null ? "" : String(Number(n.toFixed(CASAS_DA_QUANTIDADE))).replace(".", ","));
