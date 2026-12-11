import { describe, expect, it } from "vitest";
import {
  MODULOS_SISTEMA,
  calcularAjustes,
  empresaSuspendida,
  resolverSecciones,
  seccionesDeAcceso,
  type AccesoUsuario,
} from "@/lib/secciones";

function usuario(parcial: Partial<AccesoUsuario> = {}): AccesoUsuario {
  return {
    esSuperadmin: false,
    empresaId: "emp1",
    empresa: {
      id: "emp1",
      nombre: "Empresa",
      estado: "ACTIVA",
      paquete: { secciones: [{ modulo: "DOCUMENTOS" }, { modulo: "RIESGOS" }] },
      ajustes: [],
    },
    ...parcial,
  };
}

describe("resolverSecciones", () => {
  it("devuelve las secciones del paquete cuando no hay ajustes", () => {
    expect(resolverSecciones(["RIESGOS", "DOCUMENTOS"], [])).toEqual(["DOCUMENTOS", "RIESGOS"]);
  });

  it("agrega una sección que el paquete no trae", () => {
    expect(
      resolverSecciones(["DOCUMENTOS"], [{ modulo: "AUDITORIAS", habilitada: true }])
    ).toEqual(["DOCUMENTOS", "AUDITORIAS"]);
  });

  it("quita una sección que el paquete sí trae", () => {
    expect(
      resolverSecciones(["DOCUMENTOS", "RIESGOS"], [{ modulo: "RIESGOS", habilitada: false }])
    ).toEqual(["DOCUMENTOS"]);
  });
});

describe("calcularAjustes", () => {
  it("no guarda nada si la empresa queda igual que su paquete", () => {
    expect(calcularAjustes(["DOCUMENTOS", "RIESGOS"], ["RIESGOS", "DOCUMENTOS"])).toEqual([]);
  });

  it("guarda solo la diferencia contra el paquete", () => {
    expect(calcularAjustes(["DOCUMENTOS", "RIESGOS"], ["DOCUMENTOS", "PROVEEDORES"])).toEqual([
      { modulo: "RIESGOS", habilitada: false },
      { modulo: "PROVEEDORES", habilitada: true },
    ]);
  });

  it("es la inversa de resolverSecciones", () => {
    const paquete = ["DOCUMENTOS", "PERSONAS", "COMUNICACIONES"] as const;
    const deseadas = ["PERSONAS", "INDICADORES", "GESTION_CAMBIOS"] as const;
    const ajustes = calcularAjustes([...paquete], [...deseadas]);
    expect(resolverSecciones([...paquete], ajustes)).toEqual(["INDICADORES", "PERSONAS", "GESTION_CAMBIOS"]);
  });
});

describe("seccionesDeAcceso", () => {
  it("da al usuario las secciones de su empresa", () => {
    expect(seccionesDeAcceso(usuario())).toEqual(["DOCUMENTOS", "RIESGOS"]);
  });

  it("aplica los ajustes de la empresa", () => {
    const u = usuario();
    u.empresa!.ajustes = [
      { modulo: "RIESGOS", habilitada: false },
      { modulo: "PROVEEDORES", habilitada: true },
    ];
    expect(seccionesDeAcceso(u)).toEqual(["DOCUMENTOS", "PROVEEDORES"]);
  });

  it("da todas las secciones al superadmin, tenga o no empresa", () => {
    expect(seccionesDeAcceso(usuario({ esSuperadmin: true }))).toEqual(MODULOS_SISTEMA);
    expect(seccionesDeAcceso(usuario({ esSuperadmin: true, empresa: null, empresaId: null }))).toEqual(
      MODULOS_SISTEMA
    );
  });

  it("no da ninguna sección a un usuario sin empresa", () => {
    expect(seccionesDeAcceso(usuario({ empresa: null, empresaId: null }))).toEqual([]);
  });

  it("no da ninguna sección si la empresa está suspendida", () => {
    const u = usuario();
    u.empresa!.estado = "SUSPENDIDA";
    expect(seccionesDeAcceso(u)).toEqual([]);
    expect(empresaSuspendida(u)).toBe(true);
  });

  it("no considera suspendido al superadmin de una empresa suspendida", () => {
    const u = usuario({ esSuperadmin: true });
    u.empresa!.estado = "SUSPENDIDA";
    expect(empresaSuspendida(u)).toBe(false);
  });
});
