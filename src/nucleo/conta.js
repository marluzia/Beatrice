// A conta da calculadora simples dos campos de número: números com vírgula, as
// quatro operações e a potência (o ^ da tecla ×10ⁿ), com ^ antes de × e ÷, e
// × e ÷ antes de + e −. Sem eval.

const OPERACOES = new Set(["+", "−", "×", "÷", "^"]);

function pedacos(texto) {
  const lista = [];
  let numero = "";
  for (const c of String(texto ?? "")) {
    if (/[0-9,]/.test(c)) numero += c;
    else if (OPERACOES.has(c)) {
      // Um − no começo (ou depois de outra operação) é o sinal do número.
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
  // Uma operação sobrando no fim não conta.
  while (lista.length && OPERACOES.has(lista[lista.length - 1])) lista.pop();
  return lista;
}

/** Casas do resultado: dinheiro tem centavos; uma quantidade (kWh, horas, %) pode ser bem menor. */
export const CASAS_DO_DINHEIRO = 2;
export const CASAS_DA_QUANTIDADE = 4;

/** O resultado da conta, ou null se ela não fecha (divisão por zero, número torto). */
export function resolverConta(texto, casas = CASAS_DO_DINHEIRO) {
  const p = pedacos(texto);
  if (p.length === 0 || p.some((x) => typeof x === "number" && !Number.isFinite(x))) return null;
  // Uma potência solta no começo (^3) não fecha.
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

/** O resultado como se escreve no campo de valor: "12,5" → "12,50". */
export const contaNoCampo = (n) => (n === null ? "" : n.toFixed(CASAS_DO_DINHEIRO).replace(".", ","));

/** O resultado como se escreve num campo de quantidade, sem zeros sobrando: 0.075 → "0,075", 3 → "3". */
export const quantidadeNoCampo = (n) => (n === null ? "" : String(Number(n.toFixed(CASAS_DA_QUANTIDADE))).replace(".", ","));
