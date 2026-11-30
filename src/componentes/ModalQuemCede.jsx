import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Avatar, dinheiro } from "./Interface.jsx";

/**
 * Quem cede, ao lançar uma despesa cuja divisão não fecha (sobra ou falta
 * centavo). Cada pessoa que divide aparece com a parte dela e o que ela vira
 * se ficar com o centavo; tocar numa escolhe e lança.
 */
export default function ModalQuemCede({ estado, partes, sobra, indicePorId = {}, aoEscolher, aoCancelar }) {
  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && aoCancelar();
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aoCancelar]);

  const quantos = Math.abs(sobra);
  const centavos = `${quantos} ${quantos === 1 ? "centavo" : "centavos"}`;
  const nome = (id) => estado.moradores.find((m) => m.id === id)?.nome || "Pessoa";

  return createPortal(
    <div className="calculadora-valor__fundo" onClick={aoCancelar}>
      <section className="calculadora-valor modal-quem-cede" role="dialog" aria-modal="true" aria-label="Quem cede" onClick={(e) => e.stopPropagation()}>
        <h2 className="titulo-tela">Quem cede</h2>
        <p className="texto-apoio texto-apoio--colado">
          A divisão não fecha: {sobra > 0 ? `falta ${centavos}` : `sobra ${centavos}`}. Quem fica com {quantos === 1 ? "ele" : "eles"}?
        </p>
        <div className="cartao lista-da-divisao">
          {partes.map((p) => (
            <button key={p.moradorId} type="button" className="lista-da-divisao__linha modal-quem-cede__pessoa" onClick={() => aoEscolher(p.moradorId)} aria-label={`${nome(p.moradorId)} cede`}>
              <Avatar nome={nome(p.moradorId)} indice={indicePorId[p.moradorId] ?? 0} tamanho={32} />
              <span className="lista-da-divisao__nome">{nome(p.moradorId)}</span>
              <span className="modal-quem-cede__valores">
                {dinheiro(p.centavos / 100)} → <strong>{dinheiro((p.centavos + sobra) / 100)}</strong>
              </span>
            </button>
          ))}
        </div>
        <div className="calculadora-valor__rodape calculadora-valor__rodape--um">
          <button type="button" className="botao botao--fantasma" onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
