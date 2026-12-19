import { Rotulo } from "../componentes/index.js";
import ListaDePessoas from "../componentes/ListaDePessoas.jsx";
import MarcaR from "../componentes/MarcaR.jsx";
import { nomeOu } from "../nucleo/formato.js";
import { fechouRedondo } from "../nucleo/cessao.js";

/**
 * Quem fica com o centavo que a divisão não fecha.
 *
 * Vem antes da Divisão, porque a escolha muda o número que ela mostra, e antes
 * das Transferências, que ficam travadas até alguém assumir o centavo.
 *
 * **Não existe padrão.** Enquanto ninguém escolhe, o centavo não tem dono e a
 * conta fica declaradamente em aberto.
 *
 * A escolha é o mesmo select de pessoas das despesas (uma só). Embaixo dele,
 * o monograma sem o ponto, centralizado; escolhida a pessoa, o ponto acende (o ponto é
 * a moeda): o desenho diz que a moeda ficou com alguém.
 */
export default function QuemCede({ estado, resultado, indicePorId, acoes }) {
  const moradores = estado.moradores ?? [];
  if (moradores.length === 0) return null;

  const residuo = resultado.residuoDeCentavos;
  const redondo = fechouRedondo(resultado);
  const escolhido = !redondo && moradores.some((m) => m.id === estado.quemCede) ? estado.quemCede : null;

  if (redondo) {
    return (
      <section className="quem-cede" aria-label="Quem cede">
        <h2 className="titulo-tela titulo-tela--secao">Quem cede</h2>
        <p className="cessao-vitoria">Fizemos o sistema ceder ;)</p>
        <p className="texto-apoio texto-apoio--colado">A divisão fechou redonda: juntos dividimos justo, ninguém precisa ceder.</p>
      </section>
    );
  }

  const quantos = Math.abs(residuo);
  const moeda = quantos === 1 ? "centavo" : "centavos";
  const falta = residuo > 0;
  const indice = escolhido ? indicePorId[escolhido] ?? 0 : 0;
  const nome = escolhido ? nomeOu(moradores.find((m) => m.id === escolhido)?.nome, indice) : null;

  return (
    <section className="quem-cede" aria-label="Quem cede">
      <h2 className="titulo-tela titulo-tela--secao">Quem cede</h2>
      <p className="cessao-vitoria">Alguém vai ter que ceder :(</p>
      <p className="texto-apoio texto-apoio--colado">
        Arredondando, a divisão {falta ? "fica" : "passa"} {quantos} {moeda} {falta ? "abaixo" : "acima"} do total. Não há escolha automática: ela é de vocês.
      </p>

      <div className="grupo">
        <Rotulo>Quem cede</Rotulo>
        <ListaDePessoas
          uma
          rotulo="Quem cede"
          pessoas={moradores}
          indicePorId={indicePorId}
          selecionados={escolhido ? [escolhido] : []}
          aoMudar={(ids) => acoes.definirQuemCede(ids[0] ?? null)}
        />
      </div>

      {/* Embaixo da escolha, o monograma sem o ponto; escolhida a pessoa, o ponto (a moeda) acende. */}
      <div className={`cessao-r ${escolhido ? "cessao-r--escolhido" : ""}`} key={escolhido ?? "ninguem"} aria-hidden="true">
        {escolhido ? <MarcaR tamanho={56} comPonto className="cessao-r__marca" /> : <MarcaR tamanho={56} simples comPonto={false} className="cessao-r__marca" />}
      </div>
      {escolhido ? (
        <p className="cessao-escolhida__texto" role="status">
          <strong>{nome}</strong> cede: {falta ? "paga" : "deixa de pagar"} {quantos} {moeda} a {falta ? "mais" : "menos"}.
        </p>
      ) : (
        <p className="dica dica--alerta">Enquanto ninguém assumir a moeda, a conta não ajusta e as transferências ficam travadas.</p>
      )}
    </section>
  );
}
