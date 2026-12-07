import type { ProductSummary } from "./nosotrosData";

export type AyudaCategoryId = "compras-pagos" | "envios-devoluciones" | "uso-productos";
export type AyudaDocumentId = "privacidad" | "terminos" | "cookies";

export type AyudaAction =
  | { type: "cart"; label: string }
  | { type: "route"; label: string; href: string }
  | { type: "category"; label: string; categoryId: AyudaCategoryId; questionId?: string }
  | { type: "document"; label: string; docId: AyudaDocumentId }
  | { type: "whatsapp"; label: string }
  | { type: "orientacion"; label: string };

export type AyudaQuestion = {
  id: string;
  question: string;
  answer: string[];
  keywords: string[];
  illustration?: "cards" | "shipping" | "bottle";
  actions?: AyudaAction[];
};

export type AyudaCategory = {
  id: AyudaCategoryId;
  title: string;
  shortDescription: string;
  panelTitle: string;
  panelSubtitle: string;
  badge: string;
  theme: "green" | "blue" | "coral";
  questions: AyudaQuestion[];
};

export type AyudaPolicyDocument = {
  id: AyudaDocumentId;
  title: string;
  subtitle: string;
  introNote: string;
  updatedLabel: string;
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
};

export type SearchResultItem = {
  id: string;
  question: string;
  excerpt: string;
  sourceLabel: string;
  target:
    | { kind: "faq"; questionId: string }
    | { kind: "category"; categoryId: AyudaCategoryId; questionId: string };
};

export type HelpIntegrationConfig = {
  orientationEndpoint: string | null;
  whatsappPhone: string | null;
  whatsappSchedule: string | null;
  supportEmail: string | null;
  responseSla: string | null;
};

function readEnvString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const HELP_INTEGRATION_CONFIG: HelpIntegrationConfig = {
  orientationEndpoint: readEnvString(import.meta.env.VITE_ORIENTATION_ENDPOINT),
  whatsappPhone: readEnvString(import.meta.env.VITE_WHATSAPP_NUMBER),
  whatsappSchedule: readEnvString(import.meta.env.VITE_WHATSAPP_SCHEDULE),
  supportEmail: readEnvString(import.meta.env.VITE_SUPPORT_EMAIL),
  responseSla: readEnvString(import.meta.env.VITE_RESPONSE_SLA),
};

