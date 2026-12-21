import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  NOMES_CURTOS_DOS_DIAS,
  chaveDoMes,
  distanciaEmDias,
  mesAnterior,
  mesDoDia,
  mesSeguinte,
  partesDoDia,
  semanasDoMes,
  somarDias,
} from "../nucleo/calendario.js";
import { MESES } from "../nucleo/formato.js";
import { hojeISO } from "../nucleo/resumo.js";

const curta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Quantos dias tem o período, contando o primeiro e o último. */
const duracao = (de, ate) => distanciaEmDias(de, ate) + 1;

/** O mês com as setas e a grade dos dias. Quem usa diz o que cada dia pode e como aparece. */
function Mes({ inicial, min, max, pode, classeDo, sobre = () => "", aoTocar }) {
  const hoje = hojeISO();
  const [visivel, setVisivel] = useState(() => {
    const p = partesDoDia(inicial ?? hoje);
    return { mes: p.mes, ano: p.ano };
  });
  const chave = chaveDoMes(visivel);
  const nome = MESES[visivel.mes - 1];
  return (
    <div className="calendario escolha-de-datas__mes">
      <div className="calendario-topo">
        <button
          type="button"
          className="calendario-seta"
          aria-label="Mês anterior"
          disabled={Boolean(min) && chave <= mesDoDia(min)}
          onClick={() => setVisivel(mesAnterior)}
        >
          ‹
        </button>
        <span className="calendario-titulo" aria-live="polite">
          {nome} <em>{visivel.ano}</em>
        </span>
        <button
          type="button"
          className="calendario-seta"
          aria-label="Próximo mês"
          disabled={Boolean(max) && chave >= mesDoDia(max)}
          onClick={() => setVisivel(mesSeguinte)}
        >
          ›
        </button>
      </div>
      <div className="calendario-grade">
        {NOMES_CURTOS_DOS_DIAS.map((letra, i) => (
          <span key={`c${i}`} className="calendario-cabeca" aria-hidden="true">
            {letra}
          </span>
        ))}
        {semanasDoMes(visivel.mes, visivel.ano)
          .flat()
          .map((dia, i) => {
            if (!dia) return <span key={`v${i}`} className="calendario-vazio" />;
            const numero = partesDoDia(dia).dia;
            const classe = classeDo(dia);
            return (
              <button
                key={dia}
                type="button"
                className={`calendario-dia ${dia === hoje ? "calendario-dia--hoje" : ""} ${classe}`}
                aria-label={`${numero} de ${nome} de ${visivel.ano}${sobre(dia)}`}
                aria-pressed={classe !== ""}
                disabled={!pode(dia)}
                onClick={() => aoTocar(dia)}
              >
                {numero}
              </button>
            );
          })}
      </div>
    </div>
  );
}

/** O que fazer agora na escolha do período: "Agora, o último dia. O período tem de 25 a 40 dias." */
export function mensagemDoPeriodo({ de, ate, minimoDeDias = 1, maximoDeDias = null }) {
  const dias = de && ate ? duracao(de, ate) : 0;
  const agora = dias ? `${dias} ${dias === 1 ? "dia" : "dias"}.` : de ? "Agora, o último dia." : "Toque no primeiro dia.";
  return maximoDeDias ? `${agora} O período tem de ${minimoDeDias} a ${maximoDeDias} dias.` : agora;
}

/**
 * Início e fim num calendário só, como numa reserva de hospedagem: o primeiro
 * toque marca o início, o segundo o fim, e o intervalo fica pintado. Tocar em
 * Início ou Fim, no alto, diz qual dos dois o próximo toque muda.
 *
 * `aoMudar({ de, ate })` vem a cada toque; `ate` é o último dia, incluído, e
 * fica null enquanto falta o fim. Os dias que não dão um período do tamanho
 * permitido (`minimoDeDias`, `maximoDeDias`) ficam apagados e, escolhido o início,
 * também os anteriores a ele: para trocá-lo, toca-se em Início. Com o início
 * `travado`, só o fim se escolhe. O que fazer agora se diz fora daqui, no texto
 * de cima (`mensagemDoPeriodo`).
 */
