import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CASAS_DA_QUANTIDADE, CASAS_DO_DINHEIRO, contaNoCampo, quantidadeNoCampo, resolverConta } from "../nucleo/conta.js";
import { dinheiro } from "./Interface.jsx";

/**
 * As teclas redondas, de cima para baixo e da esquerda para a direita:
 *   ÷  ×  −  +
 *   7  8  9  C
 *   4  5  6  ⌫
 *   1  2  3  =   (o = ocupa duas fileiras)
 *   0 ×10ⁿ ,
 */
const TECLAS = ["÷", "×", "−", "+", "7", "8", "9", "C", "4", "5", "6", "⌫", "1", "2", "3", "=", "0", "×10ⁿ", ","];
const OPERACOES = new Set(["+", "−", "×", "÷"]);
const ROTULOS = { "⌫": "Apagar", C: "Limpar", "−": "Menos", "+": "Mais", "×": "Vezes", "÷": "Dividido", "=": "Igual", ",": "Vírgula", "×10ⁿ": "Vezes dez elevado a" };

/**
 * Sem `unidade`, o número é dinheiro. Confirmar põe o resultado no campo; Cancelar o
 * deixa como estava.
 */
export default function CalculadoraDoValor({ valorInicial = "", unidade, aceitaNegativo = false, aoConfirmar, aoCancelar }) {
  const emDinheiro = unidade === undefined;
  const noCampo = emDinheiro ? contaNoCampo : quantidadeNoCampo;
  const [conta, setConta] = useState(() => {
    const inicial = String(valorInicial ?? "").trim().replace(/^-/, "−");
    return /^−?\d+(,\d*)?$/.test(inicial) ? inicial : "";
  });
  const resultado = resolverConta(conta, emDinheiro ? CASAS_DO_DINHEIRO : CASAS_DA_QUANTIDADE);
  const escrito = emDinheiro ? dinheiro(resultado ?? 0) : `${quantidadeNoCampo(resultado).replace("-", "−")} ${unidade}`.trim();

  useEffect(() => {
    // Na captura: o Esc fecha só a calculadora, não o modal de lançar embaixo dela.
    const tecla = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      aoCancelar();
    };
    document.addEventListener("keydown", tecla, true);
    return () => document.removeEventListener("keydown", tecla, true);
  }, [aoCancelar]);

  const apertar = (t) => {
    if (t === "C") return setConta("");
    if (t === "⌫") return setConta((c) => c.slice(0, -1));
    if (t === "=") return setConta(resultado === null ? conta : noCampo(resultado).replace(/,00$/, "").replace("-", "−"));
    setConta((c) => {
      const ultima = c.slice(-1);
      // ×10ⁿ: o número vezes dez elevado ao que vier depois (o expoente).
      if (t === "×10ⁿ") {
        if (c === "" || OPERACOES.has(ultima) || ultima === "^" || ultima === ",") return c;
        return c + "×10^";
      }
      // Depois do ^, só o expoente (sem vírgula); uma operação troca o ×10^ por ela.
      if (ultima === "^" && t === ",") return c;
      if (ultima === "^" && OPERACOES.has(t)) return c.slice(0, -4) + t;
      // Duas operações seguidas: a nova troca a anterior (menos o − de sinal no começo).
      if (OPERACOES.has(t) && OPERACOES.has(ultima)) return c.slice(0, -1) + t;
      if (OPERACOES.has(t) && c === "" && t !== "−") return c;
      if (t === ",") {
        const numero = c.split(/[+−×÷]/).pop();
        if (numero.includes(",")) return c;
        return c + (numero === "" ? "0," : ",");
      }
      return c + t;
    });
  };

  return createPortal(
    <div
      className="calculadora-valor__fundo"
      onClick={(e) => {
        e.stopPropagation();
        aoCancelar();
      }}
    >
      <section className="calculadora-valor" role="dialog" aria-modal="true" aria-label="Calculadora do valor" onClick={(e) => e.stopPropagation()}>
        <div className="calculadora-valor__visor" aria-live="polite">
          <span className="calculadora-valor__conta">{conta || "0"}</span>
          <strong className="calculadora-valor__resultado">{resultado === null ? "—" : escrito}</strong>
        </div>
        <div className="calculadora-valor__teclas">
          {TECLAS.map((t) => (
            <button
              key={t}
              type="button"
              className={`calculadora-valor__tecla ${OPERACOES.has(t) ? "calculadora-valor__tecla--operacao" : ""} ${t === "C" || t === "⌫" ? "calculadora-valor__tecla--apagar" : ""} ${t === "=" ? "calculadora-valor__tecla--igual" : ""} ${t === "×10ⁿ" ? "calculadora-valor__tecla--potencia" : ""}`}
              onClick={() => apertar(t)}
              aria-label={ROTULOS[t] ?? t}
            >
              {/* Num span só: na tecla (grid), o texto e o <sup> soltos virariam duas linhas. */}
              {t === "×10ⁿ" ? (
                <span className="calculadora-valor__potencia">
                  ×10<sup>n</sup>
                </span>
              ) : (
                t
              )}
            </button>
          ))}
        </div>
        <div className="calculadora-valor__rodape">
          <button type="button" className="botao botao--fantasma" onClick={aoCancelar}>
            Cancelar
          </button>
          <button type="button" className="botao" disabled={resultado === null || (resultado < 0 && !aceitaNegativo)} onClick={() => aoConfirmar(noCampo(resultado))}>
            Confirmar
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
