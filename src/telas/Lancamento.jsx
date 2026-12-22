import { ouOsAdmins } from "./comum.js";
import { NOME_DA_REGRA_DO_CICLO } from "./LancarDespesa.jsx";
import { dataAgendada, notaDoRegistro, registrosDaNota, tituloDoLembrete } from "../nucleo/lembretes.js";
import { useEffect, useState } from "react";
import { FolhaDeExportar } from "../componentes/ExportarRelatorio.jsx";
import Icone from "../componentes/Icone.jsx";
import Segmentado from "../componentes/Segmentado.jsx";
import { MarcaComLapis } from "../componentes/EscolhaComLapis.jsx";
import { Avatar, dinheiro, LinhaDeMenu, mostrarAviso } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { adminsDe, autoriaDe, podeEditar, temRegistroFechado } from "../nucleo/autoria.js";
import { ehEquipamento } from "../nucleo/catalogo.js";
import { descricaoDoItem } from "../nucleo/descricaoDoItem.js";
import { registrosDe } from "../nucleo/adaptador.js";
import { ultimoDiaDaJanela } from "../nucleo/agenda/datas.js";
import { categoriaDoItem, rotuloDaCategoria } from "../nucleo/categorias.js";
import { divisaoDoCiclo, quemPagouAFatura, RECURSOS, unidadeDoRecurso } from "../nucleo/ciclos.js";
import { num, reais } from "../nucleo/formato.js";
import { foraDaConta } from "../nucleo/naConta.js";
import {
  curta,
  hojeISO,
  listaEmFrase,
  nomeDaRegra,
  nomeDe,
  O_QUE_FOI_EDITADO,
  PALAVRA_DO_USO,
  STATUS_DA_DESPESA,
  statusDaDespesa,
  todasAsDespesas,
  valorDeclarado,
} from "../nucleo/resumo.js";
import { arquivoDoRecibo, montarRecibo } from "../nucleo/recibo.js";
import { totalDaFatura } from "../nucleo/traducao/fatura.js";
import { pagaSozinho } from "../componentes/TecladoDeDivisao.jsx";
import { centavosQueSobram, divisaoDaDespesa, quemNotificar } from "../nucleo/divisaoDaDespesa.js";

/** "Bia (1 centavo)": quem cedeu o centavo que a divisão desta despesa não fecha. */
function quemCedeNaDespesa(estado, item, pessoa) {
  if (typeof item.quemCede !== "string") return null;
  const semEla = { ...estado, itens: (estado.itens ?? []).filter((i) => i.id !== item.id) };
  const n = Math.abs(centavosQueSobram(semEla, item).sobra);
  if (n === 0) return null;
  return `${pessoa(item.quemCede)} (${n} ${n === 1 ? "centavo" : "centavos"})`;
}

const NOME_DO_TIPO = {
  avulsa: "Despesa avulsa",
  ciclica: "Despesa cíclica",
  registro: "Registro de uso",
  lembrete: "Lembrete",
  item: "Item",
  edicao: "Edição",
};

/** "04/11/2026, 10:20", no fuso de quem olha. */
export function momento(iso) {
  if (!iso) return null;
  if (iso.length <= 10) return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** Uma linha da ficha: o rótulo à esquerda, o dado à direita. */
function Dado({ rotulo, children }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="ficha__linha">
      <span className="ficha__rotulo">{rotulo}</span>
      <span className="ficha__dado">{children}</span>
    </div>
  );
}

