export const FORMATOS = ["sem", "dia", "periodo"];

export function formatoDoItem(item) {
  if (!item?.data) return "sem";
  return item?.ate ? "periodo" : "dia";
}

export function telaDoQuando(item, escolha = null) {
  const formato = FORMATOS.includes(escolha) ? escolha : formatoDoItem(item);

  return {
    formato,
    mostraInicio: formato !== "sem",
    mostraFim: formato === "periodo",
  };
}

export function trocaDeFormato(item, novo) {
  if (novo === "sem") return { data: null, ate: null };
  if (novo === "dia") return { ate: null };
  return { ate: item?.ate ?? null };
}

export function aoMudarInicio(item, valor) {
  const data = valor || null;
  if (!data) return { data, ate: null };
  if (item?.ate && item.ate < data) return { data, ate: data };
  return { data };
}

export function aoMudarFim(item, valor) {
  const ate = valor || null;
  if (ate && item?.data && ate < item.data) return { ate: item.data };
  return { ate };
}