export function EscolhaDePeriodo({
  de,
  ate,
  aoMudar,
  min,
  max,
  minimoDeDias = 1,
  maximoDeDias = null,
  travado = false,
  ladoInicial = "de",
}) {
  const [ladoPedido, setLado] = useState(ladoInicial);
  const lado = travado || (de && !ate) ? "ate" : de ? ladoPedido : "de";

  const dentro = (dia) => (!min || dia >= min) && (!max || dia <= max);
  const podeComecar = (dia) => !travado && dentro(dia) && (!max || somarDias(dia, minimoDeDias - 1) <= max);
  const podeTerminar = (dia) =>
    (!max || dia <= max) && dia >= de && duracao(de, dia) >= minimoDeDias && (!maximoDeDias || duracao(de, dia) <= maximoDeDias);
  const pode = (dia) => (lado === "de" ? podeComecar(dia) : podeTerminar(dia));

  const tocar = (dia) => {
    if (lado === "ate") {
      setLado("de");
      return aoMudar({ de, ate: dia });
    }
    setLado("ate");
    aoMudar({ de: dia, ate: null });
  };

  const classeDo = (dia) => {
    if (dia === de || dia === ate)
      return `calendario-dia--ponta ${ate && de !== ate ? (dia === de ? "calendario-dia--inicio" : "calendario-dia--fim") : ""}`;
    return de && ate && dia > de && dia < ate ? "calendario-dia--no-meio" : "";
  };
  const sobre = (dia) => `${dia === de ? ", início" : ""}${dia === ate ? ", fim" : ""}`;

  return (
    <div className="escolha-de-datas">
      <div className="escolha-de-datas__pontas">
        {[
          { chave: "de", nome: "Início", valor: de },
          { chave: "ate", nome: "Fim", valor: ate },
        ].map((p) => (
          <button
            key={p.chave}
            type="button"
            className={`escolha-de-datas__ponta ${lado === p.chave ? "escolha-de-datas__ponta--atual" : ""}`}
            aria-pressed={lado === p.chave}
            disabled={p.chave === "de" ? travado : !de}
            onClick={() => {
              // Trocar o início com o fim por escolher: começa de novo.
              if (p.chave === "de" && de && !ate) aoMudar({ de: null, ate: null });
              setLado(p.chave);
            }}
          >
            <span>{p.nome}</span>
            <strong>{p.valor ? curta(p.valor) : "Escolha o dia"}</strong>
          </button>
        ))}
      </div>
      <Mes inicial={ladoInicial === "ate" ? ate ?? de : de} min={min} max={max} pode={pode} classeDo={classeDo} sobre={sobre} aoTocar={tocar} />
    </div>
  );
}

/** A folha que sobe com o calendário, por cima de tudo (até do modal de lançar). */
function FolhaDoCalendario({ titulo, comFoco, aoFechar, children }) {
  const folha = useRef(null);
  useEffect(() => {
    if (comFoco) folha.current?.focus();
  }, [comFoco]);
  useEffect(() => {
    // Na captura: o Esc fecha só o calendário, não o modal que está embaixo.
    const tecla = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      aoFechar();
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [aoFechar]);

  return createPortal(
    <div
      className="calculadora-valor__fundo"
      onClick={(e) => {
        e.stopPropagation();
        aoFechar();
      }}
    >
      <section
        className="calculadora-valor folha-do-calendario"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        ref={folha}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="folha-do-calendario__titulo">{titulo}</h2>
        {children}
      </section>
    </div>,
    document.body,
  );
}

/** Um dia só: tocar nele já escolhe e fecha. Com `aoLimpar`, dá para ficar sem data. */
export function FolhaDeUmDia({ titulo, valor, min, max, comFoco = false, aoEscolher, aoLimpar = null, aoFechar }) {
  const dentro = (dia) => (!min || dia >= min) && (!max || dia <= max);
  return (
    <FolhaDoCalendario titulo={titulo} comFoco={comFoco} aoFechar={aoFechar}>
      <Mes
        inicial={valor}
        min={min}
        max={max}
        pode={dentro}
        classeDo={(dia) => (dia === valor ? "calendario-dia--ponta" : "")}
        aoTocar={aoEscolher}
      />
      <div className={`calculadora-valor__rodape ${aoLimpar ? "" : "calculadora-valor__rodape--um"}`}>
        <button type="button" className="botao botao--fantasma" onClick={aoFechar}>
          Cancelar
        </button>
        {aoLimpar && (
          <button type="button" className="botao botao--fantasma" onClick={aoLimpar}>
            Limpar data
          </button>
        )}
      </div>
    </FolhaDoCalendario>
  );
}

/** Um período: nada muda até Confirmar, que espera o início e o fim. */
export function FolhaDePeriodo({ titulo, de, ate, comFoco = false, aoConfirmar, aoLimpar = null, aoFechar, ...regras }) {
  const [r, setR] = useState({ de: de ?? null, ate: ate ?? null });
  return (
    <FolhaDoCalendario titulo={titulo} comFoco={comFoco} aoFechar={aoFechar}>
      <p className="ajuda-campo" aria-live="polite">
        {mensagemDoPeriodo({ ...regras, ...r })}
      </p>
      <EscolhaDePeriodo {...regras} de={r.de} ate={r.ate} aoMudar={setR} />
      {aoLimpar && (
        <button type="button" className="link-sublinhado" onClick={aoLimpar}>
          Limpar datas
        </button>
      )}
      <div className="calculadora-valor__rodape">
        <button type="button" className="botao botao--fantasma" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="botao" disabled={!r.de || !r.ate} onClick={() => aoConfirmar(r.de, r.ate)}>
          Confirmar
        </button>
      </div>
    </FolhaDoCalendario>
  );
}
