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

export const configuracion = {
  // La medianoche en Perú corresponde a UTC−05:00.
  medianoche: `${anioNuevo}-01-01T00:00:00-05:00`,
  anioAnterior,
  anioNuevo,
  intro: {
    cambioDeAnio: 13.3,
    mostrarPostal: 15.85,
  },
  musica: {
    volumen: 0.73,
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
    deseoCumplido: "Que se cumpla tu deseo",
    faltan: (dias, horas, minutos, segundos) =>
      `Faltan ${dias} días, ${horas} horas, ${minutos} minutos y ${segundos} segundos para el Año Nuevo en Perú.`,
  },
  escena: {
    portada: "Un deseo para",
    despedida: `Adiós, ${anioAnterior}`,
    celebracion: "Feliz Año Nuevo",
    pedirDeseo: "Pide un deseo",
    sorpresa: "Una última sorpresa",
    antesDeMedianoche: "antes de las doce",
  },
};