export function normalizeForSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿?¡!.,:;()/"'-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatWhatsAppUrl(phone: string, text?: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function buildUsoProductosQuestions(products: ProductSummary[]): AyudaQuestion[] {
  const hasProduct = (fragment: string) =>
    products.some((item) => normalizeForSearch(item.name).includes(normalizeForSearch(fragment)));

  const higieneItems = [
    hasProduct("Ecaklin limpieza") ? "Ecaklin limpieza (S/ 42.90)" : null,
    hasProduct("Shampoo neutro") ? "Shampoo neutro (S/ 42.90)" : null,
    hasProduct("Ecaklin limpieza Cats") ? "Ecaklin limpieza Cats (S/ 42.90)" : null,
    hasProduct("Ecaklin Shampoo 2L") ? "Ecaklin Shampoo 2L (S/ 102.90)" : null,
    hasProduct("Spray desodorizante") ? "Spray desodorizante (S/ 29.90)" : null,
  ]
    .filter(Boolean)
    .join(", ");

  const pielYOidosItems = [
    hasProduct("Ecaklin cicatrizante") ? "Ecaklin cicatrizante (S/ 38.90)" : null,
    hasProduct("Ecaderm crema regeneradora") ? "Ecaderm crema regeneradora (S/ 29.90)" : null,
    hasProduct("Ecaótic solución auricular") ? "Ecaótic solución auricular (S/ 42.90)" : null,
  ]
    .filter(Boolean)
    .join(", ");

  const cachorroItems = [
    hasProduct("Ricocan cachorros") ? "Ricocan cachorros (S/ 42.90)" : null,
    hasProduct("De Patas cachorro") ? "De Patas cachorro de carne y cereal (S/ 29.90)" : null,
  ]
    .filter(Boolean)
    .join(" y ");

  const nutricionItems = [
    hasProduct("Nutri-Cal") ? "Nutri-Cal (S/ 42.90)" : null,
    hasProduct("Churu") ? "Churu (4 tubos) Pollo (S/ 38.90)" : null,
    hasProduct("Salaris AD3E") ? "Salaris AD3E (S/ 29.90)" : null,
    hasProduct("Applaws para gato") ? "Applaws para gato (S/ 42.90)" : null,
  ]
    .filter(Boolean)
    .join(", ");

  return [
    {
      id: "uso-como-aplicar",
      question: "¿Cómo se usan los productos de higiene, piel y oídos del catálogo?",
      illustration: "bottle",
      answer: [
        `En la línea de baño y pelaje contamos con ${higieneItems || "shampoos y spray desodorizante"} formulados para limpiar sin irritar y ayudar al control de olor. Aplica el shampoo sobre el pelaje húmedo masajeando suavemente y enjuaga por completo evitando ojos y el interior de los oídos.`,
        `Para cuidado puntual disponemos de ${pielYOidosItems || "fórmulas cicatrizantes, regeneradoras y auriculares"}. En limpieza de oídos, usa siempre productos auriculares veterinarios y nunca introduzcas hisopos dentro del canal auditivo. Revisa siempre la ficha y etiqueta del envase antes de aplicar.`,
      ],
      keywords: [
        "como usar",
        "aplicar",
        "shampoo",
        "ecaklin",
        "ecaderm",
        "ecaotic",
        "oidos",
        "spray",
        "cicatrizante",
        "limpieza",
      ],
      actions: [
        { type: "route", label: "Explorar productos", href: "/productos" },
        { type: "route", label: "Ver guías en Blogs", href: "/aprende/blogs" },
      ],
    },
    {
      id: "uso-edad-mascota",
      question: "¿Desde qué edad puede usar mi mascota estos productos?",
      answer: [
        `Para alimentación de etapa temprana el catálogo incluye opciones específicas para cachorros como ${cachorroItems || "alimento para cachorros"}.`,
        "En productos de baño, cuidado de piel, suplementos (como Nutri-Cal o Salaris AD3E) o premios (como Churu o Applaws para gato), la edad mínima y la dosis dependen de la ficha e indicación del envase. Si tu perro o gato es cachorro menor de 6 meses, senior o tiene alguna condición previa, consulta primero con su médico veterinario o solicita orientación.",
      ],
      keywords: [
        "edad",
        "cachorro",
        "gatito",
        "bebe",
        "ricocan",
        "de patas",
        "senior",
        "adulto",
        "meses",
      ],
      actions: [
        { type: "route", label: "Encuentra el ideal", href: "/encuentra-el-ideal" },
        { type: "orientacion", label: "Solicitar orientación" },
      ],
    },
    {
      id: "uso-frecuencia",
      question: "¿Con qué frecuencia debo bañar o aplicar cuidados a mi perro o gato?",
      answer: [
        "Según las guías veterinarias de ApuraPet, en perros la frecuencia habitual de baño con shampoo específico para mascotas (como Shampoo neutro o Ecaklin limpieza) es cada 3 a 6 semanas, según su pelaje y actividad.",
        "Los gatos suelen acicalarse solos y solo requieren baño puntual si se ensucian o por indicación veterinaria (usando fórmulas específicas como Ecaklin limpieza Cats). Al terminar, seca muy bien pliegues y orejas. Para cremas o soluciones auriculares, respeta la frecuencia indicada en el envase o por el veterinario.",
      ],
      keywords: [
        "frecuencia",
        "cada cuanto",
        "bano",
        "bañar",
        "semanas",
        "perro",
        "gato",
        "cats",
      ],
      actions: [
        { type: "route", label: "Leer guías de cuidado", href: "/aprende/blogs" },
      ],
    },
    {
      id: "uso-combinaciones",
      question: "¿Puedo combinar productos de higiene con suplementos o alimentos?",
      answer: [
        `Sí puedes complementar rutinas de higiene externa (${higieneItems ? "como Shampoo neutro o Spray desodorizante" : "higiene y baño"}) con opciones nutricionales del catálogo (${nutricionItems || "Nutri-Cal, Churu, Salaris AD3E o Applaws para gato"}), manteniendo horarios adecuados y agua fresca disponible.`,
        "Cuando introduzcas un alimento nuevo haz una transición gradual para evitar malestar digestivo, y evita superponer dos productos tópicos en la misma zona de piel (por ejemplo crema regeneradora y cicatrizante a la vez) salvo indicación veterinaria expresa.",
      ],
      keywords: [
        "combinar",
        "mezclar",
        "junto",
        "suplemento",
        "nutri cal",
        "churu",
        "salaris",
        "applaws",
        "alimento",
      ],
      actions: [
        { type: "route", label: "Ir a Encuentra el ideal", href: "/encuentra-el-ideal" },
        { type: "route", label: "Explorar catálogo", href: "/productos#catalogo" },
      ],
    },
    {
      id: "uso-intolerancia",
      question: "¿Qué debo hacer si mi mascota no tolera un producto o presenta molestias?",
      answer: [
        "Suspende el uso del producto de inmediato y, si se trata de un shampoo, spray o crema tópica, enjuaga la zona suavemente con abundante agua tibia sin frotar.",
        "Observa señales de alerta descritas en nuestras guías veterinarias: enrojecimiento persistente, picazón intensa, hinchazón, decaimiento, pérdida de apetito por más de 24 horas (especialmente urgente en gatos) o episodios de vómito y diarrea. No automediques con fármacos humanos y acude de inmediato a un médico veterinario.",
      ],
      keywords: [
        "no tolera",
        "alergia",
        "reaccion",
        "irritacion",
        "vomito",
        "diarrea",
        "intolerancia",
        "emergencia",
        "veterinario",
      ],
      actions: [
        { type: "route", label: "Guía de señales de alerta", href: "/aprende/blogs" },
        { type: "orientacion", label: "Solicitar orientación" },
      ],
    },
  ];
}

