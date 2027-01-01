import { useState } from "react";
import { Rotulo } from "../componentes/index.js";
import Filtro from "../componentes/Filtro.jsx";
import Icone from "../componentes/Icone.jsx";
import { centavosEmDinheiro, mostrarAviso, SeloPilula } from "../componentes/Interface.jsx";
import { ListaDeUma } from "../componentes/ListaDePessoas.jsx";
import VerMais from "../componentes/VerMais.jsx";
import { categoriaPorChave, OUTRAS } from "../nucleo/categorias.js";
import { dividirEntrada, podeSairDoItem, quemDivideOItem, sairOuVoltar, somaDosItens } from "../nucleo/entrada.js";
import { COMPRAS_DO_BANCO, CONTA_DE_LUZ, NOTA_PELA_FOTO, NOTA_PELO_QR } from "../nucleo/exemplosDeEntrada.js";
import { aceitaOTipo } from "../nucleo/lancarEm.js";
import { ATE_VER_MAIS } from "../nucleo/limites.js";
import { comoSeDivide, nomeDe, quemPagouEComo } from "../nucleo/resumo.js";
import { LinhaMarcavel } from "./Acertos.jsx";
import { PontoDaDespesa } from "./linhasDeDespesa.jsx";
import RevisaoDaEntrada, { gente, Partes, RodapeDaEntrada } from "./RevisaoDaEntrada.jsx";

export const ENTRADAS = [
  { valor: "escanear", rotulo: "Escanear", icone: "escanear", titulo: "Escanear nota" },
  { valor: "importar", rotulo: "Importar", icone: "importar", titulo: "Importar arquivo" },
  { valor: "banco", rotulo: "Banco", icone: "banco", titulo: "Compras do banco" },
];

function Escanear({ aoLer, aoVoltar }) {
  const [jeito, setJeito] = useState("qr");
  const qr = jeito === "qr";
  return (
    <>
      <Filtro
        opcoes={[
          { valor: "qr", rotulo: "QR Code" },
          { valor: "foto", rotulo: "Foto" },
        ]}
        valor={jeito}
        aoMudar={setJeito}
        rotulo="Como ler a nota"
      />
      <div className="visor" aria-hidden="true">
        <div className={`visor__mira ${qr ? "visor__mira--qr" : ""}`}>
          <Icone nome={qr ? "qr" : "documento"} tamanho={qr ? 84 : 110} espessura={1.2} />
        </div>
      </div>
      <p className="dica entrada__centro">
        {qr ? "Aponte para o QR Code no fim da nota: os itens vêm certos, sem digitar." : "Sem QR Code? Fotografe a nota inteira. O que ficar em dúvida aparece para conferir."}
      </p>
      <RodapeDaEntrada aoVoltar={aoVoltar} rotulo="Usar nota de exemplo" aoSeguir={() => aoLer(qr ? NOTA_PELO_QR : NOTA_PELA_FOTO)} />
    </>
  );
}

const ARQUIVOS = [
  { nome: "nota-do-mercado.pdf", vira: "Nota: uma despesa com os itens", doc: NOTA_PELO_QR },
  { nome: "conta-de-luz.pdf", vira: "Conta: as linhas e as datas de leitura", doc: CONTA_DE_LUZ },
  { nome: "extrato.ofx", vira: "Extrato: você escolhe as compras", doc: null },
];

function Importar({ aoLer, aoAbrirExtrato, aoVoltar }) {
  return (
    <>
      <p className="dica">PDF, foto ou extrato: o app reconhece o que é e leva para a conferência certa. Toque num arquivo de exemplo.</p>
      <div className="cartao-lista">
        {ARQUIVOS.map((a) => (
          <button key={a.nome} type="button" className="linha-achado" onClick={() => (a.doc ? aoLer(a.doc) : aoAbrirExtrato())}>
            <Icone nome="documento" tamanho={24} />
            <span className="linha-achado__textos">
              <strong>{a.nome}</strong>
              <span>{a.vira}</span>
            </span>
            <Icone nome="seta" tamanho={18} />
          </button>
        ))}
      </div>
      <button type="button" className="ver-mais" onClick={aoVoltar}>
        Voltar
      </button>
    </>
  );
}

