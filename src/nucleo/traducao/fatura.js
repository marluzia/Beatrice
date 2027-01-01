import { num } from "../formato.js";
import { cicloValido, diasDaJanela, janelaDoMes } from "../agenda/datas.js";
import { divisaoDoCiclo, ehMedido } from "../ciclos.js";

export function linhasPorComportamento(fatura, comportamento) {
  return (fatura?.linhas ?? []).filter(
    (l) => l.comportamento === comportamento && num(l.valor) !== 0,
  );
}

export function valorDoConsumo(fatura) {
  const linhas = fatura?.linhas ?? [];
  return linhas
    .filter((l) => l.comportamento === "consumo" || l.comportamento === "abatimento")
    .reduce((s, l) => s + num(l.valor), 0);
}

export function consumoMedido(fatura) {
  return linhasPorComportamento(fatura, "consumo").reduce((s, l) => s + num(l.quantidade), 0);
}

export function consumoDaFatura(fatura) {
  return consumoMedido(fatura);
}

export function totalDasTaxas(fatura) {
  return linhasPorComportamento(fatura, "igual").reduce((s, l) => s + num(l.valor), 0);
}

export function totalDaFatura(fatura) {
  return valorDoConsumo(fatura) + totalDasTaxas(fatura);
}

export function tarifaDaFatura(fatura) {
  const quantidade = consumoDaFatura(fatura);
  return quantidade > 0 ? valorDoConsumo(fatura) / quantidade : 0;
}

export const janelaDaFatura = (fatura, periodo) =>
  cicloValido(fatura?.janela) ? fatura.janela : janelaDoMes(periodo);

export function regraDoCiclo(ciclo) {
  if (divisaoDoCiclo(ciclo) === "registros") return null;
  const tabela = (campo) =>
    Object.fromEntries(
      Object.entries(ciclo?.[campo] ?? {})
        .filter(([, v]) => String(v ?? "").trim() !== "")
        .map(([id, v]) => [id, num(v)]),
    );
  switch (ciclo?.rateio) {
    case "dias":
      return { tipo: "dias" };
    case "porcentagem":
      return { tipo: "porcentagem", porcentagens: tabela("porcentagens") };
    case "valor":
      return { tipo: "valor", valores: tabela("valores") };
    case "cotas":
      return { tipo: "cotas", cotas: tabela("cotas") };
    case "ajuste":
      return { tipo: "ajuste", ajustes: tabela("ajustes") };
    case "horas":
    case "uso":
      return { tipo: ciclo.rateio, usos: tabela("usosPorPessoa") };
    default:
      return { tipo: "igual" };
  }
}

export function faturaParaMotor(ciclo, periodo) {
  const taxas = linhasPorComportamento(ciclo, "igual").map((l) => ({
    nome: l.nome ?? "",
    valor: num(l.valor),
  }));

  const rateio = regraDoCiclo(ciclo);
  const naCalculadora = divisaoDoCiclo(ciclo) === "calculadora";

  return {
    id: ciclo.id,
    nome: ciclo.nome?.trim() || "Conta",
    recurso: ehMedido(ciclo) ? ciclo.recurso : null,
    quantidade: ehMedido(ciclo) ? consumoDaFatura(ciclo) : 0,
    valor: totalDaFatura(ciclo),
    taxas: naCalculadora ? [] : taxas,
    dias: diasDaJanela(janelaDaFatura(ciclo, periodo), periodo),
    ...(rateio ? { rateio } : {}),
    ...(Array.isArray(ciclo.participantes) && ciclo.participantes.length > 0 ? { participantes: [...ciclo.participantes] } : {}),
  };
}