/** Encontra o lançamento da rota no conjunto, com tudo o que a ficha mostra. */
export function acharLancamento(app, rota) {
  const { estado, resultado } = app;
  const hoje = hojeISO();
  const pessoa = (id) => (id ? nomeDe(estado, id) : null);

  if (rota.tipo === "avulsa") {
    const item = estado.itens.find((i) => i.id === rota.id);
    if (!item) return null;
    const valor = resultado?.itens?.find((x) => x.id === item.id)?.custoTotal ?? valorDeclarado(item);
    return {
      original: item,
      nome: item.nome?.trim() || "Despesa",
      valor,
      status: statusDaDespesa(item, hoje),
      fora: foraDaConta(estado).itens.has(item.id),
      duplicavel: true,
      dados: [
        ["Categoria", rotuloDaCategoria(categoriaDoItem(estado, item))],
        ["Quem paga", item.pagoPor ? pessoa(item.pagoPor) : "ninguém ainda"],
        ["Como divide", pagaSozinho(item.pagoPor, item.participantes) ? "único" : nomeDaRegra(item.rateio)],
        ["Quem cede", quemCedeNaDespesa(estado, item, pessoa)],
        [
          "Data agendada",
          item.data
            ? item.ate && item.ate > item.data
              ? `${curta(item.data)} a ${curta(item.ate)}`
              : momento(item.data)
            : item.criadoEm
              ? `${momento(item.criadoEm.slice(0, 10))} (a do lançamento)`
              : null,
        ],
        ["Vencimento", item.vencimento ? momento(item.vencimento) : "sem vencimento"],
      ],
    };
  }

  // Um item do catálogo do conjunto: as características dele, sem valor nem divisão.
  if (rota.tipo === "item") {
    const item = estado.itens.find((i) => i.id === rota.id);
    if (!item) return null;
    const registros = registrosDe(item).length;
    return {
      original: item,
      nome: item.nome?.trim() || "Item",
      duplicavel: true,
      registros,
      dados: [
        ["Tipo", ehEquipamento(item) ? "avulso" : "cíclico"],
        ...descricaoDoItem(estado, item),
        ["Registros", registros === 0 ? "nenhum ainda" : String(registros)],
      ],
    };
  }

  if (rota.tipo === "ciclica") {
    const c = (estado.ciclos ?? []).find((x) => x.id === rota.id);
    if (!c) return null;
    const medido = Boolean(RECURSOS[c.recurso]);
    const consumo = (c.linhas ?? []).filter((l) => l.comportamento === "consumo").reduce((s, l) => s + num(l.quantidade), 0);
    return {
      original: c,
      nome: c.nome || "Conta",
      valor: totalDaFatura(c),
      status: statusDaDespesa({ ...c, pagoPor: quemPagouAFatura(c) }, hoje),
      fora: foraDaConta(estado).ciclos.has(c.id),
      duplicavel: false,
      dados: [
        ["Quem paga", c.pagoPor ? `${pessoa(c.pagoPor)}${c.pagoEm ? `, em ${momento(c.pagoEm.slice(0, 10))}` : quemPagouAFatura(c) ? "" : ", ainda não pagou"}` : "ninguém ainda"],
        ["Consumo", medido && consumo > 0 ? `${reais(consumo).replace(",00", "")} ${unidadeDoRecurso(c.recurso)}` : null],
        [
          "Como divide",
          divisaoDoCiclo(c) === "registros"
            ? medido
              ? "registros + régua: pelos itens; o resto pela régua do uso comum"
              : "registros + régua: pela régua do uso comum"
            : `calculadora: ${NOME_DA_REGRA_DO_CICLO[c.rateio] ?? "igual"}`,
        ],
        ["Leitura do ciclo", c.janela ? `${curta(c.janela.de)} a ${curta(ultimoDiaDaJanela(c.janela))}` : null],
        ["Vencimento", c.vencimento ? momento(c.vencimento) : null],
      ],
    };
  }

  if (rota.tipo === "registro") {
    const item = estado.itens.find((i) => i.id === rota.item);
    const r = item ? registrosDe(item).find((x) => x.id === rota.id) : null;
    if (!r) return null;
    const valor = todasAsDespesas(estado, resultado, hoje).find((d) => d.tipo === "registrada" && d.registro?.id === r.id)?.valor ?? 0;
    const q = num(r.quantidade) || 1;
    const vinculado = notaDoRegistro(estado, r);
    return {
      original: r,
      item,
      nome: item.nome?.trim() || "Uso",
      valor,
      duplicavel: true,
      dados: [
        ["Quanto", PALAVRA_DO_USO(item, q)],
        ["Quem divide", listaEmFrase((r.participantes ?? []).map(pessoa))],
        ["Quando foi", momento(r.data)],
        ["Lembrete vinculado", vinculado ? `${tituloDoLembrete(vinculado)}${autoriaDe(vinculado).por ? ` · ${nomeDe(estado, autoriaDe(vinculado).por)}` : ""}` : null],
      ],
    };
  }

  if (rota.tipo === "lembrete") {
    const l = (estado.lembretes ?? []).find((x) => x.id === rota.id);
    if (!l) return null;
    const feitos = (l.itens ?? []).filter((x) => x.feito).length;
    return {
      original: l,
      nome: l.tipo === "lista" ? l.titulo || "Lista sem nome" : "Nota",
      duplicavel: true,
      dados: [
        ["Tipo", l.tipo === "lista" ? `lista · ${feitos} de ${(l.itens ?? []).length} feitos` : "nota"],
        ["Data agendada", momento(dataAgendada(l))],
        ["Pessoas marcadas", (l.pessoas ?? []).length ? listaEmFrase(l.pessoas.map((id) => nomeDe(estado, id))) : "o grupo todo"],
        ["Registros vinculados", registrosDaNota(estado, l.id).map(({ item, registro }) => `${item.nome} · ${momento(registro.data)}`).join("; ") || null],
      ],
    };
  }
  if (rota.tipo === "edicao") {
    const ed = (estado.edicoes ?? []).find((x) => x.id === rota.id);
    if (!ed) return null;
    return {
      original: ed,
      nome: `Edição de ${ed.nome?.trim() || "um lançamento"}`,
      duplicavel: false,
      editavel: false,
      dados: [["O que foi editado", `${O_QUE_FOI_EDITADO[ed.ref?.tipo] ?? ""}${ed.nome || ""}`.trim()]],
    };
  }

  return null;
}

