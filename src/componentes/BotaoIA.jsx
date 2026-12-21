import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { emBreve } from "./Interface.jsx";

/** Onde o botão ficou da última vez que foi arrastado (neste navegador). */
export const CHAVE_DA_POSICAO_DA_IA = "ceder:posicaoDaIA";

/**
 * O atalho da .IA está na tela? "1" sim, "0" não (foi para a lixeira ou
 * desligado no Perfil). Sem nada guardado, o atalho ainda não surgiu (surge na
 * apresentação do Painel): só quem já conhecia a CEDER antes do
 * atalho existir (boas-vindas vistas) o tem desde já.
 */
export const CHAVE_DO_ATALHO_DA_IA = "ceder:atalhoIA";

export function lerAtalhoDaIA() {
  try {
    const v = window.localStorage.getItem(CHAVE_DO_ATALHO_DA_IA);
    if (v === "1" || v === "0") return v === "1";
    return window.localStorage.getItem("ceder:boasVindas") === "1";
  } catch {
    return true;
  }
}

/** O atalho já surgiu alguma vez (ou já foi decidido)? */
export function atalhoDaIAJaDecidido() {
  try {
    return window.localStorage.getItem(CHAVE_DO_ATALHO_DA_IA) !== null;
  } catch {
    return true;
  }
}

export function guardarAtalhoDaIA(ligado) {
  try {
    window.localStorage.setItem(CHAVE_DO_ATALHO_DA_IA, ligado ? "1" : "0");
  } catch {
    /* sem armazenamento: vale só nesta visita */
  }
}

/**
 * O surgimento: a própria nuvem nasce pequenina e se expande até o tamanho
 * final enquanto quica 3 vezes, como uma bola. A cada quique ela sobe
 * RESTITUICAO² da altura anterior e fica RESTITUICAO do tempo anterior no ar
 * (altura e tempo caem em progressão geométrica), e amassa um pouco ao tocar
 * o chão. Roda como animação do navegador (transform), sem redesenhar a forma.
 */
const SURGIR = 3200;
const ESCALA_INICIAL = 0.12;
const QUIQUES = 3;
const ALTURA_DO_QUIQUE = 34;
const RESTITUICAO = 0.6;
const AMASSO = 0.14;
/** Até onde do tempo vão os quiques; o resto é a nuvem se desamassando no chão. */
const FIM_DOS_QUIQUES = 0.88;

/** Os quadros do surgimento: subida (parábola de cada quique), escala e amasso no chão. */
function quadrosDoSurgimento(passos = 120) {
  const tempos = Array.from({ length: QUIQUES }, (_, n) => RESTITUICAO ** n);
  const soma = tempos.reduce((a, b) => a + b, 0);
  // Os instantes (de 0 a 1) em que a nuvem toca o chão, e quanto amassa em cada um.
  const toques = [];
  let acumulado = 0;
  tempos.forEach((d, n) => {
    acumulado += (d / soma) * FIM_DOS_QUIQUES;
    toques.push({ em: acumulado, quanto: AMASSO * RESTITUICAO ** n });
  });
  const quadros = [];
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    // Cresce depressa no começo e assenta devagar no fim.
    const escala = ESCALA_INICIAL + (1 - ESCALA_INICIAL) * (1 - (1 - t) ** 3);
    let resto = (t / FIM_DOS_QUIQUES) * soma;
    let altura = ALTURA_DO_QUIQUE;
    let subida = 0;
    for (const d of tempos) {
      if (resto < d) {
        const s = resto / d;
        subida = 4 * altura * s * (1 - s);
        break;
      }
      resto -= d;
      altura *= RESTITUICAO ** 2;
    }
    const amasso = toques.reduce((m, c) => Math.max(m, c.quanto * Math.max(0, 1 - Math.abs(t - c.em) / 0.04)), 0);
    quadros.push({
      offset: t,
      transform: `translateY(${(-subida).toFixed(2)}px) scale(${(escala * (1 + amasso)).toFixed(4)}, ${(escala * (1 - amasso)).toFixed(4)})`,
    });
  }
  return quadros;
}

/** A que distância do centro da lixeira o dedo conta como "em cima dela". */
const PERTO_DA_LIXEIRA = 52;

/** O centro da lixeira (o "+" virado lixeira, ou a lixeira solta), se ela está na tela. */
function centroDaLixeira() {
  const el = document.querySelector("[data-lixeira-ia]");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}


/** O lado do botão, em px. */
const TAMANHO = 68;
/** A folga mínima das bordas e do menu de baixo. */
const MARGEM = 12;
/** A largura da coluna do app (a mesma de .app). */
const COLUNA = 560;
/** Andar menos que isso entre apertar e soltar é um toque, não um arrasto. */
const TOQUE = 6;

/**
 * A nuvem de 8 ondas, gordinha: o raio ondula oito vezes na volta
 * (bordas suaves) e o ângulo torce um pouco a cada onda (ondas sinuosas,
 * levemente viradas, como um cata-vento).
 */
