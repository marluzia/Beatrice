import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { atalhoDaIAJaDecidido } from "./BotaoIA.jsx";

/** Onde fica guardado quais seções a pessoa já conheceu (neste navegador). */
export const CHAVE_DAS_APRESENTACOES = "ceder:apresentacoes";

function vistas() {
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE_DAS_APRESENTACOES) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export const jaViu = (secao) => Boolean(vistas()[secao]);

function marcarVista(secao) {
  try {
    window.localStorage.setItem(CHAVE_DAS_APRESENTACOES, JSON.stringify({ ...vistas(), [secao]: true }));
  } catch {
    /* sem armazenamento: aparece de novo na próxima vez */
  }
}

/** A altura que o balão pode ter, com os botões, para não sair da tela. */
const ALTURA_DO_BALAO = 240;

/** O retângulo do alvo na tela, com uma folga em volta. */
function medir(seletor) {
  const el = seletor ? document.querySelector(seletor) : null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return null;
  const folga = 6;
  return { top: r.top - folga, left: r.left - folga, width: r.width + folga * 2, height: r.height + folga * 2 };
}

/**
 * A apresentação de uma seção (Painel, Financeiro, Agenda, Pessoas), na
 * primeira vez que a pessoa entra nela: a tela escurece, cada parte da seção
 * se acende por vez e um balão amarelo explica para que ela serve, com Pular e
 * Próximo dentro dele; tocar na parte acesa também avança. Vista uma vez, não
 * volta.
 *
 * `passos`: [{ alvo: ".seletor", titulo, texto }]. Um passo cujo alvo não está
 * na tela (a seção não tem aquela parte neste conjunto) é pulado. O passo `ia`
 * é o da nuvem .IA, que surge ao chegar nele (`surgirIA`); quem pula antes
 * também a recebe, no fim. Se a pessoa já a tirou da tela, o passo não vem.
 */
