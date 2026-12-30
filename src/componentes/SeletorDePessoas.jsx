import Pastilha from "./Pastilha.jsx";
import { corDe, nomeOu } from "../nucleo/formato.js";

/**
 * Por padrão marca várias pessoas, com "Todos" e "Ninguém" em cima; com `uma`, só uma por
 * vez, e tocar de novo desmarca.
 */
export default function SeletorDePessoas({
  pessoas,
  indicePorId = {},
  selecionados = [],
  aoMudar,
  uma = false,
  rotulo = "Pessoas",
  rapidos = !uma,
}) {
  const marcados = new Set(selecionados.filter(Boolean));
  const indice = (m, i) => indicePorId[m.id] ?? i;

  const alternar = (id) => {
    if (uma) return aoMudar(marcados.has(id) ? [] : [id]);
    return aoMudar(marcados.has(id) ? selecionados.filter((x) => x !== id) : [...selecionados, id]);
  };

  return (
    <div className="seletor-de-pessoas" role="group" aria-label={rotulo}>
      {rapidos && pessoas.length > 1 && (
        <div className="seletor-de-pessoas__rapidos">
          <button
            type="button"
            className="botao--catalogo botao--pequeno"
            aria-pressed={marcados.size === pessoas.length}
            onClick={() => aoMudar(pessoas.map((m) => m.id))}
          >
            Todos
          </button>
          <button
            type="button"
            className="botao--catalogo botao--pequeno"
            aria-pressed={marcados.size === 0}
            onClick={() => aoMudar([])}
          >
            Ninguém
          </button>
        </div>
      )}
      <div className="pastilhas">
        {pessoas.map((m, i) => (
          <Pastilha
            key={m.id}
            cor={corDe(indice(m, i))}
            nome={nomeOu(m.nome, indice(m, i))}
            ativo={marcados.has(m.id)}
            aoClicar={() => alternar(m.id)}
          />
        ))}
      </div>
    </div>
  );
}
