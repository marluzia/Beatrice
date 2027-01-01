import { ciclosForaDoCorte, corteValido, janelaDoFechamento } from "./agenda/datas.js";
import { quemPagouAFatura } from "./ciclos.js";
import { temPrecos } from "./precos.js";

const avulsa = (item) => item.especie === "reais" || (item.especie === "porUso" && item.origemUso === "reais");

const ultimoDia = (item) => (typeof item.ate === "string" && item.ate > (item.data ?? "") ? item.ate : item.data);

export function antesDoPeriodo(estado) {
  const janela = janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);
  const itens = (estado.itens ?? []).filter((i) => !i.fechadoEm && avulsa(i) && ultimoDia(i) && ultimoDia(i) < janela.de);
  const ciclos = ciclosForaDoCorte(estado.ciclos ?? [], estado.periodo, estado.corte)
    .filter((f) => f.quando === "anterior")
    .map((f) => f.ciclo);
  return { janela, itens, ciclos };
}

export function foraDaConta(estado) {
  const { itens, ciclos } = antesDoPeriodo(estado);
  const fechadas = (estado.itens ?? []).filter((i) => i.fechadoEm).map((i) => i.id);
  return {
    itens: new Set([...itens.filter((i) => i.naConta === false).map((i) => i.id), ...fechadas]),
    ciclos: new Set(ciclos.filter((c) => c.naConta === false).map((c) => c.id)),
  };
}

export function estadoDaConta(estado) {
  const fora = foraDaConta(estado);
  if (fora.itens.size === 0 && fora.ciclos.size === 0) return estado;
  return {
    ...estado,
    itens: estado.itens.filter((i) => !fora.itens.has(i.id)),
    ciclos: estado.ciclos.map((c) => (fora.ciclos.has(c.id) ? { ...c, ativa: false } : c)),
  };
}

export function semPendentes(estado) {
  const itens = (estado.itens ?? []).flatMap((i) => {
    if (!avulsa(i)) return [i];
    const registros = i.registrosDeUso ?? [];
    if (temPrecos(i) && registros.some((r) => "pagoPor" in r)) {
      const pagos = registros.filter((r) => r.pagoPor ?? i.pagoPor);
      return pagos.length > 0 ? [{ ...i, registrosDeUso: pagos }] : [];
    }
    return i.pagoPor ? [i] : [];
  });
  return {
    ...estado,
    corte: corteValido(estado.corte) ? estado.corte : janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte),
    itens,
    ciclos: (estado.ciclos ?? []).map((c) => (c.ativa !== false && !quemPagouAFatura(c) ? { ...c, ativa: false } : c)),
  };
}
