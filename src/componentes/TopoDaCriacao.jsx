import { modoDe, temPeriodo } from "../nucleo/modos.js";
import { CabecalhoDaAba } from "./CabecalhoDoConjunto.jsx";
import Navegacao from "./Navegacao.jsx";

export const etapasDaCriacao = (modo) => [
  "Conjunto",
  "Pessoas",
  ...(modo.faturas === false ? [] : ["Itens"]),
  "Despesas",
  ...(temPeriodo(modo) ? ["Período"] : []),
];

export default function TopoDaCriacao({ modo, etapa, aoVoltar, aoEscolher }) {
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
