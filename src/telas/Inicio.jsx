import { ATE_VER_MAIS } from "../nucleo/limites.js";
import { useState } from "react";
import FiltroSublinhado from "../componentes/FiltroSublinhado.jsx";
import Icone from "../componentes/Icone.jsx";
import LinhaDoSaldo, { letraDoTotal } from "../componentes/LinhaDoSaldo.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import {
  Anel,
  centavosEmDinheiro,
  BotaoSino,
  dinheiro,
  emBreve,
  mostrarAviso,
  tomDoSaldo,
  TituloDeSecao,
} from "../componentes/Interface.jsx";
import { LISTA_DE_MOEDAS, MOEDA_PADRAO, MOEDAS, moedaValida } from "../nucleo/moedas.js";
import { diaCurtoPorExtenso, hojeISO } from "../nucleo/resumo.js";
import FolhaDeEntrar from "./FolhaDeEntrar.jsx";
import { detalheDoEvento, destinoDoEvento, EH_DESPESA_DE_HOJE, hojeEmTudo } from "./comum.js";

const FILTROS = [
  { valor: "tudo", rotulo: "Tudo" },
  { valor: "despesa", rotulo: "Despesas" },
  { valor: "registro", rotulo: "Registros" },
  { valor: "lembrete", rotulo: "Lembretes" },
];

const passaNoFiltro = (filtro, ev) =>
  filtro === "tudo" || (filtro === "despesa" ? EH_DESPESA_DE_HOJE.has(ev.tipo) : ev.tipo === filtro);

const ICONE_DO_EVENTO = {
  atraso: { icone: "relogio", classe: "evento-icone--atraso" },
  vencimento: { icone: "raio", classe: "evento-icone--ouro" },
  despesa: { icone: "despesa", classe: "evento-icone--vermelho" },
  transferencia: { icone: "trocar", classe: "evento-icone--vermelho" },
  receber: { icone: "trocar", classe: "evento-icone--verde" },
  lembrete: { icone: "nota", classe: "evento-icone--ouro" },
  registro: { icone: "registro", classe: "evento-icone--cinza" },
};

/** As moedas dos conjuntos da pessoa, na ordem da lista (sempre ao menos o real). */
function moedasEmUso(panorama) {
  const usadas = new Set(panorama.map((p) => moedaValida(p.estado.moeda)));
  const lista = LISTA_DE_MOEDAS.map((m) => m.codigo).filter((c) => usadas.has(c));
  return lista.length ? lista : [MOEDA_PADRAO];
}

const CHAVE_DA_MOEDA = "ceder:moedaDoInicio";

function moedaGuardada(moedas) {
  try {
    const guardada = window.localStorage.getItem(CHAVE_DA_MOEDA);
    if (guardada && moedas.includes(guardada)) return guardada;
  } catch {
    /* sem armazenamento: fica na primeira */
  }
  return moedas[0];
}

function guardarMoeda(codigo) {
  try {
    window.localStorage.setItem(CHAVE_DA_MOEDA, codigo);
  } catch {
    /* sem armazenamento, a escolha vale até fechar */
  }
}

