// Edita el saludo, los párrafos, la despedida y la firma de la carta.
export const carta = {
  saludo: "Para ti,",
  parrafos: [
    "Si pudiera guardar algo del 2026 en este sobre, serían todas las veces que me hiciste reír.",
    "Para el 2027 te deseo días tranquilos, buenas noticias y muchos ratitos juntos, de esos que se nos hacen cortos.",
  ],
  despedida: "Con cariño,",
  firma: "Abraham",
};

const anio = 2027;
const anioAnterior = String(anio - 1);
const anioNuevo = String(anio);
const titulo = `Un deseo para ${anioNuevo}`;
const duracionPortada = 3.8;

export const configuracion = {
  // La medianoche en Perú corresponde a UTC−05:00.
  medianoche: `${anioNuevo}-01-01T00:00:00-05:00`,
  anioAnterior,
  anioNuevo,
  portada: {
    duracion: duracionPortada,
    cielo: [0, 0.5],
    titulo: [0.5, 1.2],
    cifras: [1, 2.2],
    retrato: [1.5, 2.8],
    fuegos: [2.3, 3.2],
    controles: [2.7, duracionPortada],
  },
  intro: {
    inicioCuenta: 3.3,
    cambioDeAnio: 13.3,
    mostrarPostal: 15.85,
  },
  deseo: {
    pulsacion: 1500,
    mostrarDedicatoria: 2.6,
  },
  musica: {
    volumen: 0.73,
    volumenCarta: 0.28,
    fundido: 620,
    ciclo: 42,
  },
};

export const textos = {
  titulo,
  tituloIntro: "Cuenta regresiva de Año Nuevo",
  tituloPostal: `¡Feliz Año Nuevo ${anioNuevo}! Snoopy tiene una carta para ti.`,
  zonaHoraria: "Medianoche en Perú",
  vistaPrevia: "Ver adelanto",
  verCelebracion: "Ver la celebración",
  accesoCarta: "Abrir mi carta",
  saltarIntro: "Saltar intro",
  abrirSobre: "Abrir la carta que lleva Snoopy",
  abrirCarta: "Abrir la carta",
  releerCarta: "Volver a leer",
  volverAlReloj: "Volver al reloj",
  repetir: "Repetir",
  cerrarCarta: "Cerrar carta",
  fechaCarta: `1 DE ENERO DE ${anioNuevo}`,
  pedirDeseo: "Pedir un deseo",
  momentos: {
    antes: "Una última sorpresa antes de las doce.",
    celebracion: "Ha llegado un nuevo comienzo.",
    despues: "Tengo una sorpresa para ti.",
  },
  deseo: {
    guia: `Cierra los ojos un instante y piensa en algo que deseas para este ${anioNuevo}.`,
    ayuda: "Mantén presionada la estrella para enviar tu deseo al cielo.",
    estrella: "Enviar mi deseo con la estrella",
    enviar: "Enviar mi deseo",
    cancelar: "Volver a la postal",
    tituloFinal: "Que se cumpla tu deseo",
    dedicatoriaFinal: "Que este 2027 nos regale más momentos que queramos guardar.",
  },
  musica: {
    activar: "Activar música",
    silenciar: "Silenciar música",
    aviso: "Toca el altavoz para escuchar la música.",
  },
  movimiento: {
    activar: "Activar movimiento",
    reducir: "Reducir movimiento",
  },
  anuncios: {
    postal: "¡Feliz Año Nuevo! Tienes una carta.",
    medianoche: "Ya empieza el Año Nuevo en Perú.",
    celebracion: "Comienza la celebración.",
    deseo: "Has pedido un deseo.",
    faltan: (dias, horas, minutos, segundos) =>
      `Faltan ${dias} días, ${horas} horas, ${minutos} minutos y ${segundos} segundos para el Año Nuevo en Perú.`,
  },
  escena: {
    portada: "Un deseo para",
    despedida: `Adiós, ${anioAnterior}`,
    celebracion: "Feliz Año Nuevo",
    pedirDeseo: "Pide un deseo",
  },
};
