import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import { aceitaOTipo } from "../nucleo/lancarEm.js";
import { modoDoConjunto } from "../nucleo/modos.js";

const normal = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/** O título da escolha, por tipo de lançamento. */
const TITULO = {
  despesa: "Lançar despesa em",
  registro: "Lançar registro em",
  lembrete: "Lançar lembrete em",
};

/** Por que este conjunto não recebe este tipo de lançamento, ou null. */
function motivo(estado, oque) {
  if (estado.encerrado) return "Conjunto encerrado";
  if (!aceitaOTipo(estado, oque)) return oque === "registro" ? "Sem itens para registrar" : "Não recebe este lançamento";
  return null;
}

/**
 * Lançar pelo "+": um atalho. Primeiro se escolhe o conjunto; tocar nele abre
 * o conjunto com o formulário de sempre por cima (o mesmo de dentro dele).
 * Os conjuntos que não recebem o lançamento ficam esmaecidos, com o motivo.
 * Voltar leva de novo a "O que vamos criar?".
 */
export default function LancarEm({ app, oque, aoFechar, aoVoltar = aoFechar }) {
  const { panorama, idDoConjunto } = app;
  const [termo, setTermo] = useState("");

  const opcoes = panorama.map((p) => {
    // O aberto vem ao vivo (o panorama só relê ao gravar).
    const estado = p.ficha.id === idDoConjunto && app.estado ? app.estado : p.estado;
    return { ...p, estado, motivo: motivo(estado, oque) };
  });
  const lista = opcoes.filter((o) => !termo.trim() || normal(o.ficha.nome).includes(normal(termo)));

  const escolher = (id) => {
    aoFechar();
    app.abrir(id, { lancar: oque });
  };

  return (
    <FolhaDeLancamento titulo={TITULO[oque]} aoFechar={aoFechar} classe="folha--lancamento folha--lancar-em">
      <div className="lancar-em">
        <label className="busca">
          <Icone nome="busca" tamanho={22} />
          <input
            type="search"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Buscar conjunto"
            aria-label="Buscar conjunto"
          />
        </label>

        {lista.length === 0 ? (
          <p className="vazio-suave">Nenhum conjunto com esse nome.</p>
        ) : (
          <div className="cartao-lista lancar-em__lista" aria-label="Conjuntos">
            {lista.map((o) => (
              <button
                key={o.ficha.id}
                type="button"
                disabled={Boolean(o.motivo)}
                className={`linha-conjunto lancar-em__conjunto ${o.motivo ? "lancar-em__conjunto--fora" : ""}`}
                onClick={() => escolher(o.ficha.id)}
              >
                <IconeDoTipo tipo={o.estado.modo} tamanho={44} />
                <span className="linha-conjunto__textos">
                  <strong>{o.ficha.nome}</strong>
                  <span>{o.motivo ?? modoDoConjunto(o.estado).nome}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="rodape-fixo">
          <button type="button" className="botao botao--fantasma" onClick={aoVoltar}>
            Voltar
          </button>
        </div>
      </div>
    </FolhaDeLancamento>
  );
}