function ConectarBanco({ aoConectar, aoVoltar }) {
  return (
    <>
      <section className="cartao entrada__conectar">
        <Icone nome="banco" tamanho={40} />
        <strong>Conecte seu banco pelo Open Finance</strong>
        <ul>
          <li>Só você vê a sua lista de compras.</li>
          <li>Nada vai para o conjunto sem você marcar.</li>
          <li>O app só lê: não paga nem transfere.</li>
        </ul>
      </section>
      <RodapeDaEntrada aoVoltar={aoVoltar} rotulo="Conectar exemplo" aoSeguir={aoConectar} />
    </>
  );
}

function EscolherCompras({ estado, escolhidasAntes, aoSeguir, aoVoltar }) {
  const [marcadas, setMarcadas] = useState(escolhidasAntes);
  const [perguntando, setPerguntando] = useState(null);
  const [repetidas, setRepetidas] = useState([]);
  const escolhidas = COMPRAS_DO_BANCO.filter((c) => marcadas.includes(c.id));
  const alternar = (c, sim) => {
    if (sim && c.parecida) return setPerguntando(c.id);
    setMarcadas((l) => (sim ? [...l, c.id] : l.filter((x) => x !== c.id)));
  };
  return (
    <>
      <p className="dica">Só você vê esta lista. Marque o que é do conjunto.</p>
      <div className="cartao-lista">
        {COMPRAS_DO_BANCO.map((c) => {
          const repetida = repetidas.includes(c.id);
          return (
            <div key={c.id} className="entrada__item">
              <LinhaMarcavel rotulo={c.nome} marcada={marcadas.includes(c.id)} desabilitada={repetida} aoMudar={(sim) => alternar(c, sim)}>
                <span>
                  <strong>
                    {((estado && categoriaPorChave(estado, c.categoria)) || OUTRAS).emoji} {c.nome}
                  </strong>
                  <span>{c.quando}</span>
                </span>
                <span className="linha-despesa__fim">
                  <strong className="linha-despesa__valor">{centavosEmDinheiro(c.valor, { simbolo: false })}</strong>
                  {c.parecida && !marcadas.includes(c.id) && (
                    <span className={`status-despesa status-despesa--${repetida ? "neutro" : "ouro"}`}>{repetida ? "já lançada" : "parece repetida"}</span>
                  )}
                </span>
              </LinhaMarcavel>
              {perguntando === c.id && (
                <div className="entrada__editor" role="group" aria-label="É a mesma compra?">
                  <p>
                    Já existe uma despesa de {centavosEmDinheiro(c.valor)} em {c.quando}. <strong>É a mesma compra?</strong>
                  </p>
                  <div className="entrada__botoes">
                    <button
                      type="button"
                      className="botao botao--fantasma botao--pequeno"
                      onClick={() => {
                        setMarcadas((l) => [...l, c.id]);
                        setPerguntando(null);
                      }}
                    >
                      É outra
                    </button>
                    <button
                      type="button"
                      className="botao botao--pequeno"
                      onClick={() => {
                        setRepetidas((l) => [...l, c.id]);
                        setPerguntando(null);
                      }}
                    >
                      É a mesma
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <RodapeDaEntrada
        aoVoltar={aoVoltar}
        rotulo={escolhidas.length === 0 ? "Conferir" : `Conferir ${escolhidas.length} · ${centavosEmDinheiro(somaDosItens(escolhidas))}`}
        pronto={escolhidas.length > 0}
        aoSeguir={() => (escolhidas.length === 0 ? mostrarAviso("Marque pelo menos uma compra.") : aoSeguir(escolhidas))}
      />
    </>
  );
}

function ComoFica({ doc, conjunto, indicePorId, resultado, aoVoltar, aoFechar }) {
  const { estado, eu } = conjunto;
  const { total, geral, calculavel } = resultado;
  const { pagoPor, participantes, rateio: regra } = geral;
  const daNota = doc.tipo === "nota";
  const [itens, setItens] = useState(resultado.itens);
  const [abertos, setAbertos] = useState(false);
  const [vendo, setVendo] = useState(eu ?? pagoPor);
  const [aviso, setAviso] = useState(null);
  const quantos = `${itens.length} ${itens.length === 1 ? "item" : "itens"}`;
  const visiveis = doc.tipo === "banco" || abertos ? itens : itens.slice(0, ATE_VER_MAIS);

  const mexer = (item) => {
    const novo = sairOuVoltar(item, vendo, geral);
    setItens((l) => l.map((i) => (i.id === item.id ? novo : i)));
    const saiu = (novo.sem ?? []).includes(vendo);
    setAviso(`${nomeDe(estado, vendo)} ${saiu ? "saiu de" : "voltou para"} ${item.nome}`);
  };

  const itensNaLista = visiveis.map((i) => {
    const saiu = (i.sem ?? []).includes(vendo);
    const divide = quemDivideOItem(i, geral);
    return (
      <div key={i.id} className="linha-despesa">
        <span>
          <strong>
            {(categoriaPorChave(estado, i.categoria) ?? OUTRAS).emoji} {i.nome}
          </strong>
          <span className={i.quem || i.sem?.length ? "entrada__excecao" : ""}>{`${divide.length < participantes.length ? "Só " : ""}${gente(estado, divide)}`}</span>
        </span>
        <span className="linha-despesa__fim">
          <strong className="linha-despesa__valor">{centavosEmDinheiro(i.valor, { simbolo: false })}</strong>
          {daNota && (saiu || podeSairDoItem(i, vendo, geral)) && (
            <button type="button" className="ver-mais entrada__sair" aria-label={`${saiu ? "Voltar a dividir" : "Não é meu"}: ${i.nome}`} onClick={() => mexer(i)}>
              {saiu ? "Voltar a dividir" : "Não é meu"}
            </button>
          )}
        </span>
      </div>
    );
  });
  return (
    <>
      <p className="dica entrada__aviso" role="status">
        Protótipo: nada foi gravado. Ficaria assim em {conjunto.nome}.
      </p>
      {daNota && estado.moradores.length > 1 && (
        <section className="entrada__bloco" aria-label="Ver como">
          <p className="rotulo-secao">Ver como</p>
          <Filtro
            opcoes={estado.moradores.map((m) => ({ valor: m.id, rotulo: nomeDe(estado, m.id) }))}
            valor={vendo}
            aoMudar={(id) => {
              setVendo(id);
              setAviso(null);
            }}
            rotulo="Ver como"
            pastilhas
          />
          <p className="dica">Cada pessoa sai do que não é dela. Quem fica divide o item na mesma proporção.</p>
        </section>
      )}
      <section className="entrada__bloco" aria-label="Como fica no conjunto">
        <p className="rotulo-secao">Em Despesas</p>
        {doc.tipo === "banco" ? (
          <div className="cartao-lista">{itensNaLista}</div>
        ) : (
          <>
            <div className="cartao-lista">
              <div className="linha-despesa linha-despesa--com-ponto">
                <PontoDaDespesa status="paga" />
                <span>
                  <strong>{doc.nome}</strong>
                  <span>
                    {quemPagouEComo(estado, { pagoPor, participantes, regra })} · {quantos}
                  </span>
                </span>
                <strong className="linha-despesa__valor">{centavosEmDinheiro(total)}</strong>
              </div>
              <div className="entrada__dentro">{itensNaLista}</div>
            </div>
            {itens.length > ATE_VER_MAIS && <VerMais oQue="itens da despesa" aberta={abertos} aoClicar={() => setAbertos((v) => !v)} />}
          </>
        )}
        {aviso && (
          <p className="dica entrada__aviso" role="status">
            {vendo === (eu ?? pagoPor) ? `${aviso}.` : `${nomeDe(estado, eu ?? pagoPor)}, que lançou, recebe o aviso: “${aviso}”.`}
          </p>
        )}
      </section>
      {calculavel ? (
        <Partes estado={estado} partes={dividirEntrada(itens, geral)} indicePorId={indicePorId} />
      ) : (
        <p className="dica">A parte de cada um sai da conta do conjunto, {comoSeDivide(regra)}.</p>
      )}
      <RodapeDaEntrada aoVoltar={aoVoltar} rotulo="Concluir" aoSeguir={aoFechar} />
    </>
  );
}

function conjuntosPara(app) {
  if (app.estado) return [{ id: app.idDoConjunto ?? "aberto", nome: app.nomeDoConjunto, estado: app.estado, eu: app.eu }];
  return app.panorama
    .filter((p) => !p.estado.encerrado && p.estado.moradores.length > 0 && aceitaOTipo(p.estado, "despesa"))
    .map((p) => ({ id: p.ficha.id, nome: p.ficha.nome, estado: p.estado, eu: p.resumo?.eu }));
}

export default function EntradaDeDespesa({ app, tipo, aoVoltar, aoFechar = aoVoltar }) {
  const conjuntos = conjuntosPara(app);
  const [idEscolhido, setIdEscolhido] = useState(null);
  const conjunto = conjuntos.find((c) => c.id === idEscolhido) ?? (conjuntos.length === 1 ? conjuntos[0] : null);
  const [lista, setLista] = useState(false);
  const [doc, setDoc] = useState(null);
  const [resultado, setResultado] = useState(null);

  const indicePorId = Object.fromEntries((conjunto?.estado.moradores ?? []).map((m, i) => [m.id, i]));
  const titulo = resultado ? "Como fica" : doc ? "Conferir" : ENTRADAS.find((e) => e.valor === tipo).titulo;

  let corpo;
  if (!doc) {
    if (tipo === "escanear") corpo = <Escanear aoLer={setDoc} aoVoltar={aoVoltar} />;
    else if (lista) {
      corpo = (
        <EscolherCompras estado={conjunto?.estado} escolhidasAntes={[]} aoVoltar={() => setLista(false)} aoSeguir={(itens) => setDoc({ tipo: "banco", itens })} />
      );
    } else if (tipo === "importar") corpo = <Importar aoLer={setDoc} aoAbrirExtrato={() => setLista(true)} aoVoltar={aoVoltar} />;
    else corpo = <ConectarBanco aoConectar={() => setLista(true)} aoVoltar={aoVoltar} />;
  } else {
    corpo = (
      <>
        <div className="entrada__etapa" hidden={Boolean(resultado)}>
          {!app.estado && conjuntos.length > 1 && (
            <div className="grupo">
              <Rotulo>Em qual conjunto</Rotulo>
              <ListaDeUma rotulo="Em qual conjunto" opcoes={conjuntos.map((c) => ({ valor: c.id, rotulo: c.nome }))} valor={conjunto?.id ?? ""} aoMudar={setIdEscolhido} />
            </div>
          )}
          {conjunto ? (
            <RevisaoDaEntrada key={conjunto.id} doc={doc} conjunto={conjunto} indicePorId={indicePorId} aoVoltar={() => setDoc(null)} aoLancar={setResultado} />
          ) : (
            <>
              <p className="vazio-suave">{conjuntos.length === 0 ? "Crie um conjunto para lançar a nota nele." : "Escolha o conjunto para conferir os itens."}</p>
              <button type="button" className="ver-mais" onClick={() => setDoc(null)}>
                Voltar
              </button>
            </>
          )}
        </div>
        {resultado && <ComoFica doc={doc} conjunto={conjunto} indicePorId={indicePorId} resultado={resultado} aoVoltar={() => setResultado(null)} aoFechar={aoFechar} />}
      </>
    );
  }

  return (
    <div className="entrada">
      <div className="entrada__titulo">
        <h3>{titulo}</h3>
        <SeloPilula>exemplo</SeloPilula>
      </div>
      {corpo}
    </div>
  );
}
