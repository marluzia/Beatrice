import { useEffect, useRef, useState } from "react";
import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import { Avatar, emBreve } from "../componentes/Interface.jsx";
import TopoDaCriacao from "../componentes/TopoDaCriacao.jsx";
import { CabecalhoDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { MODOS, modoDe, presetValido } from "../nucleo/modos.js";
import { hojeISO } from "../nucleo/resumo.js";
import { somarDias } from "../nucleo/agenda/datas.js";
import { LISTA_DE_MOEDAS, MOEDA_PADRAO } from "../nucleo/moedas.js";

/** Um nome de exemplo por tipo, para o campo não nascer vazio de ideia. */
const EXEMPLO_DE_NOME = {
  evento: "Churrasco do sábado",
  temporada: "Viagem a Paraty",
  familia: "Lar Doce Lar",
  moradia: "República Girassol",
  multipro: "Chalé da Serra",
};

/**
 * Os tipos que a criação oferece. O Familiar não aparece sozinho: é uma
 * categoria da Moradia, escolhida no passo seguinte.
 */
const TIPOS_NA_CRIACAO = ["evento", "temporada", "moradia", "multipro"].map((chave) => MODOS[chave]);

/** As categorias da moradia: cada uma cria o conjunto do tipo dela. */
const CATEGORIAS_DA_MORADIA = [
  { chave: "compartilhada", nome: "Compartilhada", exemplos: "república, coliving, flat dividido", modo: "moradia" },
  { chave: "familiar", nome: "Familiar", exemplos: "amig@s, casal, família", modo: "familia" },
];

/**
 * As opções de "Adicionar pessoa", como teclas de calculadora: Link, QR code,
 * Contato e Convidado. Embaixo, o nome e Adicionar. Contato é quem tem conta
 * no app (pelo @); convidado entra na divisão sem conta. Link e QR code ainda
 * não funcionam.
 */
export function OpcoesDeAdicionar({ aoConvidar }) {
  const [forma, setForma] = useState("convidado");
  const [nome, setNome] = useState("");
  const campo = useRef(null);
  const contato = forma === "contato";

  // Adicionado, o campo esvazia e continua com o foco, pronto para o próximo nome.
  const confirmar = () => {
    const limpo = nome.trim().replace(/^@+/, "").trim();
    if (!limpo) return;
    aoConvidar(limpo, forma);
    setNome("");
    campo.current?.focus();
  };

  const tecla = (chave, rotulo, icone, aoTocar) => (
    <button
      type="button"
      className={`opcao-pessoa ${forma === chave ? "opcao-pessoa--ativa" : ""}`}
      aria-pressed={chave === "contato" || chave === "convidado" ? forma === chave : undefined}
      onClick={aoTocar}
    >
      <Icone nome={icone} tamanho={24} />
      <span>{rotulo}</span>
    </button>
  );

  return (
    <div className="adicionar-pessoa">
      <div className="adicionar-pessoa__opcoes">
        {tecla("link", "Link", "link", () => emBreve("Convite por link"))}
        {tecla("qr", "QR code", "qr", () => emBreve("Convite por QR code"))}
        {tecla("contato", "Contato", "contato", () => setForma("contato"))}
        {tecla("convidado", "Convidado", "convidado", () => setForma("convidado"))}
      </div>

      <div className="convidar">
        <input
          ref={campo}
          className="caixa caixa--texto"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") confirmar();
          }}
          placeholder={contato ? "@ do contato" : "Nome do convidado"}
          aria-label={contato ? "@ do contato" : "Nome do convidado"}
          autoCapitalize={contato ? "none" : "words"}
        />
        {/* Tocar em Adicionar não tira o foco do campo: o teclado do celular fica aberto. */}
        <button type="button" className="botao" onMouseDown={(e) => e.preventDefault()} onClick={confirmar} disabled={!nome.trim().replace(/^@+/, "")}>
          Adicionar
        </button>
      </div>
    </div>
  );
}

/**
 * O tubo das pessoas: um campo com o rosto de cada uma (a inicial, ou a foto
 * de quem entrou como contato e tem foto no app) e, no canto direito, a seta
 * que abre a lista, com o x de tirar cada uma. Ao lado do tubo, na mesma
 * linha, o "+" redondo de adicionar.
 */
