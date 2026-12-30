import PerguntaDeCeder from "../componentes/PerguntaDeCeder.jsx";
import { mesDoRelatorio } from "../nucleo/retrato.js";
import { administra, adminsDe } from "../nucleo/autoria.js";
import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { ApresentacaoDa } from "../componentes/Apresentacao.jsx";
import { souAdmin, TituloDoPeriodo, TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import { Avatar, TituloDeSecao } from "../componentes/Interface.jsx";
import { OpcoesDeAdicionar } from "./NovoConjunto.jsx";
import FolhaDeCompartilhar from "./FolhaDeCompartilhar.jsx";
import { temPeriodo } from "../nucleo/modos.js";
import PastaDoPainel from "./PastaDoPainel.jsx";
import { ModalDoPeriodo } from "./Periodo.jsx";
import { colunasDoQuadro, noQuadro } from "../nucleo/lembretes.js";
import { nomeDe } from "../nucleo/resumo.js";
import { entradaNoConjunto } from "../nucleo/movimentos.js";

/** "05/11/2026", de uma data ISO (com ou sem hora). */
const dataCompleta = (iso) => {
  const d = String(iso).slice(0, 10);
  return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
};

export function Membros({ app }) {
  const { estado, modo, acoes, eu } = app;
  const [menu, setMenu] = useState(null);
  const [editando, setEditando] = useState(null);
  const [texto, setTexto] = useState("");

  return (
    <>
      <section className="cartao-adicionar">
        <h3>
          <Icone nome="mais" tamanho={22} espessura={2} /> Adicionar pessoa
        </h3>
        <OpcoesDeAdicionar aoConvidar={(nome) => acoes.adicionarPessoa(nome)} />
        <p className="ajuda-campo">Convidado entra na divisão sem precisar de conta no app.</p>
      </section>

      <TituloDeSecao direita={`${estado.moradores.length} de ${modo.maximoDeMoradores}`}>Membros</TituloDeSecao>

      {estado.moradores.length === 0 ? (
        <p className="vazio-suave">Ninguém ainda. Adicione as pessoas que dividem {modo.palavras.oConjunto}.</p>
      ) : (
        // A caixa dos membros deixa o menu dos três pontos sair dela, por cima.
        <div className="cartao-lista cartao-lista--com-menu">
          {estado.moradores.map((m, i) => {
            const nome = nomeDe(estado, m.id);
            const entrou = entradaNoConjunto(estado, m.id);
            const linha = entrou ? `Membro desde ${dataCompleta(entrou)}` : "";
            return (
              <div className={`linha-membro ${menu === m.id ? "linha-membro--com-menu" : ""}`} key={m.id}>
                <Avatar nome={nome} indice={i} />
                <div className="linha-membro__textos">
                  {editando === m.id ? (
                    <input
                      className="caixa caixa--texto caixa--compacta"
                      value={texto}
                      autoFocus
                      onChange={(e) => setTexto(e.target.value)}
                      onBlur={() => {
                        acoes.editarMorador(m.id, "nome", texto.trim());
                        setEditando(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                      aria-label="Nome"
                    />
                  ) : (
                    <strong>
                      {nome}
                      {m.id === eu && <span className="voce"> (você)</span>}
                      {adminsDe(estado).includes(m.id) && <span className="selo-admin">admin</span>}
                    </strong>
                  )}
                  {linha && <span>{linha}</span>}
                </div>
                <button
                  type="button"
                  className="icone-botao"
                  aria-label={`Opções de ${nome}`}
                  aria-expanded={menu === m.id}
                  onClick={() => setMenu(menu === m.id ? null : m.id)}
                >
                  <Icone nome="pontos" tamanho={22} />
                </button>
                {menu === m.id && (
                  <div className="menu-flutuante" role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setTexto(m.nome);
                        setEditando(m.id);
                        setMenu(null);
                      }}
                    >
                      Renomear
                    </button>
                    {m.id !== eu && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          acoes.definirVoce(m.id);
                          setMenu(null);
                        }}
                      >
                        Sou eu
                      </button>
                    )}
                    {/* Pode haver mais de um admin; o único que resta não deixa de ser. */}
                    {(!adminsDe(estado).includes(m.id) || adminsDe(estado).length > 1) && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          acoes.definirAdmin(m.id, !adminsDe(estado).includes(m.id));
                          setMenu(null);
                        }}
                      >
                        {adminsDe(estado).includes(m.id) ? "Remover admin" : "Tornar admin"}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="menu-flutuante__perigo"
                      onClick={() => {
                        setMenu(null);
                        if (
                          window.confirm(`Tirar ${nome} de ${modo.palavras.oConjunto}? As despesas pagas por ${nome} ficam sem pagador.`)
                        ) {
                          acoes.removerPessoa(m.id);
                        }
                      }}
                    >
                      Remover
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function QuadroDoDia({ app }) {
  const { ir, estado } = app;
  const [aberto, setAberto] = useState(false);
  const todos = noQuadro(estado);
  const { escondidos } = colunasDoQuadro(todos, false);
  const { colunas } = colunasDoQuadro(todos, aberto);
  return (
    <section className={`quadro-do-dia ${todos.length === 0 ? "quadro-do-dia--vazio" : ""}`} aria-label="Fixados">
      {todos.length > 0 && (
        <div className="quadro-do-dia__lista">
          {colunas.map((coluna, i) => (
            <ul key={i} className="quadro-do-dia__coluna">
              {coluna.map((b) => (
                <li key={b.chave}>
                  <button type="button" className={`post-it post-it--no-quadro post-it--${b.cor}`} onClick={() => ir("lancamento", b.ref)}>
                    {b.detalhe && <span className="post-it__detalhe">{b.detalhe}</span>}
                    <strong className="post-it__titulo">{b.titulo}</strong>
                    {b.por && <span className="post-it__autor">{nomeDe(estado, b.por)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </div>
      )}
      {todos.length === 0 && <p className="quadro-do-dia__vazio">Nenhum lembrete fixado</p>}
      {escondidos > 0 && (
        <div className="quadro-do-dia__botoes">
          <button
            type="button"
            className="quadro-do-dia__mais"
            onClick={() => setAberto((v) => !v)}
            aria-expanded={aberto}
            aria-label={aberto ? "Mostrar menos fixados" : "Ver todos fixados"}
          >
            <Icone nome="reticencias" tamanho={22} />
          </button>
        </div>
      )}
    </section>
  );
}

function AvisoDeEncerrado({ app }) {
  const { estado, modo, eu, acoes } = app;
  const quando = estado.encerrado.em.slice(0, 10);
  const nome = modo.chave === "temporada" ? "Temporada encerrada" : "Evento encerrado";
  return (
    <section className="aviso-encerrado" role="status" aria-label="Conjunto encerrado">
      <strong>
        {nome} em {quando.slice(8, 10)}/{quando.slice(5, 7)}
      </strong>
      <span>Dá para ver o histórico, os arquivos, as transferências e as despesas pendentes. Só o administrador reativa.</span>
      {administra(estado, eu) && (
        <button type="button" className="botao botao--fantasma botao--pequeno" onClick={() => acoes.reativarConjunto()}>
          Reativar
        </button>
      )}
    </section>
  );
}

export default function Hub({ app, rota }) {
  const { estado, eu, ir } = app;
  const [compartilhando, setCompartilhando] = useState(false);
  const [menu, setMenu] = useState(false);
  const [configurandoPeriodo, setConfigurandoPeriodo] = useState(false);

  return (
    <div className="tela tela--painel">
      <TopoDoConjunto app={app} atual="hub" menuAberto={menu} aoAbrirMenu={() => setMenu((v) => !v)} />

      {estado.encerrado && <AvisoDeEncerrado app={app} />}
      <PerguntaDeCeder estado={estado} eu={eu} id={app.idDoConjunto} nome={app.nomeDoConjunto} acoes={app.acoes} />
      {configurandoPeriodo && <ModalDoPeriodo app={app} aoFechar={() => setConfigurandoPeriodo(false)} />}

      {temPeriodo(app.modo) && (
        <TituloDoPeriodo
          periodo={mesDoRelatorio(estado)}
          aoConfigurar={() => setConfigurandoPeriodo(true)}
          rotuloDoBotao="Configurar período"
          podeEditar={souAdmin(app)}
        />
      )}

      {menu && (
        <div className="menu-pontos__fundo" onClick={() => setMenu(false)}>
          <div className="menu-pontos" role="menu" aria-label="Mais opções" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              role="menuitem"
              className="menu-pontos__item"
              onClick={() => {
                setMenu(false);
                setCompartilhando(true);
              }}
            >
              <Icone nome="enviar" tamanho={20} /> Compartilhar
            </button>
            <button
              type="button"
              role="menuitem"
              className="menu-pontos__item"
              onClick={() => {
                setMenu(false);
                ir("configurar");
              }}
            >
              <Icone nome="engrenagem" tamanho={20} /> Configurar conjunto
            </button>
            <button
              type="button"
              role="menuitem"
              className="menu-pontos__item"
              onClick={() => {
                setMenu(false);
                ir("historico");
              }}
            >
              <Icone nome="relogio" tamanho={20} /> Histórico
            </button>
          </div>
        </div>
      )}

      <PastaDoPainel app={app} rota={rota} />

      <TituloDeSecao
        acao={
          !estado.encerrado && (
            <button type="button" className="titulo-secao__acao" onClick={() => app.lancarNaFolha("lembrete", { fixado: true })} aria-label="Lançar lembrete">
              <Icone nome="pin" tamanho={20} />
            </button>
          )
        }
        direita="Ver todos"
        aoClicarDireita={() => ir("ver", { simbolo: "lembretes" })}
      >
        Lembretes
      </TituloDeSecao>
      <QuadroDoDia app={app} />

      {!eu && estado.moradores.length > 0 && (
        <p className="nota-tipo">Para ver o seu saldo, diga quem é você: em Pessoas, toque nos três pontinhos e escolha “Sou eu”.</p>
      )}

      {compartilhando && <FolhaDeCompartilhar app={app} aoFechar={() => setCompartilhando(false)} />}

      <ApresentacaoDa secao="hub" surgirIA={app.surgirIA} />
    </div>
  );
}