export default function Inicio({ app }) {
  const { panorama, abrir, irParaAba, comecarACriar, abrirBusca, acoes, perfil } = app;
  const primeiroNome = (perfil?.nome ?? "").trim().split(/\s+/)[0];
  const [filtro, setFiltro] = useState("tudo");
  const [tudoDeHoje, setTudoDeHoje] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const hoje = hojeISO();

  // O saldo é a soma do que você paga e recebe em cada conjunto, mas só se
  // soma dinheiro da mesma moeda: a pessoa escolhe qual ver.
  const moedas = moedasEmUso(panorama);
  const [moeda, setMoeda] = useState(() => moedaGuardada(moedas));
  const daMoeda = panorama.filter((p) => moedaValida(p.estado.moeda) === moeda);
  const aPagar = daMoeda.reduce((s, p) => s + (p.resumo?.aPagar ?? 0), 0);
  const aReceber = daMoeda.reduce((s, p) => s + (p.resumo?.aReceber ?? 0), 0);
  const saldo = aReceber - aPagar;
  const tom = tomDoSaldo(saldo / 100);
  const total = centavosEmDinheiro(saldo, { sinal: true, moeda });
  const escolherMoeda = (codigo) => {
    setMoeda(codigo);
    guardarMoeda(codigo);
  };

  const deHoje = hojeEmTudo(panorama, hoje);
  const atrasos = deHoje.filter((e) => e.tipo === "atraso").length;
  const filtros = FILTROS.map((f) =>
    f.valor === "despesa" && atrasos > 0 ? { ...f, aviso: `${atrasos} ${atrasos === 1 ? "atrasada" : "atrasadas"}` } : f,
  );
  const eventos = deHoje.filter((e) => passaNoFiltro(filtro, e));
  const emDespesas = filtro === "despesa";
  const visiveis = tudoDeHoje && !emDespesas ? eventos : eventos.slice(0, ATE_VER_MAIS);
  const sobra = eventos.length - ATE_VER_MAIS;

  return (
    <div className="tela tela--inicio">
      <header className="inicio-topo">
        <h1 className="marca-ceder">{primeiroNome ? `Olá, ${primeiroNome}` : "Olá!"}</h1>
        <div className="topo-tela__acoes">
          <button
            type="button"
            className="icone-botao"
            aria-label="Atualizar"
            onClick={() => {
              acoes.recarregar();
              mostrarAviso("Tudo atualizado.");
            }}
          >
            <Icone nome="atualizar" tamanho={24} />
          </button>
          <button type="button" className="icone-botao" aria-label="Buscar" onClick={() => abrirBusca()}>
            <Icone nome="busca" tamanho={24} />
          </button>
          <BotaoSino />
        </div>
      </header>

      {panorama.length === 0 && (
        <section className="cartao-vazio cartao-vazio--conjunto" aria-label="Nenhum conjunto">
          <IconeDoTipo tipo="novoConjunto" tamanho={56} />
          <p>
            Você ainda não está em nenhum conjunto. Um conjunto é um grupo dividindo despesas: um churrasco, uma viagem, a
            casa, uma república. Entre no de alguém ou crie o seu.
          </p>
          <div className="dupla-botoes">
            <button type="button" className="botao botao--fantasma" onClick={() => setEntrando(true)}>
              Entrar
            </button>
            <button type="button" className="botao" onClick={comecarACriar}>
              Criar
            </button>
          </div>
        </section>
      )}
      {entrando && <FolhaDeEntrar app={app} aoFechar={() => setEntrando(false)} />}

      <section className="cartao-saldo" aria-label="Saldo">
        <div className="quadro-do-saldo">
          <Anel
            tamanho={148}
            partes={[
              { valor: aPagar, cor: "var(--vermelho)" },
              { valor: aReceber, cor: "var(--verde)" },
            ]}
          >
            <h2 className="rotulo quadro-do-saldo__titulo">Meu saldo</h2>
          </Anel>
          <div className="quadro-do-saldo__dados">
            <label className="seletor-moeda">
              <span className="sr-only">Moeda do saldo</span>
              <select value={moeda} onChange={(e) => escolherMoeda(e.target.value)} aria-label="Moeda do saldo">
                {moedas.map((codigo) => (
                  <option key={codigo} value={codigo}>
                    {MOEDAS[codigo].simbolo} · {MOEDAS[codigo].bandeira} {MOEDAS[codigo].nome}
                  </option>
                ))}
              </select>
              <Icone nome="baixo" tamanho={20} />
            </label>
            <div className="quadro-do-saldo__total">
              <span className="quadro-do-saldo__nome">Total</span>
              <strong className={`valor-anel valor--${tom}`} style={{ fontSize: letraDoTotal(total) }}>
                {total}
              </strong>
            </div>
            <ul className="quadro-do-saldo__partes">
              <LinhaDoSaldo titulo="Pagar" valor={aPagar / 100} cor="var(--vermelho)" />
              <LinhaDoSaldo titulo="Receber" valor={aReceber / 100} cor="var(--verde)" />
            </ul>
          </div>
        </div>
      </section>

      <div className="acoes-rapidas">
        <button type="button" className="acao-rapida" onClick={() => app.abrirAcertoRapido()}>
          <Icone nome="acertar" tamanho={30} />
          <strong>Acertar</strong>
        </button>
        <button type="button" className="acao-rapida" onClick={() => emBreve("Escanear")}>
          <Icone nome="escanear" tamanho={28} />
          <strong>Escanear</strong>
        </button>
      </div>

      <TituloDeSecao direita={diaCurtoPorExtenso(hoje)}>Hoje</TituloDeSecao>
      <FiltroSublinhado opcoes={filtros} valor={filtro} aoMudar={setFiltro} rotulo="Filtrar o que é de hoje" />
      {visiveis.length === 0 ? (
        <p className="vazio-suave">
          {panorama.length === 0
            ? "Quando houver conjuntos, o que vence e o que for lançado hoje aparece aqui."
            : emDespesas
              ? "Nenhuma despesa sua para hoje."
              : "Nada para hoje."}
        </p>
      ) : (
        <div className="pilha">
          {visiveis.map((ev) => {
            const visual = ev.tipo === "transferencia" && ev.recebe ? ICONE_DO_EVENTO.receber : ICONE_DO_EVENTO[ev.tipo] ?? ICONE_DO_EVENTO.despesa;
            return (
              <button
                key={`${ev.conjunto}-${ev.id}`}
                type="button"
                className={`cartao-evento ${ev.tipo === "atraso" ? "cartao-evento--atraso" : ""}`}
                onClick={() => abrir(ev.conjunto, destinoDoEvento(ev))}
              >
                <span className={`evento-icone ${visual.classe}`}>
                  <Icone nome={visual.icone} tamanho={22} />
                </span>
                <span className="cartao-evento__textos">
                  <strong>{ev.tipo === "vencimento" ? `${ev.titulo} hoje` : ev.titulo}</strong>
                  <span>{detalheDoEvento(ev)}</span>
                </span>
                <span className="cartao-evento__valor">
                  {ev.tipo === "lembrete"
                    ? "lembrete"
                    : ev.tipo === "registro"
                      ? `${ev.quantidade}×`
                      : dinheiro(ev.valor ?? 0, { moeda: ev.estado?.moeda })}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {sobra > 0 &&
        (emDespesas ? (
          <button type="button" className="link-mono link-mono--centro" onClick={() => irParaAba("atividade")}>
            {`+ ${sobra} ${sobra === 1 ? "despesa" : "despesas"} na Atividade ›`}
          </button>
        ) : (
          <button type="button" className="link-mono link-mono--centro" onClick={() => setTudoDeHoje((v) => !v)}>
            {tudoDeHoje ? "mostrar menos" : `+ ${sobra} lançamentos de hoje`}
          </button>
        ))}
    </div>
  );
}
