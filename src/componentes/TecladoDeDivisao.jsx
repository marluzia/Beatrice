import { simboloDe } from "../nucleo/moedas.js";

const TECLAS = {
  igual: { simbolo: "=", nome: "igual" },
  dias: { simbolo: "×d", nome: "dias" },
  horas: { simbolo: "×h", nome: "horas" },
  uso: { simbolo: "×u", nome: "uso" },
  presenca: { simbolo: "÷d", nome: "presença" },
  porcentagem: { simbolo: "%", nome: "percentual" },
  valor: { simbolo: null, nome: "valor" },
  cotas: { simbolo: "÷", nome: "cotas" },
  ajuste: { simbolo: "±", nome: "ajuste" },
  comum: { simbolo: "Σ", nome: "uso comum" },
  unico: { simbolo: "•", nome: "único" },
};

export const UNICO = "unico";

export const pagaSozinho = (pagoPor, participantes) =>
  Boolean(pagoPor) && participantes?.length === 1 && participantes[0] === pagoPor;

export function regraDaDespesa({ pagoPor, participantes, rateio, todos }) {
  const sozinho = pagaSozinho(pagoPor, participantes);
  return {
    sozinho,
    regra: sozinho ? UNICO : rateio,
    guardada: sozinho ? "igual" : rateio,
    mudar: (v) => {
      if (v === UNICO) return pagoPor ? { participantes: [pagoPor] } : null;
      return { rateio: v, ...(sozinho ? { participantes: todos } : {}) };
    },
  };
}

export const ORDEM_DA_CALCULADORA = ["igual", "cotas", "porcentagem", "valor", "ajuste", "presenca", "dias", "horas", "uso"];

export const naOrdemDaCalculadora = (regras) => {
  const posicao = (r) => {
    const i = ORDEM_DA_CALCULADORA.indexOf(typeof r === "string" ? r : r.valor);
    return i < 0 ? ORDEM_DA_CALCULADORA.length : i;
  };
  return [...regras].sort((a, b) => posicao(a) - posicao(b));
};

export default function TecladoDeDivisao({ opcoes, valor, aoMudar, rotulo = "Como divide" }) {
  return (
    <div className="teclado-divisao" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => {
        const chave = typeof o === "string" ? o : o.valor;
        const tecla = TECLAS[chave] ?? { simbolo: chave.slice(0, 1).toUpperCase(), nome: chave };
        const nome = (typeof o === "object" && o.nome) || tecla.nome;
        const ativa = chave === valor;
        return (
          <button
            key={chave}
            type="button"
            role="radio"
            aria-checked={ativa}
            aria-label={nome}
            className={`teclado-divisao__tecla ${chave === UNICO ? "teclado-divisao__tecla--tracejada" : ""} ${ativa ? "teclado-divisao__tecla--ativa" : ""}`}
            onClick={() => aoMudar(chave)}
          >
            <span className="teclado-divisao__simbolo" aria-hidden="true">
              {tecla.simbolo ?? simboloDe()}
            </span>
            <span className="teclado-divisao__nome" aria-hidden="true">
              {nome}
            </span>
          </button>
        );
      })}
    </div>
  );
}