export function getAyudaCategories(products: ProductSummary[]): AyudaCategory[] {
  return [
    {
      id: "compras-pagos",
      title: "Compras y pagos",
      shortDescription: "Métodos de pago, cómo comprar, seguridad y comprobantes.",
      panelTitle: "Compras y pagos",
      panelSubtitle:
        "Información clara sobre cómo funciona actualmente tu carrito y el estado de los pagos en ApuraPet.",
      badge: "Compras y pagos",
      theme: "green",
      questions: [
        {
          id: "pagos-metodos",
          question: "¿Qué métodos de pago acepta ApuraPet actualmente?",
          illustration: "cards",
          answer: [
            "Los precios del catálogo se muestran en soles peruanos (S/) y puedes armar tu selección libremente en tu carrito.",
            "Actualmente la pasarela y los métodos de pago en línea (tarjetas, Yape, Plin o transferencia automatizada) todavía no están configurados ni habilitados en la tienda web. Si deseas consultar cómo concretar un pedido o la disponibilidad de un producto, envíanos una consulta desde Solicitar orientación.",
          ],
          keywords: [
            "metodos de pago",
            "pagar",
            "tarjeta",
            "yape",
            "plin",
            "transferencia",
            "soles",
            "pasarela",
          ],
          actions: [
            { type: "cart", label: "Ir al carrito" },
            { type: "orientacion", label: "Solicitar orientación" },
          ],
        },
        {
          id: "pagos-como-comprar",
          question: "¿Cómo comprar en la tienda de ApuraPet?",
          answer: [
            "Explora los productos disponibles en /productos o responde el cuestionario de Encuentra el ideal para recibir recomendaciones según las necesidades de tu perro o gato.",
            "Pulsa «Agregar al carrito» en cada producto que te interese y abre «Tu carrito» en la esquina superior derecha para revisar tu lista. Como el flujo de pago automático aún no está conectado en la web, puedes usar Solicitar orientación para coordinar asistencia con tu pedido.",
          ],
          keywords: [
            "como comprar",
            "pedido",
            "agregar",
            "carrito",
            "catalogo",
            "proceso de compra",
          ],
          actions: [
            { type: "cart", label: "Ir al carrito" },
            { type: "route", label: "Ver productos", href: "/productos" },
          ],
        },
        {
          id: "pagos-seguridad",
          question: "¿Es seguro navegar y preparar mi pedido en ApuraPet?",
          answer: [
            "ApuraPet opera bajo el compromiso «Compra segura» mostrado en la barra superior de la tienda y protege los datos ingresados en los formularios conforme a nuestra Política de privacidad.",
            "Además, como la tienda aún no procesa cobros en línea, el sitio no solicita ni almacena números de tarjeta bancaria ni claves personales. Nunca compartas contraseñas o códigos de verificación.",
          ],
          keywords: [
            "seguridad",
            "segura",
            "confiable",
            "tarjeta",
            "proteccion",
            "datos",
          ],
          actions: [{ type: "document", label: "Ver Política de privacidad", docId: "privacidad" }],
        },
        {
          id: "pagos-comprobantes",
          question: "¿Emiten boleta o factura como comprobante de pago?",
          answer: [
            "Actualmente la tienda web no cuenta con emisión automática de boletas ni facturas electrónicas porque el checkout en línea aún no se encuentra conectado.",
            "Si necesitas validar qué comprobantes están disponibles antes de concretar una compra asistida, indícalo a través de Solicitar orientación.",
          ],
          keywords: [
            "comprobante",
            "comprobantes",
            "boleta",
            "factura",
            "ruc",
            "recibo",
          ],
          actions: [{ type: "orientacion", label: "Solicitar orientación" }],
        },
        {
          id: "pagos-cambio-metodo",
          question: "¿Puedo cambiar el método de pago después de elegir productos?",
          answer: [
            "Mientras los productos están en «Tu carrito» todavía no se realiza ningún cobro ni cargo, por lo que puedes modificar tu selección cuando quieras.",
            "Dado que no existe un cobro automático en curso en la web, cualquier ajuste sobre cómo concretar una compra se coordina directamente antes de confirmar el pedido mediante Solicitar orientación.",
          ],
          keywords: [
            "cambiar metodo",
            "cambio de pago",
            "modificar pedido",
            "carrito",
          ],
          actions: [
            { type: "cart", label: "Ir al carrito" },
            { type: "orientacion", label: "Solicitar orientación" },
          ],
        },
      ],
    },
    {
      id: "envios-devoluciones",
      title: "Envíos y devoluciones",
      shortDescription: "Plazos, cobertura en Perú, costos, devoluciones y reembolsos.",
      panelTitle: "Envíos y devoluciones",
      panelSubtitle:
        "Alcance vigente de despachos en el Perú y condiciones actuales publicadas en la tienda.",
      badge: "Envíos y devoluciones",
      theme: "blue",
      questions: [
        {
          id: "envios-plazos",
          question: "¿Cuál es el plazo de entrega de los pedidos?",
          illustration: "shipping",
          answer: [
            "ApuraPet realiza «Envíos a todo el Perú», tal como indicamos en la barra superior de toda la tienda.",
            "Sin embargo, los plazos de entrega exactos por distrito de Lima o provincia todavía no están configurados ni publicados en el sitio web. Antes de coordinar un pedido, consúltanos indicando tu distrito o ciudad desde Solicitar orientación.",
          ],
          keywords: [
            "plazo",
            "plazos",
            "cuanto demora",
            "tiempo de entrega",
            "dias",
            "lima",
            "provincia",
            "peru",
          ],
          actions: [{ type: "orientacion", label: "Consultar por tu distrito" }],
        },
        {
          id: "envios-costos",
          question: "¿Cuánto cuesta el envío a mi distrito o provincia?",
          answer: [
            "El tarifario de envío por distrito y las condiciones de envío gratuito aún no están configurados ni publicados en la tienda en línea.",
            "Puedes revisar los productos acumulados en tu carrito (cuyos precios están en S/) y enviarnos tu ubicación a través de Solicitar orientación para recibir confirmación del despacho.",
          ],
          keywords: [
            "costo",
            "costos",
            "tarifa",
            "precio de envio",
            "envio gratis",
            "delivery",
          ],
          actions: [
            { type: "cart", label: "Ir al carrito" },
            { type: "orientacion", label: "Solicitar orientación" },
          ],
        },
        {
          id: "envios-devoluciones",
          question: "¿Cómo funciona una devolución o cambio de producto?",
          answer: [
            "Actualmente la tienda web no tiene publicado un flujo automático de devoluciones ni plazos estandarizados en plataforma.",
            "Si un producto llegara en mal estado, dañado o distinto a lo solicitado al coordinar una compra, reporta el caso mediante Solicitar orientación adjuntando el motivo para recibir atención directa.",
          ],
          keywords: [
            "devolucion",
            "devoluciones",
            "cambio",
            "devolver",
            "dañado",
            "garantia",
          ],
          actions: [{ type: "orientacion", label: "Reportar o consultar" }],
        },
        {
          id: "envios-reembolsos",
          question: "¿Cuáles son las condiciones de reembolso?",
          answer: [
            "Al no haber cobros procesados automáticamente dentro del sitio web ni una tabla de plazos de reembolso publicada todavía, cualquier solicitud de reembolso asociada a una compra coordinada se evalúa y gestiona directamente caso por caso.",
            "Escríbenos desde Solicitar orientación o consulta los términos vigentes en Información de la tienda.",
          ],
          keywords: [
            "reembolso",
            "reembolsos",
            "devolver dinero",
            "extorno",
            "cancelacion",
          ],
          actions: [
            { type: "orientacion", label: "Solicitar orientación" },
            { type: "document", label: "Ver Términos y condiciones", docId: "terminos" },
          ],
        },
      ],
    },
    {
      id: "uso-productos",
      title: "Uso de productos",
      shortDescription: "Modo de uso, edad recomendada, frecuencia, combinaciones y tolerancia.",
      panelTitle: "Uso de productos",
      panelSubtitle:
        "Indicaciones prácticas basadas en el catálogo actual de ApuraPet y nuestras guías veterinarias.",
      badge: "Uso de productos",
      theme: "coral",
      questions: buildUsoProductosQuestions(products),
    },
  ];
}

