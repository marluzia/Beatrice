import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import Filtro from "../componentes/Filtro.jsx";
import VerMais from "../componentes/VerMais.jsx";
import { dinheiro } from "../componentes/Interface.jsx";
import { CabecalhoDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { ehEmReais } from "../nucleo/catalogo.js";
import { ATE_VER_MAIS } from "../nucleo/limites.js";
import { modoDe } from "../nucleo/modos.js";
import { nomeDe, todasAsDespesas } from "../nucleo/resumo.js";
import { destinoDaDespesa } from "./linhasDeDespesa.jsx";
import { porAtividade } from "./comum.js";
import { normal } from "../nucleo/formato.js";

const TIPOS = [
  { valor: "conjuntos", rotulo: "Conjuntos" },
  { valor: "despesas", rotulo: "Despesas" },
  { valor: "itens", rotulo: "Itens" },
  { valor: "lembretes", rotulo: "Lembretes" },
  { valor: "pessoas", rotulo: "Pessoas" },
];

const ehItemConfigurado = (item) => !ehEmReais(item) || Boolean(item.equipamento);

const achadoDoConjunto = (p) => ({
  chave: p.ficha.id,
  conjunto: p.ficha.id,
  titulo: p.ficha.nome,
  detalhe: modoDe(p.estado.modo).nome,
  modo: p.estado.modo,
});

export const todosOsConjuntos = (panorama) => porAtividade(panorama).map(achadoDoConjunto);

export function achados(panorama, termo) {
  const t = normal(termo.trim());
  const bate = (...textos) => textos.some((x) => normal(x).includes(t));
  const r = { conjuntos: [], despesas: [], itens: [], lembretes: [], pessoas: [] };
  if (!t) return r;

  for (const p of panorama) {
    const e = p.estado;
    const id = p.ficha.id;
    const nomeDoConjunto = p.ficha.nome;

    if (bate(p.ficha.nome)) r.conjuntos.push(achadoDoConjunto(p));

    for (const d of todasAsDespesas(e, p.resumo?.resultado)) {
      if (d.tipo === "registrada" || !bate(d.nome, d.detalhe)) continue;
      const [tela, params] = destinoDaDespesa(d);
      r.despesas.push({
        chave: `${id}-${d.tipo}-${d.id}`,
        conjunto: id,
        titulo: d.nome,
        detalhe: `${d.tipo === "ciclica" ? "recorrente" : "avulsa"} · ${nomeDoConjunto}`,
        valor: d.valor,
        moeda: e.moeda,
        destino: { tela, ...params },
      });
    }

    for (const item of e.itens ?? []) {
      if (!ehItemConfigurado(item) || !bate(item.nome)) continue;
      r.itens.push({
        chave: `${id}-${item.id}`,
        conjunto: id,
        titulo: item.nome || "Item",
        detalhe: `${item.equipamento ? "equipamento" : "aparelho"} · ${nomeDoConjunto}`,
        destino: { tela: "lancamento", tipo: "item", id: item.id },
      });
    }

    for (const l of e.lembretes ?? []) {
      if (!bate(l.titulo, l.texto, ...(l.itens ?? []).map((x) => x.texto))) continue;
      r.lembretes.push({
        chave: `${id}-${l.id}`,
        conjunto: id,
        titulo: l.titulo || l.texto || "Lembrete",
        detalhe: `${l.tipo === "lista" ? "lista" : "nota"} · ${nomeDoConjunto}`,
        destino: { tela: "lancamento", tipo: "lembrete", id: l.id },
      });
    }

    for (const m of e.moradores ?? []) {
      const nome = nomeDe(e, m.id);
      if (!bate(nome)) continue;
      r.pessoas.push({
        chave: `${id}-${m.id}`,
        conjunto: id,
        titulo: nome,
        detalhe: nomeDoConjunto,
        destino: { tela: "saldos" },
      });
    }
  }
  return r;
}

function Achados({ titulo, lista, inteira, aoVerMais, aberta, aoAbrir }) {
  return (
    <section className="achados" aria-label={titulo}>
      <p className="rotulo-secao">{titulo}</p>
      <div className="cartao-lista">
        {(inteira ? lista : lista.slice(0, ATE_VER_MAIS)).map((a) => (
          <button key={a.chave} type="button" className="linha-achado" onClick={() => aoAbrir(a)}>
            {a.modo ? <IconeDoTipo tipo={a.modo} tamanho={36} /> : null}
            <span className="linha-achado__textos">
              <strong>{a.titulo}</strong>
              <span>{a.detalhe}</span>
            </span>
            {a.valor > 0 && <strong className="mono">{dinheiro(a.valor, { moeda: a.moeda })}</strong>}
          </button>
        ))}
      </div>
      {aoVerMais && lista.length > ATE_VER_MAIS && <VerMais oQue={`em ${titulo}`} aberta={aberta} aoClicar={aoVerMais} />}
    </section>
  );
}

export default function Busca({ app, aoVoltar, termoInicial = "", abaInicial = "tudo" }) {
  const { panorama, abrir } = app;
  const [termo, setTermo] = useState(termoInicial);
  const [aba, setAba] = useState(abaInicial);
  const [todosAbertos, setTodosAbertos] = useState(false);

  const vazio = !termo.trim();
  const tudo = achados(panorama, termo);
  const comAchados = TIPOS.filter((t) => tudo[t.valor].length > 0);
  const escolhido = comAchados.find((t) => t.valor === aba);
  const recentes = todosOsConjuntos(panorama);
  const aoAbrir = (a) => abrir(a.conjunto, a.destino ?? null, { daBusca: { termo, aba } });

  return (
    <div className="tela tela--busca">
      <CabecalhoDaAba titulo="Buscar" aoVoltar={aoVoltar} comSino />

      <label className="busca">
        <Icone nome="busca" tamanho={22} />
        <input
          type="search"
          value={termo}
          onChange={(e) => {
            setTermo(e.target.value);
            setAba("tudo");
          }}
          placeholder="Buscar em tudo"
          aria-label="Buscar em todos os conjuntos"
          autoFocus={!termoInicial}
        />
      </label>

      {comAchados.length > 1 && (
        <Filtro
          opcoes={[{ valor: "tudo", rotulo: "Tudo" }, ...comAchados.map((t) => ({ ...t, rotulo: `${t.rotulo} (${tudo[t.valor].length})` }))]}
          valor={escolhido ? aba : "tudo"}
          aoMudar={setAba}
          rotulo="O que mostrar"
          pastilhas
        />
      )}

      {vazio ? (
        recentes.length === 0 ? (
          <p className="vazio-suave">Nenhum conjunto ainda.</p>
        ) : (
          <Achados
            titulo="Conjuntos recentes"
            lista={recentes}
            inteira={todosAbertos}
            aberta={todosAbertos}
            aoVerMais={() => setTodosAbertos((v) => !v)}
            aoAbrir={aoAbrir}
          />
        )
      ) : comAchados.length === 0 ? (
        <p className="vazio-suave">Nada encontrado com “{termo.trim()}”.</p>
      ) : escolhido || comAchados.length === 1 ? (
        <Achados titulo={(escolhido ?? comAchados[0]).rotulo} lista={tudo[(escolhido ?? comAchados[0]).valor]} inteira aoAbrir={aoAbrir} />
      ) : (
        comAchados.map((t) => (
          <Achados key={t.valor} titulo={t.rotulo} lista={tudo[t.valor]} aoVerMais={() => setAba(t.valor)} aoAbrir={aoAbrir} />
        ))
      )}
    </div>
  );
}
