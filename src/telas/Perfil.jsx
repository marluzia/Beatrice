import { useRef } from "react";
import Icone from "../componentes/Icone.jsx";
import { Avatar, emBreve } from "../componentes/Interface.jsx";
import { CabecalhoDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { AVISOS } from "../nucleo/perfil.js";
import { abrirArquivoDeConjunto } from "./FolhaDeEntrar.jsx";

/** Perfil: o seu nome, os avisos e os dados deste navegador. */
export default function Perfil({ app }) {
  const { perfil, acoes, panorama, abrir, escolherAba } = app;
  const arquivo = useRef(null);

  const escolherArquivo = (evento) => {
    abrirArquivoDeConjunto(evento.target.files?.[0], { acoes, abrir });
    evento.target.value = "";
  };

  const apagarTudo = () => {
    const quantos = panorama.length;
    const oque = quantos === 0 ? "todos os dados do app" : quantos === 1 ? "o conjunto salvo e todos os dados do app" : `os ${quantos} conjuntos salvos e todos os dados do app`;
    if (!window.confirm(`Apagar ${oque} deste navegador? Isso não tem volta. Se quiser guardar algum conjunto, use Configurar conjunto → Baixar antes.`)) return;
    app.apagarTudo();
  };

  return (
    <div className="tela">
      <CabecalhoDaAba titulo="Perfil" aoVoltar={() => escolherAba("inicio")} />

      <section className="cartao cartao--perfil">
        <Avatar nome={perfil.nome || "?"} indice={0} tamanho={64} />
        <label className="campo-novo campo-novo--cheio">
          <span className="rotulo">Seu nome</span>
          <input
            className="caixa caixa--texto"
            value={perfil.nome}
            onChange={(e) => acoes.definirNomeDoPerfil(e.target.value)}
            placeholder="Como o grupo te chama"
          />
          <span className="ajuda-campo">É por ele que o app acha “você” nos conjuntos e mostra o seu saldo.</span>
        </label>
      </section>

      <button type="button" className="linha-solta linha-solta--cartao" onClick={() => emBreve("Adicionar amigos")}>
        <span>
          <strong>Adicionar amigos</strong>
          <span>Convidar quem divide com você para ter conta no app</span>
        </span>
        <span className="selo-pilula selo-pilula--areia">em breve</span>
      </button>

      <h2 className="titulo-secao__texto titulo-secao__texto--solto">
        Avisar <em>quando</em>
      </h2>
      <div className="cartao-lista">
        {AVISOS.map((a) => {
          const ligado = perfil.avisos[a.chave] !== false;
          return (
            <label className="linha-alternar" key={a.chave}>
              <span>{a.texto}</span>
              <input type="checkbox" checked={ligado} onChange={(e) => acoes.definirAviso(a.chave, e.target.checked)} />
              <span className="caixinha" aria-hidden="true">
                {ligado && <Icone nome="check" tamanho={16} espessura={2.6} />}
              </span>
            </label>
          );
        })}
      </div>

      <h2 className="titulo-secao__texto titulo-secao__texto--solto">
        Atalho da <em>.IA</em>
      </h2>
      <div className="cartao-lista">
        <label className="linha-alternar">
          <span>Mostrar a nuvem .IA na tela (arraste-a até a lixeira para tirá-la)</span>
          <input
            type="checkbox"
            checked={app.atalhoDaIA}
            onChange={(e) => (e.target.checked ? app.ativarAtalhoDaIA() : app.desativarAtalhoDaIA())}
            aria-label="Atalho da .IA"
          />
          <span className="caixinha" aria-hidden="true">
            {app.atalhoDaIA && <Icone nome="check" tamanho={16} espessura={2.6} />}
          </span>
        </label>
      </div>

      <h2 className="titulo-secao__texto titulo-secao__texto--solto">
        Seus <em>dados</em>
      </h2>
      <section className="cartao">
        <p className="texto-apoio texto-apoio--sem-margem">
          Os {panorama.length} {panorama.length === 1 ? "conjunto fica salvo" : "conjuntos ficam salvos"} neste navegador, e só nele.
          Limpar os dados do site ou trocar de aparelho apaga tudo. Para um conjunto que você não pode perder, use Configurar
          conjunto → Baixar e guarde o arquivo.
        </p>
        <button type="button" className="botao botao--fantasma botao--largo" onClick={() => arquivo.current?.click()}>
          <Icone nome="subir" tamanho={20} /> Trazer de um arquivo
        </button>
        <input type="file" accept=".json,application/json" ref={arquivo} onChange={escolherArquivo} style={{ display: "none" }} />
      </section>

      <button type="button" className="linha-solta linha-solta--cartao" onClick={() => app.reverBoasVindas()}>
        <span>
          <strong>Rever as boas-vindas</strong>
          <span>Os passos da primeira visita, sem apagar nada</span>
        </span>
        <Icone nome="seta" tamanho={18} />
      </button>

      <button type="button" className="linha-solta linha-solta--cartao linha-solta--perigo" onClick={apagarTudo}>
        <span>
          <strong>Apagar tudo</strong>
          <span>Todos os conjuntos, o seu nome e as preferências somem deste navegador, sem volta</span>
        </span>
        <Icone nome="lixo" tamanho={18} />
      </button>

      <p className="rodape-marca">CEDER | Finanças Coletivas</p>
    </div>
  );
}
