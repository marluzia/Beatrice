import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Icone from "../componentes/Icone.jsx";
import FiguraDoTotal from "../componentes/FiguraDoTotal.jsx";
import { TituloDoPeriodo, TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import { Anel, Avatar, centavosEmDinheiro, dinheiro, TituloDeSecao, tomDoSaldo } from "../componentes/Interface.jsx";
import { OpcoesDeAdicionar } from "./NovoConjunto.jsx";
import FolhaDeCompartilhar from "./FolhaDeCompartilhar.jsx";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import { ModalDoPeriodo, temPeriodo } from "./Periodo.jsx";
import { colunasDoQuadro, noQuadro } from "../nucleo/lembretes.js";
import { atrasosDe, balancoDasDespesas, hojeISO, nomeDe, quandoFoi, atividadeDe } from "../nucleo/resumo.js";
import { MESES } from "../nucleo/formato.js";
import { entradaNoConjunto } from "../nucleo/movimentos.js";

/** "05/11/2026", de uma data ISO (com ou sem hora). */
const dataCompleta = (iso) => {
  const d = String(iso).slice(0, 10);
  return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
};

/** O selo da linha "Fechar contas": quitado, em andamento, em aberto. */
export function situacaoDoFechamento(resumo) {
  const t = resumo?.transferencias ?? [];
  if (resumo?.acerto?.precisaCeder) return { texto: "falta quem cede", tom: "ouro" };
  if (t.length === 0) return null;
  const feitas = t.filter((x) => x.confirmada).length;
  if (feitas === t.length) return { texto: "quitado", tom: "verde" };
  if (feitas > 0) return { texto: "em andamento", tom: "ouro" };
  return { texto: "em aberto", tom: "ouro" };
}

/** O cabeçalho de toda tela de conjunto: "REPÚBLICA GIRASSOL · FECHAMENTO DE OUTUBRO". */
export function sobrescritoDaTela(app) {
  const { estado, modo, nomeDoConjunto } = app;
  return [nomeDoConjunto, modo.faturas !== false ? `Fechamento de ${MESES[estado.periodo.mes - 1]}` : null];
}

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
        <OpcoesDeAdicionar escuro aoConvidar={(nome) => acoes.adicionarPessoa(nome)} />
        <p className="ajuda-campo">Convidado entra na divisão sem precisar de conta no app.</p>
      </section>

      <TituloDeSecao direita={`${estado.moradores.length} de ${modo.maximoDeMoradores}`}>Membros</TituloDeSecao>

      {estado.moradores.length === 0 ? (
        <p className="vazio-suave">Ninguém ainda. Adicione as pessoas que dividem {modo.palavras.oConjunto}.</p>
      ) : (
        <div className="cartao-lista">
          {estado.moradores.map((m, i) => {
            const nome = nomeDe(estado, m.id);
            const entrou = entradaNoConjunto(estado, m.id);
            const linha = entrou ? `Membro desde ${dataCompleta(entrou)}` : "";
            return (
              <div className="linha-membro" key={m.id}>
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
                      {m.id === estado.admin && <span className="selo-admin">admin</span>}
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
                    {m.id !== estado.admin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          acoes.definirCampoDoConjunto("admin", m.id);
                          setMenu(null);
                        }}
                      >
                        Tornar admin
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

/** A legenda de um anel: só a bolinha da cor e o nome, numa linha (os valores ficam no Financeiro). */
function Legenda({ itens }) {
  return (
    <span className="legenda-do-anel legenda-do-anel--linha">
      {itens.map((i) => (
        <span key={i.rotulo} className="legenda-do-anel__item">
          <i className={`legenda-anel__ponto legenda-anel__ponto--${i.cor}`} aria-hidden="true" />
          <span>{i.rotulo}</span>
        </span>
      ))}
    </span>
  );
}

/** Um painel de saldo do conjunto: tocar leva aos Saldos do Financeiro. */
function PainelDeSaldo({ rotulo, aoAbrir, children }) {
  return (
    <div
      className="cartao-anel cartao-anel--abre"
      role="button"
      tabIndex={0}
      aria-label={rotulo}
      onClick={aoAbrir}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          aoAbrir();
        }
      }}
    >
      {children}
    </div>
  );
}


/**
 * O quadro de fixados do painel, de madeira: os lembretes fixados, cada um num
 * post-it com o título e o nome de quem lançou. O alfinete fica no topo, no
 * centro, e abre o modal de lançar um lembrete já para fixar. O quadro mostra
 * uma fileira só; passou disso, os outros se escondem e, no fim, o botão "…"
 * (no jeito do alfinete) abre o quadro inteiro.
 */
function QuadroDoDia({ app }) {
  const { ir, estado } = app;
  const [aberto, setAberto] = useState(false);
  const todos = noQuadro(estado);
  // O "…" só aparece quando o quadro chega à altura máxima (oito bilhetes, no máximo).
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
      <div className="quadro-do-dia__botoes">
        {!estado.encerrado && <button type="button" className="quadro-do-dia__fixar" onClick={() => app.lancarNaFolha("lembrete", { fixado: true })} aria-label="Fixar um lembrete">
          <Icone nome="pin" tamanho={24} />
        </button>}
        {escondidos > 0 && (
          <button
            type="button"
            className="quadro-do-dia__fixar quadro-do-dia__mais"
            onClick={() => setAberto((v) => !v)}
            aria-expanded={aberto}
            aria-label={aberto ? "Mostrar menos fixados" : "Ver todos fixados"}
          >
            <Icone nome="reticencias" tamanho={22} />
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * O conjunto encerrado (evento ou temporada que fechou as contas): só se vê o
 * que ficou. O administrador pode reativar.
 */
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
      {eu && (!estado.admin || eu === estado.admin) && (
        <button type="button" className="botao botao--fantasma botao--pequeno" onClick={() => acoes.reativarConjunto()}>
          Reativar
        </button>
      )}
    </section>
  );
}

/**
 * As quatro teclas da calculadora do painel: só o símbolo. Lançar e Exportar
 * abrem um modal (o nome é o título dele); Ver vai direto à tela Ver, e
 * Acertar, à seção Acertar do Financeiro.
 */
const TECLAS = [
  { chave: "lancar", nome: "Lançar", icone: "importar" },
  { chave: "ver", nome: "Arquivos", icone: "pasta", direto: (app) => app.ir("ver") },
  { chave: "acertar", nome: "Acertar", icone: "trocar", direto: (app) => app.irParaSecao("analise", { acertar: true }) },
  { chave: "exportar", nome: "Exportar", icone: "exportar" },
];

/**
 * O que cada operação oferece no modal, neste conjunto: cada opção com o
 * ícone, o nome e uma linha que diz o que há nela.
 */
function opcoesDaOperacao(operacao, modo) {
  const comRegistros = modo.faturas !== false || Boolean(modo.equipamentos);
  // Despesas, lembretes, itens e registros têm o mesmo subtítulo em Lançar e em Ver.
  const SUBTITULO = {
    despesas: modo.faturas === false ? "avulsas, por categoria" : "avulsas e cíclicas",
    lembretes: "listas e notas",
    itens: "aparelhos ou equipamentos",
    registros: "uso de itens",
  };
  switch (operacao) {
    case "lancar":
      return [
        { nome: "Despesa", icone: "despesa", subtitulo: SUBTITULO.despesas, folha: "despesa" },
        { nome: "Lembrete", icone: "nota", subtitulo: SUBTITULO.lembretes, folha: "lembrete" },
        ...(comRegistros
          ? [
              { nome: "Item", icone: "itens", subtitulo: SUBTITULO.itens, folha: "item" },
              { nome: "Registro", icone: "registro", subtitulo: SUBTITULO.registros, folha: "registro" },
            ]
          : []),
      ];
    case "exportar":
      return [
        {
          nome: "Relatórios",
          icone: "documento",
          subtitulo: "o rateio, para imprimir ou salvar",
          tela: "fechar",
          params: { passo: "rateio" },
        },
        { nome: "Conjunto", icone: "link", subtitulo: "link ou QR Code para outra pessoa", compartilhar: true },
      ];
    default:
      return [];
  }
}

/**
 * A calculadora do painel: as quatro teclas, só com o símbolo (lançar, ver,
 * acertar e exportar). Tocar numa abre um modal com o nome da operação e as
 * opções dela, uma por linha, de altura fixa.
 */
function CalculadoraDoConjunto({ app, aoCompartilhar }) {
  const { modo, ir } = app;
  // Tocar numa tecla abre o modal com as opções dela; fechar o modal solta a tecla.
  const [operacao, setOperacao] = useState(null);
  const tecla = TECLAS.find((t) => t.chave === operacao) ?? null;
  const opcoes = operacao ? opcoesDaOperacao(operacao, modo) : [];
  // O modal tem altura fixa: a da operação com mais opções neste conjunto.
  const linhas = Math.max(...TECLAS.filter((t) => !t.direto).map((t) => opcoesDaOperacao(t.chave, modo).length));
  const fechar = useCallback(() => setOperacao(null), []);
  // Com o modal aberto, a barra de baixo some (como nos modais de lançar).
  const { esconderBarra } = app;
  useEffect(() => {
    esconderBarra?.(Boolean(operacao));
  }, [operacao, esconderBarra]);
  useEffect(() => () => esconderBarra?.(false), [esconderBarra]);
  const escolher = (o) => {
    setOperacao(null);
    if (o.compartilhar) aoCompartilhar();
    else if (o.folha) app.lancarNaFolha(o.folha);
    else ir(o.tela, o.params ?? {});
  };
  return (
    <section className="calculadora-do-conjunto" aria-label="Operações do conjunto">
      <div className="calculadora-do-conjunto__teclas">
        {TECLAS.filter((t) => !(app.estado.encerrado && t.chave === "lancar")).map((t) => (
          <button
            key={t.chave}
            type="button"
            className={`calculadora-do-conjunto__tecla ${operacao === t.chave ? "calculadora-do-conjunto__tecla--ativa" : ""}`}
            aria-label={t.nome}
            aria-haspopup={t.direto ? undefined : "dialog"}
            aria-expanded={t.direto ? undefined : operacao === t.chave}
            onClick={() => {
              if (t.direto) return t.direto(app);
              // No evento e na temporada, Lançar vai direto ao modal de lançar despesa.
              if (t.chave === "lancar" && modo.faturas === false) return app.lancarNaFolha("despesa");
              setOperacao(t.chave);
            }}
          >
            <Icone nome={t.icone} tamanho={26} />
          </button>
        ))}
      </div>
      {tecla &&
        createPortal(
          <FolhaDeLancamento titulo={tecla.nome} aoFechar={fechar} classe="folha--operacoes">
            <div className="calculadora-do-conjunto__opcoes" style={{ "--linhas-do-visor": linhas }}>
              {opcoes.map((o) => (
                <button
                  key={o.nome}
                  type="button"
                  className="calculadora-do-conjunto__opcao"
                  aria-label={o.nome}
                  onClick={() => escolher(o)}
                >
                  <span className="calculadora-do-conjunto__icone" aria-hidden="true">
                    <Icone nome={o.icone} tamanho={20} />
                  </span>
                  <span className="calculadora-do-conjunto__textos" aria-hidden="true">
                    <strong>{o.nome}</strong>
                    <span>{o.subtitulo}</span>
                  </span>
                  <Icone nome="seta" tamanho={18} />
                </button>
              ))}
            </div>
          </FolhaDeLancamento>,
          document.body,
        )}
    </section>
  );
}

/**
 * O painel de um conjunto, de cima para baixo: o cabeçalho (o nome e os
 * membros; tocar abre Configurar), o menu de cima (Painel, Financeiro, Agenda,
 * Pessoas), o quadro de madeira com o que é de hoje, os dois saldos, a
 * calculadora das operações e o Recente.
 */
export default function Hub({ app }) {
  const { estado, resultado, resumo, eu, ir } = app;
  const [compartilhando, setCompartilhando] = useState(false);
  const [menu, setMenu] = useState(false);
  // A engrenagem ao lado do Mês/Ano abre Configurar período (como no Financeiro).
  const [configurandoPeriodo, setConfigurandoPeriodo] = useState(false);
  const { esconderBarra } = app;
  useEffect(() => {
    if (!configurandoPeriodo) return undefined;
    esconderBarra?.(true);
    return () => esconderBarra?.(false);
  }, [configurandoPeriodo, esconderBarra]);
  const hoje = hojeISO();
  const abrirSaldos = () => app.irParaSecao("analise", { saldos: true });

  const aberto = (resumo?.aberto ?? 0) / 100;
  const tom = eu ? tomDoSaldo(aberto) : "zero";

  const atividade = atividadeDe(estado, { resultado });
  const recentes = atividade.slice(0, 5);

  // O total: o que está em aberto (amarelo) e o que já foi pago (verde-água).
  // Quando tudo foi pago e o acerto entre vocês terminou, preto.
  const balanco = balancoDasDespesas(estado, resultado, hoje);
  // O total é o do período vigente: as despesas na conta, pagas e em aberto.
  const total = balanco.pago + balanco.aberto;
  const acertoFeito = !resumo?.acerto?.precisaCeder && (resumo?.transferencias ?? []).every((t) => t.confirmada);
  const quitado = balanco.aberto < 0.005 && balanco.pago > 0 && acertoFeito;
  const partesDoTotal = quitado
    ? [{ valor: 1, cor: "var(--tinta)" }]
    : [
        { valor: balanco.pago, cor: "var(--agua)" },
        { valor: balanco.aberto, cor: "var(--ouro)" },
      ];

  return (
    <div className="tela">
      <TopoDoConjunto app={app} atual="hub" menuAberto={menu} aoAbrirMenu={() => setMenu((v) => !v)} />

      {estado.encerrado && <AvisoDeEncerrado app={app} />}
      {configurandoPeriodo && <ModalDoPeriodo app={app} aoFechar={() => setConfigurandoPeriodo(false)} />}

      {temPeriodo(app.modo) && (
        <TituloDoPeriodo periodo={estado.periodo} aoConfigurar={() => setConfigurandoPeriodo(true)} rotuloDoBotao="Configurar período" />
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
                ir("historico");
              }}
            >
              <Icone nome="relogio" tamanho={20} /> Histórico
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
          </div>
        </div>
      )}

      <div className="aneis">
        <PainelDeSaldo rotulo="Total do conjunto" aoAbrir={abrirSaldos}>
          <FiguraDoTotal tamanho={140} pessoas={estado.moradores.length} partes={partesDoTotal}>
            <span className="rotulo">Total</span>
          </FiguraDoTotal>
          <strong className="valor-anel">{dinheiro(total)}</strong>
          <Legenda
            itens={[
              { cor: "agua", rotulo: "pago", valor: balanco.pago },
              { cor: "ouro", rotulo: "aberto", valor: balanco.aberto },
            ]}
          />
        </PainelDeSaldo>
        <PainelDeSaldo rotulo="Meu saldo" aoAbrir={abrirSaldos}>
          <Anel
            tamanho={140}
            partes={
              eu
                ? [
                    { valor: resumo.aPagar, cor: "var(--vermelho)" },
                    { valor: resumo.aReceber, cor: "var(--verde)" },
                  ]
                : [{ valor: 1, cor: "var(--tinta)" }]
            }
          >
            <span className="rotulo">Meu saldo</span>
          </Anel>
          <strong className={`valor-anel valor--${tom}`}>{eu ? centavosEmDinheiro(resumo.aberto, { sinal: true }) : "—"}</strong>
          {eu ? (
            <Legenda
              itens={[
                {
                  cor: "vermelho",
                  rotulo: "pagar",
                  valor: resumo.aPagar / 100,
                },
                {
                  cor: "verde",
                  rotulo: "receber",
                  valor: resumo.aReceber / 100,
                },
              ]}
            />
          ) : (
            <button
              type="button"
              className="cartao-anel__nota link-sublinhado"
              onClick={(e) => {
                e.stopPropagation();
                app.irParaSecao("pessoas");
              }}
            >
              Quem é você aqui?
            </button>
          )}
        </PainelDeSaldo>
      </div>

      <CalculadoraDoConjunto app={app} aoCompartilhar={() => setCompartilhando(true)} />

      <QuadroDoDia app={app} />

      {recentes.length > 0 && (
        <section className="recente" aria-label="Recente">
          <h2 className="recente__titulo">Recente</h2>
          {recentes.map((r, i) => (
            <button
              key={`${r.quando}-${i}`}
              type="button"
              className="faixa-aviso"
              onClick={() => (r.ref ? ir("lancamento", r.ref) : ir("historico"))}
            >
              <span className={`ponto-atividade ponto-atividade--${r.tipo}`} aria-hidden="true" />
              <span className="faixa-aviso__duas">
                <strong>{r.texto}</strong>
                <span>
                  {quandoFoi(r.quando, hoje)}
                  {r.tipo === "despesa" && r.regra ? ` · ${r.regra}${r.regra === "igual" ? ` entre ${r.participantes}` : ""}` : ""}
                </span>
              </span>
              {r.valor > 0 && <strong className="faixa-aviso__valor">{dinheiro(r.valor)}</strong>}
            </button>
          ))}
          {atividade.length > recentes.length && (
            <button type="button" className="link-mono link-mono--centro" onClick={() => ir("historico")}>
              mostrar mais
            </button>
          )}
        </section>
      )}

      {!eu && estado.moradores.length > 0 && (
        <p className="nota-tipo">Para ver o seu saldo, diga quem é você: em Pessoas, toque nos três pontinhos e escolha “Sou eu”.</p>
      )}

      {compartilhando && <FolhaDeCompartilhar app={app} aoFechar={() => setCompartilhando(false)} />}
    </div>
  );
}
