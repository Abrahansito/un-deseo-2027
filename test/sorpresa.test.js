import assert from "node:assert/strict";
import { test } from "node:test";
import { createSorpresaHandler } from "../api/sorpresa.js";
import { configuracion } from "../js/config.js";
import { createCountdown } from "../js/countdown.js";

const medianoche = Date.parse(configuracion.medianoche);
const ejemplo = {
  saludo: "Saludo de prueba",
  parrafos: ["Contenido ficticio"],
  despedida: "Hasta pronto",
  firma: "Pruebas",
  dedicatoriaFinal: "Deseo ficticio",
};

function requestAt(time, request = { method: "GET" }) {
  const headers = new Map();
  let body;
  const response = {
    setHeader: (name, value) => headers.set(name, value),
    end: (value) => {
      body = JSON.parse(value);
    },
  };
  createSorpresaHandler(() => time)(request, response);
  return { status: response.statusCode, headers, body };
}

function setCarta(context, value) {
  const previous = process.env.CARTA_JSON;
  if (value === undefined) delete process.env.CARTA_JSON;
  else process.env.CARTA_JSON = value;
  context.after(() => {
    if (previous === undefined) delete process.env.CARTA_JSON;
    else process.env.CARTA_JSON = previous;
  });
}

test("la carta no se entrega antes de medianoche aunque la solicitud indique otra fecha", (context) => {
  setCarta(context, JSON.stringify(ejemplo));
  const time = medianoche - 1;
  const result = requestAt(time, {
    method: "GET",
    url: "/api/sorpresa?now=2099-01-01T00:00:00Z",
    headers: { date: "Fri, 01 Jan 2099 00:00:00 GMT" },
  });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(result.body, {
    desbloqueada: false,
    horaServidor: new Date(time).toISOString(),
    fechaObjetivo: "2027-01-01T00:00:00-05:00",
  });
});

test("la carta se entrega a partir del instante exacto sin incluir campos ajenos", (context) => {
  setCarta(context, JSON.stringify({ ...ejemplo, extra: "fuera del contrato" }));
  for (const time of [medianoche, medianoche + 3600000]) {
    const result = requestAt(time);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("Cache-Control"), "no-store");
    assert.equal(result.body.desbloqueada, true);
    assert.deepEqual(result.body.carta, ejemplo);
  }
});

for (const carta of [undefined, "{", "{}"]) {
  test(`configuración ausente o inválida mantiene la carta bloqueada (${String(carta)})`, (context) => {
    setCarta(context, carta);
    assert.equal(requestAt(medianoche - 1).status, 200);
    const result = requestAt(medianoche);
    assert.equal(result.status, 503);
    assert.equal(result.headers.get("Cache-Control"), "no-store");
    assert.equal(result.body.desbloqueada, false);
    assert(!("carta" in result.body));
  });
}

test("la función solo admite GET", () => {
  const result = requestAt(medianoche, { method: "POST" });
  assert.equal(result.status, 405);
  assert.equal(result.headers.get("Allow"), "GET");
  assert.equal(result.headers.get("Cache-Control"), "no-store");
  assert(!("carta" in result.body));
});

test("el evento en vivo se consume una sola vez y conserva el inicio a -13,3 segundos", () => {
  const countdown = createCountdown();
  assert.equal(countdown.takeLiveEvent(medianoche - 13300), null);
  countdown.observeFirstSample(medianoche - 16000);
  assert.equal(countdown.takeLiveEvent(medianoche - 13301), null);
  assert.deepEqual(countdown.takeLiveEvent(medianoche - 13300), {
    start: medianoche - 13300,
    playIntro: true,
  });
  assert.equal(countdown.takeLiveEvent(medianoche), null);
});

test("una visita nueva después de medianoche omite el evento automático", () => {
  const countdown = createCountdown();
  countdown.observeFirstSample(medianoche + 700);
  assert.equal(countdown.takeLiveEvent(medianoche + 700), null);
  assert.equal(countdown.hasReachedMidnight(medianoche), true);
  assert.equal(countdown.hasReachedMidnight(null), false);
});
