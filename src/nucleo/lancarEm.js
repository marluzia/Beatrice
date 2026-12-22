// Lançar pelo "+": primeiro se escolhe o conjunto, e nele abre o formulário
// de sempre. Este arquivo diz quais conjuntos recebem cada tipo de lançamento
// (os outros aparecem esmaecidos na escolha).

import { contasDoRegistro, registravel, tabelaDoRegistro } from "./adaptador.js";
import { num } from "./formato.js";
import { modoDoConjunto } from "./modos.js";
import { precosDe } from "./precos.js";

/** Um item medido por uso ou por hora em que ninguém disse ainda de qual conta ele puxa. */
const semConta = (item) => {
  const tabela = tabelaDoRegistro(item);
  return Boolean(tabela) && Object.keys(tabela).length === 0;
};

/** Os itens deste conjunto em que se lança registro, também os que ainda estão incompletos. */
export const registraveisDe = (estado) => (estado?.itens ?? []).filter((i) => registravel(i, estado) || semConta(i));

/**
 * O que falta preencher no item para se lançar registro nele, ou null: no
 * avulso, o preço de cada unidade; no cíclico, a conta de onde puxa e o gasto.
 * Basta o gasto das contas ativadas (e pelo menos um).
 */
export function faltaParaRegistrar(item, estado) {
  if (item.equipamento) {
    const precos = Object.values(precosDe(item));
    return precos.length > 0 && precos.every((v) => num(v) > 0) ? null : "o preço";
  }
  if (semConta(item)) return "a conta de onde ele puxa";
  const contas = contasDoRegistro(item, estado);
  if (contas.length === 0) return null;
  const tabela = tabelaDoRegistro(item);
  const vazias = contas.filter((c) => !(num(tabela[c.id]) > 0));
  if (vazias.length < contas.length && vazias.every((c) => c.ativa === false)) return null;
  return item.especie === "porHora" ? "o gasto por hora" : "o gasto de cada uso";
}

/** O conjunto aceita lançar este tipo de coisa (antes de o formulário existir)? */
export function aceitaOTipo(estado, oque, { ciclica = false } = {}) {
  if (!estado || estado.encerrado) return false;
  if (oque === "registro") return registraveisDe(estado).length > 0;
  if (oque === "despesa" && ciclica) return modoDoConjunto(estado).faturas !== false;
  return true;
}