/** O nome de uma pessoa, com "(você)" quando é você. */
const quem = (estado, id, eu) => `${nomeDe(estado, id)}${id === eu ? " (você)" : ""}`;

/** Quanto tempo a caixa "Marcar como paga por mim" fica depois de marcada, para desfazer. */
export const SEGUNDOS_PARA_DESFAZER = 5;

/** Você primeiro: a lista começa pelo que é seu. */
export const vocePrimeiro = (lista, eu, envolve) =>
  eu ? [...lista.filter((x) => envolve(x)), ...lista.filter((x) => !envolve(x))] : lista;

/** A parte de cada um: o ícone da pessoa, o nome e o valor. A sua vem no topo, destacada. */
function DivisaoDoCusto({ estado, divisao, eu, indicePorId }) {
  const partes = vocePrimeiro(divisao.partes, eu, (p) => p.moradorId === eu);
  return (
    <section className="cartao lista-da-divisao" aria-label="Divisão do custo">
      {partes.map((p) => (
        <div className={`lista-da-divisao__linha ${p.moradorId === eu ? "lista-da-divisao__linha--eu" : ""}`} key={p.moradorId}>
          <Avatar nome={nomeDe(estado, p.moradorId)} indice={indicePorId[p.moradorId] ?? 0} tamanho={32} />
          <span className="lista-da-divisao__nome">{quem(estado, p.moradorId, eu)}</span>
          <strong className="lista-da-divisao__valor">{dinheiro(p.valor)}</strong>
        </div>
      ))}
    </section>
  );
}

