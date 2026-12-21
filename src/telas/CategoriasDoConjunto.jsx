import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { mostrarAviso } from "../componentes/Interface.jsx";
import { normal } from "../nucleo/meses.js";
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
 * A tela Gerenciar categorias, aberta em Configurar › Ações e em Catalogar: em ordem alfabética, cada uma com
 * renomear e apagar. Em cima, a busca, que filtra a lista e também cria. Outras fica por último e
 * não se mexe: é onde cai a despesa sem categoria ou com uma que foi apagada.
 */
export default function CategoriasDoConjunto({ app }) {
  const { estado, acoes } = app;
  const [termo, setTermo] = useState("");
  const nova = termo.trim();
  const busca = normal(nova);
  const todas = [...categoriasDoConjunto(estado), OUTRAS];
  const visiveis = todas.filter((c) => normal(c.nome).includes(busca));
  const podeCriar = nova !== "" && !todas.some((c) => normal(c.nome) === busca);

  // Criada, a busca esvazia e a lista volta inteira, com ela no lugar.
  const criar = () => {
    if (!podeCriar) return;
    acoes.adicionarCategoria(nova);
    setTermo("");
    mostrarAviso(`Categoria ${nova} criada.`);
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
    <div className="tela">
      <CabecalhoDaSecao app={app} secao="Gerenciar categorias" />
      <p className="texto-apoio">
        As categorias das despesas deste conjunto. A despesa sem categoria, ou com uma que foi apagada, fica em Outras.
      </p>
      <div className="formulario">
        <label className="busca">
          <Icone nome="busca" tamanho={22} />
          <input
            type="search"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && criar()}
            placeholder="Busque ou crie uma nova"
            aria-label="Buscar categoria"
          />
        </label>
        {podeCriar && (
          <div className="categorias">
            <button type="button" className="botao--catalogo botao--item botao--item-novo" onClick={criar}>
              <Icone nome="mais" tamanho={16} espessura={2.2} />
              Criar “{nova}”
            </button>
          </div>
        )}
        {visiveis.length > 0 && (
          <ul className="cartao-lista lista-de-categorias" aria-label="Categorias do conjunto">
            {visiveis.map((c) => (
              <LinhaDaCategoria
                key={`${c.chave ?? "outras"}-${c.nome}`}
                categoria={c}
                quantas={despesasNaCategoria(estado, c.chave)}
                aoRenomear={(nome) => renomear(c, nome)}
                aoApagar={() => apagar(c)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
