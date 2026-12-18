import { describe, expect, it } from "vitest";
import {
  estadoVisibleAlta,
  normalizarTelefono,
  pruebaVencida,
  resumenPrueba,
  sumarDias,
} from "@/lib/prueba";
import { seccionesDeAcceso, type AccesoUsuario } from "@/lib/secciones";

const AHORA = new Date("2027-01-15T12:00:00Z");
const AYER = new Date("2027-01-14T12:00:00Z");
const MANANA = new Date("2027-01-16T12:00:00Z");

describe("pruebaVencida", () => {
  it("una empresa sin fecha de prueba nunca vence", () => {
    expect(pruebaVencida({ pruebaTerminaEl: null }, AHORA)).toBe(false);
  });
  it("vence cuando pasa la fecha y no hay pago", () => {
    expect(pruebaVencida({ pruebaTerminaEl: AYER, suscripcionEstado: null }, AHORA)).toBe(true);
    expect(pruebaVencida({ pruebaTerminaEl: MANANA }, AHORA)).toBe(false);
  });
  it("una suscripción pagada quita el límite", () => {
    expect(pruebaVencida({ pruebaTerminaEl: AYER, suscripcionEstado: "active" }, AHORA)).toBe(false);
    expect(pruebaVencida({ pruebaTerminaEl: AYER, suscripcionEstado: "past_due" }, AHORA)).toBe(false);
    expect(pruebaVencida({ pruebaTerminaEl: AYER, suscripcionEstado: "canceled" }, AHORA)).toBe(true);
  });
});

describe("resumenPrueba", () => {
  it("cuenta los días que quedan, redondeando hacia arriba", () => {
    expect(resumenPrueba({ pruebaTerminaEl: sumarDias(AHORA, 14) }, AHORA)).toMatchObject({
      vencida: false,
      diasRestantes: 14,
    });
    expect(resumenPrueba({ pruebaTerminaEl: new Date(AHORA.getTime() + 3_600_000) }, AHORA)?.diasRestantes).toBe(1);
  });
  it("es null sin prueba o con suscripción pagada", () => {
    expect(resumenPrueba(null, AHORA)).toBeNull();
    expect(resumenPrueba({ pruebaTerminaEl: MANANA, suscripcionEstado: "active" }, AHORA)).toBeNull();
  });
});

describe("seccionesDeAcceso con prueba vencida", () => {
  const usuario = (pruebaTerminaEl: Date | null, esSuperadmin = false): AccesoUsuario => ({
    esSuperadmin,
    empresaId: "emp1",
    empresa: {
      id: "emp1",
      nombre: "Empresa",
      estado: "ACTIVA",
      pruebaTerminaEl,
      suscripcionEstado: null,
      paquete: { secciones: [{ modulo: "DOCUMENTOS" }] },
      ajustes: [],
    },
  });
  it("sin secciones cuando la prueba ya terminó", () => {
    expect(seccionesDeAcceso(usuario(new Date(Date.now() - 1000)))).toEqual([]);
  });
  it("con sus secciones mientras dura la prueba", () => {
    expect(seccionesDeAcceso(usuario(new Date(Date.now() + 86_400_000)))).toEqual(["DOCUMENTOS"]);
  });
});

describe("estadoVisibleAlta", () => {
  it("distingue enlace vigente y vencido", () => {
    expect(
      estadoVisibleAlta({ estado: "PENDIENTE_VERIFICACION", tokenVenceEl: MANANA, pruebaTerminaEl: null }, null, AHORA)
    ).toBe("SIN_VERIFICAR");
    expect(
      estadoVisibleAlta({ estado: "PENDIENTE_VERIFICACION", tokenVenceEl: AYER, pruebaTerminaEl: null }, null, AHORA)
    ).toBe("ENLACE_VENCIDO");
  });
  it("usa la fecha de la empresa y su cobro", () => {
    const alta = { estado: "VERIFICADA" as const, tokenVenceEl: null, pruebaTerminaEl: AYER };
    expect(estadoVisibleAlta(alta, { pruebaTerminaEl: MANANA }, AHORA)).toBe("EN_PRUEBA");
    expect(estadoVisibleAlta(alta, { pruebaTerminaEl: AYER }, AHORA)).toBe("PRUEBA_VENCIDA");
    expect(estadoVisibleAlta(alta, { pruebaTerminaEl: AYER, suscripcionEstado: "active" }, AHORA)).toBe("SUSCRITA");
  });
});

describe("normalizarTelefono", () => {
  it("acepta 10 dígitos con espacios, guiones o lada internacional", () => {
    expect(normalizarTelefono("442 123 4567")).toBe("4421234567");
    expect(normalizarTelefono("+52 (442) 123-4567")).toBe("+524421234567");
  });
  it("rechaza lo que no es un teléfono", () => {
    expect(normalizarTelefono("12345")).toBeNull();
    expect(normalizarTelefono("abc4421234567")).toBeNull();
  });
});