function TuboDePessoas({ eu, pessoas, aoAdicionar, aoTirar, cheio }) {
  const [adicionando, setAdicionando] = useState(false);
  const [aberta, setAberta] = useState(false);
  // Quem acaba de entrar desliza da direita para a esquerda: a fila rola até o fim para mostrar.
  const rostos = useRef(null);
  useEffect(() => {
    const fila = rostos.current;
    if (fila) fila.scrollLeft = fila.scrollWidth;
  }, [pessoas.length]);

  return (
    <>
      <div className="tubo-pessoas__fila">
        <div className={`tubo-pessoas ${aberta ? "tubo-pessoas--aberto" : ""}`}>
          <div className="tubo-pessoas__linha">
            <div className="tubo-pessoas__rostos" role="list" aria-label="Pessoas do conjunto" ref={rostos}>
              <span role="listitem" title={eu}>
                <Avatar nome={eu} indice={0} tamanho={34} />
              </span>
              {pessoas.map((p, i) => (
                <span role="listitem" key={p.id} title={p.nome} className="tubo-pessoas__rosto--novo">
                  <Avatar nome={p.nome} indice={i + 1} tamanho={34} foto={p.foto} />
                </span>
              ))}
            </div>
            <button
              type="button"
              className="tubo-pessoas__seta"
              aria-label="Ver as pessoas"
              aria-expanded={aberta}
              onClick={() => setAberta((v) => !v)}
            >
              <Icone nome="baixo" tamanho={20} />
            </button>
          </div>

          {aberta && (
            <ul className="tubo-pessoas__lista" aria-label="Lista de pessoas">
              <li className="tubo-pessoas__item">
                <Avatar nome={eu} indice={0} tamanho={34} />
                <span className="tubo-pessoas__nome">{eu} (você)</span>
              </li>
              {pessoas.map((p, i) => (
                <li className="tubo-pessoas__item" key={p.id}>
                  <Avatar nome={p.nome} indice={i + 1} tamanho={34} foto={p.foto} />
                  <span className="tubo-pessoas__nome">
                    {p.nome}
                    <small>{p.forma === "contato" ? `@${p.nome}` : "convidado"}</small>
                  </span>
                  <button type="button" className="tubo-pessoas__tirar" aria-label={`Tirar ${p.nome}`} onClick={() => aoTirar(i)}>
                    <Icone nome="x" tamanho={16} espessura={2.2} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          className={`tubo-pessoas__mais ${adicionando ? "tubo-pessoas__mais--ativo" : ""}`}
          aria-label="Adicionar pessoa"
          aria-expanded={adicionando}
          disabled={cheio && !adicionando}
          onClick={() => setAdicionando((v) => !v)}
        >
          <Icone nome="mais" tamanho={18} espessura={2.2} />
        </button>
      </div>

      {/* As teclas e o campo ficam abertos para adicionar várias pessoas seguidas; o "+" os fecha. */}
      {adicionando && <OpcoesDeAdicionar aoConvidar={aoAdicionar} />}
    </>
  );
}

/**
 * Criar um conjunto: que tipo (o evento vem marcado) e, depois, as etapas da
 * linha de bolinhas. Aqui ficam as duas primeiras: Conjunto (na moradia, a
 * categoria; o nome, obrigatório; a moeda) e Pessoas. O Continuar de Pessoas
 * cria o conjunto (`aoCriar` recebe o pedido e o rascunho), e Itens, Despesas e
 * Período seguem em PrimeirosPassos.
 * Com `rascunho` (quem voltou de lá), abre na `etapaInicial` com tudo como
 * estava. Com `tipoInicial` (escolhido nas boas-vindas), abre em Conjunto; e,
 * com `aoVoltarAoTipo`, é lá que o tipo se troca, não na primeira tela daqui.
 */
export default function NovoConjunto({
  app,
  aoCancelar,
  aoCriar,
  rascunho = null,
  etapaInicial = "Pessoas",
  tipoInicial = null,
  aoVoltarAoTipo = null,
}) {
  const { perfil, acoes } = app;
  const [passo, setPasso] = useState(rascunho ? etapaInicial : tipoInicial ? "Conjunto" : "tipo");
  const irPara = (proximo) => {
    setPasso(proximo);
    app.aoTopo();
  };
  const [tipo, setTipo] = useState(rascunho?.tipo ?? tipoInicial ?? "evento");
  const [categoria, setCategoria] = useState(rascunho?.categoria ?? "familiar");

  const [nome, setNome] = useState(rascunho?.nome ?? "");
  const [moeda, setMoeda] = useState(rascunho?.moeda ?? MOEDA_PADRAO);
  const [meuNome, setMeuNome] = useState(rascunho?.meuNome ?? perfil?.nome ?? "");
  const [convidados, setConvidados] = useState(rascunho?.convidados ?? []);

  // O tipo que o conjunto vai ter de fato: na moradia, o da categoria escolhida.
  const tipoFinal = tipo === "moradia" ? CATEGORIAS_DA_MORADIA.find((c) => c.chave === categoria).modo : tipo;
  const modo = modoDe(tipoFinal);
  // A moradia compartilhada nasce com o jeito padrão de dividir o uso comum (dá para trocar depois).
  const presetAtual = presetValido(tipoFinal, undefined);

  if (passo === "tipo") {
    return (
      <div className="tela tela--com-rodape">
        <CabecalhoDaAba titulo="Que tipo de conjunto?" aoVoltar={aoCancelar} />
        <p className="texto-apoio">O tipo não muda o cálculo: muda com o que o conjunto abre e como as telas perguntam.</p>

        <div className="pilha" role="radiogroup" aria-label="Tipo de conjunto">
          {TIPOS_NA_CRIACAO.map((m) => {
            const ativo = m.chave === tipo;
            return (
              <button
                key={m.chave}
                type="button"
                role="radio"
                aria-checked={ativo}
                className={`tipo-cartao ${ativo ? "tipo-cartao--ativo" : ""}`}
                onClick={() => setTipo(m.chave)}
              >
                <IconeDoTipo tipo={m.chave} tamanho={60} />
                <span className="tipo-cartao__textos">
                  <span className="tipo-cartao__nome">
                    {m.nome}
                    {!m.pago && <span className="selo-gratis">grátis</span>}
                  </span>
                  <span className="tipo-cartao__exemplo">{m.exemplo}</span>
                  <span className="tipo-cartao__descricao">{m.descricao}</span>
                </span>
                <span className={`marcador ${ativo ? "marcador--ativo" : ""}`} aria-hidden="true">
                  {ativo && <Icone nome="check" tamanho={16} espessura={2.6} />}
                </span>
              </button>
            );
          })}
        </div>

        {tipo === "multipro" && (
          <p className="nota-tipo">
            Calculadora completa: a régua do uso comum é livre a cada fechamento, e na agenda vocês escolhem marcar a estadia
            de cada um ou as faltas (dá para trocar depois).
          </p>
        )}

        <div className="rodape-fixo rodape-fixo--dois">
          <button type="button" className="botao botao--fantasma" onClick={aoCancelar}>
            Voltar
          </button>
          <button type="button" className="botao" onClick={() => irPara("Conjunto")}>
            Continuar
          </button>
        </div>
      </div>
    );
  }

  // O nome é obrigatório: sem ele não se passa de Conjunto.
  const temNome = nome.trim() !== "";
  const criar = () => {
    if (!temNome) return;
    const eu = meuNome.trim();
    if (eu && eu !== perfil?.nome) acoes.definirNomeDoPerfil(eu);
    // A data do conjunto é a de hoje: ele nasce agora, e isso não se edita.
    // A temporada começa hoje com uma semana; o período se ajusta em Financeiro.
    const hoje = hojeISO();
    aoCriar({
      nome: nome.trim(),
      modo: tipoFinal,
      preset: presetAtual ?? undefined,
      voce: eu || "Você",
      convidados: convidados.map((c) => c.nome),
      moeda,
      desde: hoje,
      ate: tipo === "temporada" ? somarDias(hoje, 6) : null,
    }, { tipo, categoria, nome, moeda, meuNome, convidados });
  };

  const voltarAoTipo = aoVoltarAoTipo ?? (() => irPara("tipo"));

  if (passo === "Pessoas") {
    return (
      <div className="tela tela--com-rodape">
        <TopoDaCriacao modo={modo} etapa={passo} aoVoltar={() => irPara("Conjunto")} aoEscolher={irPara} />

        <div className="formulario">
          {!perfil?.nome && (
            <label className="campo-novo">
              <span className="rotulo">Seu nome</span>
              <input
                className="caixa caixa--texto"
                value={meuNome}
                onChange={(e) => setMeuNome(e.target.value)}
                placeholder="Como o grupo te chama"
              />
            </label>
          )}

          <div className="campo-novo">
            <span className="rotulo">Pessoas · pode adicionar depois</span>
            <TuboDePessoas
              eu={meuNome.trim() || "Você"}
              pessoas={convidados}
              cheio={convidados.length + 1 >= modo.maximoDeMoradores}
              aoAdicionar={(n, forma) => {
                if (convidados.length + 1 >= modo.maximoDeMoradores) return;
                // A foto vem do perfil no app de quem entra como contato (quando houver contas).
                setConvidados((l) => [...l, { id: `p${Date.now()}-${l.length}`, nome: n, forma, foto: null }]);
              }}
              aoTirar={(i) => setConvidados((l) => l.filter((_, j) => j !== i))}
            />
            {convidados.length + 1 >= modo.maximoDeMoradores && (
              <span className="ajuda-campo">Este tipo vai até {modo.maximoDeMoradores} pessoas.</span>
            )}
          </div>
        </div>

        <div className="rodape-fixo rodape-fixo--dois">
          <button type="button" className="botao botao--fantasma" onClick={() => irPara("Conjunto")}>
            Voltar
          </button>
          <button type="button" className="botao" onClick={criar}>
            Continuar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="tela tela--com-rodape">
      <TopoDaCriacao modo={modo} etapa={passo} aoVoltar={voltarAoTipo} aoEscolher={irPara} />

      <div className="formulario">
        {/* Na moradia, a categoria decide o tipo do conjunto: familiar ou compartilhada. */}
        {tipo === "moradia" && (
          <div className="campo-novo">
            <span className="rotulo">Categoria da moradia</span>
            <div className="cartao-lista" role="radiogroup" aria-label="Categoria da moradia">
              {CATEGORIAS_DA_MORADIA.map((c) => {
                const ativo = c.chave === categoria;
                const maximo = modoDe(c.modo).maximoDeMoradores;
                const naoCabe = convidados.length + 1 > maximo;
                return (
                  <button
                    key={c.chave}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    className="opcao-radio"
                    disabled={naoCabe}
                    onClick={() => setCategoria(c.chave)}
                  >
                    <span className={`radio ${ativo ? "radio--ativo" : ""}`} aria-hidden="true" />
                    <span className="opcao-radio__textos">
                      <span className="opcao-radio__nome">
                        {c.nome}
                        {!modoDe(c.modo).pago && <span className="selo-gratis">grátis</span>}
                      </span>
                      <span>{naoCabe ? `Até ${maximo} pessoas.` : c.exemplos}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <label className="campo-novo">
          <span className="rotulo">Nome</span>
          <input
            className="caixa caixa--texto"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder={EXEMPLO_DE_NOME[tipoFinal]}
            aria-label="Nome do conjunto"
            required
            aria-required="true"
          />
          <span className="ajuda-campo">Obrigatório.</span>
        </label>

        <label className="campo-novo">
          <span className="rotulo">Moeda</span>
          <select
            className="caixa caixa--texto"
            value={moeda}
            onChange={(e) => setMoeda(e.target.value)}
            aria-label="Moeda do conjunto"
          >
            {LISTA_DE_MOEDAS.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.bandeira} {m.nome} ({m.simbolo})
              </option>
            ))}
          </select>
          <span className="ajuda-campo">
            Todos os valores do conjunto ficam nesta moeda. Ela não muda depois de criar.
          </span>
        </label>
      </div>

      <div className="rodape-fixo rodape-fixo--dois">
        <button type="button" className="botao botao--fantasma" onClick={voltarAoTipo}>
          Voltar
        </button>
        <button type="button" className="botao" disabled={!temNome} onClick={() => irPara("Pessoas")}>
          Continuar
        </button>
      </div>
    </div>
  );
}
