export type ProductSummary = {
  image: string;
  tags: string[];
  name: string;
  description: string;
  rating: string;
  price: string;
};

export type TeamPaw = {
  layer: "bg" | "mid" | "fg";
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  size: number;
  rotate: number;
  duration: string;
  delay: string;
};

export type TeamMember = {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string;
  role: string;
  theme: "green" | "coral" | "blue" | "yellow";
  blobColor: string;
  pillBg: string;
  pillText: string;
  waveColor: string;
  pawImage: string;
  image: string;
  description: string;
  paws: TeamPaw[];
};

export const nosotrosTeam: TeamMember[] = [
  {
    id: "mia-venegas",
    fullName: "Mía Venegas",
    firstName: "MÍA",
    lastName: "VENEGAS",
    role: "Diseño de interfaces",
    theme: "green",
    blobColor: "#C3D8BD",
    pillBg: "#DCEEC8",
    pillText: "#024E33",
    waveColor: "#D6EAC0",
    pawImage: "paw-3d-green.png",
    image: "team-1.png",
    description:
      "Crea experiencias digitales simples, cercanas y pensadas para el cuidado de tu mascota.",
    paws: [
      { layer: "mid", top: "9%", left: "23%", size: 78, rotate: -14, duration: "5.2s", delay: "0s" },
      { layer: "bg", top: "27%", left: "3.5%", size: 56, rotate: -18, duration: "6.6s", delay: "-1.5s" },
      { layer: "fg", bottom: "3%", left: "2%", size: 175, rotate: -16, duration: "4.8s", delay: "-0.8s" },
      { layer: "mid", top: "8%", right: "22%", size: 84, rotate: 16, duration: "5.0s", delay: "-2.1s" },
      { layer: "fg", top: "-4%", right: "-1.5%", size: 175, rotate: -22, duration: "5.1s", delay: "-1.1s" },
      { layer: "bg", bottom: "37%", right: "2%", size: 46, rotate: 12, duration: "7.0s", delay: "-2.9s" },
      { layer: "mid", bottom: "9%", right: "24%", size: 72, rotate: -10, duration: "5.5s", delay: "-0.4s" },
    ],
  },
  {
    id: "luciana-otero",
    fullName: "Luciana Otero",
    firstName: "LUCIANA",
    lastName: "OTERO",
    role: "Arquitectura de información",
    theme: "coral",
    blobColor: "#F6BEAA",
    pillBg: "#FED6C9",
    pillText: "#024E33",
    waveColor: "#FAD2C4",
    pawImage: "paw-3d-coral.png",
    image: "team-2.png",
    description:
      "Organiza y estructura la información para una experiencia más clara y útil.",
    paws: [
      { layer: "mid", top: "7%", left: "24%", size: 76, rotate: -15, duration: "5.4s", delay: "-0.6s" },
      { layer: "bg", top: "26%", left: "3.5%", size: 54, rotate: -20, duration: "6.8s", delay: "-1.9s" },
      { layer: "fg", bottom: "4%", left: "3%", size: 168, rotate: -10, duration: "4.9s", delay: "-1.2s" },
      { layer: "mid", top: "7%", right: "22%", size: 78, rotate: 14, duration: "5.1s", delay: "-2.4s" },
      { layer: "bg", bottom: "38%", right: "2%", size: 48, rotate: 10, duration: "7.1s", delay: "-1.0s" },
      { layer: "mid", bottom: "9%", right: "29%", size: 72, rotate: 18, duration: "5.6s", delay: "-0.3s" },
    ],
  },
  {
    id: "yadhira-reyes",
    fullName: "Yadhira Reyes",
    firstName: "YADHIRA",
    lastName: "REYES",
    role: "Investigación de usuarios",
    theme: "blue",
    blobColor: "#C1DDF0",
    pillBg: "#C8E6FB",
    pillText: "#024E33",
    waveColor: "#BCE0F8",
    pawImage: "paw-3d-blue.png",
    image: "team-3.png",
    description:
      "Analiza las necesidades de tutores y mascotas para crear soluciones con impacto real.",
    paws: [
      { layer: "mid", top: "8%", left: "23%", size: 80, rotate: -12, duration: "5.1s", delay: "-0.4s" },
      { layer: "bg", top: "26%", left: "3.5%", size: 56, rotate: -18, duration: "6.7s", delay: "-2.2s" },
      { layer: "fg", bottom: "4%", left: "3%", size: 170, rotate: -12, duration: "4.9s", delay: "-1.0s" },
      { layer: "mid", top: "6%", right: "22%", size: 78, rotate: 14, duration: "4.9s", delay: "-1.8s" },
      { layer: "bg", bottom: "36%", right: "2.5%", size: 54, rotate: -16, duration: "6.6s", delay: "-0.7s" },
      { layer: "mid", bottom: "9%", right: "29%", size: 72, rotate: -12, duration: "5.4s", delay: "-2.7s" },
    ],
  },
  {
    id: "milene-arzapalo",
    fullName: "Milene Arzapalo",
    firstName: "MILENE",
    lastName: "ARZAPALO",
    role: "Diseño visual",
    theme: "yellow",
    blobColor: "#FCE1A1",
    pillBg: "#FDE9A6",
    pillText: "#024E33",
    waveColor: "#FCE59B",
    pawImage: "paw-3d-yellow.png",
    image: "team-4.png",
    description:
      "Crea piezas y experiencias visuales que comunican, conectan y cuidan.",
    paws: [
      { layer: "mid", top: "7%", left: "24%", size: 78, rotate: -14, duration: "5.0s", delay: "-0.9s" },
      { layer: "bg", top: "25%", left: "3.5%", size: 54, rotate: -18, duration: "6.6s", delay: "-1.6s" },
      { layer: "fg", bottom: "4%", left: "3%", size: 170, rotate: -8, duration: "4.8s", delay: "-0.2s" },
      { layer: "bg", bottom: "11%", left: "24%", size: 52, rotate: -16, duration: "6.9s", delay: "-2.5s" },
      { layer: "mid", top: "5%", right: "22%", size: 78, rotate: 14, duration: "5.0s", delay: "-1.3s" },
      { layer: "bg", bottom: "37%", right: "2.5%", size: 54, rotate: -14, duration: "6.5s", delay: "-2.0s" },
      { layer: "mid", bottom: "9%", right: "29%", size: 72, rotate: 12, duration: "5.4s", delay: "-0.5s" },
    ],
  },
  {
    id: "sebastian-branez",
    fullName: "Sebastian Brañez",
    firstName: "SEBASTIAN",
    lastName: "BRAÑEZ",
    role: "Prototipado interactivo",
    theme: "green",
    blobColor: "#CAE1B5",
    pillBg: "#DCEEC8",
    pillText: "#024E33",
    waveColor: "#D6EAC0",
    pawImage: "paw-3d-green.png",
    image: "team-5.png",
    description:
      "Diseña y prueba experiencias digitales centradas en el usuario.",
    paws: [
      { layer: "mid", top: "7%", left: "24%", size: 78, rotate: -14, duration: "5.2s", delay: "-0.7s" },
      { layer: "bg", top: "26%", left: "3.5%", size: 54, rotate: -18, duration: "6.5s", delay: "-2.1s" },
      { layer: "fg", bottom: "3%", left: "3%", size: 174, rotate: -10, duration: "4.9s", delay: "-1.4s" },
      { layer: "bg", bottom: "11%", left: "23%", size: 50, rotate: -14, duration: "6.8s", delay: "-0.3s" },
      { layer: "mid", top: "6%", right: "22%", size: 78, rotate: 12, duration: "5.0s", delay: "-1.9s" },
      { layer: "bg", bottom: "37%", right: "2.5%", size: 52, rotate: 10, duration: "6.7s", delay: "-2.8s" },
      { layer: "mid", bottom: "8%", right: "32%", size: 74, rotate: -10, duration: "5.3s", delay: "-0.9s" },
    ],
  },
];

