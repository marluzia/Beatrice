import { useEffect, useMemo, useRef, useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { autoriaDe } from "../nucleo/autoria.js";
import { dataAgendada } from "../nucleo/lembretes.js";
import { mesesParaVer } from "../nucleo/meses.js";
import { hojeISO, todasAsDespesas } from "../nucleo/resumo.js";
import { janelaDoFechamento, somarDias } from "../nucleo/calendario.js";
import { DIAS_DA_TEMPORADA } from "../nucleo/periodos.js";
import VerDespesas from "./VerDespesas.jsx";
import VerLembretes from "./VerLembretes.jsx";
import VerRegistros, { todosOsRegistros } from "./VerRegistros.jsx";

/** O que se consulta neste conjunto. Registros só onde há registros de uso. */
function simbolosDe(modo) {
  const comRegistros = modo.faturas !== false || Boolean(modo.equipamentos);
  return [
    { valor: "despesas", rotulo: "Despesas" },
    { valor: "lembretes", rotulo: "Lembretes" },
    ...(comRegistros ? [{ valor: "registros", rotulo: "Registros" }] : []),
  ];
}

/** As telas antigas de ver, para quem chega por elas: a tela Ver no símbolo certo. */
export const SIMBOLO_DA_TELA = { verDespesas: "despesas", verLembretes: "lembretes", verRegistros: "registros" };

/**
 * A barra de meses: Mês/Ano numa fileira que se arrasta de lado. O mês que
 * para no centro é o escolhido; tocar num mês o traz para o centro. Começa no
 * mês do período vigente.
 */
export function BarraDeMeses({ meses, valor, aoMudar }) {
  const trilho = useRef(null);
  const parado = useRef(null);
  const centralizar = (comportamento = "smooth") => {
    const caixa = trilho.current;
    const botao = caixa?.querySelector('[aria-pressed="true"]');
    if (!caixa || !botao) return;
    const alvo = botao.offsetLeft + botao.offsetWidth / 2 - caixa.clientWidth / 2;
    try {
      caixa.scrollTo({ left: alvo, behavior: comportamento });
    } catch {
      caixa.scrollLeft = alvo;
    }
  };
  useEffect(() => {
    centralizar("auto");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!arrasto.current) centralizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);

  // Quando a rolagem para, o mês mais perto do centro vira o escolhido.
  const aoRolar = () => {
    clearTimeout(parado.current);
    parado.current = setTimeout(() => {
      const caixa = trilho.current;
      if (!caixa) return;
      const centro = caixa.scrollLeft + caixa.clientWidth / 2;
      let melhor = null;
      let distancia = Infinity;
      for (const b of caixa.querySelectorAll(".barra-de-meses__mes")) {
        const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - centro);
        if (d < distancia) {
          distancia = d;
          melhor = b;
        }
      }
      const chave = melhor?.dataset.chave;
      if (chave && chave !== valor) aoMudar(chave);
    }, 140);
  };
  useEffect(() => () => clearTimeout(parado.current), []);

  // Arrastar com o mouse também (no toque, a rolagem já é nativa).
  const arrasto = useRef(null);
  const aoApertar = (e) => {
    if (e.pointerType !== "mouse") return;
    arrasto.current = { x: e.clientX, rolagem: trilho.current.scrollLeft, moveu: false };
  };
  const aoMover = (e) => {
    const a = arrasto.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    if (Math.abs(dx) > 4) a.moveu = true;
    trilho.current.scrollLeft = a.rolagem - dx;
  };
  const aoSoltar = () => {
    setTimeout(() => {
      arrasto.current = null;
    }, 0);
  };

  return (
    <div className="barra-de-meses-caixa">
      <div
        className="barra-de-meses"
        role="group"
        aria-label="Mês"
        ref={trilho}
        onScroll={aoRolar}
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerLeave={aoSoltar}
      >
        {meses.map((m) => (
          <button
            key={m.chave}
            type="button"
            data-chave={m.chave}
            className="barra-de-meses__mes"
            aria-pressed={m.chave === valor}
            onClick={() => {
              if (arrasto.current?.moveu) return;
              aoMudar(m.chave);
            }}
          >
            {m.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Os meses da barra e o escolhido. Começa no mês do período vigente. Na
 * temporada, os meses partem do início do período e vão até 90 dias depois
 * dele; nos outros, do lançamento mais antigo a doze meses depois do atual.
 */
export function useMesesDoConjunto(app) {
  const { estado, resultado, modo } = app;
  const hoje = hojeISO();
  const temporada = modo?.chave === "temporada";
  const inicio = temporada ? janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte).de : null;
  const atual = temporada
    ? { mes: Number(inicio.slice(5, 7)), ano: Number(inicio.slice(0, 4)) }
    : estado.periodo?.mes
      ? { mes: estado.periodo.mes, ano: estado.periodo.ano ?? Number(hoje.slice(0, 4)) }
      : { mes: Number(hoje.slice(5, 7)), ano: Number(hoje.slice(0, 4)) };

  const meses = useMemo(() => {
    if (temporada) {
      // Até 90 dias depois do início.
      const fim = somarDias(inicio, DIAS_DA_TEMPORADA);
      const ultimo = { mes: Number(fim.slice(5, 7)), ano: Number(fim.slice(0, 4)) };
      const lista = mesesParaVer([], atual, 0).slice(0, 1);
      for (let m = atual; ; ) {
        m = m.mes === 12 ? { mes: 1, ano: m.ano + 1 } : { mes: m.mes + 1, ano: m.ano };
        if (m.ano > ultimo.ano || (m.ano === ultimo.ano && m.mes > ultimo.mes)) break;
        lista.push(...mesesParaVer([], m, 0).slice(0, 1));
      }
      return lista;
    }
    const datas = [
      ...todasAsDespesas(estado, resultado, hoje).map((d) => d.dia ?? d.quando),
      ...(estado.lembretes ?? []).map((l) => dataAgendada(l) ?? autoriaDe(l).em ?? l.criadoEm),
      ...todosOsRegistros(estado).map(({ r }) => r.data),
    ];
    return mesesParaVer(datas, atual);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, resultado, hoje, atual.mes, atual.ano, temporada, inicio]);
  const chaveAtual = `${atual.ano}-${String(atual.mes).padStart(2, "0")}`;
  const [mes, setMes] = useState(chaveAtual);
  const escolhido = meses.find((m) => m.chave === mes) ?? meses.find((m) => m.chave === chaveAtual) ?? meses[0];
  const janela = escolhido ? { ...escolhido, atual: escolhido.chave === chaveAtual } : null;
  return { meses, escolhido, janela, setMes };
}

/**
 * Consultar: a tela do que se escolheu no modal Consultar (Despesas,
 * Lembretes ou Registros). A busca é só daquilo; os filtros são o período (a
 * barra de meses) e as abas da pastinha. A seta do cabeçalho volta ao modal.
 */
export default function Ver({ app, rota }) {
  const simbolos = simbolosDe(app.modo);
  const pedido = rota?.simbolo ?? SIMBOLO_DA_TELA[rota?.de];
  const { valor: simbolo, rotulo } = simbolos.find((s) => s.valor === pedido) ?? simbolos[0];
  const [busca, setBusca] = useState("");
  const { meses, escolhido, janela, setMes } = useMesesDoConjunto(app);
  const embutida = { busca, janela };
  const oQueBuscar = `Buscar ${rotulo.toLowerCase()}`;

  return (
    <div className="tela tela--ver">
      <CabecalhoDaSecao app={app} secao="Consultar" subsecao={rotulo} />

      <label className="busca">
        <Icone nome="busca" tamanho={22} />
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={oQueBuscar} aria-label={oQueBuscar} />
      </label>

      <BarraDeMeses meses={meses} valor={escolhido?.chave} aoMudar={setMes} />

      <div className="ver__pasta">
        {simbolo === "despesas" && <VerDespesas app={app} rota={rota} embutida={embutida} />}
        {simbolo === "lembretes" && <VerLembretes app={app} embutida={embutida} />}
        {simbolo === "registros" && <VerRegistros app={app} embutida={embutida} />}
      </div>
    </div>
  );
}
