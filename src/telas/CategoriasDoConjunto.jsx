import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { mostrarAviso } from "../componentes/Interface.jsx";
import { categoriaPeloNome, categoriasDoConjunto, despesasNaCategoria, OUTRAS } from "../nucleo/categorias.js";

const despesas = (n) => (n === 1 ? "1 despesa" : `${n} despesas`);

/** Uma categoria na lista: o emoji, o nome e quantas despesas; o lápis renomeia ali mesmo e o lixo apaga. */
function LinhaDaCategoria({ categoria, quantas, aoRenomear, aoApagar }) {
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(categoria.nome);

  const salvar = () => {
    setEditando(false);
    if (nome.trim() && nome.trim() !== categoria.nome && !aoRenomear(nome.trim())) setNome(categoria.nome);
  };

  return (
    <li className="linha-categoria">
      <span className="linha-categoria__emoji" aria-hidden="true">
        {categoria.emoji}
      </span>
      {editando ? (
        <input
          className="caixa caixa--texto linha-categoria__campo"
          aria-label={`Novo nome de ${categoria.nome}`}
          value={nome}
          autoFocus
          onChange={(e) => setNome(e.target.value)}
          onBlur={salvar}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setNome(categoria.nome);
              setEditando(false);
            }
          }}
        />
      ) : (
        <span className="linha-categoria__textos">
          <strong>{categoria.nome}</strong>
          {quantas > 0 && <span>{despesas(quantas)}</span>}
        </span>
      )}
      {categoria.chave && !editando && (
        <>
          <button type="button" className="linha-categoria__botao" aria-label={`Renomear ${categoria.nome}`} onClick={() => setEditando(true)}>
            <Icone nome="editar" tamanho={18} />
          </button>
          <button type="button" className="linha-categoria__botao" aria-label={`Apagar ${categoria.nome}`} onClick={aoApagar}>
            <Icone nome="lixo" tamanho={18} />
          </button>
        </>
      )}
    </li>
  );
}

/**
 * As categorias do conjunto, em Configurar: em ordem alfabética, cada uma com
 * renomear e apagar, e o campo de criar uma nova. Outras fica por último e
 * não se mexe: é onde cai a despesa sem categoria ou com uma que foi apagada.
 */
export default function CategoriasDoConjunto({ app }) {
  const { estado, acoes } = app;
  const [nova, setNova] = useState("");
  const categorias = categoriasDoConjunto(estado);

  const criar = () => {
    const nome = nova.trim();
    if (!nome) return;
    if (categoriaPeloNome(estado, nome) || nome.toLowerCase() === OUTRAS.nome.toLowerCase()) return mostrarAviso(`Já existe a categoria ${nome}.`);
    acoes.adicionarCategoria(nome);
    setNova("");
  };

  const renomear = (c, nome) => {
    const igual = categoriaPeloNome(estado, nome);
    if ((igual && igual.chave !== c.chave) || nome.toLowerCase() === OUTRAS.nome.toLowerCase()) {
      mostrarAviso(`Já existe a categoria ${nome}.`);
      return false;
    }
    acoes.renomearCategoria(c.chave, nome);
    return true;
  };

  const apagar = (c) => {
    const n = despesasNaCategoria(estado, c.chave);
    const aviso = n > 0 ? ` ${despesas(n)} ${n === 1 ? "fica" : "ficam"} em Outras.` : "";
    if (window.confirm(`Apagar a categoria ${c.nome}?${aviso}`)) acoes.apagarCategoria(c.chave);
  };

  return (
    <>
      <h2 className="titulo-secao__texto titulo-secao__texto--solto">Categorias</h2>
      <p className="texto-apoio">
        As categorias das despesas deste conjunto. A despesa sem categoria, ou com uma que foi apagada, fica em Outras.
      </p>
      <ul className="cartao-lista lista-de-categorias" aria-label="Categorias do conjunto">
        {[...categorias, OUTRAS].map((c) => (
          <LinhaDaCategoria
            key={`${c.chave ?? "outras"}-${c.nome}`}
            categoria={c}
            quantas={despesasNaCategoria(estado, c.chave)}
            aoRenomear={(nome) => renomear(c, nome)}
            aoApagar={() => apagar(c)}
          />
        ))}
      </ul>
      <div className="linha-nova-categoria">
        <input
          className="caixa caixa--texto"
          placeholder="Nova categoria"
          aria-label="Nova categoria"
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && criar()}
        />
        <button type="button" className="botao" onClick={criar} disabled={!nova.trim()}>
          Criar
        </button>
      </div>
    </>
  );
}
