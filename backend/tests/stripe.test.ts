import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/config/env", () => ({ env: { appUrl: "http://localhost:5173" } }));

const { codificarParametros, esLlaveDeModoReal, firmaValida } = await import("@/lib/stripe");
const { aCentavos, datosDeSuscripcion, debeIgnorarse } = await import(
  "@/modules/suscripcion/suscripcion.utils"
);

const SECRETO = "whsec_prueba";

function firmar(cuerpo: string, marca: number, secreto = SECRETO) {
  const firma = createHmac("sha256", secreto).update(`${marca}.${cuerpo}`).digest("hex");
  return `t=${marca},v1=${firma}`;
}

describe("firma de webhooks de Stripe", () => {
  const cuerpo = '{"id":"evt_1","type":"invoice.paid"}';
  const ahora = 1_800_000_000_000;
  const marca = ahora / 1000;

  it("acepta una firma correcta y reciente", () => {
    expect(firmaValida(Buffer.from(cuerpo), firmar(cuerpo, marca), SECRETO, ahora)).toBe(true);
  });

  it("rechaza un cuerpo alterado", () => {
    expect(firmaValida(Buffer.from(cuerpo + " "), firmar(cuerpo, marca), SECRETO, ahora)).toBe(false);
  });

  it("rechaza otro secreto", () => {
    expect(firmaValida(Buffer.from(cuerpo), firmar(cuerpo, marca, "whsec_otro"), SECRETO, ahora)).toBe(false);
  });

  it("rechaza una firma de hace más de 5 minutos", () => {
    expect(firmaValida(Buffer.from(cuerpo), firmar(cuerpo, marca - 301), SECRETO, ahora)).toBe(false);
  });

  it("rechaza un encabezado vacío o sin v1", () => {
    expect(firmaValida(Buffer.from(cuerpo), undefined, SECRETO, ahora)).toBe(false);
    expect(firmaValida(Buffer.from(cuerpo), `t=${marca}`, SECRETO, ahora)).toBe(false);
  });
});

describe("cliente de Stripe", () => {
  it("codifica parámetros anidados como los espera Stripe", () => {
    const params = codificarParametros({
      mode: "subscription",
      line_items: [{ quantity: 1, price_data: { unit_amount: 2980000, recurring: { interval: "year" } } }],
      tax_rates: undefined,
    });
    expect(params.toString()).toBe(
      "mode=subscription&line_items%5B0%5D%5Bquantity%5D=1" +
        "&line_items%5B0%5D%5Bprice_data%5D%5Bunit_amount%5D=2980000" +
        "&line_items%5B0%5D%5Bprice_data%5D%5Brecurring%5D%5Binterval%5D=year"
    );
  });

  it("reconoce las llaves de modo real", () => {
    expect(esLlaveDeModoReal("sk_live_x")).toBe(true);
    expect(esLlaveDeModoReal("rk_live_x")).toBe(true);
    expect(esLlaveDeModoReal("sk_test_x")).toBe(false);
    expect(esLlaveDeModoReal("rk_test_x")).toBe(false);
  });
});

describe("suscripciones", () => {
  it("convierte pesos a centavos sin errores de redondeo", () => {
    expect(aCentavos(29800)).toBe(2980000);
    expect(aCentavos(1234.56)).toBe(123456);
  });

  it("lee periodo y vencimiento de la partida de la suscripción", () => {
    const datos = datosDeSuscripcion({
      id: "sub_1",
      status: "active",
      customer: "cus_1",
      cancel_at_period_end: true,
      items: { data: [{ current_period_end: 1_800_000_000, price: { recurring: { interval: "year" } } }] },
    });
    expect(datos).toEqual({
      stripeSubscriptionId: "sub_1",
      suscripcionEstado: "active",
      suscripcionPeriodo: "ANUAL",
      suscripcionVenceEl: new Date(1_800_000_000_000),
      suscripcionCancelaAlFinal: true,
    });
  });

  it("un intento viejo que expiró no pisa la suscripción vigente", () => {
    const empresa = { stripeSubscriptionId: "sub_nueva", suscripcionEstado: "active" };
    expect(debeIgnorarse(empresa, { id: "sub_vieja", status: "incomplete_expired" })).toBe(true);
    expect(debeIgnorarse(empresa, { id: "sub_nueva", status: "canceled" })).toBe(false);
  });
});
