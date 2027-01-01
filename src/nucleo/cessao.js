import { num } from "./formato.js";

export const emCentavos = (reais) => Math.round(num(reais) * 100);

export function quemCedeDe(estado, candidatos) {
  const escolhido = estado?.quemCede;
  const vale = Boolean(escolhido) && candidatos.some((c) => c.moradorId === escolhido);
  return { id: vale ? escolhido : null, escolhido: vale };
}

export function cessaoDe(estado, resultado) {
  const residuo = resultado?.residuoDeCentavos ?? 0;

  const parciais = (resultado?.moradores ?? []).map((m) => ({
    moradorId: m.moradorId,
    nome: m.nome,
    deve: emCentavos(m.total),
  }));

  const cede = quemCedeDe(estado, parciais);

  const lista = parciais.map((p) => {
    const cedeu = p.moradorId === cede.id ? residuo : 0;
    return { ...p, deve: p.deve + cedeu, cedeu };
  });

  return {
    porMorador: Object.fromEntries(lista.map((p) => [p.moradorId, p.deve])),
    lista,
    quemCede: cede.id,
    residuo,
    precisaEscolher: residuo !== 0 && cede.id === null && parciais.length > 0,
  };
}

export const fechouRedondo = (resultado) => (resultado?.residuoDeCentavos ?? 0) === 0;