export type ChatLink = {
  label: string;
  href: string;
};

export type ChatMessage = {
  id: string;
  sender: "bot" | "user";
  text: string;
  links?: ChatLink[];
};

const TYPO_TOKENS: Record<string, string> = {
  shampu: "shampoo",
  champu: "shampoo",
  xampu: "shampoo",
  shampo: "shampoo",
  shampo0: "shampoo",
  jabon: "shampoo",
  peroo: "perro",
  perrito: "perro",
  perritos: "perro",
  perros: "perro",
  canino: "perro",
  can: "perro",
  gatoo: "gato",
  gatto: "gato",
  gatito: "gato",
  gatitos: "gato",
  gatos: "gato",
  michi: "gato",
  michis: "gato",
  felino: "gato",
  felinos: "gato",
  panito: "panitos",
  panitos: "panitos",
  toallita: "panitos",
  toallitas: "panitos",
  desodorisante: "desodorizante",
  espray: "spray",
  oido: "oido",
  oidos: "oido",
  oreja: "oido",
  orejas: "oido",
  ojito: "ojo",
  ojitos: "ojo",
  ojos: "ojo",
  cicatrisante: "cicatrizante",
  erida: "herida",
  heridas: "herida",
  cachoro: "cachorro",
  cachorros: "cachorro",
  alimentos: "alimento",
  comida: "alimento",
  croquetas: "alimento",
  croqueta: "alimento",
  comidas: "alimento",
  banar: "bano",
  banarlo: "bano",
  banarla: "bano",
  banarlos: "bano",
  bano: "bano",
  banos: "bano",
  ducha: "bano",
  lavar: "bano",
  pelage: "pelaje",
  pelajes: "pelaje",
  pelo: "pelaje",
  pelos: "pelaje",
  pelito: "pelaje",
  pelitos: "pelaje",
  cepillado: "cepillado",
  sepillado: "cepillado",
  cepilar: "cepillar",
  cepillar: "cepillar",
  cepillarlo: "cepillar",
  cepillarla: "cepillar",
  cepillarle: "cepillar",
  cepillarse: "cepillar",
  sepillo: "cepillo",
  cepillos: "cepillo",
  acostumbrar: "acostumbro",
  acostumbrarlo: "acostumbro",
  acostumbrarla: "acostumbro",
  acostumbrarle: "acostumbro",
  acostumbre: "acostumbro",
  nudos: "nudo",
  envios: "envio",
  envio: "envio",
  flete: "envio",
  delivery: "envio",
  entrega: "envio",
  tuto: "tutoriales",
  tutoral: "tutoriales",
  tutorial: "tutoriales",
  tutoriales: "tutoriales",
  videotutorial: "tutoriales",
  videotutoriales: "tutoriales",
  video: "tutoriales",
  videos: "tutoriales",
  pedidos: "pedido",
  pedido: "pedido",
  orden: "pedido",
  rastreo: "pedido",
  seguimiento: "pedido",
  pa: "para",
  vomitos: "vomito",
  vomitar: "vomita",
  gomito: "vomito",
  diarea: "diarrea",
  diareas: "diarrea",
  sintoma: "sintomas",
  cintoma: "sintomas",
  cintomas: "sintomas",
  picason: "picazon",
  picasion: "picazon",
  comezon: "picazon",
  rascar: "rasca",
  rascando: "rasca",
  rascandose: "rasca",
  secreciones: "secrecion",
  inchado: "hinchado",
  inchazon: "hinchazon",
  infecciones: "infeccion",
  alergias: "alergia",
  llagas: "llaga",
  costras: "costra",
  lagana: "legana",
  laganas: "legana",
  leganas: "legana",
  temblores: "temblor",
  tiembla: "temblor",
  convulsiones: "convulsion",
  cojeando: "cojea",
  medicamentos: "medicamento",
  medicinas: "medicina",
  remedios: "remedio",
  antibioticos: "antibiotico",
  recetame: "recetar",
  diagnostica: "diagnosticar",
  diagnostico: "diagnosticar",
  dosaje: "dosis",
  diente: "dientes",
  muela: "dientes",
  muelas: "dientes",
  ensia: "encias",
  enzia: "encias",
  enzias: "encias",
  vacunas: "vacuna",
  esterilisacion: "esterilizacion",
  esterilizar: "esterilizacion",
  castrar: "castracion",
  desparacitacion: "desparasitacion",
  desparacitar: "desparasitacion",
  desparasitar: "desparasitacion",
  chequeos: "chequeo",
  revision: "chequeo",
  alimentasion: "alimentacion",
  nutricion: "alimentacion",
  suplementos: "suplemento",
  snacks: "snack",
  snak: "snack",
  premios: "snack",
  pulgas: "pulga",
  garrapatas: "garrapata",
  parasitos: "parasito",
  enveneno: "envenenamiento",
  envenenado: "envenenamiento",
  intoxico: "intoxicacion",
  intoxicado: "intoxicacion",
};

const UNAVAILABLE_KEYWORDS = [
  "correa",
  "correas",
  "pechera",
  "pecheras",
  "arnes",
  "cama",
  "camas",
  "colchon",
  "juguete",
  "juguetes",
  "pelota",
  "pelotas",
  "rascador",
  "rascadores",
  "arena",
  "arenero",
  "transportadora",
  "jaula",
  "cepillo",
  "cepillos",
  "peine",
  "cortaunas",
  "collar",
  "collares",
  "isabelino",
  "pipeta",
  "pipetas",
  "antipulgas",
  "antipulga",
  "antiparasitario",
  "desparasitante",
  "pastilla",
  "pastillas",
  "comprimido",
  "plato",
  "comedero",
  "bebedero",
  "ropa",
  "abrigo",
  "bozal",
  "galleta",
  "galletas",
  "vacuna",
  "pasta dental",
  "enjuague",
  "biberon",
  "panitos",
];