export const MAIN_FAQS: AyudaQuestion[] = [
  {
    id: "faq-carrito",
    question: "¿Cómo reviso los productos que agregué a mi carrito?",
    answer: [
      "En cualquier página puedes abrir tu lista haciendo clic en el ícono de carrito arriba a la derecha o usando el botón «Ir al carrito» aquí abajo.",
      "Tu carrito conserva los productos seleccionados durante la sesión mientras exploras el catálogo o completas Encuentra el ideal.",
    ],
    keywords: ["carrito", "productos guardados", "ver pedido", "lista"],
    actions: [
      { type: "cart", label: "Ir al carrito" },
      { type: "route", label: "Explorar productos", href: "/productos" },
    ],
  },
  {
    id: "faq-tutoriales",
    question: "¿Dónde puedo ver los tutoriales y guías de cuidado para mi mascota?",
    answer: [
      "La sección de Videotutoriales se encuentra temporalmente deshabilitada mientras preparamos nuevo material audiovisual.",
      "Mientras tanto, todas nuestras guías prácticas paso a paso sobre frecuencia de baño, limpieza dental, vacunación, desparasitación y señales de alerta están disponibles en Blogs.",
    ],
    keywords: ["tutoriales", "videotutoriales", "videos", "blogs", "guias", "aprende"],
    actions: [
      { type: "route", label: "Ir a Blogs y guías", href: "/aprende/blogs" },
      { type: "route", label: "Conocer más en Nosotros", href: "/nosotros" },
    ],
  },
  {
    id: "faq-elegir-producto",
    question: "¿Cómo elijo el producto adecuado para mi perro o gato?",
    answer: [
      "Puedes responder el cuestionario rápido de Encuentra el ideal indicando si buscas cuidado para perro o gato, su edad y tu objetivo principal (higiene, pelaje, cuidado especial o bienestar).",
      "Si prefieres apoyo puntual antes de elegir, también puedes abrir la categoría Uso de productos o enviarnos tu consulta.",
    ],
    keywords: [
      "elegir",
      "recomendar",
      "cuidado ideal",
      "cuestionario",
      "perro",
      "gato",
    ],
    actions: [
      { type: "route", label: "Hacer cuestionario Encuentra el ideal", href: "/encuentra-el-ideal" },
      {
        type: "category",
        label: "Ver Uso de productos",
        categoryId: "uso-productos",
        questionId: "uso-como-aplicar",
      },
    ],
  },
  {
    id: "faq-cobertura",
    question: "¿Realizan envíos a todo el Perú?",
    answer: [
      "Sí, ApuraPet realiza envíos a todo el Perú. Como los plazos y tarifas exactos por distrito aún no figuran publicados en la web, te invitamos a revisar el panel de Envíos y devoluciones o consultarnos tu destino.",
    ],
    keywords: ["envios", "peru", "cobertura", "provincias", "lima", "distritos"],
    actions: [
      {
        type: "category",
        label: "Abrir Envíos y devoluciones",
        categoryId: "envios-devoluciones",
        questionId: "envios-plazos",
      },
    ],
  },
  {
    id: "faq-contacto-ayuda",
    question: "¿Por qué canales puedo recibir atención u orientación?",
    answer: [
      "Puedes enviarnos una consulta detallada mediante el formulario «Solicitar orientación» o abrir el panel «Conectar por WhatsApp» para revisar la disponibilidad del canal directo.",
    ],
    keywords: ["contacto", "whatsapp", "orientacion", "atencion", "ayuda", "soporte"],
    actions: [
      { type: "orientacion", label: "Solicitar orientación" },
      { type: "whatsapp", label: "Conectar por WhatsApp" },
    ],
  },
];

