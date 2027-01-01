import { ATE_VER_MAIS } from "../nucleo/limites.js";
import { useCallback, useState } from "react";
import Filtro from "../componentes/Filtro.jsx";
import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import VerMais from "../componentes/VerMais.jsx";
import {
  BotaoSino,
  dinheiro,
  mostrarAviso,
  TituloDeSecao,
} from "../componentes/Interface.jsx";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import { diaCurtoPorExtenso, hojeISO } from "../nucleo/resumo.js";
import EntradaDeDespesa from "./EntradaDeDespesa.jsx";
import FolhaDeEntrar from "./FolhaDeEntrar.jsx";
import { MensagemDoSaldo } from "./SaldoGeral.jsx";
import { destinoDoEvento, EH_DESPESA_DE_HOJE, hojeEmTudo } from "./comum.js";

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

export default function Inicio({ app }) {
  const { panorama, abrir, irParaAba, comecarACriar, abrirBusca, acoes, perfil } = app;
  const primeiroNome = (perfil?.nome ?? "").trim().split(/\s+/)[0];
  const [filtro, setFiltro] = useState("tudo");
  const [tudoDeHoje, setTudoDeHoje] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [escaneando, setEscaneando] = useState(false);
  const fecharEscanear = useCallback(() => setEscaneando(false), []);
  const hoje = hojeISO();

  const deHoje = hojeEmTudo(panorama, hoje);
  const atrasos = deHoje.filter((e) => e.tipo === "atraso").length;
  const filtros = FILTROS.map((f) =>
    f.valor === "despesa" && atrasos > 0 ? { ...f, aviso: `${atrasos} ${atrasos === 1 ? "atrasada" : "atrasadas"}` } : f,
  );
  const eventos = deHoje.filter((e) => passaNoFiltro(filtro, e));
  const emDespesas = filtro === "despesa";
  const visiveis = tudoDeHoje ? eventos : eventos.slice(0, ATE_VER_MAIS);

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

      {escaneando && (
        <FolhaDeLancamento titulo="Lançar despesa" aoFechar={fecharEscanear}>
          <EntradaDeDespesa app={app} tipo="escanear" aoVoltar={fecharEscanear} />
        </FolhaDeLancamento>
      )}

      <MensagemDoSaldo panorama={panorama} aoAbrir={() => irParaAba("atividade")} />

      <div className="acoes-rapidas">
        <button type="button" className="acao-rapida" onClick={() => app.abrirAcertoRapido()}>
          <Icone nome="acertar" tamanho={30} />
          <strong>Acertar</strong>
        </button>
        <button type="button" className="acao-rapida" onClick={() => setEscaneando(true)}>
          <Icone nome="escanear" tamanho={28} />
          <strong>Escanear</strong>
        </button>
      </div>

      <TituloDeSecao direita={diaCurtoPorExtenso(hoje)}>Hoje</TituloDeSecao>
      <Filtro opcoes={filtros} valor={filtro} aoMudar={setFiltro} rotulo="Filtrar o que é de hoje" />
      {visiveis.length === 0 ? (
        <p className="vazio-suave">
          {panorama.length === 0
            ? "Quando houver conjuntos, o que vence e o que for lançado hoje aparece aqui."
            : emDespesas
              ? "Nenhuma despesa sua para hoje."
              : "Nada para hoje."}
        </p>
      ) : (
        <div className="cartao-lista">
          {visiveis.map((ev) => {
            const visual = ev.tipo === "transferencia" && ev.recebe ? ICONE_DO_EVENTO.receber : ICONE_DO_EVENTO[ev.tipo] ?? ICONE_DO_EVENTO.despesa;
            return (
              <button
                key={`${ev.conjunto}-${ev.id}`}
                type="button"
                className={`linha-conjunto linha-evento ${ev.tipo === "atraso" ? "linha-evento--atraso" : ""}`}
                onClick={() => abrir(ev.conjunto, destinoDoEvento(ev))}
              >
                <span className={`evento-icone ${visual.classe}`}>
                  <Icone nome={visual.icone} tamanho={26} />
                </span>
                <span className="linha-conjunto__textos">
                  <strong>{ev.tipo === "vencimento" ? `${ev.titulo} hoje` : ev.titulo}</strong>
                  <span>{ev.nomeDoConjunto}</span>
                </span>
                <span className="linha-evento__valor">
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

      {eventos.length > ATE_VER_MAIS && <VerMais oQue="do que é de hoje" aberta={tudoDeHoje} aoClicar={() => setTudoDeHoje((v) => !v)} />}
    </div>
  );
}
