import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import { SetaComBarra } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { nomeDeArquivo } from "../nucleo/arquivo.js";
import EscolhaDePreset from "../passos/EscolhaDePreset.jsx";
import { presetDe, presetsDe } from "../nucleo/modos.js";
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

/** Configurar conjunto: nome, descrição, data, tipo, uso comum, você e as ações do conjunto (entre elas, Gerenciar categorias). */
export default function Configurar({ app }) {
  const { estado, modo, acoes, idDoConjunto, nomeDoConjunto, eu, ir } = app;
  const preset = presetDe(estado);
  const presets = presetsDe(estado.modo);
  const temporada = modo.chave === "temporada";

  return (
    <div className="tela">
      <CabecalhoDaSecao app={app} secao="Configurar conjunto" />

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
        {/* Moeda e data nasceram com o conjunto: aparecem, mas não se editam. */}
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
          {temporada ? " O período da temporada fica no painel, na aba Período." : ""}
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
      <p className="nota-tipo">O tipo fica como foi criado.{presets.length > 0 ? " Aqui só muda o jeito de dividir o uso comum." : ""}</p>
      {presets.length > 0 && (
        <>
          <h2 className="titulo-secao__texto titulo-secao__texto--solto">Como dividir o uso comum</h2>
          <p className="texto-apoio">Vale para todos os fechamentos. Trocar pode desfazer a escolha de quem cede.</p>
          <EscolhaDePreset modo={estado.modo} valor={preset?.chave} aoMudar={acoes.definirPreset} />
        </>
      )}
      {modo.marcacaoEscolhida && (
        <>
          <h2 className="titulo-secao__texto titulo-secao__texto--solto">
            Na agenda, <em>marcar</em>
          </h2>
          <p className="texto-apoio">Trocar não converte nada: a estadia e a falta guardam, cada uma, os dias marcados nela.</p>
          <div className="cartao-lista" role="radiogroup" aria-label="O que a agenda marca">
            {[
              { valor: "presenca", nome: "Estadia", texto: "Marca-se quem esteve. Quem não marcou nenhum dia conta zero." },
              { valor: "ausencia", nome: "Falta", texto: "Marca-se quem saiu. Quem não marcou nada esteve o período inteiro." },
            ].map((o) => {
              const ativo = modo.presenca === o.valor;
              return (
                <button
                  key={o.valor}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  className="opcao-radio"
                  onClick={() => acoes.definirMarcacao(o.valor)}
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
      )}
      {(estado.modo === "familia" || estado.modo === "multipro" || preset?.chave === "livre") && (
        <p className="nota-tipo">A régua do uso comum (por igual ↔ por dias) fica no rateio, em Fechar contas.</p>
      )}

      <h2 className="titulo-secao__texto titulo-secao__texto--solto">Ações</h2>
      <div className="cartao-lista">
        <button type="button" className="linha-solta" onClick={() => ir("categorias")}>
          <span>
            <strong>Gerenciar categorias</strong>
            <span>Criar, renomear ou apagar as categorias das despesas</span>
          </span>
          <SetaComBarra />
        </button>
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
    </div>
  );
}