export function getStoreDocuments(config: HelpIntegrationConfig): AyudaPolicyDocument[] {
  const contactReference = config.supportEmail
    ? `Puedes dirigir cualquier solicitud sobre tus datos al correo oficial configurado: ${config.supportEmail}.`
    : "Actualmente no hay un correo electrónico oficial de soporte publicado en el sitio; cuando esté configurado un canal oficial de recepción podrás usarlo desde este Centro de Ayuda.";

  return [
    {
      id: "privacidad",
      title: "Política de privacidad",
      subtitle: "En ApuraPet protegemos tu información personal y respetamos tu privacidad.",
      introNote:
        "Esta Política de privacidad explica qué datos recopilamos en ApuraPet (Huella Guía), cómo los usamos y qué derechos tienes al navegar o enviar una consulta.",
      updatedLabel: "Versión vigente en la tienda web",
      sections: [
        {
          heading: "¿Qué datos recopilamos?",
          paragraphs: [
            "Al explorar el catálogo o usar Encuentra el ideal no te pedimos datos bancarios ni contraseñas. Solo recopilamos la información que ingresas voluntariamente:",
          ],
          bullets: [
            "Datos de identificación: nombre completo en «Solicitar orientación».",
            "Datos de contacto: correo electrónico y teléfono opcional.",
            "Datos de consulta: motivo seleccionado y mensaje sobre tu mascota o pedido.",
            "Suscripción: correo electrónico ingresado en el bloque del pie de página.",
          ],
        },
        {
          heading: "¿Para qué usamos tu información?",
          paragraphs: ["Utilizamos tus datos exclusivamente según el formulario empleado:"],
          bullets: [
            "Revisar y responder tu consulta de orientación sobre productos, compras o envíos.",
            "Compartir consejos de cuidado e información cuando la suscripción esté activa.",
            "Mantener la selección de productos en tu carrito durante tu sesión de navegación.",
            "Cumplir obligaciones aplicables cuando se habiliten canales de compra.",
          ],
        },
        {
          heading: "Uso de cookies",
          paragraphs: [
            "Actualmente ApuraPet opera sin cookies publicitarias ni herramientas de rastreo comportamental de terceros.",
            "Puedes revisar los detalles técnicos vigentes en nuestra Política de cookies.",
          ],
        },
        {
          heading: "¿Con quién compartimos tus datos?",
          paragraphs: [
            "ApuraPet no vende, alquila ni cede tus datos personales a terceros con fines comerciales.",
            "Solo se transmitirán al canal o proveedor de atención que se encuentre configurado para recibir y responder tu solicitud.",
          ],
        },
        {
          heading: "Conservación de la información",
          paragraphs: [
            "Conservamos los datos proporcionados únicamente durante el tiempo necesario para atender tu consulta o gestionar la comunicación solicitada.",
            "Mientras navegas, el contenido escrito en el formulario se conserva en memoria temporal si abres este documento antes de enviarlo.",
          ],
        },
        {
          heading: "Tus derechos",
          paragraphs: [
            "Puedes ejercer tus derechos de Acceso, Rectificación, Cancelación y Oposición respecto a cualquier dato enviado a través de nuestros formularios.",
            contactReference,
          ],
          bullets: [
            "Acceso a la información proporcionada",
            "Rectificación o actualización de tus datos",
            "Cancelación o supresión cuando corresponda",
            "Oposición al tratamiento no esencial",
          ],
        },
        {
          heading: "Seguridad de la información",
          paragraphs: [
            "La tienda web no solicita ni almacena números de tarjeta bancaria ni claves personales mientras el checkout automatizado no se encuentre activo.",
            "Además, solo se envía tu formulario cuando aceptas expresamente esta Política de privacidad.",
          ],
        },
        {
          heading: "Menores de edad",
          paragraphs: [
            "Nuestro sitio está orientado a personas mayores de 14 años responsables del cuidado de mascotas.",
            "Si detectamos un registro ingresado sin autorización correspondiente, procederemos a su eliminación.",
          ],
        },
        {
          heading: "Cambios en esta política",
          paragraphs: [
            "ApuraPet podrá actualizar esta Política de privacidad al incorporar nuevos medios de pago, cobertura logística automatizada o canales digitales de atención.",
            "Cualquier actualización relevante se publicará en este mismo panel antes de entrar en vigencia.",
          ],
        },
        {
          heading: "Canales de contacto y recepción",
          paragraphs: [
            "Para enviar una consulta operativa es necesario que el servicio receptor esté configurado en el entorno.",
            contactReference,
          ],
        },
      ],
    },
    {
      id: "terminos",
      title: "Términos y condiciones",
      subtitle: "Condiciones vigentes de uso del catálogo e información en ApuraPet.",
      introNote:
        "Estos Términos y condiciones regulan el uso informativo del catálogo, guías y formularios disponibles actualmente en ApuraPet (Huella Guía).",
      updatedLabel: "Versión vigente en la tienda web",
      sections: [
        {
          heading: "Naturaleza del sitio y catálogo",
          paragraphs: [
            "ApuraPet presenta su catálogo de productos de higiene, cuidado del pelaje, cuidado especial y nutrición para perros y gatos junto con guías informativas en Huella Guía.",
            "Los precios visibles en el catálogo se expresan en soles peruanos (S/) y son referenciales mientras el módulo de checkout y pagos en línea no esté habilitado.",
          ],
        },
        {
          heading: "Envíos, pagos y devoluciones",
          paragraphs: [
            "La tienda anuncia cobertura de envíos a todo el Perú. Las tarifas por distrito, plazos exactos de despacho, pasarelas de pago y flujos automatizados de devolución aún no se encuentran publicados ni automatizados en la plataforma web.",
          ],
        },
        {
          heading: "Contenido educativo y respaldo veterinario",
          paragraphs: [
            "Las guías de Blogs, Encuentra el ideal y Uso de productos brindan orientación general con respaldo veterinario, pero no reemplazan la evaluación presencial de un médico veterinario ante síntomas graves, alergias o emergencias.",
          ],
        },
        {
          heading: "Propiedad intelectual",
          paragraphs: [
            "La marca ApuraPet, Huella Guía, los textos, fotografías de productos y guías originales pertenecen a ApuraPet. Queda prohibida su reproducción comercial sin autorización.",
          ],
        },
      ],
    },
    {
      id: "cookies",
      title: "Política de cookies",
      subtitle: "Estado actual del uso de cookies y almacenamiento técnico en ApuraPet.",
      introNote:
        "Te informamos con total transparencia sobre el almacenamiento técnico utilizado actualmente mientras navegas por ApuraPet.",
      updatedLabel: "Versión vigente en la tienda web",
      sections: [
        {
          heading: "¿Qué tecnologías utiliza actualmente el sitio?",
          paragraphs: [
            "ApuraPet funciona actualmente como una aplicación web de catálogo y guías sin herramientas de analítica comportamental ni rastreadores publicitarios de terceros integrados.",
          ],
        },
        {
          heading: "Almacenamiento estrictamente necesario",
          paragraphs: [
            "El navegador únicamente conserva en memoria de ejecución el estado de tu navegación (ruta actual, productos agregados al carrito durante tu visita o texto temporal en formularios mientras revisas una política).",
          ],
        },
        {
          heading: "Cambios futuros",
          paragraphs: [
            "Si en el futuro se incorporan cookies funcionales para recordar carrito entre sesiones, pasarelas de pago o analítica, esta política se actualizará y se informará oportunamente en la tienda antes de activarlas.",
          ],
        },
      ],
    },
  ];
}

