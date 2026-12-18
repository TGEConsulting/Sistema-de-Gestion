import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = {
  paquete: { findMany: vi.fn() },
  permisoModulo: { findMany: vi.fn() },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { actualizarPaqueteSchema, crearPaqueteSchema } = await import(
  "@/modules/plataforma/plataforma.validators"
);
const { listarPaquetesPublicos } = await import("@/modules/plataforma/plataforma.service");
const { seccionesConNivel } = await import("@/lib/permisos");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("precios de paquete", () => {
  it("acepta un precio vacío (por definir) y lo deja en null", () => {
    const datos = actualizarPaqueteSchema.parse({ precioMensual: null, precioAnual: null, notaPrecio: "" });
    expect(datos).toMatchObject({ precioMensual: null, precioAnual: null, notaPrecio: null });
  });

  it("no toca el precio si no viene en la petición", () => {
    const datos = actualizarPaqueteSchema.parse({ nombre: "Básico" });
    expect(datos.precioMensual).toBeUndefined();
    expect(datos.precioAnual).toBeUndefined();
  });

  it("redondea a centavos", () => {
    const datos = actualizarPaqueteSchema.parse({ precioAnual: 29800.004 });
    expect(datos.precioAnual).toBe(29800);
  });

  it("rechaza precios negativos", () => {
    expect(() => crearPaqueteSchema.parse({ nombre: "X1", nivel: 1, secciones: [], precioMensual: -1 })).toThrow();
  });

  it("la lista pública solo trae paquetes activos y entrega los precios como número", async () => {
    prismaMock.paquete.findMany.mockResolvedValue([
      {
        id: "paq_basico",
        nombre: "Básico",
        descripcion: null,
        nivel: 1,
        activo: true,
        precioMensual: { toString: () => "2500.50", valueOf: () => 2500.5 },
        precioAnual: null,
        notaPrecio: null,
        secciones: [{ modulo: "NO_CONFORMIDADES" }, { modulo: "DOCUMENTOS" }],
      },
    ]);
    const paquetes = await listarPaquetesPublicos();
    expect(prismaMock.paquete.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { activo: true } })
    );
    expect(paquetes[0]).toEqual({
      id: "paq_basico",
      nombre: "Básico",
      descripcion: null,
      nivel: 1,
      secciones: ["DOCUMENTOS", "NO_CONFORMIDADES"],
      precioMensual: 2500.5,
      precioAnual: null,
      notaPrecio: null,
      limiteUsuarios: null,
    });
    expect(paquetes[0]).not.toHaveProperty("empresas");
  });
});

describe("seccionesConNivel", () => {
  it("el ADMIN de la empresa ve todas sus secciones habilitadas", async () => {
    const visibles = await seccionesConNivel("ADMIN", ["DOCUMENTOS", "RIESGOS"], "VER");
    expect([...visibles]).toEqual(["DOCUMENTOS", "RIESGOS"]);
    expect(prismaMock.permisoModulo.findMany).not.toHaveBeenCalled();
  });

  it("otro rol solo alcanza las secciones donde su permiso llega al nivel pedido", async () => {
    prismaMock.permisoModulo.findMany.mockResolvedValue([
      { modulo: "DOCUMENTOS", nivel: "EDITAR" },
      { modulo: "RIESGOS", nivel: "VER" },
      { modulo: "AUDITORIAS", nivel: "NINGUNO" },
    ]);
    const ver = await seccionesConNivel("LECTURA", ["DOCUMENTOS", "RIESGOS", "AUDITORIAS"], "VER");
    expect([...ver].sort()).toEqual(["DOCUMENTOS", "RIESGOS"]);
    const editar = await seccionesConNivel("LECTURA", ["DOCUMENTOS", "RIESGOS", "AUDITORIAS"], "EDITAR");
    expect([...editar]).toEqual(["DOCUMENTOS"]);
  });
});
