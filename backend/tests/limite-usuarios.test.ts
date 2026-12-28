import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prismaGlobal: {} }));

const { hayCupo, mensajeSinCupo } = await import("@/lib/limite-usuarios");

describe("límite de usuarios por paquete", () => {
  it("sin límite siempre hay lugar", () => {
    expect(hayCupo(null, 500)).toBe(true);
  });

  it("hay lugar mientras los activos estén por debajo del límite", () => {
    expect(hayCupo(10, 9)).toBe(true);
    expect(hayCupo(10, 10)).toBe(false);
    expect(hayCupo(10, 12)).toBe(false);
  });

  it("el mensaje dice el límite", () => {
    expect(mensajeSinCupo(25)).toContain("25 usuarios");
  });
});