export function searchAyudaQuestions(
  rawQuery: string,
  categories: AyudaCategory[],
  faqs: AyudaQuestion[] = MAIN_FAQS,
): SearchResultItem[] {
  const normalizedQuery = normalizeForSearch(rawQuery);
  if (!normalizedQuery) return [];
  const tokens = normalizedQuery.split(" ").filter(Boolean);

  type RankedResult = SearchResultItem & { score: number };
  const ranked: RankedResult[] = [];

  const scoreItem = (item: AyudaQuestion, sourceLabel: string) => {
    const qNorm = normalizeForSearch(item.question);
    const aNorm = normalizeForSearch(item.answer.join(" "));
    const kNorm = normalizeForSearch(item.keywords.join(" "));
    const sNorm = normalizeForSearch(sourceLabel);
    const combined = `${qNorm} ${kNorm} ${aNorm} ${sNorm}`;

    const allMatch = tokens.every((token) => combined.includes(token));
    if (!allMatch) return -1;

    let score = 0;
    if (qNorm.includes(normalizedQuery)) score += 120;
    if (kNorm.includes(normalizedQuery)) score += 90;
    tokens.forEach((token) => {
      if (qNorm.includes(token)) score += 30;
      if (kNorm.includes(token)) score += 22;
      if (aNorm.includes(token)) score += 10;
    });
    return score;
  };

  faqs.forEach((item) => {
    const score = scoreItem(item, "Preguntas frecuentes");
    if (score >= 0) {
      ranked.push({
        id: `faq-${item.id}`,
        question: item.question,
        excerpt: item.answer[0] ?? "",
        sourceLabel: "Preguntas frecuentes",
        target: { kind: "faq", questionId: item.id },
        score,
      });
    }
  });

  categories.forEach((category) => {
    category.questions.forEach((item) => {
      const score = scoreItem(item, category.title);
      if (score >= 0) {
        ranked.push({
          id: `cat-${category.id}-${item.id}`,
          question: item.question,
          excerpt: item.answer[0] ?? "",
          sourceLabel: category.title,
          target: { kind: "category", categoryId: category.id, questionId: item.id },
          score,
        });
      }
    });
  });

  return ranked.sort((a, b) => b.score - a.score).map(({ score: _score, ...rest }) => rest);
}
