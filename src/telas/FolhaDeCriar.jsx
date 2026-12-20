import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import { SetaComBarra } from "../componentes/Interface.jsx";
import { aceitaOTipo } from "../nucleo/lancarEm.js";

/**
 * Um cartão de lançar (despesa, registro, lembrete): tocar leva à escolha do
 * conjunto, e nele abre o formulário. O ícone é o mesmo de Lançar no conjunto,
 * no fundo da cor de cada tipo, como em Hoje: despesa vermelha, registro azul
 * e lembrete amarelo.
 */
function CartaoDeLancar({ icone, cor, nome, texto, falta, aoAbrir }) {
  return (
    <button type="button" className="criar-cartao" disabled={Boolean(falta)} onClick={aoAbrir}>
      <span className={`criar-cartao__icone evento-icone--${cor}`} aria-hidden="true">
        <Icone nome={icone} tamanho={24} />
      </span>
      <span className="criar-cartao__textos">
        <strong>{nome}</strong>
        <span>{falta ?? texto}</span>
      </span>
      <SetaComBarra />
    </button>
  );
}

/**
 * "O que vamos criar?": a folha que sobe do botão "+". Conjunto, despesa,
 * registro, lembrete. Despesa, registro e lembrete são atalhos: primeiro se
 * escolhe o conjunto, e nele abre o formulário de sempre. Todos os cartões
 * iguais, com a sombra de tecla de calculadora.
 */
export default function FolhaDeCriar({ app, aoFechar }) {
  const { panorama, comecarACriar } = app;
  const ativos = panorama.filter((p) => !p.estado.encerrado);
  const semConjunto = ativos.length === 0 ? "Crie um conjunto primeiro." : null;
  const semItens = ativos.some((p) => aceitaOTipo(p.estado, "registro"))
    ? null
    : semConjunto ?? "Registros precisam de um item lançado.";

  return (
    <div className="folha-fundo" onClick={aoFechar}>
      <section
        className="folha"
        role="dialog"
        aria-modal="true"
        aria-label="O que vamos criar?"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="folha__alca" aria-hidden="true" />
        <h2 className="titulo-tela">O que vamos criar?</h2>

        <button type="button" className="criar-cartao" onClick={comecarACriar}>
          <IconeDoTipo tipo="novoConjunto" tamanho={44} />
          <span className="criar-cartao__textos">
            <strong>Conjunto</strong>
            <span>Evento, temporada, moradia ou multi</span>
          </span>
          <SetaComBarra />
        </button>

        <CartaoDeLancar
          icone="despesa"
          cor="vermelho"
          nome="Despesa"
          texto="Avulsa ou cíclica, por arquivo, foto ou à mão"
          falta={semConjunto}
          aoAbrir={() => app.lancarEm("despesa")}
        />
        <CartaoDeLancar
          icone="registro"
          cor="azul"
          nome="Registro"
          texto="Uso de itens, aparelhos etc."
          falta={semItens}
          aoAbrir={() => app.lancarEm("registro")}
        />
        <CartaoDeLancar
          icone="nota"
          cor="ouro"
          nome="Lembrete"
          texto="Lista ou nota, para o grupo"
          falta={semConjunto}
          aoAbrir={() => app.lancarEm("lembrete")}
        />
      </section>
    </div>
  );
}