const PET_CONTEXT_TRIGGERS = new Set([
  "pa",
  "para",
  "mi",
  "un",
  "shampu",
  "champu",
  "shampoo",
  "bano",
  "banar",
  "alimento",
  "comida",
  "crema",
  "spray",
  "pelaje",
  "pelo",
  "cepillado",
  "cepillar",
  "cepillo",
  "oido",
  "oidos",
  "oreja",
  "dientes",
  "cachoro",
  "cachorro",
  "mascota",
]);

function normalizeText(raw: string): { normalized: string; tokens: string[]; corrected: boolean } {
  const baseClean = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const clean = baseClean
    .replace(/([a-z])\1{2,}/g, "$1$1")
    .replace(/(.)\1+/g, (match, char) => {
      if (char === "l" || char === "r" || char === "o") {
        if (char === "l") return match.length >= 2 ? "ll" : "l";
        if (char === "o") return "o";
        if (char === "r") return match.length === 2 ? "rr" : "r";
      }
      return char;
    })
    .replace(/\s+/g, " ")
    .trim();

  const rawTokens = clean ? clean.split(" ") : [];
  let corrected = clean !== baseClean;

  const tokens = rawTokens.map((tok, index) => {
    const prev = rawTokens[index - 1] ?? "";
    const next = rawTokens[index + 1] ?? "";
    if (
      tok === "pero" &&
      (PET_CONTEXT_TRIGGERS.has(prev) ||
        ["cachorro", "cachoro", "adulto", "grande", "pequeno", "chico"].includes(next) ||
        rawTokens.some((w) => ["shampu", "champu", "shampoo", "bano", "alimento", "comida", "pelaje"].includes(w)))
    ) {
      corrected = true;
      return "perro";
    }
    if (tok !== "pero" && TYPO_TOKENS[tok]) {
      const mapped = TYPO_TOKENS[tok];
      if (mapped !== tok) {
        if (
          [
            "shampu",
            "champu",
            "xampu",
            "shampo",
            "peroo",
            "gatoo",
            "gatto",
            "desodorisante",
            "cicatrisante",
            "cachoro",
            "pa",
            "erida",
            "pelage",
            "cepilar",
            "sepillado",
            "diarea",
            "gomito",
            "picason",
            "alimentasion",
            "desparacitacion",
          ].includes(tok)
        ) {
          corrected = true;
        }
      }
      return mapped;
    }
    return tok;
  });

  return { normalized: tokens.join(" "), tokens, corrected };
}

function formatProductLine(p: ProductSummary): string {
  return `• ${p.name} (${p.price}) — ${p.description}`;
}

function resolveFollowUpQuery(
  rawInput: string,
  tokens: string[],
  history: ChatMessage[],
): string | null {
  if (tokens.length > 7) return null;
  const lastBot = [...history].reverse().find((msg) => msg.sender === "bot");
  if (!lastBot) return null;

  const botNorm = normalizeText(lastBot.text).normalized;
  const askedSpeciesOrCoat =
    botNorm.includes("perro o un gato") ||
    botNorm.includes("perro o para un gato") ||
    botNorm.includes("pelaje es corto o largo") ||
    botNorm.includes("bano piel o alimentacion");

  if (!askedSpeciesOrCoat) return null;

  const mentionsSpecies = tokens.some((t) => ["perro", "gato"].includes(t));
  const mentionsCoat = tokens.some((t) => ["corto", "largo", "sensible"].includes(t));
  if (!mentionsSpecies && !mentionsCoat) return null;

  const lastUserMessages = history.filter((msg) => msg.sender === "user");
  const priorUser = lastUserMessages[lastUserMessages.length - 1];
  if (!priorUser) return null;

  return `${priorUser.text} ${rawInput}`;
}

