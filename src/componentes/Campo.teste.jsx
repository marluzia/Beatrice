import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Campo from "./Campo.jsx";
import FolhaDeLancamento from "./FolhaDeLancamento.jsx";

afterEach(cleanup);

function Teste({ inicial = "", ...resto }) {
  const [valor, setValor] = useState(inicial);
  return <Campo rotulo="Consumo" valor={valor} aoMudar={setValor} {...resto} />;
}

const abrir = () => {
  fireEvent.click(screen.getByRole("button", { name: "Calcular consumo" }));
  return screen.getByRole("dialog", { name: "Calculadora do valor" });
};
const apertar = (calc, ...teclas) => teclas.forEach((t) => fireEvent.click(within(calc).getByRole("button", { name: t })));
const visor = (calc) => calc.querySelector(".calculadora-valor__resultado").textContent;

describe("a calculadora nos campos de número", () => {
  it("converte watts em kWh sem perder casas, com a unidade no visor", () => {
    render(<Teste inicial="75" sufixo="kWh" />);
    const calc = abrir();
    apertar(calc, "Dividido", "1", "0", "0", "0");
    expect(visor(calc)).toBe("0,075 kWh");
    apertar(calc, "Confirmar");
    expect(screen.getByRole("textbox", { name: "Consumo" }).value).toBe("0,075");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("com o símbolo da moeda, a conta é em dinheiro", () => {
    render(<Teste inicial="10" sufixo="R$" />);
    const calc = abrir();
    apertar(calc, "Dividido", "4");
    expect(visor(calc)).toMatch(/^R\$\s2,50$/);
    apertar(calc, "Confirmar");
    expect(screen.getByRole("textbox").value).toBe("2,50");
  });

  it("só aceita resultado negativo onde o campo aceita, e o = guarda o sinal", () => {
    const { unmount } = render(<Teste sufixo="h" />);
    apertar(abrir(), "Menos", "5");
    expect(screen.getByRole("button", { name: "Confirmar" }).disabled).toBe(true);
    unmount();

    render(<Teste inicial="-5" sufixo="R$" aceitaNegativo />);
    const calc = abrir();
    apertar(calc, "Menos", "5", "Igual", "Confirmar");
    expect(screen.getByRole("textbox").value).toBe("-10,00");
  });

  it("um campo de texto não tem calculadora", () => {
    render(<Teste texto />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("o Esc fecha só a calculadora, não o modal embaixo", () => {
    const aoFechar = vi.fn();
    render(
      <FolhaDeLancamento titulo="Lançar" aoFechar={aoFechar}>
        <Teste />
      </FolhaDeLancamento>,
    );
    abrir();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Calculadora do valor" })).toBeNull();
    expect(aoFechar).not.toHaveBeenCalled();
  });
});
