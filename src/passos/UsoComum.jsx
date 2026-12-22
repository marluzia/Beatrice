import { createPortal } from "react-dom";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import EscolhaDePreset from "./EscolhaDePreset.jsx";
import { modoDoConjunto, presetDe, reguaVisivel } from "../nucleo/modos.js";

/** Este conjunto tem uso comum para dividir? (O evento e a temporada não têm faturas.) */
export const temUsoComum = (estado) => Boolean(presetDe(estado)) || reguaVisivel(estado);

/**
 * Como dividir o uso comum: os jeitos da República e a régua (por dias ↔ por
 * igual). Muda-se em Configurar conjunto e nos três pontinhos do painel.
 */
export default function UsoComum({ estado, acoes }) {
  const preset = presetDe(estado);
  const emIgual = Math.round((Number(estado.calibragem) || 0) * 100);
  const estadia = modoDoConjunto(estado).presenca === "presenca";
  if (!temUsoComum(estado)) return null;

  return (
    <section className="uso-comum" aria-label="Régua do uso comum">
      <p className="texto-apoio">
        O uso comum é a parte das contas que nenhum aparelho explica. Vale para o período aberto e os próximos. Mudar pode desfazer a escolha de quem cede.
      </p>
      {preset && <EscolhaDePreset modo={estado.modo} valor={preset.chave} aoMudar={acoes.definirPreset} />}
      {reguaVisivel(estado) && (
        <>
          <div className="calibragem">
            <span className="calibragem__ponta">por dias</span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={emIgual}
              className="calibragem__barra"
              aria-label="Quanto do uso comum divide por igual"
              onChange={(e) => acoes.definirCalibragem(Number(e.target.value) / 100)}
            />
            <span className="calibragem__ponta">por igual</span>
          </div>
          <p className="dica">
            {emIgual === 0
              ? estadia
                ? "Tudo pelos dias de estadia: quem não foi não paga nada do uso comum."
                : "Tudo pelos dias em casa: quem viajou paga menos."
              : emIgual === 100
                ? `Tudo por igual: os dias ${estadia ? "de estadia" : "em casa"} deixam de contar no uso comum.`
                : `${100 - emIgual}% por ${estadia ? "dias de estadia" : "dias em casa"}, ${emIgual}% por igual.`}
          </p>
        </>
      )}
    </section>
  );
}

/** A régua num modal, pelos três pontinhos do painel. */
export function ModalDoUsoComum({ app, aoFechar }) {
  return createPortal(
    <FolhaDeLancamento titulo="Régua do uso comum" aoFechar={aoFechar}>
      <div className="tela">
        <UsoComum estado={app.estado} acoes={app.acoes} />
      </div>
    </FolhaDeLancamento>,
    document.body,
  );
}
