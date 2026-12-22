import PerguntaDeCeder from "../componentes/PerguntaDeCeder.jsx";
import { ModalDoUsoComum, temUsoComum } from "../passos/UsoComum.jsx";
import { mesDoRelatorio } from "../nucleo/retrato.js";
import { temVariosRelatorios } from "./Relatorios.jsx";
import { administra, adminsDe } from "../nucleo/autoria.js";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Icone from "../componentes/Icone.jsx";
import { ApresentacaoDa } from "../componentes/Apresentacao.jsx";
import FiguraDoTotal from "../componentes/FiguraDoTotal.jsx";
import { souAdmin, TituloDoPeriodo, TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import { Anel, Avatar, centavosEmDinheiro, dinheiro, TituloDeSecao, tomDoSaldo } from "../componentes/Interface.jsx";
import { OpcoesDeAdicionar } from "./NovoConjunto.jsx";
import FolhaDeCompartilhar from "./FolhaDeCompartilhar.jsx";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import { temPeriodo } from "../nucleo/modos.js";
import { ModalDoPeriodo } from "./Periodo.jsx";
import { colunasDoQuadro, noQuadro } from "../nucleo/lembretes.js";
import { balancoDasDespesas, hojeISO, nomeDe } from "../nucleo/resumo.js";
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
      {administra(estado, eu) && (
        <button type="button" className="botao botao--fantasma botao--pequeno" onClick={() => acoes.reativarConjunto()}>
          Reativar
        </button>
      )}
    </section>
  );
}

/**
 * As quatro teclas do painel, numa fileira: o símbolo e o nome embaixo.
 * Lançar, Catalogar e Consultar abrem um modal (o nome é o título dele);
 * Acertar vai direto à seção Acertar do Financeiro.
 */
const TECLAS = [
  { chave: "acertar", nome: "Acertar", icone: "acertar", direto: (app) => app.irParaSecao("analise", { acertar: true }) },
  { chave: "lancar", nome: "Lançar", icone: "importar" },
  { chave: "catalogar", nome: "Catalogar", icone: "rotulo" },
  { chave: "ver", nome: "Consultar", icone: "pasta" },
];

/**
 * O que cada operação oferece no modal, neste conjunto: cada opção com o
 * ícone, o nome e uma linha que diz o que há nela.
 */
function opcoesDaOperacao(operacao, modo, estado) {
  const comRegistros = modo.faturas !== false || Boolean(modo.equipamentos);
  // Despesas, lembretes, itens e registros têm o mesmo subtítulo em Lançar, Catalogar e Consultar.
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
        ...(comRegistros ? [{ nome: "Registro", icone: "registro", subtitulo: SUBTITULO.registros, folha: "registro" }] : []),
      ];
    // Catalogar: o que o conjunto tem para usar nos lançamentos. Itens, só onde há registros de uso.
    case "catalogar":
      return [
        ...(comRegistros ? [{ nome: "Itens", icone: "itens", subtitulo: SUBTITULO.itens, tela: "itens" }] : []),
        { nome: "Categorias", icone: "rotulo", subtitulo: "as das despesas do conjunto", tela: "categorias" },
      ];
    // Consultar: o que foi lançado, os relatórios e o histórico.
    case "ver":
      return [
        { nome: "Despesas", icone: "despesa", subtitulo: SUBTITULO.despesas, tela: "ver", params: { simbolo: "despesas" } },
        { nome: "Lembretes", icone: "nota", subtitulo: SUBTITULO.lembretes, tela: "ver", params: { simbolo: "lembretes" } },
        ...(comRegistros
          ? [{ nome: "Registros", icone: "registro", subtitulo: SUBTITULO.registros, tela: "ver", params: { simbolo: "registros" } }]
          : []),
        {
          nome: temVariosRelatorios(estado, modo) ? "Relatórios" : "Relatório",
          icone: "documento",
          subtitulo: "a consolidação do conjunto",
          tela: "relatorios",
        },
        { nome: "Histórico", icone: "relogio", subtitulo: "tudo o que aconteceu no conjunto", tela: "historico" },
      ];
    default:
      return [];
  }
}

/**
 * A calculadora do painel: as quatro teclas, só com o símbolo (lançar,
 * acertar, catalogar e consultar). Tocar numa abre um modal com o nome da operação e as
 * opções dela, uma por linha, de altura fixa. `operacaoInicial` abre o painel
 * já com um modal: é assim que o voltar de uma tela de Consultar ou Catalogar cai de novo no modal.
 */
