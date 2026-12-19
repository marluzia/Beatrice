import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import QuemCede from "./QuemCede.jsx";

const estado = (quemCede = null) => ({
  quemCede,
  moradores: [
    { id: "a", nome: "Ana" },
    { id: "b", nome: "Bia" },
    { id: "c", nome: "Caio" },
  ],
});
const indicePorId = { a: 0, b: 1, c: 2 };

afterEach(cleanup);

describe("Quem cede, no Fechar contas", () => {
  it("é o select de pessoas (uma só); escolher chama definirQuemCede", () => {
    const definirQuemCede = vi.fn();
    render(<QuemCede estado={estado()} resultado={{ residuoDeCentavos: 1 }} indicePorId={indicePorId} acoes={{ definirQuemCede }} />);
    fireEvent.click(screen.getByRole("button", { name: /^Quem cede:/ }));
    const lista = screen.getByRole("listbox", { name: "Quem cede" });
    expect(lista.getAttribute("aria-multiselectable")).toBe("false");
    fireEvent.click(within(lista).getByRole("option", { name: /Bia/ }));
    expect(definirQuemCede).toHaveBeenCalledWith("b");
    // Sem ninguém escolhido, o monograma sem ponto fica centralizado embaixo da escolha.
    expect(document.querySelector(".cessao-r")).toBeTruthy();
    expect(document.querySelector(".cessao-r--escolhido")).toBeNull();
  });

  it("escolhida a pessoa, o ponto do monograma acende e diz quanto ela cede", () => {
    render(<QuemCede estado={estado("b")} resultado={{ residuoDeCentavos: 1 }} indicePorId={indicePorId} acoes={{ definirQuemCede: () => {} }} />);
    const r = document.querySelector(".cessao-r--escolhido");
    expect(r.querySelectorAll(".cessao-r__marca")).toHaveLength(1);
    expect(screen.getByRole("status").textContent).toMatch(/Bia cede: paga 1 centavo a mais/);
  });

  it("com a divisão redonda, ninguém precisa ceder", () => {
    render(<QuemCede estado={estado()} resultado={{ residuoDeCentavos: 0 }} indicePorId={indicePorId} acoes={{ definirQuemCede: () => {} }} />);
    expect(screen.getByText("Fizemos o sistema ceder ;)")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Quem cede:/ })).toBeNull();
  });
});