export default function Apresentacao({ secao, nome, passos, surgirIA = null }) {
  const [ativa, setAtiva] = useState(() => !jaViu(secao));
  const [lista, setLista] = useState([]);
  const [indice, setIndice] = useState(0);
  const [caixa, setCaixa] = useState(null);

  // Depois de a seção aparecer: só os passos cujo alvo existe.
  useEffect(() => {
    if (!ativa) return undefined;
    const quadro = requestAnimationFrame(() => {
      const presentes = passos.filter(
        (p) => !p.alvo || document.querySelector(p.alvo) || (p.ia && surgirIA && !atalhoDaIAJaDecidido()),
      );
      if (presentes.length === 0) {
        marcarVista(secao);
        setAtiva(false);
      } else setLista(presentes);
    });
    return () => cancelAnimationFrame(quadro);
    // Os passos são fixos por seção: decide uma vez, ao entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativa, secao]);

  const passo = lista[indice] ?? null;

  // Leva o alvo para o meio da tela e acompanha rolagem e giro.
  useLayoutEffect(() => {
    if (!passo) return undefined;
    // A nuvem flutua (não rola com a tela): surge, e o quadro seguinte já a encontra.
    if (passo.ia) surgirIA?.();
    else document.querySelector(passo.alvo)?.scrollIntoView?.({ block: "center", behavior: "auto" });
    const atualizar = () => setCaixa(medir(passo.alvo));
    atualizar();
    const quadro = requestAnimationFrame(atualizar);
    const tempo = setTimeout(atualizar, 350);
    window.addEventListener("resize", atualizar);
    window.addEventListener("scroll", atualizar, true);
    return () => {
      clearTimeout(tempo);
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", atualizar);
      window.removeEventListener("scroll", atualizar, true);
    };
  }, [passo, surgirIA]);

  const encerrar = useCallback(() => {
    marcarVista(secao);
    setAtiva(false);
    surgirIA?.();
  }, [secao, surgirIA]);
  const avancar = useCallback(() => {
    if (indice + 1 >= lista.length) encerrar();
    else setIndice((i) => i + 1);
  }, [indice, lista.length, encerrar]);

  useEffect(() => {
    if (!passo) return undefined;
    const tecla = (e) => {
      if (e.key === "Escape") encerrar();
      // Com o foco num botão, o Enter já é o clique dele.
      if (e.key === "ArrowRight" || (e.key === "Enter" && !e.target.closest?.("button"))) avancar();
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [passo, encerrar, avancar]);

  if (!ativa || !passo) return null;

  const ultimo = indice + 1 >= lista.length;
  // O balão vai embaixo do alvo quando ele está na
  // metade de cima da tela; senão, em cima.
  const altura = typeof window !== "undefined" ? window.innerHeight : 800;
  const emCima = caixa ? caixa.top + caixa.height / 2 > altura / 2 : false;
  const lugarDoBalao = !caixa
    ? { top: "50%", transform: "translateY(-50%)" }
    : emCima
      ? { bottom: Math.max(12, Math.min(altura - ALTURA_DO_BALAO - 12, altura - caixa.top + 12)) }
      : { top: Math.max(12, Math.min(altura - ALTURA_DO_BALAO - 12, caixa.top + caixa.height + 12)) };

  return (
    <div className="apresentacao" role="dialog" aria-modal="true" aria-label={`Conheça a seção ${nome}`}>
      {caixa ? (
        <button
          type="button"
          className="apresentacao__foco"
          style={caixa}
          onClick={avancar}
          aria-label={`${passo.titulo}: avançar`}
          tabIndex={-1}
        />
      ) : (
        <div className="apresentacao__fundo" aria-hidden="true" />
      )}
      <section className="apresentacao__balao" style={lugarDoBalao} aria-live="polite">
        <span className="apresentacao__contagem">
          {nome} · {indice + 1} de {lista.length}
        </span>
        <strong className="apresentacao__titulo">{passo.titulo}</strong>
        <p className="apresentacao__texto">{passo.texto}</p>
        <div className="apresentacao__botoes">
          {!ultimo && (
            <button type="button" className="botao botao--fantasma" onClick={encerrar}>
              Pular
            </button>
          )}
          <button type="button" className="botao" onClick={avancar} autoFocus>
            {ultimo ? "Entendi" : "Próximo"}
          </button>
        </div>
      </section>
    </div>
  );
}

/** O que cada seção apresenta, de cima para baixo. */
export const APRESENTACOES = {
  hub: {
    nome: "Painel",
    passos: [
      {
        alvo: ".menu-do-conjunto",
        titulo: "Seções",
        texto: "Painel, Financeiro, Agenda e Pessoas. Toque para trocar de seção; a seta do topo sai do conjunto e volta a Conjuntos.",
      },
      {
        alvo: ".titulo-do-periodo",
        titulo: "Período",
        texto: "O mês do fechamento em andamento. Quem administra o conjunto vê o lápis ao lado, que muda o período.",
      },
      {
        alvo: ".aneis",
        titulo: "Total e meu saldo",
        texto: "Quanto o conjunto já gastou (pago e pendente) e quanto você tem a pagar ou a receber. Toque para ver os saldos no Financeiro.",
      },
      {
        alvo: ".calculadora-do-conjunto",
        titulo: "Operações",
        texto: "Lançar despesas, lembretes e registros; acertar as contas; catalogar os itens e as categorias; consultar o que foi lançado, os relatórios e o histórico.",
      },
      {
        alvo: ".quadro-do-dia",
        titulo: "Lembretes",
        texto: "O quadro dos lembretes fixados para o grupo. O alfinete fixa um novo.",
      },
      {
        ia: true,
        alvo: ".botao-ia",
        titulo: "AssessorIA",
        texto: "Esta é a AssessorIA, o recurso de inteligência artificial para otimizar as operações no conjunto via chat ou comando de voz.",
      },
    ],
  },
  analise: {
    nome: "Financeiro",
    passos: [
      {
        alvo: ".toggle-do-financeiro",
        titulo: "Saldos, Acertar e Relatório",
        texto: "Em Acertar, quem paga quem para zerar as contas, e é dali que se fecha o conjunto. No relatório, a consolidação: dados, divisão e transferências.",
      },
      {
        alvo: ".saldos-do-financeiro",
        titulo: "Saldos",
        texto: "Quanto cada pessoa pagou, quanto deve e quanto tem a receber neste período.",
      },
    ],
  },
  agenda: {
    nome: "Agenda",
    passos: [
      {
        alvo: ".calendario-topo",
        titulo: "Mês",
        texto: "As setas trocam de mês.",
      },
      {
        alvo: ".calendario-dia--hoje",
        titulo: "Dias",
        texto: "Toque num dia para ver o que foi lançado nele e marcar quem esteve (ou não) no conjunto: é isso que pesa nas divisões por dias.",
      },
      {
        alvo: ".cabecalho-conjunto__acoes",
        titulo: "Lançar no dia",
        texto: "O lápis abre o dia de hoje para lançar uma despesa ou um lembrete com a data dele.",
      },
      {
        alvo: ".legenda-alternar",
        titulo: "Legenda",
        texto: "O que cada cor e cada símbolo do calendário quer dizer.",
      },
    ],
  },
  pessoas: {
    nome: "Pessoas",
    passos: [
      {
        alvo: ".cartao-adicionar",
        titulo: "Adicionar pessoa",
        texto: "Por link, QR code, contato ou como convidado: o convidado entra na divisão sem precisar do app.",
      },
      {
        alvo: ".linha-membro",
        titulo: "Membros",
        texto: "Quem divide o conjunto. Nos três pontinhos: renomear, dizer “Sou eu”, tornar admin ou remover.",
      },
    ],
  },
};

/** A apresentação de uma seção pelo nome da tela: `<ApresentacaoDa secao="hub" />`. */
export function ApresentacaoDa({ secao, surgirIA = null }) {
  const a = APRESENTACOES[secao];
  return a ? <Apresentacao secao={secao} nome={a.nome} passos={a.passos} surgirIA={surgirIA} /> : null;
}
