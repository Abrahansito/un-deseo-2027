import { configuracion } from "./config.js";

export function esCarta(carta) {
  return (
    carta &&
    typeof carta.saludo === "string" &&
    Array.isArray(carta.parrafos) &&
    carta.parrafos.length > 0 &&
    carta.parrafos.every((parrafo) => typeof parrafo === "string") &&
    typeof carta.despedida === "string" &&
    typeof carta.firma === "string" &&
    (carta.dedicatoriaFinal === undefined || typeof carta.dedicatoriaFinal === "string")
  );
}

const medianoche = Date.parse(configuracion.medianoche);
const maxTimeout = 2147483647;

export function createSorpresa(onChange) {
  let muestra;
  let carta;
  let pending;
  let failed = false;
  let deadlineChecked = false;
  let deadlineTimer;

  function now(frameTime = performance.now()) {
    if (!muestra) return null;
    return muestra.serverTime + Math.max(0, frameTime - muestra.receivedAt);
  }

  function scheduleMidnight() {
    clearTimeout(deadlineTimer);
    if (!muestra || deadlineChecked) return;

    const remaining = medianoche - now();
    if (remaining > 0) {
      deadlineTimer = setTimeout(scheduleMidnight, Math.min(maxTimeout, Math.ceil(remaining)));
      return;
    }

    deadlineChecked = true;
    if (pending) {
      pending.then(() => {
        if (!carta && muestra.serverTime < medianoche) sync();
      });
    } else {
      sync();
    }
  }

  async function request() {
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 8000);
    try {
      const response = await fetch("/api/sorpresa", {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: abort.signal,
      });
      const receivedAt = performance.now();
      const data = await response.json();
      const serverTime = Date.parse(data.horaServidor);
      if (
        data.fechaObjetivo !== configuracion.medianoche ||
        !Number.isFinite(serverTime) ||
        typeof data.desbloqueada !== "boolean"
      ) {
        throw new Error("Respuesta de sincronización inválida.");
      }

      // La muestra se ancla al recibirla, sin adelantarla por latencia del viaje.
      muestra = { serverTime, receivedAt };
      if (serverTime >= medianoche) deadlineChecked = true;
      if (
        !response.ok ||
        data.desbloqueada !== serverTime >= medianoche ||
        (data.desbloqueada && !esCarta(data.carta))
      ) {
        throw new Error("La sorpresa todavía no se pudo verificar.");
      }

      if (data.desbloqueada) carta ??= data.carta;
      failed = false;
    } catch {
      failed = true;
    } finally {
      clearTimeout(timeout);
    }
  }

  function sync() {
    if (pending) return pending;
    pending = request().finally(() => {
      pending = undefined;
      scheduleMidnight();
      onChange();
    });
    onChange();
    return pending;
  }

  return {
    now,
    sync,
    get carta() {
      return carta;
    },
    get failed() {
      return failed;
    },
    get checking() {
      return Boolean(pending);
    },
  };
}
