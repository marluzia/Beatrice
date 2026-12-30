import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import { SetaComBarra } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao, MenuDeCima } from "../componentes/CabecalhoDoConjunto.jsx";
import { nomeDeArquivo } from "../nucleo/arquivo.js";
import UsoComum, { temUsoComum } from "../passos/UsoComum.jsx";
import { polaridadeDaPessoa, temItens } from "../nucleo/modos.js";
import { nomeDaMoeda } from "../nucleo/moedas.js";
import { nomeDe } from "../nucleo/resumo.js";

/** "01/08/2026" */
const diaPorExtensoCurto = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

function baixar(nome, texto) {
  try {
    const url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${nomeDeArquivo(nome)}.ceder.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch {
    /* sem download neste navegador */
  }
}

const PARTES = [
  { chave: "geral", nome: "Geral" },
  { chave: "preferencias", nome: "Preferências" },
];

const MARCACOES = [
  { valor: "presenca", nome: "Estadia", texto: "Marco os dias em que estive. Sem nenhum dia marcado, conto zero." },
  { valor: "ausencia", nome: "Falta", texto: "Marco os dias em que saí. Sem nenhum dia marcado, estive o período inteiro." },
];

function MarcacaoDaAgenda({ marcacao, aoMudar }) {
  return (
    <>
      <p className="texto-apoio">
        Vale só para você: cada pessoa escolhe como marcar os próprios dias. Trocar não converte nada: a estadia e a falta guardam, cada uma, os dias marcados nela.
      </p>
      <div className="cartao-lista" role="radiogroup" aria-label="O que eu marco na agenda">
        {MARCACOES.map((o) => {
          const ativo = marcacao === o.valor;
          return (
            <button
              key={o.valor}
              type="button"
              role="radio"
              aria-checked={ativo}
              className="opcao-radio"
              onClick={() => aoMudar(o.valor)}
            >
              <span className={`radio ${ativo ? "radio--ativo" : ""}`} aria-hidden="true" />
              <span className="opcao-radio__textos">
                <span className="opcao-radio__nome">{o.nome}</span>
                <span>{o.texto}</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Preferencia({ nome, texto, aoClicar }) {
  return (
    <button type="button" className="linha-solta" onClick={aoClicar}>
      <span>
        <strong>{nome}</strong>
        <span>{texto}</span>
      </span>
      <SetaComBarra />
    </button>
  );
}

export default function Configurar({ app, rota }) {
  const { estado, modo, acoes, idDoConjunto, nomeDoConjunto, eu, ir } = app;
  const temporada = modo.chave === "temporada";
  // A aba fica na rota: voltar de Categorias ou de Itens cai em Preferências.
  const aba = rota?.aba ?? "geral";
  const pessoaQueSou = estado.moradores.find((m) => m.id === eu);
  const marcacao = polaridadeDaPessoa(estado, pessoaQueSou);
  const [modal, setModal] = useState(null);
  const fecharModal = useCallback(() => setModal(null), []);

  return (
    <div className="tela">
      <div className="topo-do-conjunto">
        <CabecalhoDaSecao app={app} secao="Configurar conjunto" />
        <MenuDeCima
          rotulo="O que configurar"
          secoes={PARTES}
          atual={aba}
          aoEscolher={(v) => app.trocar("configurar", { aba: v })}
        />
      </div>

      {aba === "preferencias" ? (
        <>
          <div className="cartao-lista">
            {/* É de cada pessoa: sem saber quem é você, não há o que escolher. */}
            {modo.marcacaoEscolhida && pessoaQueSou && (
              <Preferencia
                nome="Agenda"
                texto={marcacao === "presenca" ? "Você marca a sua estadia" : "Você marca a sua falta"}
                aoClicar={() => setModal("agenda")}
              />
            )}
            <Preferencia nome="Categorias" texto="Criar, renomear ou apagar as categorias das despesas" aoClicar={() => ir("categorias")} />
            {temItens(modo) && <Preferencia nome="Itens" texto="Os aparelhos ou equipamentos que geram registros de uso" aoClicar={() => ir("itens")} />}
            {temUsoComum(estado) && (
              <Preferencia nome="Uso comum" texto="Como dividir a parte das contas que nenhum aparelho explica" aoClicar={() => setModal("usoComum")} />
            )}
          </div>
          {modal &&
            createPortal(
              <FolhaDeLancamento titulo={modal === "agenda" ? "Agenda" : "Uso comum"} aoFechar={fecharModal}>
                {modal === "agenda" ? <MarcacaoDaAgenda marcacao={marcacao} aoMudar={(v) => acoes.definirMarcacao(eu, v)} /> : <UsoComum estado={estado} acoes={acoes} />}
              </FolhaDeLancamento>,
              document.body,
            )}
        </>
      ) : (
        <>
          <div className="formulario">
            <label className="campo-novo">
              <span className="rotulo">Nome</span>
              <input
                className="caixa caixa--texto"
                defaultValue={nomeDoConjunto}
                onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== nomeDoConjunto && acoes.renomear(idDoConjunto, e.target.value)}
              />
            </label>
            <label className="campo-novo">
              <span className="rotulo">Descrição (opcional)</span>
              <textarea
                className="caixa caixa--texto caixa--area"
                rows={2}
                value={estado.descricao ?? ""}
                onChange={(e) => acoes.definirCampoDoConjunto("descricao", e.target.value)}
              />
            </label>
            <div className="linha-campos linha-campos--duas">
              <div className="campo-novo">
                <span className="rotulo">Moeda</span>
                <span className="caixa caixa--texto caixa--fixa" aria-label="Moeda do conjunto">
                  {nomeDaMoeda(estado.moeda)}
                </span>
              </div>
              <div className="campo-novo">
                <span className="rotulo">Criado em</span>
                <span className="caixa caixa--texto caixa--fixa" aria-label="Data de criação">
                  {estado.desde ? diaPorExtensoCurto(estado.desde) : "—"}
                </span>
              </div>
            </div>
            <span className="ajuda-campo ajuda-campo--colada">
              A moeda e a data de criação vêm de quando o conjunto foi criado e não mudam.
              {temporada ? " O período da temporada se ajusta no Painel, no lápis ao lado do mês." : ""}
            </span>
            <label className="campo-novo">
              <span className="rotulo">Quem é você aqui</span>
              <select className="caixa caixa--texto" value={eu ?? ""} onChange={(e) => acoes.definirVoce(e.target.value)}>
                <option value="">Ninguém (só organizo)</option>
                {estado.moradores.map((m) => (
                  <option key={m.id} value={m.id}>
                    {nomeDe(estado, m.id)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <h2 className="titulo-secao__texto titulo-secao__texto--solto">Tipo</h2>
          <section className="cartao cartao--tipo">
            <IconeDoTipo tipo={estado.modo} tamanho={56} />
            <span>
              <strong>{modo.nome}</strong>
              <span>{modo.descricao}</span>
            </span>
          </section>
          <p className="nota-tipo">O tipo fica como foi criado.</p>
          <h2 className="titulo-secao__texto titulo-secao__texto--solto">Ações</h2>
          <div className="cartao-lista">
            <button
              type="button"
              className="linha-solta"
              onClick={() => {
                const texto = acoes.exportar(idDoConjunto);
                if (texto) baixar(nomeDoConjunto, texto);
              }}
            >
              <span>
                <strong>Baixar</strong>
                <span>Um arquivo .ceder.json para guardar ou abrir noutro aparelho</span>
              </span>
              <Icone nome="baixar" tamanho={18} />
            </button>
            <button
              type="button"
              className="linha-solta"
              onClick={() => {
                if (window.confirm(`Isso zera "${nomeDoConjunto}" e começa do zero, mantendo o tipo, as pessoas e os lembretes. Continuar?`)) acoes.recomecar();
              }}
            >
              <span>
                <strong>Zerar este conjunto</strong>
                <span>Apaga valores, contas e usos; mantém quem é quem</span>
              </span>
              <Icone nome="atualizar" tamanho={18} />
            </button>
            <button
              type="button"
              className="linha-solta linha-solta--perigo"
              onClick={() => {
                if (window.confirm(`Apagar "${nomeDoConjunto}" deste navegador? Isso não tem volta. Se quiser guardar, use Baixar antes.`)) {
                  acoes.apagarConjunto(idDoConjunto);
                }
              }}
            >
              <span>
                <strong>Apagar conjunto</strong>
                <span>Some deste navegador, sem volta</span>
              </span>
              <Icone nome="lixo" tamanho={18} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