/** As transferências da despesa paga: o ícone de quem paga, a seta, o de quem recebe, e a frase. */
function TransferenciasDaDespesa({ estado, divisao, eu, indicePorId }) {
  const nome = (id) => (id === eu ? "você" : nomeDe(estado, id));
  return (
    <section className="cartao lista-da-divisao" aria-label="Transferências">
      {divisao.transferencias.length === 0 ? (
        <p className="vazio-suave">Ninguém transfere nada: quem pagou é quem divide.</p>
      ) : (
        vocePrimeiro(divisao.transferencias, eu, (t) => t.de === eu || t.para === eu).map((t) => (
          <div className={`transferencia-da-despesa ${t.de === eu || t.para === eu ? "transferencia-da-despesa--eu" : ""}`} key={t.de}>
            <span className="transferencia-da-despesa__icones" aria-hidden="true">
              <Avatar nome={nomeDe(estado, t.de)} indice={indicePorId[t.de] ?? 0} tamanho={32} />
              <Icone nome="seta" tamanho={18} />
              <Avatar nome={nomeDe(estado, t.para)} indice={indicePorId[t.para] ?? 0} tamanho={32} />
            </span>
            <span className="transferencia-da-despesa__legenda">
              {t.de === eu ? "Você" : nome(t.de)} paga <strong>{dinheiro(t.valor)}</strong> para {nome(t.para)}
            </span>
          </div>
        ))
      )}
    </section>
  );
}

/** Por que um item com registros já acertados fica no catálogo. */
export const NAO_SE_EXCLUI = "Este item tem registros de um período já acertado: não dá para excluir.";

/** A pergunta antes de excluir um item: com registros, diz que eles saem junto. */
export const perguntaDeExcluirItem = ({ nome, registros }) =>
  `Excluir ${nome}?${registros > 0 ? ` ${registros === 1 ? "O registro dele sai" : `Os ${registros} registros dele saem`} junto.` : ""}`;

