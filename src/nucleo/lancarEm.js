import { contasDoRegistro, registravel, tabelaDoRegistro } from "./adaptador.js";
import { num } from "./formato.js";
import { modoDoConjunto } from "./modos.js";
import { precosDe } from "./precos.js";

const semConta = (item) => {
  const tabela = tabelaDoRegistro(item);
  return Boolean(tabela) && Object.keys(tabela).length === 0;
};

export const registraveisDe = (estado) => (estado?.itens ?? []).filter((i) => registravel(i, estado) || semConta(i));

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

export function aceitaOTipo(estado, oque, { ciclica = false } = {}) {
  if (!estado || estado.encerrado) return false;
  if (oque === "registro") return registraveisDe(estado).length > 0;
  if (oque === "despesa" && ciclica) return modoDoConjunto(estado).faturas !== false;
  return true;
}
