// Quando a despesa aconteceu: sem data, num dia, ou num período.
//
// O formato que a pessoa ESCOLHEU e as datas que o item GUARDA são coisas separadas:
// deduzir um do outro faria "dia", num item ainda sem data, continuar parecendo "sem
// data". A escolha manda enquanto a tela está aberta; o item é só o ponto de partida.

export const FORMATOS = ["sem", "dia", "periodo"];

export function formatoDoItem(item) {
  if (!item?.data) return "sem";
  return item?.ate ? "periodo" : "dia";
}

/**
 * O que a tela mostra, dado o item e o formato escolhido.
 *
 * `escolha` é `null` enquanto a pessoa não mexeu no seletor; aí vale o que o
 * item já guardava.
 */
export function telaDoQuando(item, escolha = null) {
  const formato = FORMATOS.includes(escolha) ? escolha : formatoDoItem(item);

  return {
    formato,
    mostraInicio: formato !== "sem",
    mostraFim: formato === "periodo",
  };
}

/**
 * O que muda no item quando a pessoa troca de formato.
 *
 * Devolve só os campos a alterar. Trocar de "período" para "dia" apaga o fim e
 * preserva o começo: quem já digitou a data de início não a perde por mudar de
 * ideia sobre o formato.
 */
export function trocaDeFormato(item, novo) {
  if (novo === "sem") return { data: null, ate: null };
  if (novo === "dia") return { ate: null };
  // O fim começa vazio: igualá-lo ao início inventaria um valor.
  return { ate: item?.ate ?? null };
}

/** Um começo depois do fim leva o fim junto. */
export function aoMudarInicio(item, valor) {
  const data = valor || null;
  if (!data) return { data, ate: null };
  if (item?.ate && item.ate < data) return { data, ate: data };
  return { data };
}

/** O que muda ao digitar o fim. Fim antes do começo é recusado. */
export function aoMudarFim(item, valor) {
  const ate = valor || null;
  if (ate && item?.data && ate < item.data) return { ate: item.data };
  return { ate };
}