function CalculadoraDoConjunto({ app, operacaoInicial = null }) {
  const { modo, estado, ir, trocar } = app;
  // Tocar numa tecla abre o modal com as opções dela; fechar o modal solta a tecla.
  const [operacao, setOperacao] = useState(operacaoInicial);
  const tecla = TECLAS.find((t) => t.chave === operacao) ?? null;
  const opcoes = operacao ? opcoesDaOperacao(operacao, modo, estado) : [];
  // O modal tem altura fixa: a da operação com mais opções neste conjunto.
  const linhas = Math.max(...TECLAS.filter((t) => !t.direto).map((t) => opcoesDaOperacao(t.chave, modo, estado).length));
  const fechar = useCallback(() => {
    setOperacao(null);
    // Fechado, o modal de uma consulta não reabre quando se voltar ao painel.
    if (operacaoInicial) trocar("hub");
  }, [operacaoInicial, trocar]);
  // Com o modal aberto, a barra de baixo some (como nos modais de lançar).
  const { esconderBarra } = app;
  useEffect(() => {
    esconderBarra?.(Boolean(operacao));
  }, [operacao, esconderBarra]);
  useEffect(() => () => esconderBarra?.(false), [esconderBarra]);
  const escolher = (o) => {
    fechar();
    if (o.folha) app.lancarNaFolha(o.folha);
    else {
      // O voltar da tela cai no painel com o mesmo modal aberto.
      trocar("hub", { operacao });
      ir(o.tela, o.params ?? {});
    }
  };
  return (
    <section className="calculadora-do-conjunto" aria-label="Operações do conjunto">
      <div className="calculadora-do-conjunto__teclas">
        {TECLAS.filter((t) => !(app.estado.encerrado && t.chave === "lancar")).map((t) => (
          <button
            key={t.chave}
            type="button"
            className={`calculadora-do-conjunto__tecla ${operacao === t.chave ? "calculadora-do-conjunto__tecla--ativa" : ""}`}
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
            <span className="calculadora-do-conjunto__nome">{t.nome}</span>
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
 * Pessoas), o mês do período, os dois saldos, as seis teclas das operações
 * e os Lembretes, no quadro de madeira.
 */
export default function Hub({ app, rota }) {
  const { estado, resultado, resumo, eu, ir } = app;
  const [compartilhando, setCompartilhando] = useState(false);
  const [menu, setMenu] = useState(false);
  // O lápis ao lado do Mês/Ano (só do admin) abre Configurar período (como no Financeiro).
  const [configurandoPeriodo, setConfigurandoPeriodo] = useState(false);
  const [regua, setRegua] = useState(false);
  const { esconderBarra } = app;
  useEffect(() => {
    if (!configurandoPeriodo) return undefined;
    esconderBarra?.(true);
    return () => esconderBarra?.(false);
  }, [configurandoPeriodo, esconderBarra]);
  const hoje = hojeISO();
  const abrirSaldos = () => app.irParaSecao("analise");

  const aberto = (resumo?.aberto ?? 0) / 100;
  const tom = eu ? tomDoSaldo(aberto) : "zero";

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
      <PerguntaDeCeder estado={estado} eu={eu} id={app.idDoConjunto} nome={app.nomeDoConjunto} acoes={app.acoes} />
      {regua && <ModalDoUsoComum app={app} aoFechar={() => setRegua(false)} />}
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
                ir("historico");
              }}
            >
              <Icone nome="relogio" tamanho={20} /> Histórico
            </button>
            {temUsoComum(estado) && (
              <button
                type="button"
                role="menuitem"
                className="menu-pontos__item"
                onClick={() => {
                  setMenu(false);
                  setRegua(true);
                }}
              >
                <Icone nome="regua" tamanho={20} /> Régua do uso comum
              </button>
            )}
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
              { cor: "ouro", rotulo: "pendente", valor: balanco.aberto },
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

      <CalculadoraDoConjunto app={app} operacaoInicial={rota?.operacao ?? null} />

      <TituloDeSecao>Lembretes</TituloDeSecao>
      <QuadroDoDia app={app} />

      {!eu && estado.moradores.length > 0 && (
        <p className="nota-tipo">Para ver o seu saldo, diga quem é você: em Pessoas, toque nos três pontinhos e escolha “Sou eu”.</p>
      )}

      {compartilhando && <FolhaDeCompartilhar app={app} aoFechar={() => setCompartilhando(false)} />}

      <ApresentacaoDa secao="hub" surgirIA={app.surgirIA} />
    </div>
  );
}
