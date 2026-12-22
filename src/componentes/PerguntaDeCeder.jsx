import { mostrarAviso } from "./Interface.jsx";
import { listaEmFrase, nomeDe } from "../nucleo/resumo.js";
import { perguntasPara, quemResponde } from "../nucleo/votacao.js";

/**
 * "O período do conjunto X fechou. Você vai ceder?", com Sim e Não: em
 * Notificações e no painel do conjunto. Uma por período fechado que espera a
 * resposta de `eu`; sem nenhuma, não desenha nada.
 */
export default function PerguntaDeCeder({ estado, eu, id, nome, acoes }) {
  return perguntasPara(estado, eu).map((p) => {
    const { residuo, respostas = {} } = p.cessao;
    const quantos = `${Math.abs(residuo)} ${Math.abs(residuo) === 1 ? "centavo" : "centavos"}`;
    const naos = quemResponde(estado, p).filter((x) => respostas[x] === false);
    const ultimo = naos.length === quemResponde(estado, p).length - 1;
    const responder = (sim) => {
      acoes.responderCessao(id, p.id, eu, sim);
      mostrarAviso(sim ? "Você cedeu. As transferências do período já saíram." : "Resposta guardada: você não cede.");
    };
    return (
      <section key={p.id} className="aviso pergunta-de-ceder" role="group" aria-label="Você vai ceder?">
        <span className="aviso__textos">
          <strong>O período do conjunto {nome} fechou. Você vai ceder?</strong>
          <span>
            Na divisão, {residuo > 0 ? (Math.abs(residuo) === 1 ? "falta" : "faltam") : Math.abs(residuo) === 1 ? "sobra" : "sobram"} {quantos}. Quem responder sim primeiro{" "}
            {residuo > 0 ? "paga a mais" : "paga a menos"}.
          </span>
          {naos.length > 0 && <span>{listaEmFrase(naos.map((x) => nomeDe(estado, x)))} não {naos.length === 1 ? "cede" : "cedem"}.</span>}
          {ultimo ? (
            <span>Só falta você: quem fica por último cede.</span>
          ) : (
            <span>Se todos disserem não, quem ficar por último cede.</span>
          )}
          <span className="pergunta-de-ceder__botoes">
            <button type="button" className="botao botao--fantasma botao--pequeno" onClick={() => responder(false)}>
              Não
            </button>
            <button type="button" className="botao botao--pequeno" onClick={() => responder(true)}>
              Sim
            </button>
          </span>
        </span>
      </section>
    );
  });
}
