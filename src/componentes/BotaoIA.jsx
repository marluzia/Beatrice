import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { emBreve } from "./Interface.jsx";

/** Onde o botão ficou da última vez que foi arrastado (neste navegador). */
export const CHAVE_DA_POSICAO_DA_IA = "ceder:posicaoDaIA";

/** O lado do botão, em px. */
const TAMANHO = 68;
/** A folga mínima das bordas e do menu de baixo. */
const MARGEM = 12;
/** A largura da coluna do app (a mesma de .app). */
const COLUNA = 560;
/** Andar menos que isso entre apertar e soltar é um toque, não um arrasto. */
const TOQUE = 6;

/**
 * A estrela de 8 pontas, gordinha: o raio ondula oito vezes na volta
 * (pontas suaves) e o ângulo torce um pouco a cada onda (pontas sinuosas,
 * levemente viradas, como um cata-vento).
 */
function caminhoDaEstrela({ pontas = 8, raio = 42.5, fundura = 0.13, torcao = 0.07, passos = 192 } = {}) {
  const pontos = [];
  for (let i = 0; i < passos; i++) {
    const t = (i / passos) * Math.PI * 2;
    const r = raio * (1 + fundura * Math.cos(pontas * t));
    const a = t + torcao * Math.sin(pontas * t) - Math.PI / 2;
    pontos.push(`${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pontos.join("L")}Z`;
}

const ESTRELA = caminhoDaEstrela();

function lerPosicao() {
  try {
    const p = JSON.parse(window.localStorage.getItem(CHAVE_DA_POSICAO_DA_IA) ?? "null");
    if (p && Number.isFinite(p.direita) && Number.isFinite(p.acima)) return p;
  } catch {
    /* sem posição guardada: o canto de baixo à direita */
  }
  return { direita: 16, acima: 16 };
}

function guardarPosicao(p) {
  try {
    window.localStorage.setItem(CHAVE_DA_POSICAO_DA_IA, JSON.stringify(p));
  } catch {
    /* sem armazenamento: volta ao canto na próxima vez */
  }
}

/**
 * Onde acaba a parte livre da tela: o topo do menu de baixo, que é a barra
 * de abas ou, nas telas de ação, o rodapé com os botões (Voltar, Continuar,
 * Criar…). Os rodapés de dentro dos modais não contam: o modal cobre o botão.
 */
function limiteDeBaixo() {
  let limite = window.innerHeight;
  for (const el of document.querySelectorAll(".barra-inferior, .rodape-fixo")) {
    if (el.closest(".folha, .apresentacao")) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top < limite) limite = r.top;
  }
  return limite;
}

/** A régua da tela agora: onde começa a coluna do app, a largura dela e o limite de baixo. */
function medirTela() {
  const largura = Math.min(window.innerWidth, COLUNA);
  return { esquerda: (window.innerWidth - largura) / 2, largura, baixo: limiteDeBaixo() };
}

/** Mantém a posição dentro da coluna e acima do menu de baixo. */
function dentro({ direita, acima }, tela) {
  const maxDireita = Math.max(MARGEM, tela.largura - TAMANHO - MARGEM);
  const maxAcima = Math.max(MARGEM, tela.baixo - TAMANHO - MARGEM);
  return {
    direita: Math.min(Math.max(direita, MARGEM), maxDireita),
    acima: Math.min(Math.max(acima, MARGEM), maxAcima),
  };
}

/**
 * O atalho do chat com IA: uma estrela lilás de 8 pontas, com ".IA" no meio,
 * flutuando no canto de baixo à direita. Dá para arrastar para qualquer lugar
 * da tela, menos por cima do menu de baixo: a posição conta a partir do topo
 * dele, então quando o menu muda (barra de abas, rodapé de botões) o botão
 * sobe ou desce junto e nunca o cobre.
 */
export default function BotaoIA({ aoAbrir = () => emBreve("Chat com IA") }) {
  const [posicao, setPosicao] = useState(lerPosicao);
  const [tela, setTela] = useState(() => (typeof window === "undefined" ? null : medirTela()));
  const arrasto = useRef(null);

  const remedir = useCallback(() => {
    const nova = medirTela();
    setTela((t) => (t && t.esquerda === nova.esquerda && t.largura === nova.largura && t.baixo === nova.baixo ? t : nova));
  }, []);

  // A cada tela nova (e quando um rodapé aparece ou some), mede de novo o menu de baixo.
  useLayoutEffect(remedir);
  useEffect(() => {
    let quadro = 0;
    const depois = () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(remedir);
    };
    const observador = new MutationObserver(depois);
    observador.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", depois);
    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
      window.removeEventListener("resize", depois);
    };
  }, [remedir]);

  if (!tela) return null;
  const { direita, acima } = dentro(posicao, tela);

  const apertar = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    arrasto.current = { x: e.clientX, y: e.clientY, inicio: { direita, acima }, moveu: false };
  };
  const mover = (e) => {
    const a = arrasto.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    const dy = e.clientY - a.y;
    if (!a.moveu && Math.hypot(dx, dy) < TOQUE) return;
    a.moveu = true;
    setPosicao(dentro({ direita: a.inicio.direita - dx, acima: a.inicio.acima - dy }, medirTela()));
  };
  const soltar = () => {
    const a = arrasto.current;
    if (!a) return;
    if (a.moveu) guardarPosicao(dentro(posicao, medirTela()));
  };
  const tocar = () => {
    // Depois de arrastar, soltar não abre o chat.
    const a = arrasto.current;
    arrasto.current = null;
    if (a?.moveu) return;
    aoAbrir();
  };

  return (
    <button
      type="button"
      className="botao-ia"
      aria-label="Chat com IA"
      style={{
        left: tela.esquerda + tela.largura - direita - TAMANHO,
        top: tela.baixo - acima - TAMANHO,
        width: TAMANHO,
        height: TAMANHO,
      }}
      onPointerDown={apertar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={() => (arrasto.current = null)}
      onClick={tocar}
    >
      <svg className="botao-ia__estrela" viewBox="0 0 100 100" aria-hidden="true">
        <path d={ESTRELA} />
      </svg>
      <span className="botao-ia__texto" aria-hidden="true">
        .IA
      </span>
    </button>
  );
}
