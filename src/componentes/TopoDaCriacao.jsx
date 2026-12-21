import { modoDe, temPeriodo } from "../nucleo/modos.js";
import { CabecalhoDaAba } from "./CabecalhoDoConjunto.jsx";
import Navegacao from "./Navegacao.jsx";

/** As etapas de criar um conjunto. Evento e temporada não têm itens; o evento também não tem período. */
export const etapasDaCriacao = (modo) => [
  "Conjunto",
  "Pessoas",
  ...(modo.faturas === false ? [] : ["Itens"]),
  "Despesas",
  ...(temPeriodo(modo) ? ["Período"] : []),
];

/**
 * O topo de toda etapa da criação: "Criar moradia" e, embaixo, a linha de
 * bolinhas do Acertar. Tocar numa etapa já feita volta a ela; para a frente,
 * só pelo Continuar.
 */
export default function TopoDaCriacao({ modo, etapa, aoVoltar, aoEscolher }) {
  // O Familiar é uma categoria da moradia: quem cria, cria uma moradia.
  const tipo = modoDe(modo.chave === "familia" ? "moradia" : modo.chave).nome.toLowerCase();
  const etapas = etapasDaCriacao(modo);
  const atual = etapas.indexOf(etapa);
  return (
    <div className="topo-fixo topo-fixo--etapas">
      <CabecalhoDaAba titulo={`Criar ${tipo}`} aoVoltar={aoVoltar} />
      <Navegacao passos={etapas} atual={atual} bloqueadosApos={atual} aoEscolher={(i) => i < atual && aoEscolher(etapas[i])} />
    </div>
  );
}