function caminhoDaNuvem({ ondas = 8, raio = 42.5, fundura = 0.13, torcao = 0.07, passos = 192 } = {}) {
  const pontos = [];
  for (let i = 0; i < passos; i++) {
    const t = (i / passos) * Math.PI * 2;
    const r = raio * (1 + fundura * Math.cos(ondas * t));
    const a = t + torcao * Math.sin(ondas * t) - Math.PI / 2;
    pontos.push(`${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pontos.join("L")}Z`;
}

const NUVEM = caminhoDaNuvem();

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
 * O da apresentação conta: ela mostra a nuvem.
 */
function limiteDeBaixo() {
  let limite = window.innerHeight;
  for (const el of document.querySelectorAll(".barra-inferior, .rodape-fixo")) {
    if (el.closest(".folha")) continue;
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
 * O atalho do chat com IA: uma nuvem lilás de 8 ondas, com ".IA" no meio,
 * flutuando no canto de baixo à direita. Dá para arrastar para qualquer lugar
 * da tela, menos por cima do menu de baixo: a posição conta a partir do topo
 * dele, então quando o menu muda (barra de abas, rodapé de botões) o botão
 * sobe ou desce junto e nunca o cobre.
 *
 * Surge (a cada `surgimento` novo) pequenina e se expande quicando até o
 * tamanho final; só então aparece o ".IA". Enquanto é arrastado, a lixeira aparece no lugar do "+" (`aoArrastar`: "arrastando",
 * "sobre" a lixeira, ou null ao soltar); solto em cima dela, sai da tela
 * (`aoDescartar`).
 */
export default function BotaoIA({
  aoAbrir = () => emBreve("Chat com IA"),
  surgimento = 0,
  aoArrastar = () => {},
  aoDescartar = () => {},
}) {
  const [posicao, setPosicao] = useState(lerPosicao);
  const [tela, setTela] = useState(() => (typeof window === "undefined" ? null : medirTela()));
  const arrasto = useRef(null);
  // Em cima da lixeira: o centro dela, para o botão encaixar ali.
  const [naLixeira, setNaLixeira] = useState(null);
  // A nuvem surgindo (a cada `surgimento` novo): cresce quicando, e o ".IA" aparece no fim.
  const corpo = useRef(null);
  const texto = useRef(null);
  const [surgindo, setSurgindo] = useState(surgimento > 0);
  useLayoutEffect(() => {
    if (!(surgimento > 0)) return undefined;
    const reduz = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduz) {
      setSurgindo(false);
      return undefined;
    }
    setSurgindo(true);
    const el = corpo.current;
    // Sem animações do navegador (testes), só marca o tempo do surgimento.
    if (typeof el?.animate !== "function") {
      const t = setTimeout(() => setSurgindo(false), SURGIR);
      return () => clearTimeout(t);
    }
    const nuvem = el.animate(quadrosDoSurgimento(), { duration: SURGIR, easing: "linear", fill: "backwards" });
    const ia = texto.current?.animate(
      [
        { opacity: 0, transform: "scale(0.6)", offset: 0 },
        { opacity: 0, transform: "scale(0.6)", offset: 0.75 },
        { opacity: 1, transform: "scale(1)", offset: 1 },
      ],
      { duration: SURGIR, easing: "ease-out", fill: "backwards" },
    );
    nuvem.onfinish = () => setSurgindo(false);
    return () => {
      nuvem.cancel();
      ia?.cancel();
    };
  }, [surgimento]);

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
    if (!a.moveu) aoArrastar("arrastando");
    a.moveu = true;
    // Perto da lixeira, o botão encaixa nela.
    const lixeira = centroDaLixeira();
    const perto = lixeira && Math.hypot(e.clientX - lixeira.x, e.clientY - lixeira.y) < PERTO_DA_LIXEIRA ? lixeira : null;
    if (Boolean(perto) !== Boolean(a.naLixeira)) aoArrastar(perto ? "sobre" : "arrastando");
    a.naLixeira = perto;
    setNaLixeira(perto);
    setPosicao(dentro({ direita: a.inicio.direita - dx, acima: a.inicio.acima - dy }, medirTela()));
  };
  const soltar = () => {
    const a = arrasto.current;
    if (!a) return;
    if (a.moveu && a.naLixeira) {
      // O arrasto fica marcado: o clique que vem depois de soltar não abre o chat.
      setNaLixeira(null);
      aoArrastar(null);
      return aoDescartar();
    }
    if (a.moveu) {
      guardarPosicao(dentro(posicao, medirTela()));
      aoArrastar(null);
    }
  };
  const cancelar = () => {
    if (arrasto.current?.moveu) aoArrastar(null);
    arrasto.current = null;
    setNaLixeira(null);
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
      className={`botao-ia ${surgindo ? "botao-ia--surgindo" : ""} ${naLixeira ? "botao-ia--na-lixeira" : ""}`}
      aria-label="Chat com IA"
      style={{
        left: naLixeira ? naLixeira.x - TAMANHO / 2 : tela.esquerda + tela.largura - direita - TAMANHO,
        top: naLixeira ? naLixeira.y - TAMANHO / 2 : tela.baixo - acima - TAMANHO,
        width: TAMANHO,
        height: TAMANHO,
      }}
      onPointerDown={apertar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={cancelar}
      onClick={tocar}
    >
      <span className="botao-ia__corpo" ref={corpo}>
        <svg className="botao-ia__nuvem" viewBox="0 0 100 100" aria-hidden="true">
          <path d={NUVEM} />
        </svg>
        <span className="botao-ia__texto" ref={texto} aria-hidden="true">
          .IA
        </span>
      </span>
    </button>
  );
}
