// A cessão: de quem é o centavo que a divisão não fecha.
//
// Cem reais entre três dá 33,33 para cada um, e três vezes 33,33 são 99,99. Não existe
// padrão para o centavo que falta: enquanto a casa não escolhe, ele fica sem dono, a
// conta fica em aberto e o acerto não acontece.

import { num } from "./formato.js";

/**
 * Reais em centavos inteiros, com o arredondamento do relatório. Definido aqui, e não no
 * acerto, porque é o acerto que depende da cessão.
 */
export const emCentavos = (reais) => Math.round(num(reais) * 100);

/**
 * Quem a casa escolheu, ou `null` quando ninguém escolheu ou quando a pessoa não está
 * mais entre os candidatos.
 */
export function quemCedeDe(estado, candidatos) {
  const escolhido = estado?.quemCede;
  const vale = Boolean(escolhido) && candidatos.some((c) => c.moradorId === escolhido);
  return { id: vale ? escolhido : null, escolhido: vale };
}

/**
 * Quanto cada um deve no fechamento, em centavos, com o resíduo em quem cede. Enquanto
 * ninguém escolhe, a soma dos `deve` difere do valor devido exatamente pelo resíduo, de
 * propósito: a conta está em aberto.
 */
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
