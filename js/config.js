const anio = 2027;
const anioAnterior = String(anio - 1);
const anioNuevo = String(anio);
const titulo = `Un deseo para ${anioNuevo}`;
const duracionPortada = 3.8;

export const configuracion = {
  // Medianoche en America/Lima (UTC−05:00).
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
  verCelebracion: "Ver la celebración",
  accesoCarta: "Abrir mi carta",
  saltarIntro: "Saltar intro",
  abrirSobre: "Abrir la carta que lleva Snoopy",
  abrirCarta: "Abrir la carta",
  releerCarta: "Volver a leer",
  repetir: "Repetir",
  cerrarCarta: "Cerrar carta",
  fechaCarta: `1 DE ENERO DE ${anioNuevo}`,
  pedirDeseo: "Pedir un deseo",
  bloqueo: {
    mensaje: "Hay cosas bonitas que merecen esperar hasta las doce.",
    detalle: "Esta sorpresa se abrirá cuando comience el 2027.",
    esperandoHora: "Esperando la hora de Perú.",
    esperandoCarta: "La carta se abrirá al confirmar la hora de Perú.",
    error: "No pudimos confirmar la hora de Perú.",
    verificando: "Confirmando la hora de Perú…",
    reintentar: "Reintentar conexión",
  },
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
    postalBloqueada: "¡Feliz Año Nuevo!",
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
