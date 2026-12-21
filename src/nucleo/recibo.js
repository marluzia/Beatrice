// O recibo: o que se exporta de uma despesa. (O que se exporta de um conjunto
// é o relatório: relatorio.js e retrato.js.)

import { reais } from "./formato.js";
import { simboloDe } from "./moedas.js";

const regua = (texto) => `${texto}\n${"=".repeat(texto.length)}`;
const valorEmTexto = (v) => `${simboloDe()} ${reais(v ?? 0)}`;

/**
 * O texto do recibo de uma despesa: o valor, a situação, os dados, a parte de
 * cada um e as transferências. `dados` são pares [rótulo, texto]; os vazios
 * ficam de fora. `partes` e `transferencias` já vêm com os nomes.
 */
export function montarRecibo({ nome, nomeDoConjunto = "", valor, situacao = null, dados = [], partes = [], transferencias = [], paga = false }) {
  const linhas = [
    regua(`CEDER   Recibo · ${nome}`),
    "",
    ...(nomeDoConjunto ? [`Conjunto: ${nomeDoConjunto}`] : []),
    `Valor: ${valorEmTexto(valor)}`,
    ...(situacao ? [`Situação: ${situacao}`] : []),
    "",
    regua("DADOS"),
    "",
    ...dados.filter(([, dado]) => dado !== null && dado !== undefined && dado !== "").map(([rotulo, dado]) => `  ${rotulo}: ${dado}`),
    "",
    regua("DIVISÃO"),
    "",
  ];
  if (partes.length === 0) linhas.push("  Ainda sem divisão.");
  for (const p of partes) linhas.push(`  ${p.nome.padEnd(20)} ${valorEmTexto(p.valor).padStart(14)}`);

  linhas.push("", regua("TRANSFERÊNCIAS"), "");
  if (!paga) linhas.push("  Ninguém pagou ainda: as transferências saem quando alguém pagar.");
  else if (transferencias.length === 0) linhas.push("  Nenhuma: quem pagou é quem divide.");
  for (const t of transferencias) linhas.push(`  ${t.de} → ${t.para}: ${valorEmTexto(t.valor)}`);
  return linhas.join("\n");
}

/** "ceder-recibo-pizza.txt" (o JPG troca a extensão). */
export function arquivoDoRecibo(nome) {
  const limpo = String(nome ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `ceder-recibo-${limpo || "despesa"}.txt`;
}
