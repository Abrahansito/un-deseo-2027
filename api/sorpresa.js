import { configuracion } from "../js/config.js";
import { esCarta } from "../js/sorpresa.js";

const fechaObjetivo = configuracion.medianoche;
const medianoche = Date.parse(fechaObjetivo);

export function createSorpresaHandler(horaActual = () => Date.now()) {
  return function sorpresa(request, response) {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Content-Type", "application/json; charset=utf-8");

    function send(status, payload) {
      response.statusCode = status;
      response.end(JSON.stringify(payload));
    }

    if (request.method !== "GET") {
      response.setHeader("Allow", "GET");
      send(405, { error: "Método no permitido." });
      return;
    }

    const ahora = horaActual();
    const bloqueada = {
      desbloqueada: false,
      horaServidor: new Date(ahora).toISOString(),
      fechaObjetivo,
    };
    if (ahora < medianoche) {
      send(200, bloqueada);
      return;
    }

    let carta;
    try {
      carta = JSON.parse(process.env.CARTA_JSON ?? "");
    } catch {
      send(503, bloqueada);
      return;
    }
    if (!esCarta(carta)) {
      send(503, bloqueada);
      return;
    }
    const { saludo, parrafos, despedida, firma, dedicatoriaFinal } = carta;
    send(200, {
      ...bloqueada,
      desbloqueada: true,
      carta: { saludo, parrafos, despedida, firma, dedicatoriaFinal },
    });
  };
}

export default createSorpresaHandler();
