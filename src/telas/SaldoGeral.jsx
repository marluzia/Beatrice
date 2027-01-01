import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import LinhaDoSaldo, { letraDoTotal } from "../componentes/LinhaDoSaldo.jsx";
import { Anel, centavosEmDinheiro, tomDoSaldo } from "../componentes/Interface.jsx";
import { LISTA_DE_MOEDAS, MOEDA_PADRAO, MOEDAS, moedaValida } from "../nucleo/moedas.js";
import { pessoasDoSaldo } from "./comum.js";

function moedasEmUso(panorama) {
  const usadas = new Set(panorama.map((p) => moedaValida(p.estado.moeda)));
  const lista = LISTA_DE_MOEDAS.map((m) => m.codigo).filter((c) => usadas.has(c));
  return lista.length ? lista : [MOEDA_PADRAO];
}

const CHAVE_DA_MOEDA = "ceder:moedaDoInicio";

function moedaGuardada(moedas) {
  try {
    const guardada = window.localStorage.getItem(CHAVE_DA_MOEDA);
    if (guardada && moedas.includes(guardada)) return guardada;
  } catch {
  }
  return moedas[0];
}

function guardarMoeda(codigo) {
  try {
    window.localStorage.setItem(CHAVE_DA_MOEDA, codigo);
  } catch {
  }
}

function useSaldoGeral(panorama) {
  const moedas = moedasEmUso(panorama);
  const [moeda, setMoeda] = useState(() => moedaGuardada(moedas));
  const daMoeda = panorama.filter((p) => moedaValida(p.estado.moeda) === moeda);
  const aPagar = daMoeda.reduce((s, p) => s + (p.resumo?.aPagar ?? 0), 0);
  const aReceber = daMoeda.reduce((s, p) => s + (p.resumo?.aReceber ?? 0), 0);
  const saldo = aReceber - aPagar;
  const escolherMoeda = (codigo) => {
    setMoeda(codigo);
    guardarMoeda(codigo);
  };
  return {
    moedas,
    moeda,
    escolherMoeda,
    daMoeda,
    aPagar,
    aReceber,
    tom: tomDoSaldo(saldo / 100),
    total: centavosEmDinheiro(saldo, { sinal: true, moeda }),
  };
}

const pessoas = (n) => `${n} ${n === 1 ? "pessoa" : "pessoas"}`;

function quemFalta(tom, { devem, devo }) {
  const teDevem = devem > 0 ? `${pessoas(devem)} te ${devem === 1 ? "deve" : "devem"}` : "";
  const voceDeve = devo > 0 ? `você deve a ${pessoas(devo)}` : "";
  if (tom === "receber") return teDevem;
  if (tom === "pagar") return voceDeve && `Você${voceDeve.slice(4)}`;
  return teDevem && voceDeve ? `${teDevem} e ${voceDeve}` : "Ninguém deve nada";
}

export function MensagemDoSaldo({ panorama, aoAbrir }) {
  const { daMoeda, tom, total } = useSaldoGeral(panorama);
  const frase = quemFalta(tom, pessoasDoSaldo(daMoeda));
  return (
    <button type="button" className={`mensagem-do-saldo mensagem-do-saldo--${tom}`} onClick={aoAbrir}>
      <span className="mensagem-do-saldo__textos">
        <strong>Seu saldo é {total}</strong>
        {frase && <span>{frase}</span>}
      </span>
      <Icone nome="seta" tamanho={20} />
    </button>
  );
}

export function PainelDoSaldo({ panorama }) {
  const { moedas, moeda, escolherMoeda, aPagar, aReceber, tom, total } = useSaldoGeral(panorama);
  return (
    <section className="cartao-saldo" aria-label="Saldo">
      <div className="quadro-do-saldo">
        <Anel
          tamanho={148}
          partes={[
            { valor: aPagar, cor: "var(--vermelho)" },
            { valor: aReceber, cor: "var(--verde)" },
          ]}
        >
          <h2 className="rotulo quadro-do-saldo__titulo">Meu saldo</h2>
        </Anel>
        <div className="quadro-do-saldo__dados">
          <label className="seletor-moeda">
            <span className="sr-only">Moeda do saldo</span>
            <select value={moeda} onChange={(e) => escolherMoeda(e.target.value)} aria-label="Moeda do saldo">
              {moedas.map((codigo) => (
                <option key={codigo} value={codigo}>
                  {MOEDAS[codigo].simbolo} · {MOEDAS[codigo].bandeira} {MOEDAS[codigo].nome}
                </option>
              ))}
            </select>
            <Icone nome="baixo" tamanho={20} />
          </label>
          <div className="quadro-do-saldo__total">
            <span className="quadro-do-saldo__nome">Total</span>
            <strong className={`valor-anel valor--${tom}`} style={{ fontSize: letraDoTotal(total) }}>
              {total}
            </strong>
          </div>
          <ul className="quadro-do-saldo__partes">
            <LinhaDoSaldo titulo="Pagar" valor={aPagar / 100} cor="var(--vermelho)" />
            <LinhaDoSaldo titulo="Receber" valor={aReceber / 100} cor="var(--verde)" />
          </ul>
        </div>
      </div>
    </section>
  );
}