export function replyHuellaGuia(
  rawInput: string,
  catalog: ProductSummary[],
  history: ChatMessage[] = [],
): { text: string; links?: ChatLink[] } {
  const initialParsed = normalizeText(rawInput);

  if (!initialParsed.normalized) {
    return {
      text: "Escribe tu consulta sobre el cuidado de tu mascota, productos del catálogo, videotutoriales, envíos o pedidos y con gusto te ayudo.",
    };
  }

  const followUpCombined = resolveFollowUpQuery(rawInput, initialParsed.tokens, history);
  const { normalized, tokens, corrected } = followUpCombined
    ? normalizeText(followUpCombined)
    : initialParsed;

  const has = (...words: string[]) =>
    words.some((w) => normalized.includes(w) || tokens.includes(w));

  const forDog = has("perro");
  const forCat = has("gato");
  const speciesHint = forDog
    ? "para perro"
    : forCat
      ? "para gato"
      : "";

  // 1. Greeting only
  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|ola|gracias|muchas gracias)$/.test(normalized)) {
    if (normalized.includes("gracias")) {
      return {
        text: "¡Con mucho gusto! Si tienes otra duda sobre el cuidado de tu mascota, guías de salud o productos del catálogo, aquí estoy para ayudarte.",
        links: [
          { label: "Explorar Blogs", href: "/aprende/blogs" },
          { label: "Ver productos", href: "/productos" },
        ],
      };
    }
    return {
      text: "¡Hola! Soy Huella Guía, tu asistente virtual de ApuraPet. Puedo darte consejos prácticos de cuidado basados en nuestras guías, orientarte ante dudas de higiene o recomendarte productos del catálogo cuando los necesites. ¿En qué te ayudo hoy?",
      links: [
        { label: "Explorar Blogs", href: "/aprende/blogs" },
        { label: "Ver Videotutoriales", href: "/aprende/videotutoriales" },
        { label: "Ver productos", href: "/productos" },
      ],
    };
  }

  // 2. Medical diagnosis / dosage refusal (strict safety boundary before anything else)
  const asksDosageOrMeds =
    has(
      "dosis",
      "cuantos ml",
      "cuantas gotas",
      "cuantas pastillas",
      "cada cuantas horas",
      "que medicamento",
      "que pastilla",
      "antibiotico",
      "jarabe",
      "paracetamol",
      "ibuprofeno",
      "aspirina",
      "amoxicilina",
      "recetar",
      "automedicar",
    ) ||
    (has("puedo darle", "le doy", "cuanto darle") &&
      has("medicamento", "medicina", "pastilla", "remedio", "gotas", "jarabe"));

  const asksDiagnosis =
    has("diagnosticar", "que enfermedad tiene", "sera parvovirus", "sera moquillo", "es alergia o infeccion") ||
    (has("tiene sarna", "tiene hongos", "tiene otitis", "tiene infeccion") &&
      has("como se si", "sera que", "que tiene"));

  if (asksDosageOrMeds || asksDiagnosis) {
    return {
      text:
        "No puedo diagnosticar enfermedades ni indicar dosis o medicamentos, porque eso requiere la evaluación directa de un médico veterinario según la especie, edad y peso de tu mascota.\n" +
        "Por seguridad, evita darle fármacos de uso humano o automedicarla, ya que pueden resultar tóxicos. Si se trata de un suplemento o producto de higiene de nuestro catálogo, revisa siempre la etiqueta o confirma la pauta con su veterinario.",
      links: [
        { label: "Guía: Chequeos generales", href: "/aprende/blogs/chequeos-generales" },
        { label: "Solicitar orientación", href: "/ayuda?panel=orientacion" },
      ],
    };
  }

  // 3. Symptoms / concerning queries -> Empathetic veterinary orientation ONLY (no product sales pitch)
  const hasDigestiveSymptom = has(
    "vomito",
    "vomita",
    "diarrea",
    "abdomen inflamado",
    "arcadas",
    "salivacion excesiva",
    "estrenimiento",
  );
  const hasAppetiteSymptom = has(
    "no come",
    "dejo de comer",
    "sin comer",
    "no quiere comer",
    "perdida de apetito",
    "mucha agua",
    "mucha sed",
    "toma mucha agua",
    "bebe mucha agua",
    "perdida de peso",
  );
  const hasEarSymptom =
    has("oido") &&
    has(
      "rasca",
      "picazon",
      "mal olor",
      "huele mal",
      "secrecion",
      "pus",
      "rojo",
      "enrojecimiento",
      "inflamad",
      "dolor",
      "sacude la cabeza",
      "otitis",
      "infeccion",
    );
  const hasEyeSymptom =
    has("ojo") &&
    has(
      "rojo",
      "enrojecimiento",
      "secrecion",
      "espesa",
      "pus",
      "hinchado",
      "cerrado",
      "dolor",
      "infeccion",
      "ulcera",
      "lagrimeo excesivo",
    );
  const hasSkinSymptom = has(
    "rasca",
    "picazon",
    "llaga",
    "costra",
    "pus",
    "herida abierta",
    "herida profunda",
    "herida que sangra",
    "calvicie",
    "parches sin pelo",
    "cae mucho el pelo",
    "enrojecimiento",
    "hinchazon",
    "infeccion",
    "sarna",
    "hongos",
  );
  const hasUrgentSystemicSymptom = has(
    "preocup",
    "sangre",
    "sangra",
    "sangrado",
    "urgente",
    "emergencia",
    "enfermo",
    "enferma",
    "decaimiento",
    "decaido",
    "decaida",
    "apatico",
    "apatica",
    "letargo",
    "debil",
    "fiebre",
    "temblor",
    "convulsion",
    "desmayo",
    "cuesta respirar",
    "dificultad para respirar",
    "respira mal",
    "ahogo",
    "cojea",
    "dolor",
    "llora de dolor",
    "intoxicacion",
    "envenenamiento",
    "se trago",
    "sintomas",
  );

  if (
    hasDigestiveSymptom ||
    hasAppetiteSymptom ||
    hasEarSymptom ||
    hasEyeSymptom ||
    hasSkinSymptom ||
    hasUrgentSystemicSymptom
  ) {
    if (hasDigestiveSymptom) {
      const catFastingNote =
        forCat && hasAppetiteSymptom
          ? " Además, en gatos, pasar más de 24 horas sin comer requiere atención veterinaria rápida."
          : "";
      return {
        text:
          "Entiendo tu preocupación cuando notas malestar digestivo en tu mascota. Un episodio aislado sin otros signos puede vigilarse durante 12 a 24 horas ofreciendo agua fresca en pequeñas cantidades y sin dar fármacos humanos.\n" +
          `Busca atención veterinaria de inmediato si los vómitos o la diarrea duran más de 24 horas, si aparecen varias veces seguidas, o si notas sangre, decaimiento extremo, fiebre o abdomen inflamado.${catFastingNote}`,
        links: [
          { label: "Leer guía: Problemas digestivos", href: "/aprende/blogs/problemas-digestivos" },
          { label: "Solicitar orientación", href: "/ayuda?panel=orientacion" },
        ],
      };
    }

    if (hasAppetiteSymptom) {
      return {
        text:
          "Es muy comprensible que te preocupes si cambió su apetito o su sed. El calor o un cambio reciente de rutina pueden explicar variaciones leves, pero conviene observar cuánto come y bebe al día.\n" +
          "Acude al veterinario si el cambio dura más de 24–48 horas (y en gatos, con urgencia si pasa más de 24 horas sin comer), o si notas sed excesiva acompañada de orina frecuente o encías secas.",
        links: [
          {
            label: "Leer guía: Cambios en el apetito o sed",
            href: "/aprende/blogs/cambios-en-el-apetito-o-sed",
          },
          { label: "Solicitar orientación", href: "/ayuda?panel=orientacion" },
        ],
      };
    }

    if (hasEarSymptom || hasEyeSymptom) {
      return {
        text:
          "Entiendo tu inquietud: señales como rascado constante, mal olor, enrojecimiento, dolor o secreción espesa en oídos u ojos pueden corresponder a una infección o inflamación que necesita revisión clínica.\n" +
          "Evita introducir hisopos o aplicar productos sin indicación y lleva a tu mascota al médico veterinario para que evalúe el canal auditivo o la superficie ocular de forma segura.",
        links: [
          {
            label: "Leer guía: Limpieza de oídos y ojos",
            href: "/aprende/blogs/limpieza-de-oidos-y-ojos",
          },
          { label: "Solicitar orientación", href: "/ayuda?panel=orientacion" },
        ],
      };
    }

    if (hasSkinSymptom) {
      return {
        text:
          "Entiendo tu preocupación al ver molestias en su piel o pelaje. Cuando hay rascado intenso, enrojecimiento persistente, costras, mal olor, secreción o zonas sin pelo, conviene no aplicar remedios caseros ni productos al azar.\n" +
          "Lo más recomendable es acudir a un médico veterinario para identificar la causa exacta (alergia, parásitos o infección) y recibir el tratamiento adecuado.",
        links: [
          { label: "Leer guía: Chequeos generales", href: "/aprende/blogs/chequeos-generales" },
          { label: "Solicitar orientación", href: "/ayuda?panel=orientacion" },
        ],
      };
    }

    return {
      text:
        "Entiendo tu preocupación cuando notas que algo no anda bien con tu mascota. Ante señales como sangrado, dolor, fiebre, decaimiento marcado, dificultad para respirar, cojera o sospecha de intoxicación, lo más seguro es acudir de inmediato a una evaluación veterinaria presencial.\n" +
        "Como referencia informativa, puedes revisar nuestras guías de señales de alerta o escribirnos para recibir orientación general.",
      links: [
        { label: "Leer guía: Chequeos generales", href: "/aprende/blogs/chequeos-generales" },
        { label: "Solicitar orientación", href: "/ayuda?panel=orientacion" },
      ],
    };
  }

  // 4. Detect shopping vs care-advice intent
  const explicitShopping =
    has(
      "comprar",
      "precio",
      "cuesta",
      "cuanto vale",
      "venden",
      "tienen en stock",
      "stock",
      "restock",
      "catalogo",
      "que producto puedo explorar",
      "recomiendame un producto",
      "que productos tienen",
      "productos tienen",
    ) ||
    (has("tienen", "hay", "busco", "quiero") &&
      !has("como", "consejo", "consejos", "acostumbro", "cuido", "cuidar", "cada cuanto"));

  // 5. Care advice first (grounded in ApuraPet blogs & videotutorials)
  const isBrushingDental = has("cepillado", "cepillar") && has("dientes", "dental", "boca", "encias");
  const isBrushingCoat =
    has("cepillado", "cepillar") && !isBrushingDental && !explicitShopping;

  if (isBrushingDental || (has("salud dental", "dientes", "encias", "sarro", "mal aliento") && !explicitShopping)) {
    return {
      text:
        "Para cuidar la salud dental de tu mascota, nuestras guías recomiendan:\n" +
        "• Acostumbrarla poco a poco desde temprana edad, con sesiones cortas y refuerzos positivos (caricias o premios).\n" +
        "• Cepillar idealmente todos los días (o al menos 2 a 3 veces por semana) usando siempre pasta enzimática veterinaria.\n" +
        "• Nunca uses pasta dental humana, ya que algunos de sus ingredientes son tóxicos para perros y gatos.\n" +
        "• Complementa con revisión de encías al menos una vez al año con su veterinario.",
      links: [
        { label: "Guía: Salud dental", href: "/aprende/blogs/salud-dental" },
        { label: "Explorar Blogs", href: "/aprende/blogs" },
      ],
    };
  }

  if (isBrushingCoat) {
    const clarifySpecies = !forDog && !forCat
      ? "\n¿Se trata de un perro o de un gato? Así puedo orientarte también según su tipo de pelaje."
      : "";
    return {
      text:
        `Para acostumbrar a ${forCat ? "tu gato" : forDog ? "tu perro" : "tu mascota"} al cepillado sin estrés, empieza con calma y paciencia:\n` +
        "• Elige un momento tranquilo (por ejemplo, después de pasear o jugar) y haz sesiones breves de 1 a 2 minutos.\n" +
        "• Deja que huela el cepillo, acarícialo primero con tu mano y comienza con suavidad por zonas cómodas como el lomo antes de pasar a patas o zonas con nudos, sin tirar del pelo.\n" +
        "• Premia la calma con voz tranquila, caricias o un bocadillo pequeño durante y al terminar, deteniéndote antes de que se incomode.\n" +
        `• Como tip de cuidado, cepillar suavemente antes del baño ayuda a retirar el pelo suelto y evitar nudos.${clarifySpecies}`,
      links: [
        { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
        { label: "Ver Videotutoriales", href: "/aprende/videotutoriales" },
      ],
    };
  }

  // Coat care ("¿Cómo cuido el pelaje de mi mascota?")
  const asksCoatCare = has("pelaje", "cuidado del pelaje") && !explicitShopping;
  if (asksCoatCare) {
    if (forDog) {
      return {
        text:
          "Para cuidar el pelaje de tu perro de forma práctica y segura:\n" +
          "• Cepíllalo con suavidad antes del baño (y de forma regular según el largo de su pelo) para retirar pelo suelto y evitar nudos.\n" +
          "• Báñalo con la frecuencia justa para no resecar su piel: cada 4–8 semanas si tiene pelaje corto o cada 3–6 semanas si es de pelaje largo (y según indicación veterinaria si tiene piel sensible).\n" +
          "• Usa agua tibia y un champú veterinario adaptado a su pH, evitando ojos y oídos; enjuaga por completo y seca muy bien todo su cuerpo.\n" +
          "• Revisa su piel tras los paseos y mantén al día su desparasitación externa y alimentación.\n" +
          "Si en algún momento necesitas un champú suave o un suplemento nutricional con omega-3, tenemos opciones como Shampoo neutro o Salaris AD3E en el catálogo.",
        links: [
          { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
          { label: "Tutorial de baño suave", href: "/aprende/videotutoriales/shampoo-neutro" },
          { label: "Ver productos", href: "/productos" },
        ],
      };
    }
    if (forCat) {
      return {
        text:
          "Para cuidar el pelaje de tu gato respetando su rutina natural:\n" +
          "• Cepíllalo con suavidad y sesiones cortas para retirar pelo muerto, prevenir nudos y reducir la formación de bolas de pelo.\n" +
          "• Los gatos de pelaje corto suelen acicalarse solos y solo necesitan baño cuando sea necesario; los de pelo largo o sin pelo requieren una rutina específica según higiene o indicación veterinaria.\n" +
          "• Si toca baño, usa agua tibia, un champú veterinario suave (nunca productos humanos), protege ojos y oídos y sécalo muy bien lejos de corrientes de aire frío.\n" +
          "Si buscas apoyo suave para su higiene o nutrición, en el catálogo contamos con Shampoo neutro o el suplemento Salaris AD3E con omega-3.",
        links: [
          { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
          { label: "Ver Videotutoriales", href: "/aprende/videotutoriales" },
          { label: "Ver productos", href: "/productos" },
        ],
      };
    }
    return {
      text:
        "Para cuidar el pelaje de tu mascota en casa, lo principal es cuidar tanto el pelo como la barrera natural de su piel:\n" +
        "• Cepilla suavemente de forma regular (y siempre antes del baño) para retirar pelo suelto y evitar nudos.\n" +
        "• Evita bañar demasiado seguido para no eliminar sus aceites naturales; cuando lo bañes, usa agua tibia, champú veterinario específico para su pH, enjuaga bien y seca todo su cuerpo lejos de corrientes de aire.\n" +
        "• Revisa su piel periódicamente y mantén al día su desparasitación y alimentación equilibrada.\n" +
        "¿Tienes un perro o un gato, y su pelaje es corto o largo? Con ese dato te indico la frecuencia ideal de baño y cepillado.",
      links: [
        { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
        { label: "Ver Videotutoriales", href: "/aprende/videotutoriales" },
      ],
    };
  }

  // Bath frequency / how to bathe (care question)
  const asksBathCare =
    has("bano") &&
    !explicitShopping &&
    (has("como", "cada cuanto", "frecuencia", "consejo", "consejos", "rutina", "debo", "puedo", "cuido", "cuidar") ||
      !has("shampoo", "ecaklin"));

  if (asksBathCare) {
    const scheduleDetail = forDog
      ? "En perros se recomienda cada 4–8 semanas para pelaje corto, cada 3–6 semanas para pelaje largo y según indicación veterinaria en piel sensible."
      : forCat
        ? "En gatos de pelaje corto solo se recomienda bañarlos cuando sea realmente necesario; los de pelo largo o sin pelo siguen una rutina adaptada."
        : "¿Es para un perro o para un gato? En perros suele ser cada 3–8 semanas según el largo del pelo, mientras que los gatos suelen bañarse solo cuando es necesario.";

    return {
      text:
        `Una buena higiene no significa bañar más seguido, sino hacerlo con el cuidado adecuado:\n` +
        `• ${scheduleDetail}\n` +
        "• Cepilla antes del baño, usa agua tibia y champú veterinario específico para su pH evitando ojos y oídos.\n" +
        "• Enjuaga completamente y seca muy bien pliegues, orejas y pelaje evitando corrientes de aire frío.\n" +
        "Si necesitas un champú veterinario suave para el baño, en ApuraPet contamos con Shampoo neutro con avena y ácido hipocloroso.",
      links: [
        { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
        { label: "Tutorial: Shampoo neutro", href: "/aprende/videotutoriales/shampoo-neutro" },
      ],
    };
  }

  // Routine Ear / Eye care (non-symptomatic)
  const asksEarOrEyeCare =
    (has("oido", "ojo", "legana") &&
      (has("como", "limpio", "limpiar", "limpieza", "cuidado", "cuidar", "cada cuanto", "rutina", "guia") ||
        !explicitShopping)) &&
    !has("ecaotic");

  if (asksEarOrEyeCare) {
    const mentionsEar = has("oido");
    const mentionsEye = has("ojo", "legana");

    if (mentionsEye && !mentionsEar) {
      return {
        text:
          "Para limpiar de forma segura los ojos de tu perro o gato:\n" +
          "• Revisa sus ojos a diario y retira las legañas suavemente desde el lagrimal hacia afuera usando suero fisiológico estéril y una gasa limpia.\n" +
          "• Utiliza siempre una gasa distinta para cada ojo y evita productos irritantes.\n" +
          "• Si notas enrojecimiento, dolor o secreción espesa, consulta al médico veterinario.",
        links: [
          { label: "Guía: Limpieza de oídos y ojos", href: "/aprende/blogs/limpieza-de-oidos-y-ojos" },
          { label: "Explorar Blogs", href: "/aprende/blogs" },
        ],
      };
    }

    if (mentionsEar && !mentionsEye) {
      return {
        text:
          "Para limpiar de forma segura los oídos de tu mascota:\n" +
          "• Revísalos semanalmente (especialmente en razas de orejas caídas) y límpialos solo cuando sea necesario.\n" +
          "• Usa un limpiador ótico veterinario únicamente en la zona visible, retira el exceso con una gasa limpia, mantén sus oídos secos y nunca introduzcas hisopos en el canal auditivo.\n" +
          "• Si notas mal olor, enrojecimiento o secreción espesa, consulta al veterinario. Para higiene auricular rutinaria contamos con Ecaótic solución auricular en el catálogo.",
        links: [
          { label: "Guía: Limpieza de oídos y ojos", href: "/aprende/blogs/limpieza-de-oidos-y-ojos" },
          { label: "Tutorial: Ecaótic auricular", href: "/aprende/videotutoriales/ecaotic-solucion-auricular" },
        ],
      };
    }

    return {
      text:
        "Para limpiar de forma segura los oídos y ojos de tu perro o gato:\n" +
        "• Oídos: revísalos semanalmente (con mayor atención en perros de orejas caídas). Usa un limpiador ótico veterinario solo en la zona visible, seca bien y nunca introduzcas hisopos en el canal auditivo.\n" +
        "• Ojos: revísalos a diario y retira legañas desde el lagrimal hacia afuera con suero fisiológico estéril, usando una gasa limpia distinta para cada ojo.\n" +
        "• Si en algún momento notas mal olor, enrojecimiento o secreción espesa, consulta al veterinario. Para higiene auricular rutinaria contamos con Ecaótic solución auricular en el catálogo.",
      links: [
        { label: "Guía: Limpieza de oídos y ojos", href: "/aprende/blogs/limpieza-de-oidos-y-ojos" },
        { label: "Tutorial: Ecaótic auricular", href: "/aprende/videotutoriales/ecaotic-solucion-auricular" },
      ],
    };
  }

  // Vaccination / Deworming / Spay-Neuter / Checkups / General feeding habits
  if (has("vacuna", "vacunacion") && !explicitShopping) {
    const detail = forDog
      ? "En perros suele iniciar entre las 6–8 semanas (parvovirus, moquillo, hepatitis y parainfluenza), con refuerzos a las 10–12 y 14–16 semanas y revacunación anual."
      : forCat
        ? "En gatos suele iniciar entre las 6–8 semanas (triple felina), con refuerzo a las 10–12 semanas, antirrábica a las 14–16 semanas según normativa y refuerzo anual."
        : "En cachorros y gatitos suele iniciar entre las 6 y 8 semanas con refuerzos cada 3–4 semanas, y en adultos se aplica refuerzo anual según criterio veterinario. ¿Se trata de un perro o de un gato?";

    return {
      text:
        `Mantener las vacunas al día protege su sistema inmune desde las primeras semanas:\n• ${detail}\n` +
        "• Guarda siempre su cartilla de vacunación actualizada para controles, guarderías o viajes.",
      links: [
        { label: "Guía: Calendario de vacunación", href: "/aprende/blogs/calendario-de-vacunacion" },
        { label: "Explorar Blogs", href: "/aprende/blogs" },
      ],
    };
  }

  if (has("desparasitacion", "desparasitar", "parasito", "pulga", "garrapata") && !explicitShopping) {
    return {
      text:
        "Para proteger a tu mascota frente a parásitos internos y externos:\n" +
        "• Desparasitación interna: generalmente cada 3 meses en perros y gatos adultos (en cachorros es más frecuente según peso y pauta veterinaria).\n" +
        "• Desparasitación externa (pulgas, garrapatas y ácaros): suele reforzarse cada mes o según la cobertura indicada por tu veterinario.\n" +
        "• Complementa revisando su pelaje después de paseos en parques o zonas con vegetación alta.",
      links: [
        {
          label: "Guía: Desparasitación interna y externa",
          href: "/aprende/blogs/desparasitacion-interna-y-externa",
        },
        { label: "Explorar Blogs", href: "/aprende/blogs" },
      ],
    };
  }

  if (has("esterilizacion", "castracion") && !explicitShopping) {
    return {
      text:
        "Sobre esterilización o castración, nuestras guías señalan:\n" +
        "• Edad orientativa: en perros suele evaluarse entre los 6 y 18 meses según tamaño y raza; en gatos generalmente entre los 4 y 6 meses, siempre previa evaluación veterinaria.\n" +
        "• Cuidados posteriores: mantener reposo relativo los primeros 7 a 10 días, usar collar isabelino o faja para evitar que lama la herida y revisar que la incisión esté limpia y seca.\n" +
        "• Después de la cirugía conviene adaptar su alimentación y actividad para cuidar su peso.",
      links: [
        { label: "Guía: Esterilización o castración", href: "/aprende/blogs/esterilizacion-o-castracion" },
        { label: "Explorar Blogs", href: "/aprende/blogs" },
      ],
    };
  }

  if (has("chequeo", "veterinario") && !explicitShopping && !has("producto", "shampoo")) {
    return {
      text:
        "Los chequeos preventivos ayudan a detectar cambios a tiempo, incluso cuando tu mascota parece sana:\n" +
        "• Cachorros: controles cada 3–4 semanas durante su vacunación inicial.\n" +
        "• Adultos sanos: al menos una revisión completa al año.\n" +
        "• Mascotas mayores (desde ~7 años): controles cada 6 meses. Antes de ir, anota cualquier cambio en apetito, energía o hábitos para comentarlo en consulta.",
      links: [
        { label: "Guía: Chequeos generales", href: "/aprende/blogs/chequeos-generales" },
        { label: "Explorar Blogs", href: "/aprende/blogs" },
      ],
    };
  }

  if (has("alimentacion", "cambio de alimento", "cambiar comida") && !explicitShopping) {
    return {
      text:
        "Para cuidar la alimentación de tu perro o gato en casa:\n" +
        "• Realiza cualquier cambio de alimento de forma gradual durante varios días para evitar molestias digestivas.\n" +
        "• Mantén siempre agua fresca disponible y evita darle sobras caseras.\n" +
        "• Si notas pérdida de apetito, vómitos o sed excesiva, consulta a tu veterinario.",
      links: [
        { label: "Guía: Problemas digestivos", href: "/aprende/blogs/problemas-digestivos" },
        {
          label: "Guía: Cambios en el apetito o sed",
          href: "/aprende/blogs/cambios-en-el-apetito-o-sed",
        },
      ],
    };
  }

  // 6. Videotutoriales (live route!)
  if (has("tutoriales", "tutorial", "videotutorial", "video")) {
    return {
      text:
        "¡Sí! Nuestra sección de Videotutoriales ya está disponible con videos paso a paso sobre Limpieza, Cuidado de piel, Cuidado de oídos y Salud y bienestar para perros y gatos.\n" +
        "También puedes complementar cada rutina con nuestras guías escritas en Blogs.",
      links: [
        { label: "Ir a Videotutoriales", href: "/aprende/videotutoriales" },
        { label: "Ir a Blogs", href: "/aprende/blogs" },
        { label: "Explorar productos", href: "/productos" },
      ],
    };
  }

  // 7. Shipping / Envío
  if (has("envio", "envios", "delivery", "despacho", "flete") || (has("costo", "cuesta", "demora") && has("envio", "entrega", "llega"))) {
    return {
      text: "Realizamos envíos a todo el Perú, tal como indicamos en la barra superior de la tienda. El costo exacto y el plazo de entrega por distrito no están publicados de forma fija todavía; puedes elegir tus productos en el catálogo y revisar el detalle al coordinar o simular tu pedido.",
      links: [
        { label: "Ir a Productos", href: "/productos" },
        { label: "Encuentra el ideal", href: "/encuentra-el-ideal" },
      ],
    };
  }

  // 8. Orders / Pedidos
  if (has("pedido", "pedidos", "orden", "seguimiento", "rastreo")) {
    return {
      text: "Con gusto te oriento con tu compra. Por tu seguridad, no compartas datos personales ni números de documento aquí en el chat. Puedes revisar los artículos seleccionados desde el icono del carrito arriba a la derecha o usar el formulario de ayuda si necesitas seguimiento.",
      links: [
        { label: "Ver catálogo", href: "/productos" },
        { label: "Centro de ayuda", href: "/ayuda" },
      ],
    };
  }

  // 9. Blogs index / general guides request
  if (has("blog", "blogs", "articulo", "articulos", "guia", "guias")) {
    return {
      text: "En ApuraPet Blogs reunimos 9 guías prácticas con respaldo veterinario sobre frecuencia de baño, salud dental, limpieza de oídos y ojos, vacunación, desparasitación, esterilización, chequeos y señales de alerta.",
      links: [
        { label: "Explorar todos los Blogs", href: "/aprende/blogs" },
        { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
      ],
    };
  }

  // 10. Specific non-catalog product checks -> Honest restock rule (5 de enero de 2027)
  const STOP_WORDS = new Set([
    "para",
    "como",
    "tiene",
    "tienen",
    "venden",
    "quiero",
    "busco",
    "necesito",
    "sobre",
    "cual",
    "cuales",
    "donde",
    "cuando",
    "cuanto",
    "algo",
    "esto",
    "esta",
    "este",
    "unos",
    "unas",
    "mascota",
    "mascotas",
    "cuidado",
    "piel",
    "perro",
    "gato",
    "buen",
    "bueno",
    "mejor",
    "hola",
    "pelaje",
  ]);
  const asksAvailability = has("tienen", "venden", "hay", "consigo", "busco", "stock", "restock", "comprar");
  const matchedCatalogDirect = catalog.filter((item) => {
    const itemNorm = normalizeText(`${item.name} ${item.tags.join(" ")}`).normalized;
    return tokens.some((tok) => tok.length >= 4 && !STOP_WORDS.has(tok) && itemNorm.includes(tok));
  });

  if (
    UNAVAILABLE_KEYWORDS.some((kw) => normalized.includes(kw) || tokens.includes(kw)) &&
    matchedCatalogDirect.length === 0
  ) {
    return {
      text: "Por ahora no contamos con ese artículo en nuestro catálogo actual. Nuestro próximo restock es el 5 de enero de 2027, aunque todavía no tenemos confirmación de que ese producto vaya a ingresar en esa fecha. Mientras tanto, puedes explorar los productos que sí tenemos disponibles hoy.",
      links: [
        { label: "Ver productos disponibles", href: "/productos" },
        { label: "Encuentra el ideal", href: "/encuentra-el-ideal" },
      ],
    };
  }

  // 11. Catalog product queries (with typo tolerance, species filtering & helpful context)
  const forBath = has("shampoo", "bano", "limpieza", "aseo");
  const forSmell = has("desodorizante", "spray", "olor", "aroma");
  const forSkin = has("cicatrizante", "herida", "piel", "irritacion", "ecaderm", "crema");
  const forEar = has("oido", "ecaotic", "auricular");
  const forFood = has("alimento", "cachorro", "ricocan", "depatas", "applaws", "churu", "nutri", "salaris", "suplemento", "snack");

  if (forBath && forDog) {
    const picks = catalog.filter((p) =>
      ["Ecaklin limpieza", "Shampoo neutro", "Ecaklin Shampoo 2L"].includes(p.name),
    );
    const intro = corrected
      ? "Entiendo que buscas un champú o producto de baño y limpieza para perro. "
      : "Para el baño y limpieza de tu perro contamos con estas opciones en nuestro catálogo: ";
    return {
      text: `${intro}\n${picks.map(formatProductLine).join("\n")}\nTambién puedes usar «Encuentra el ideal» para afinar según su edad y necesidad.`,
      links: [
        { label: "Ver en Productos", href: "/productos" },
        { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
      ],
    };
  }

  if (forBath && forCat) {
    const picks = catalog.filter((p) => ["Ecaklin limpieza Cats", "Shampoo neutro"].includes(p.name));
    return {
      text: `${corrected ? "Entiendo que buscas opciones de higiene para gato. " : "Para el cuidado e higiene de tu gato te recomendamos:"}\n${picks.map(formatProductLine).join("\n")}`,
      links: [
        { label: "Ver en Productos", href: "/productos" },
        { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
      ],
    };
  }

  if (forBath && !forDog && !forCat) {
    const picks = catalog.filter((p) =>
      ["Ecaklin limpieza", "Shampoo neutro", "Ecaklin limpieza Cats", "Ecaklin Shampoo 2L"].includes(p.name),
    );
    return {
      text: `${corrected ? "Entiendo que buscas opciones de baño o champú. " : "Tenemos estas opciones de baño e higiene en nuestro catálogo:\n"}${picks.map(formatProductLine).join("\n")}\n¿Es para un perro o para un gato? Así te indico la opción más adecuada.`,
      links: [
        { label: "Explorar Productos", href: "/productos" },
        { label: "Guía: Frecuencia de baño", href: "/aprende/blogs/frecuencia-de-bano" },
      ],
    };
  }

  if (forSmell) {
    const spray = catalog.find((p) => p.name === "Spray desodorizante");
    return {
      text: spray
        ? `Para controlar olores entre baños tenemos:\n${formatProductLine(spray)}`
        : "Puedes revisar nuestra línea de higiene en Productos.",
      links: [
        { label: "Ver Productos", href: "/productos" },
        { label: "Ver Videotutoriales", href: "/aprende/videotutoriales/spray-desodorizante" },
      ],
    };
  }

  if (forSkin) {
    const picks = catalog.filter((p) =>
      ["Ecaklin cicatrizante", "Ecaderm crema regeneradora"].includes(p.name),
    );
    return {
      text: `Para hidratar y proteger la piel en cuidados leves ${speciesHint ? `${speciesHint} ` : ""}contamos con:\n${picks.map(formatProductLine).join("\n")}\nSi notas enrojecimiento persistente, dolor o infección, consulta primero con tu veterinario.`,
      links: [
        { label: "Ver Productos", href: "/productos" },
        { label: "Ver Videotutoriales", href: "/aprende/videotutoriales" },
      ],
    };
  }

  if (forEar) {
    const ear = catalog.find((p) => p.name === "Ecaótic solución auricular");
    return {
      text: ear
        ? `Para la higiene auricular rutinaria disponemos de:\n${formatProductLine(ear)}`
        : "Puedes ver las opciones de cuidado especial en Productos.",
      links: [
        { label: "Ver Productos", href: "/productos" },
        { label: "Guía: Limpieza de oídos y ojos", href: "/aprende/blogs/limpieza-de-oidos-y-ojos" },
      ],
    };
  }

  if (forFood) {
    const picks = catalog.filter((p) =>
      forCat
        ? ["Applaws para gato", "Churu (4 tubos) Pollo", "Nutri-Cal", "Salaris AD3E"].includes(p.name)
        : ["Ricocan cachorros", "De Patas cachorro de carne y cereal", "Nutri-Cal", "Salaris AD3E"].includes(p.name),
    );
    const clarify = !forDog && !forCat
      ? "\n¿Es para un perro o para un gato? Así te muestro las opciones específicas para su especie."
      : "";
    return {
      text: `${corrected ? "Entiendo que buscas opciones de alimentación o suplementos para tu mascota. " : "Estas son las opciones disponibles en nuestro catálogo:"}\n${picks.map(formatProductLine).join("\n")}${clarify}`,
      links: [
        { label: "Ver Productos", href: "/productos" },
        { label: "Guía: Cambios en el apetito o sed", href: "/aprende/blogs/cambios-en-el-apetito-o-sed" },
      ],
    };
  }

  if (forDog || forCat) {
    const picks = catalog.filter((p) =>
      forCat
        ? ["Ecaklin limpieza Cats", "Applaws para gato", "Churu (4 tubos) Pollo", "Spray desodorizante"].includes(p.name)
        : ["Ecaklin limpieza", "Shampoo neutro", "Ecaklin cicatrizante", "Ricocan cachorros"].includes(p.name),
    );
    return {
      text: `${corrected ? `Entiendo que buscas opciones para ${forCat ? "gato" : "perro"}. ` : ""}Algunos productos destacados para ${forCat ? "tu gato" : "tu perro"}:\n${picks.map(formatProductLine).join("\n")}\n¿Buscas algo para baño, piel, alimentación o prefieres consejos de cuidado?`,
      links: [
        { label: "Explorar catálogo", href: "/productos" },
        { label: "Encuentra el ideal", href: "/encuentra-el-ideal" },
      ],
    };
  }

  if (matchedCatalogDirect.length > 0) {
    return {
      text: `Encontré esto en el catálogo de ApuraPet:\n${matchedCatalogDirect.slice(0, 4).map(formatProductLine).join("\n")}`,
      links: [{ label: "Ver en Productos", href: "/productos" }],
    };
  }

  // 12. Quick question: "¿Qué producto puedo explorar?" or general catalog/explore
  if (has("producto", "productos", "explorar", "recomiend", "cuidado ideal", "ideal")) {
    const highlights = catalog.filter((p) =>
      [
        "Ecaklin limpieza",
        "Shampoo neutro",
        "Ecaklin cicatrizante",
        "Spray desodorizante",
        "Ecaklin limpieza Cats",
      ].includes(p.name),
    );
    return {
      text: `Puedes explorar nuestro catálogo de 14 productos en Productos. Algunos de los más consultados:\n${highlights.map(formatProductLine).join("\n")}\nSi quieres una recomendación personalizada, prueba nuestra encuesta rápida «Encuentra el ideal».`,
      links: [
        { label: "Catálogo completo", href: "/productos" },
        { label: "Encuentra el ideal", href: "/encuentra-el-ideal" },
      ],
    };
  }

  // 13. Generic "tienen/venden X" for anything else outside our 14 products -> Restock rule
  if (asksAvailability) {
    return {
      text: "Por ahora no contamos con ese artículo en nuestro catálogo actual. Nuestro próximo restock es el 5 de enero de 2027, aunque todavía no puedo confirmarte si ese producto estará incluido.",
      links: [{ label: "Explorar catálogo actual", href: "/productos" }],
    };
  }

  // 14. Ambiguous short words
  if (has("mascota", "ayuda", "consulta", "informacion", "exotico")) {
    return {
      text: "Con gusto te ayudo. ¿Buscas consejos de cuidado (pelaje, baño, cepillado, salud dental, oídos), productos para perro o gato, o información sobre envíos y videotutoriales?",
      links: [
        { label: "Explorar Blogs", href: "/aprende/blogs" },
        { label: "Ver productos", href: "/productos" },
        { label: "Videotutoriales", href: "/aprende/videotutoriales" },
      ],
    };
  }

  // 15. Out-of-topic / insufficient site content fallback (honest & clear)
  return {
    text: "Lo siento, el contenido actual de ApuraPet no basta para responder esa consulta con certeza. Puedo ayudarte con consejos prácticos de cuidado basados en nuestras guías, dudas sobre nuestro catálogo de productos, videotutoriales o envíos. Si necesitas orientación personalizada, también puedes dejarnos tu consulta en Ayuda.",
    links: [
      { label: "Explorar Blogs", href: "/aprende/blogs" },
      { label: "Solicitar orientación", href: "/ayuda?panel=orientacion" },
    ],
  };
}