/** O menu dos três pontos. Na despesa: Notificar, Exportar recibo, Editar, Duplicar e Excluir (a cíclica só se edita); no item: Editar, Duplicar e Excluir. */
function MenuDosPontos({ rotulo, opcoes, aoFechar }) {
  return (
    <div className="menu-pontos__fundo" onClick={aoFechar}>
      <div className="menu-pontos" role="menu" aria-label={rotulo} onClick={(e) => e.stopPropagation()}>
        {opcoes.map((o) => (
          <button
            key={o.rotulo}
            type="button"
            role="menuitem"
            className="menu-pontos__item"
            onClick={() => {
              aoFechar();
              o.aoClicar();
            }}
          >
            <Icone nome={o.icone} tamanho={20} /> {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

/** O que mudou numa edição: cada campo com o antes e o depois. */
function Mudancas({ mudancas }) {
  if (!mudancas?.length) return null;
  return (
    <section className="cartao ficha mudancas" aria-label="O que mudou">
      {mudancas.map((m, i) => (
        <div className="mudanca" key={`${m.campo}-${i}`}>
          <span className="ficha__rotulo">{m.campo}</span>
          <span className="mudanca__valores">
            <span className="mudanca__antes">{m.antes || "vazio"}</span>
            <span className="mudanca__seta" aria-hidden="true">
              →
            </span>
            <span className="mudanca__depois">{m.depois || "vazio"}</span>
          </span>
        </div>
      ))}
    </section>
  );
}

/**
 * Um lançamento sozinho: uma despesa avulsa, uma fatura, um registro, um
 * lembrete, um item do catálogo ou uma edição. Mostra os dados dele e quem lançou e quando. O lápis
 * no papel (editar) leva à tela de editar, para quem lançou e para o admin;
 * duplicar faz uma cópia que passa a ser um lançamento de quem duplicou.
 * As edições não aparecem aqui: ficam no Histórico do conjunto.
 */
export default function Lancamento({ app, rota }) {
  const { estado, resultado, acoes, eu, ir, voltarSem, nomeDoConjunto, indicePorId = {} } = app;
  const lancamento = acharLancamento(app, rota ?? {});
  const [menu, setMenu] = useState(false);
  const [vista, setVista] = useState("divisao");
  const [exportando, setExportando] = useState(false);
  // Marcada como paga aqui, a caixa fica 5 segundos para desfazer; depois some (mudar é pelo Editar).
  const [desfazendo, setDesfazendo] = useState(false);
  useEffect(() => {
    if (!desfazendo) return undefined;
    const t = setTimeout(() => setDesfazendo(false), SEGUNDOS_PARA_DESFAZER * 1000);
    return () => clearTimeout(t);
  }, [desfazendo]);
  const divisao = lancamento && (rota.tipo === "avulsa" || rota.tipo === "ciclica") ? divisaoDaDespesa(estado, resultado, rota.tipo, rota.id) : null;

  if (!lancamento) {
    return (
      <div className="tela">
        <CabecalhoDaSecao app={app} secao="Lançamento" />
        <p className="vazio-suave">Este lançamento não existe mais: foi apagado.</p>
      </div>
    );
  }

  const ref = { tipo: rota.tipo, id: rota.id, ...(rota.item ? { item: rota.item } : {}) };
  const { por, em } = autoriaDe(lancamento.original);
  const editavel = lancamento.editavel !== false;
  const acertado = Boolean(lancamento.original?.fechadoEm);
  const pode = editavel && !estado.encerrado && podeEditar(estado, lancamento.original, eu);
  const status = lancamento.status ? STATUS_DA_DESPESA[lancamento.status] : null;
  const edicao = rota.tipo === "edicao" ? lancamento.original : null;


  const ehItem = rota.tipo === "item";
  const duplicar = () => {
    let novo = null;
    if (rota.tipo === "avulsa") novo = { tipo: "avulsa", id: acoes.duplicarItem(rota.id) };
    if (rota.tipo === "registro") novo = { tipo: "registro", item: rota.item, id: acoes.duplicarRegistro(rota.item, rota.id, hojeISO()) };
    if (rota.tipo === "lembrete") novo = { tipo: "lembrete", id: acoes.duplicarLembrete(rota.id) };
    if (ehItem) novo = { tipo: "item", id: acoes.duplicarItem(rota.id, { semRegistros: true }) };
    if (!novo?.id) return;
    mostrarAviso(ehItem ? "Item duplicado, sem os registros." : "Duplicado. A cópia é um lançamento seu.");
    ir("lancamento", novo);
  };

  const ehDespesa = rota.tipo === "avulsa" || rota.tipo === "ciclica";
  const editar = () => ir("editarLancamento", ref);

  // Notificar: com a despesa paga, quem está nas transferências pendentes; sem pagador, quem divide.
  const notificar = () => {
    const ids = quemNotificar(divisao, eu);
    if (ids.length === 0) return mostrarAviso("Não há ninguém para notificar nesta despesa.");
    mostrarAviso(`Notificação enviada para ${listaEmFrase(ids.map((id) => nomeDe(estado, id)))}.`);
  };

  const excluir = () => {
    if (temRegistroFechado(lancamento.original)) return mostrarAviso(NAO_SE_EXCLUI);
    const registros = lancamento.original.registrosDeUso?.length ?? 0;
    if (!window.confirm(perguntaDeExcluirItem({ nome: lancamento.nome, registros }))) return;
    acoes.removerItem(rota.id);
    voltarSem(["lancamento"]);
    mostrarAviso(ehItem ? "Item excluído." : "Despesa excluída.");
  };

  // Na despesa, editar, duplicar e excluir moram no menu dos três pontos (com Notificar e Exportar recibo).
  const opcoesDoMenu = [
    ...(ehDespesa
      ? [
          { icone: "sino", rotulo: "Notificar", aoClicar: notificar },
          // O que se exporta de uma despesa é o recibo; de um conjunto, o relatório.
          { icone: "exportar", rotulo: "Exportar recibo", aoClicar: () => setExportando(true) },
        ]
      : []),
    ...(pode ? [{ icone: "editar", rotulo: "Editar", aoClicar: editar }] : []),
    ...(lancamento.duplicavel && !estado.encerrado ? [{ icone: "copiar", rotulo: "Duplicar", aoClicar: duplicar }] : []),
    ...((ehItem || rota.tipo === "avulsa") && pode ? [{ icone: "lixo", rotulo: "Excluir", aoClicar: excluir }] : []),
  ];
  // Num conjunto encerrado e no Acertar conjunto (`soVer`), o item só se vê.
  const icones = ehItem && (estado.encerrado || rota.soVer)
    ? []
    : ehDespesa || ehItem
    ? [{ icone: "pontos", rotulo: "Mais opções", aoClicar: () => setMenu((v) => !v) }]
    : [
        ...(pode ? [{ icone: "editar", rotulo: "Editar", aoClicar: editar }] : []),
        ...(lancamento.duplicavel && !estado.encerrado ? [{ icone: "copiar", rotulo: "Duplicar", aoClicar: duplicar }] : []),
      ];

  const pagaPorMim = Boolean(eu && divisao?.pagoPor === eu);
  const marcarComoPaga = (sim) => {
    if (!eu) return mostrarAviso("Para marcar como paga, diga quem é você: em Pessoas, “Sou eu”.");
    acoes.definirPagador(rota.tipo === "ciclica" ? "fatura" : "item", rota.id, sim ? eu : null);
    setDesfazendo(sim);
  };
  const paga = Boolean(divisao?.pagoPor);
  const vistaAtual = vista === "transferencias" && !paga ? "dados" : vista;

  const recibo = () =>
    montarRecibo({
      nome: lancamento.nome,
      nomeDoConjunto,
      valor: lancamento.valor,
      situacao: status?.rotulo,
      dados: [...lancamento.dados, ["Lançado por", por ? nomeDe(estado, por) : null], ["Lançado em", momento(em)]],
      partes: (divisao?.partes ?? []).map((p) => ({ nome: nomeDe(estado, p.moradorId), valor: p.valor })),
      transferencias: (divisao?.transferencias ?? []).map((t) => ({ de: nomeDe(estado, t.de), para: nomeDe(estado, t.para), valor: t.valor })),
      paga,
    });

  const ficha = (
    <section className="cartao ficha">
      {lancamento.dados.map(([rotulo, dado]) => (
        <Dado key={rotulo} rotulo={rotulo}>
          {dado}
        </Dado>
      ))}
      <Dado rotulo={edicao ? "Editado por" : ehItem ? "Adicionado por" : "Lançado por"}>
        {por ? `${nomeDe(estado, por)}${por === eu ? " (você)" : ""}` : "sem registro"}
      </Dado>
      <Dado rotulo={edicao ? "Editado em" : ehItem ? "Adicionado em" : "Lançado em"}>{momento(em) ?? "sem registro"}</Dado>
    </section>
  );

  return (
    <div className="tela">
      <CabecalhoDaSecao app={app} secao={NOME_DO_TIPO[rota.tipo]} subsecao={lancamento.nome} acoes={icones} />

      {(status || lancamento.fora) && (
        <div className="selos-do-lancamento">
          {status && <span className={`status-despesa status-despesa--${status.tom}`}>{status.rotulo}</span>}
          {lancamento.fora && <span className="status-despesa status-despesa--neutro">fora da conta</span>}
        </div>
      )}

      {menu && <MenuDosPontos rotulo={ehItem ? "Opções do item" : "Opções da despesa"} opcoes={opcoesDoMenu} aoFechar={() => setMenu(false)} />}

      {exportando && (
        <FolhaDeExportar
          oque="recibo"
          titulo={`Recibo · ${lancamento.nome}`}
          texto={recibo}
          arquivo={arquivoDoRecibo(lancamento.nome)}
          aoFechar={() => setExportando(false)}
        />
      )}

      {acertado && <p className="nota-tipo">De um período já acertado: não se altera mais.</p>}

      {lancamento.valor > 0 && <strong className="valor-do-lancamento">{dinheiro(lancamento.valor)}</strong>}

      {ehDespesa && divisao && (
        <>
          {(!paga || desfazendo) && !acertado && (
            <MarcaComLapis marcada={pagaPorMim} aoMudar={marcarComoPaga}>
              Marcar como paga por mim
            </MarcaComLapis>
          )}
          {!paga && !acertado && (
            <p className="aviso-da-despesa" role="note">
              Ninguém assumiu o pagamento do total da despesa. A relação de transferências será calculada a partir disso.
            </p>
          )}
          <Segmentado
            rotuloDoGrupo="O que ver da despesa"
            opcoes={[
              { valor: "dados", texto: "Dados" },
              { valor: "divisao", texto: "Divisão" },
              { valor: "transferencias", texto: "Transferências", desabilitada: !paga },
            ]}
            valor={vistaAtual}
            aoMudar={setVista}
          />
          {vistaAtual === "dados" && ficha}
          {vistaAtual === "divisao" && <DivisaoDoCusto estado={estado} divisao={divisao} eu={eu} indicePorId={indicePorId} />}
          {vistaAtual === "transferencias" && <TransferenciasDaDespesa estado={estado} divisao={divisao} eu={eu} indicePorId={indicePorId} />}
        </>
      )}

      {rota.tipo === "lembrete" &&
        (lancamento.original.tipo === "lista" ? (
          // A lista se risca por qualquer um; mudar nome e itens é editar.
          <div className="fichas-da-lista fichas-da-lista--soltas">
            {(lancamento.original.itens ?? []).map((i) => (
              <button
                key={i.id}
                type="button"
                className={`ficha-da-lista ${i.feito ? "ficha-da-lista--feita" : ""}`}
                aria-pressed={i.feito}
                disabled={acertado || Boolean(estado.encerrado)}
                onClick={() => acoes.alternarItemDaLista(lancamento.original.id, i.id)}
              >
                {i.texto}
              </button>
            ))}
            {(lancamento.original.itens ?? []).length === 0 && <p className="vazio-suave">Lista sem itens.</p>}
            {(lancamento.original.itens ?? []).length > 0 && !acertado && !estado.encerrado && <p className="dica dica--na-lista">Toque num item para riscar.</p>}
          </div>
        ) : (
          <p className="nota-papel nota-papel__texto nota-papel--so-leitura">{lancamento.original.texto || "Nota em branco"}</p>
        ))}

      {edicao && <Mudancas mudancas={edicao.mudancas} />}

      {!(ehDespesa && divisao) && ficha}

      {edicao && (
        <div className="cartao-lista">
          <LinhaDeMenu
            icone="documento"
            titulo={edicao.ref?.tipo === "item" ? "Ver o item editado" : "Ver o lançamento editado"}
            subtitulo={NOME_DO_TIPO[edicao.ref?.tipo]?.toLowerCase() ?? "lançamento"}
            aoClicar={() => ir("lancamento", edicao.ref)}
          />
        </div>
      )}

      {rota.tipo === "ciclica" && (
        <div className="cartao-lista">
          <LinhaDeMenu
            icone="agenda"
            titulo="Composição e datas"
            subtitulo="as linhas da fatura e a linha do tempo do consumo"
            aoClicar={() => ir("ciclo", { id: rota.id })}
          />
        </div>
      )}

      {editavel && !pode && (
        <p className="nota-tipo">
          Só {nomeDe(estado, por)} ({ehItem ? "quem adicionou" : "quem lançou"}
          {adminsDe(estado).includes(por) ? " e administra o conjunto" : ""})
          {ouOsAdmins(estado, por)} pode editar este{" "}
          {ehItem ? "item" : "lançamento"}.{lancamento.duplicavel ? " Duplicar faz uma cópia sua." : ""}
        </p>
      )}
    </div>
  );
}
