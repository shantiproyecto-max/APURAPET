export type CatalogProduct = {
  id: string;
  image: string;
  tags: string[];
  name: string;
  description: string;
  rating: string;
  price: string;
  presentation: string;
  availability: string;
  hasDetailSheet?: boolean;
  ratingAsset?: string;
  ratingImages?: string[];
};

export type ProductAccordionItem = {
  id: "descripcion" | "modo-de-uso" | "precauciones";
  title: string;
  content: string;
};

export type ProductSheetContent = {
  productId: string;
  speciesBadge: string;
  categoryBadge: string;
  shortDescription: string;
  usageNote: string;
  has3DResource: boolean;
  threeDUnavailableMessage: string;
  hasTutorialResource: boolean;
  tutorialCardText: string;
  tutorialUnavailableMessage: string;
  tutorialSteps: string[];
  accordions: ProductAccordionItem[];
};

export type Product3DModelConfig = {
  productId: string;
  glbFilename: string;
  isReferentialModel: boolean;
  modelLabel: "Modelo del producto" | "Modelo referencial";
  referentialNote?: string;
};

export function getProductModelUrl(glbFilename: string): string {
  const baseUrl = import.meta.env.BASE_URL || "/";
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}models/${encodeURIComponent(glbFilename)}`;
}

export const product3DModelsById: Record<string, Product3DModelConfig> = {
  "ecaklin-limpieza": {
    productId: "ecaklin-limpieza",
    glbFilename: "Ecaklin_Dogs_750ml.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "ecaklin-cicatrizante": {
    productId: "ecaklin-cicatrizante",
    glbFilename: "ECA_DERM_Gel_120g.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "spray-desodorizante": {
    productId: "spray-desodorizante",
    glbFilename: "ECA_DERM_Solucion_Topica_200ml.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "shampoo-neutro": {
    productId: "shampoo-neutro",
    glbFilename: "ECA_DERM_Shampoo_Avena_500ml.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "ecaklin-limpieza-cats": {
    productId: "ecaklin-limpieza-cats",
    glbFilename: "Ecaklin-Cats-750ml (1).glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "ecaklin-shampoo-2l": {
    productId: "ecaklin-shampoo-2l",
    glbFilename: "ECA_DERM_Shampoo_Avena_1L.glb",
    isReferentialModel: true,
    modelLabel: "Modelo referencial",
    referentialNote: "Modelo referencial (envase de 1 L; ficha vigente: 2 L).",
  },
  "ecaderm-crema-regeneradora": {
    productId: "ecaderm-crema-regeneradora",
    glbFilename: "ECA_DERM_Crema_60g.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "ecaotic-solucion-auricular": {
    productId: "ecaotic-solucion-auricular",
    glbFilename: "ECAOTIC_60ml.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "nutri-cal": {
    productId: "nutri-cal",
    glbFilename: "Nutri_Cal_Gel_Oral.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "salaris-ad3e": {
    productId: "salaris-ad3e",
    glbFilename: "Salaris_AD3E_100ml.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "applaws-para-gato": {
    productId: "applaws-para-gato",
    glbFilename: "Applaws_Atun_Cangrejo_70g.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
  "churu-4-tubos-pollo": {
    productId: "churu-4-tubos-pollo",
    glbFilename: "Churu_Atun_Con_Pollo_56g.glb",
    isReferentialModel: false,
    modelLabel: "Modelo del producto",
  },
};

export type TutorialTopic =
  | "Limpieza"
  | "Cuidado de piel"
  | "Cuidado de oídos"
  | "Salud y bienestar";

export type TutorialPet = "Perro" | "Gato";

export type TutorialBrand = "LabEca" | "Inaba" | "Petmedica" | "Vetoquinol" | "Applaws";

export type ProductTutorialVideoConfig = {
  productId: string;
  mp4Filename: string;
  topics: TutorialTopic[];
  pets: TutorialPet[];
  brand: TutorialBrand;
  isReferentialTutorial: boolean;
  tutorialLabel: "Tutorial del producto" | "Tutorial referencial";
  referentialNote?: string;
};

export function getProductVideoUrl(mp4Filename: string): string {
  const baseUrl = import.meta.env.BASE_URL || "/";
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}videos/${encodeURIComponent(mp4Filename)}`;
}

export function getProductVideoPosterUrl(mp4Filename: string): string {
  const baseUrl = import.meta.env.BASE_URL || "/";
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const posterName = mp4Filename.replace(/\.mp4$/i, ".jpg");
  return `${normalizedBase}videos/posters/${encodeURIComponent(posterName)}`;
}

export const productTutorialsById: Record<string, ProductTutorialVideoConfig> = {
  "ecaklin-limpieza": {
    productId: "ecaklin-limpieza",
    mp4Filename: "ecaklin dogs.mp4",
    topics: ["Limpieza"],
    pets: ["Perro"],
    brand: "LabEca",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "ecaklin-cicatrizante": {
    productId: "ecaklin-cicatrizante",
    mp4Filename: "Eca derm Gel cicatrizante.mp4",
    topics: ["Cuidado de piel"],
    pets: ["Perro", "Gato"],
    brand: "LabEca",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "spray-desodorizante": {
    productId: "spray-desodorizante",
    mp4Filename: "Spray desodorizante.mp4",
    topics: ["Limpieza", "Cuidado de piel"],
    pets: ["Perro", "Gato"],
    brand: "LabEca",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "shampoo-neutro": {
    productId: "shampoo-neutro",
    mp4Filename: "Ecaderm shampoo.mp4",
    topics: ["Limpieza", "Cuidado de piel"],
    pets: ["Perro", "Gato"],
    brand: "LabEca",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "ecaklin-limpieza-cats": {
    productId: "ecaklin-limpieza-cats",
    mp4Filename: "ecaklin cats.mp4",
    topics: ["Limpieza"],
    pets: ["Gato"],
    brand: "LabEca",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "ecaklin-shampoo-2l": {
    productId: "ecaklin-shampoo-2l",
    mp4Filename: "Ecaderm shampoo 2L.mp4",
    topics: ["Limpieza", "Cuidado de piel"],
    pets: ["Perro", "Gato"],
    brand: "LabEca",
    isReferentialTutorial: true,
    tutorialLabel: "Tutorial referencial",
    referentialNote:
      "Tutorial referencial (muestra el envase de 2 L; las indicaciones de baño aplican también al de 1 L).",
  },
  "ecaderm-crema-regeneradora": {
    productId: "ecaderm-crema-regeneradora",
    mp4Filename: "Eca derm crema regeneradora.mp4",
    topics: ["Cuidado de piel"],
    pets: ["Perro", "Gato"],
    brand: "LabEca",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "ecaotic-solucion-auricular": {
    productId: "ecaotic-solucion-auricular",
    mp4Filename: "Ecaótic solución auricular.mp4",
    topics: ["Cuidado de oídos"],
    pets: ["Perro", "Gato"],
    brand: "LabEca",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "nutri-cal": {
    productId: "nutri-cal",
    mp4Filename: "Nutri - cal.mp4",
    topics: ["Salud y bienestar"],
    pets: ["Perro", "Gato"],
    brand: "Vetoquinol",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "salaris-ad3e": {
    productId: "salaris-ad3e",
    mp4Filename: "Salaris AD3E.mp4",
    topics: ["Salud y bienestar"],
    pets: ["Perro", "Gato"],
    brand: "Petmedica",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "applaws-para-gato": {
    productId: "applaws-para-gato",
    mp4Filename: "Applaws para gato.mp4",
    topics: ["Salud y bienestar"],
    pets: ["Gato"],
    brand: "Applaws",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
  "churu-4-tubos-pollo": {
    productId: "churu-4-tubos-pollo",
    mp4Filename: "Churu (4 tubos) Pollo.mp4",
    topics: ["Salud y bienestar"],
    pets: ["Gato"],
    brand: "Inaba",
    isReferentialTutorial: false,
    tutorialLabel: "Tutorial del producto",
  },
};

export const catalogProducts: CatalogProduct[] = [
  {
    id: "ecaklin-limpieza",
    image: "ab8b7.png",
    tags: ["Spray", "Uso frecuente"],
    name: "Ecaklin limpieza",
    description: "Desinfectante para los ambientes y objetos que forman parte del día a día de tu perro.",
    rating: "4.8 (120)",
    price: "S/ 42.90",
    presentation: "750 ml · Atomizador",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "ecaklin-cicatrizante",
    image: "d53a3.png",
    tags: ["Gel", "Cuidado especial"],
    name: "Ecaklin cicatrizante",
    description: "Regenera y protege la piel irritada o con heridas leves.",
    rating: "4.7 (98)",
    price: "S/ 38.90",
    presentation: "120 g · Tubo",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "spray-desodorizante",
    image: "7dd2d.png",
    tags: ["Spray", "Control de olor"],
    name: "Spray desodorizante",
    description: "Neutraliza olores y mantiene un aroma fresco por más tiempo.",
    rating: "4.6 (76)",
    price: "S/ 29.90",
    presentation: "200 ml · Spray",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "shampoo-neutro",
    image: "830fa.png",
    tags: ["Shampoo", "Uso frecuente"],
    name: "Shampoo neutro",
    description: "Limpia y desinfecta la piel de tu mascota sin irritarla.",
    rating: "4.8 (120)",
    price: "S/ 42.90",
    presentation: "500 ml · Frasco",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "ecaklin-limpieza-cats",
    image: "0b254.png",
    tags: ["Spray", "Para gatos"],
    name: "Ecaklin limpieza Cats",
    description: "Desinfectante en spray para los ambientes y objetos que usa tu gato.",
    rating: "4.8 (120)",
    price: "S/ 42.90",
    presentation: "Frasco con atomizador",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "ecaklin-shampoo-2l",
    image: "a25b9.png",
    tags: ["Shampoo", "Higiene y baño"],
    name: "Ecaklin Shampoo 2L",
    description: "Shampoo de uso veterinario con avena y ácido hipocloroso para el baño.",
    rating: "4.7 (98)",
    price: "S/ 102.90",
    presentation: "Bidón con asa",
    availability: "Disponible",
    hasDetailSheet: true,
    ratingImages: ["aabd2.svg", "39b2a.svg", "39b2a.svg", "850b3.svg", "2806b.svg"],
  },
  {
    id: "ecaderm-crema-regeneradora",
    image: "e464b.png",
    tags: ["Crema", "Cuidado especial"],
    name: "Ecaderm crema regeneradora",
    description: "Crema de uso tópico que hidrata y protege la piel dañada de tu mascota.",
    rating: "4.6 (76)",
    price: "S/ 29.90",
    presentation: "60 g · Pote con tapa",
    availability: "Disponible",
    hasDetailSheet: true,
    ratingAsset: "bd3a1.svg",
  },
  {
    id: "ecaotic-solucion-auricular",
    image: "8f97c.png",
    tags: ["Solución", "Cuidado especial"],
    name: "Ecaótic solución auricular",
    description: "Limpiador de uso veterinario para la higiene de los oídos de perros y gatos.",
    rating: "4.8 (120)",
    price: "S/ 42.90",
    presentation: "60 ml · Frasco",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "nutri-cal",
    image: "067a4.png",
    tags: ["Suplemento", "Bienestar diario"],
    name: "Nutri-Cal",
    description: "Suplemento oral de alto aporte calórico con vitaminas, minerales y omegas.",
    rating: "4.8 (120)",
    price: "S/ 42.90",
    presentation: "120,5 g · Tubo de gel oral",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "churu-4-tubos-pollo",
    image: "5834b.png",
    tags: ["Snack", "Bienestar diario"],
    name: "Churu (4 tubos) Pollo",
    description: "Premio cremoso de atún con pollo para gatos en cuatro tubos individuales.",
    rating: "4.7 (98)",
    price: "S/ 38.90",
    presentation: "4 tubos de 14 g · 56 g en total",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "salaris-ad3e",
    image: "d5f7c.png",
    tags: ["Suplemento", "Bienestar diario"],
    name: "Salaris AD3E",
    description: "Aceite de salmón noruego con omega-3 y vitaminas A, D₃ y E.",
    rating: "4.6 (76)",
    price: "S/ 29.90",
    presentation: "100 ml · Frasco con dosificador",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "applaws-para-gato",
    image: "6e95e.png",
    tags: ["Alimento", "Bienestar diario"],
    name: "Applaws para gato",
    description: "Alimento húmedo para gatos con filete de atún y cangrejo en lata de 70 g.",
    rating: "4.8 (120)",
    price: "S/ 42.90",
    presentation: "70 g · Lata",
    availability: "Disponible",
    hasDetailSheet: true,
  },
  {
    id: "ricocan-cachorros",
    image: "34c14.png",
    tags: ["Alimento", "Cachorros"],
    name: "Ricocan cachorros",
    description: "Alimento completo para el crecimiento saludable de cachorros.",
    rating: "4.8 (120)",
    price: "S/ 42.90",
    presentation: "Bolsa · Cachorros",
    availability: "Disponible",
    hasDetailSheet: false,
  },
  {
    id: "de-patas-cachorro",
    image: "8aab6.png",
    tags: ["Alimento", "Cachorros"],
    name: "De Patas cachorro de carne y cereal",
    description: "Nutrición balanceada con carne y cereal para perros cachorros.",
    rating: "4.6 (76)",
    price: "S/ 29.90",
    presentation: "Bolsa · Cachorros",
    availability: "Disponible",
    hasDetailSheet: false,
  },
];

export type CatalogCategorySlug =
  | "higiene-y-bano"
  | "cuidado-del-pelaje"
  | "cuidado-especial"
  | "bienestar-diario";

export type CatalogFormatOption =
  | "Spray"
  | "Pañitos"
  | "Crema"
  | "Shampoo"
  | "Gel"
  | "Espuma"
  | "Solución"
  | "Suplemento"
  | "Alimento"
  | "Snack";

export type CatalogLifeStageOption = "Cachorro" | "Adulto" | "Senior";

export type CatalogNeedOption =
  | "Higiene"
  | "Pelaje"
  | "Cuidado especial"
  | "Bienestar";

export type CatalogBrandOption =
  | "Ecaklin"
  | "Ecaderm"
  | "Ecaótic"
  | "Applaws"
  | "Inaba"
  | "Vetoquinol"
  | "Petmedica"
  | "Ricocan"
  | "De Patas";

export type CatalogSpeciesSlug = "perro" | "gato" | "exotico";

export type CatalogProductFilterMeta = {
  formats: CatalogFormatOption[];
  lifeStages: CatalogLifeStageOption[];
  needs: CatalogNeedOption[];
  brand: CatalogBrandOption;
  categories: CatalogCategorySlug[];
  species: CatalogSpeciesSlug[];
};

export const CATALOG_SPECIES: {
  slug: CatalogSpeciesSlug;
  label: string;
  heading: string;
}[] = [
  { slug: "perro", label: "Perro", heading: "Productos para perros" },
  { slug: "gato", label: "Gato", heading: "Productos para gatos" },
  { slug: "exotico", label: "Exótico", heading: "Productos para especies exóticas" },
];

export function resolveCatalogSpeciesFromParam(
  rawSpecies: string | null | undefined,
): CatalogSpeciesSlug | null {
  if (!rawSpecies) return null;
  const normalized = rawSpecies
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (normalized === "perro" || normalized === "perros") return "perro";
  if (normalized === "gato" || normalized === "gatos") return "gato";
  if (normalized === "exotico" || normalized === "exoticos") return "exotico";
  return null;
}

export const CATALOG_CATEGORIES: { slug: CatalogCategorySlug; label: string }[] = [
  { slug: "higiene-y-bano", label: "Higiene y baño" },
  { slug: "cuidado-del-pelaje", label: "Cuidado del pelaje" },
  { slug: "cuidado-especial", label: "Cuidado especial" },
  { slug: "bienestar-diario", label: "Bienestar diario" },
];

export function normalizeCatalogBrand(rawBrand: string): CatalogBrandOption {
  const normalized = rawBrand
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (normalized === "eca derm" || normalized === "ecaderm" || normalized === "eca-derm") {
    return "Ecaderm";
  }
  if (normalized === "ecaklin") return "Ecaklin";
  if (normalized === "ecaotic") return "Ecaótic";
  if (normalized === "applaws") return "Applaws";
  if (normalized === "inaba") return "Inaba";
  if (normalized === "vetoquinol") return "Vetoquinol";
  if (normalized === "petmedica") return "Petmedica";
  if (normalized === "ricocan") return "Ricocan";
  if (normalized === "de patas") return "De Patas";
  return rawBrand.trim() as CatalogBrandOption;
}

export const catalogFilterMetadataById: Record<string, CatalogProductFilterMeta> = {
  "ecaklin-limpieza": {
    formats: ["Spray"],
    lifeStages: [],
    needs: ["Higiene"],
    brand: normalizeCatalogBrand("Ecaklin"),
    categories: ["higiene-y-bano"],
    species: ["perro"],
  },
  "ecaklin-cicatrizante": {
    formats: ["Gel"],
    lifeStages: [],
    needs: ["Cuidado especial"],
    brand: normalizeCatalogBrand("Eca Derm"),
    categories: ["cuidado-especial"],
    species: ["perro", "gato"],
  },
  "spray-desodorizante": {
    formats: ["Spray"],
    lifeStages: [],
    needs: ["Higiene", "Cuidado especial"],
    brand: normalizeCatalogBrand("Eca Derm"),
    categories: ["higiene-y-bano", "cuidado-especial"],
    species: ["perro", "gato"],
  },
  "shampoo-neutro": {
    formats: ["Shampoo"],
    lifeStages: [],
    needs: ["Higiene", "Pelaje"],
    brand: normalizeCatalogBrand("Eca Derm"),
    categories: ["higiene-y-bano", "cuidado-del-pelaje"],
    species: ["perro", "gato"],
  },
  "ecaklin-limpieza-cats": {
    formats: ["Spray"],
    lifeStages: [],
    needs: ["Higiene"],
    brand: normalizeCatalogBrand("Ecaklin"),
    categories: ["higiene-y-bano"],
    species: ["gato"],
  },
  "ecaklin-shampoo-2l": {
    formats: ["Shampoo"],
    lifeStages: [],
    needs: ["Higiene", "Pelaje"],
    brand: normalizeCatalogBrand("Eca Derm"),
    categories: ["higiene-y-bano", "cuidado-del-pelaje"],
    species: ["perro", "gato"],
  },
  "ecaderm-crema-regeneradora": {
    formats: ["Crema"],
    lifeStages: [],
    needs: ["Cuidado especial"],
    brand: normalizeCatalogBrand("Ecaderm"),
    categories: ["cuidado-especial"],
    species: ["perro", "gato"],
  },
  "ecaotic-solucion-auricular": {
    formats: ["Solución"],
    lifeStages: [],
    needs: ["Higiene", "Cuidado especial"],
    brand: normalizeCatalogBrand("Ecaótic"),
    categories: ["higiene-y-bano", "cuidado-especial"],
    species: ["perro", "gato"],
  },
  "nutri-cal": {
    formats: ["Gel", "Suplemento"],
    lifeStages: ["Cachorro"],
    needs: ["Bienestar"],
    brand: normalizeCatalogBrand("Vetoquinol"),
    categories: ["bienestar-diario"],
    species: ["perro", "gato"],
  },
  "churu-4-tubos-pollo": {
    formats: ["Snack"],
    lifeStages: [],
    needs: ["Bienestar"],
    brand: normalizeCatalogBrand("Inaba"),
    categories: ["bienestar-diario"],
    species: ["gato"],
  },
  "salaris-ad3e": {
    formats: ["Suplemento"],
    lifeStages: [],
    needs: ["Bienestar"],
    brand: normalizeCatalogBrand("Petmedica"),
    categories: ["bienestar-diario", "cuidado-del-pelaje"],
    species: ["perro", "gato"],
  },
  "applaws-para-gato": {
    formats: ["Alimento"],
    lifeStages: [],
    needs: ["Bienestar"],
    brand: normalizeCatalogBrand("Applaws"),
    categories: ["bienestar-diario"],
    species: ["gato"],
  },
  "ricocan-cachorros": {
    formats: ["Alimento"],
    lifeStages: ["Cachorro"],
    needs: ["Bienestar"],
    brand: normalizeCatalogBrand("Ricocan"),
    categories: ["bienestar-diario"],
    species: ["perro"],
  },
  "de-patas-cachorro": {
    formats: ["Alimento"],
    lifeStages: ["Cachorro"],
    needs: ["Bienestar"],
    brand: normalizeCatalogBrand("De Patas"),
    categories: ["bienestar-diario"],
    species: ["perro"],
  },
};

export const productSheetsById: Record<string, ProductSheetContent> = {
  "ecaklin-limpieza": {
    productId: "ecaklin-limpieza",
    speciesBadge: "Para los espacios de tu perro",
    categoryBadge: "Uso frecuente",
    shortDescription:
      "Desinfectante para los ambientes y objetos que forman parte del día a día de tu perro.",
    usageNote: "Consulta en la etiqueta las superficies recomendadas.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Ecaklin limpieza aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira cómo desinfectar sus camas, transportadoras y objetos paso a paso en video.",
    tutorialUnavailableMessage:
      "El videotutorial de Ecaklin limpieza aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Identifica las superficies, camas o juguetes de tu perro que deseas desinfectar.",
      "Pulveriza Ecaklin limpieza a una distancia prudente según las indicaciones del envase.",
      "Deja actuar unos minutos antes de que tu perro vuelva a usar el espacio.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Ecaklin Dogs es un desinfectante de ambientes y objetos de uso veterinario pensado para los espacios diarios de tu perro. Su fórmula ayuda a eliminar bacterias y neutralizar malos olores sin perfumes artificiales agresivos, en un práctico envase atomizador de 750 ml.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Aplica directamente sobre las superficies, camas, bandejas, colchonetas o juguetes que forman parte del entorno de tu perro, siguiendo las instrucciones de la etiqueta.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Uso exclusivo para ambientes y objetos. Evita rociar directamente sobre ojos o mucosas. Mantén el envase cerrado en un lugar fresco y fuera del alcance de los niños.",
      },
    ],
  },
  "ecaklin-cicatrizante": {
    productId: "ecaklin-cicatrizante",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Cuidado especial",
    shortDescription:
      "Gel de uso tópico para el cuidado de la piel de tu mascota, con aloe vera, alantoína, vitamina E y D-pantenol.",
    usageNote: "Revisa el modo de uso y las precauciones antes de aplicarlo.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Ecaklin cicatrizante aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira en video cómo aplicar el gel cicatrizante sobre la piel irritada paso a paso.",
    tutorialUnavailableMessage:
      "El videotutorial de Ecaklin cicatrizante aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Limpia con suavidad la zona de piel que requiere cuidado y sécala con una gasa limpia.",
      "Aplica una capa fina de gel cicatrizante siguiendo la frecuencia indicada en el tubo de 120 g.",
      "Evita que tu mascota lama la zona recién aplicada o consulta con tu veterinario.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Gel cicatrizante de uso tópico veterinario en tubo de 120 g, formulado con aloe vera, alantoína, vitamina E y D-pantenol para favorecer la hidratación, regeneración y protección de la piel.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Aplica de forma tópica sobre la piel limpia siguiendo las indicaciones del envase o la pauta recomendada por tu médico veterinario.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Uso tópico externo. Evita el contacto con los ojos. Si observas enrojecimiento persistente o molestias, suspende su aplicación y consulta con un médico veterinario.",
      },
    ],
  },
  "spray-desodorizante": {
    productId: "spray-desodorizante",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Cuidado especial",
    shortDescription:
      "Solución tópica en spray para el cuidado de la piel de perros y gatos.",
    usageNote: "Uso externo. Consulta el modo de uso antes de aplicarlo.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Spray desodorizante aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Aprende en video cómo rociar el spray de uso tópico cuidando la piel de tu mascota.",
    tutorialUnavailableMessage:
      "El videotutorial de Spray desodorizante aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Verifica en la etiqueta del frasco de 200 ml la distancia y cantidad recomendadas.",
      "Aplica sobre la zona indicada evitando ojos, nariz y boca.",
      "Deja secar al aire libre siguiendo la frecuencia que indique tu veterinario.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Eca Derm es una solución tópica de uso veterinario para perros y gatos. Se presenta en un frasco de 200 ml con pulverizador. Su etiqueta destaca tres beneficios para la piel: hidrata, calma y protege.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Consulta en la etiqueta del envase la zona de aplicación, la cantidad y la frecuencia de uso. Si tu veterinario indicó una pauta para tu mascota, sigue sus indicaciones.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Producto de uso externo. Lee las advertencias del envase antes de aplicarlo. Si tienes dudas sobre su uso en la piel de tu mascota, consulta con tu veterinario.",
      },
    ],
  },
  "shampoo-neutro": {
    productId: "shampoo-neutro",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Higiene y baño",
    shortDescription:
      "Shampoo de uso veterinario con avena y ácido hipocloroso para la rutina de baño de perros y gatos.",
    usageNote: "Consulta el modo de uso antes del baño.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Shampoo neutro aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira en video la rutina paso a paso para bañar y cuidar la piel de tu mascota.",
    tutorialUnavailableMessage:
      "El videotutorial de Shampoo neutro aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Humedece el pelaje de tu perro o gato con agua tibia protegiendo ojos y oídos.",
      "Aplica Shampoo neutro en frasco de 500 ml masajeando suavemente según las indicaciones del envase.",
      "Enjuaga con abundante agua limpia y seca muy bien pliegues y pelaje.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Eca Derm Shampoo de Avena es un producto peruano de uso veterinario para el baño de perros y gatos. Su fórmula es a base de ácido hipocloroso que calma y protege, y se presenta en un frasco de 500 ml.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Antes del baño, revisa las instrucciones de aplicación en la etiqueta del frasco. Si tu veterinario indicó una frecuencia de baño para tu mascota, sigue esa pauta.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Lee las advertencias del envase antes de usar el shampoo. Si tienes dudas sobre su uso en la piel de tu mascota, solicita orientación veterinaria.",
      },
    ],
  },
  "ecaklin-limpieza-cats": {
    productId: "ecaklin-limpieza-cats",
    speciesBadge: "Para gatos",
    categoryBadge: "Higiene del entorno",
    shortDescription:
      "Desinfectante en spray para los ambientes y objetos que usa tu gato. Ayuda a controlar los olores en sus espacios.",
    usageNote: "Revisa en la etiqueta las superficies recomendadas.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Ecaklin limpieza Cats aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Aprende en video cómo aplicar Ecaklin Cats en areneros, camas y superficies de tu gato.",
    tutorialUnavailableMessage:
      "El videotutorial de Ecaklin limpieza Cats aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Identifica el arenero, cama, rascador o superficie que deseas desinfectar.",
      "Aplica Ecaklin limpieza Cats con el atomizador siguiendo la etiqueta del envase.",
      "Espera a que la superficie quede seca antes del contacto habitual de tu gato.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Ecaklin Cats es un desinfectante para ambientes y objetos de hogares con gatos. Viene en un frasco con atomizador y su etiqueta destaca el control de olores y una fórmula atóxica y segura al contacto.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Identifica el objeto o la superficie que quieres desinfectar. Consulta la etiqueta para comprobar si es compatible y sigue las indicaciones de aplicación del fabricante.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Usa Ecaklin Cats únicamente en los ambientes y objetos indicados. Evita rociarlo directamente sobre tu gato.",
      },
    ],
  },
  "ecaklin-shampoo-2l": {
    productId: "ecaklin-shampoo-2l",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Higiene y baño",
    shortDescription:
      "Shampoo de uso veterinario con avena y ácido hipocloroso para el baño de perros y gatos.",
    usageNote: "Revisa las indicaciones de uso antes del baño.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Ecaklin Shampoo 2L aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira en video la técnica recomendada de baño y espuma para cuidar el pelaje.",
    tutorialUnavailableMessage:
      "El videotutorial de Ecaklin Shampoo 2L aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Prepara la cantidad necesaria desde el bidón con asa según el tamaño de tu mascota.",
      "Aplica sobre el pelaje húmedo masajeando suavemente siguiendo la etiqueta.",
      "Enjuaga por completo con agua tibia y seca cuidadosamente su pelaje.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Eca Derm Shampoo de Avena es un shampoo peruano de uso veterinario a base de ácido hipocloroso. Esta presentación rinde múltiples baños y viene en un práctico bidón con asa y tapa de rosca.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Consulta las instrucciones del envase para conocer la cantidad y la forma de aplicación. Si tu veterinario indicó una frecuencia de baño para tu mascota, sigue esa pauta.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Lee las advertencias de la etiqueta antes de usar el shampoo. Si tienes dudas sobre su uso en la piel de tu mascota, consulta con tu veterinario.",
      },
    ],
  },
  "ecaderm-crema-regeneradora": {
    productId: "ecaderm-crema-regeneradora",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Cuidado especial",
    shortDescription:
      "Crema de uso tópico para el cuidado de la piel de perros y gatos. Su etiqueta destaca la hidratación y la protección de la piel dañada.",
    usageNote: "Consulta las indicaciones de uso antes de aplicar la crema.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Ecaderm crema regeneradora aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Descubre en video cómo aplicar la crema regeneradora paso a paso sobre la piel.",
    tutorialUnavailableMessage:
      "El videotutorial de Ecaderm crema regeneradora aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Limpia y seca con cuidado la zona de la piel donde aplicarás la crema.",
      "Toma una pequeña porción del pote y espárcela suavemente según las indicaciones del envase.",
      "Sigue la frecuencia recomendada por tu veterinario para proteger la recuperación cutánea.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Eca Derm Crema Regeneradora es una crema veterinaria de uso tópico que viene en pote con tapa. La etiqueta señala que ayuda a hidratar, aliviar y proteger la piel dañada o reseca.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Revisa las instrucciones del envase para conocer la cantidad de crema, la zona de aplicación y la frecuencia de uso. Si tu veterinario indicó una pauta para tu mascota, sigue sus indicaciones.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Uso tópico veterinario. Lee las advertencias del envase antes de aplicar la crema. Si tienes dudas sobre la zona que deseas tratar, consulta con tu veterinario.",
      },
    ],
  },
  "ecaotic-solucion-auricular": {
    productId: "ecaotic-solucion-auricular",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Cuidado especial",
    shortDescription:
      "Limpiador de uso veterinario para la higiene de los oídos de perros y gatos.",
    usageNote: "Revisa las indicaciones de uso antes de la limpieza.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Ecaótic solución auricular aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira en video cómo realizar la higiene segura de los oídos de tu perro o gato.",
    tutorialUnavailableMessage:
      "El videotutorial de Ecaótic solución auricular aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Revisa la boquilla aplicadora del frasco de 60 ml y lee las indicaciones de dosis en la etiqueta.",
      "Aplica la solución suavemente en el pabellón auricular y masajea la base de la oreja según las instrucciones.",
      "Retira el exceso con una gasa limpia sin introducir hisopos en el canal auditivo.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Ecaótic es un limpiador auricular peruano para perros y gatos. Se presenta en un frasco de 60 ml formulado para remover cerumen, controlar olores y mantener los oídos limpios.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Consulta las instrucciones del envase para conocer la cantidad, la forma de aplicación y la frecuencia de limpieza. Si tu veterinario indicó una pauta, sigue sus indicaciones.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Lee las advertencias del envase antes de usar el limpiador. Nunca introduzcas hisopos dentro del canal auditivo y consulta con tu veterinario ante molestias o secreciones.",
      },
    ],
  },
  "nutri-cal": {
    productId: "nutri-cal",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Bienestar diario",
    shortDescription:
      "Suplemento oral de alto aporte calórico con vitaminas, minerales y omegas para perros y gatos, incluidos cachorros y gatitos.",
    usageNote: "Consulta la porción indicada antes de ofrecerle el gel a tu mascota.",
    has3DResource: true,
    threeDUnavailableMessage: "La vista interactiva 3D para Nutri-Cal aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira en video cómo administrar el gel oral Nutri-Cal de forma práctica y segura.",
    tutorialUnavailableMessage:
      "El videotutorial de Nutri-Cal aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Consulta la porción recomendada según el peso y etapa de tu mascota en el tubo de 120,5 g.",
      "Coloca una pequeña cantidad en su hocico o mézclala con su alimento habitual.",
      "Mantén agua fresca siempre disponible y respeta la frecuencia diaria indicada.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Nutri-Cal de Vetoquinol es un suplemento nutricional en gel para perros y gatos de distintas edades. Su fórmula concentra calorías, vitaminas, minerales y omegas en un tubo de uso oral de 120,5 g.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Se administra por vía oral. Revisa las instrucciones del envase para conocer la porción y la frecuencia que corresponden a tu mascota.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Respeta la porción recomendada. Si tu mascota sigue una dieta indicada por su veterinario o tiene alguna condición médica, consulta antes de incorporar el suplemento.",
      },
    ],
  },
  "churu-4-tubos-pollo": {
    productId: "churu-4-tubos-pollo",
    speciesBadge: "Para gatos",
    categoryBadge: "Bienestar diario",
    shortDescription:
      "Premio cremoso de atún con pollo para gatos. Puedes ofrecérselo directamente del tubo o servirlo en su plato.",
    usageNote: "Cada tubo se abre por separado.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Churu (4 tubos) Pollo aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Aprende en video cómo ofrecer los tubos cremosos Churu directamente a tu gato.",
    tutorialUnavailableMessage:
      "El videotutorial de Churu (4 tubos) Pollo aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Abre uno de los 4 tubos individuales de 14 g por el extremo marcado.",
      "Presiona suavemente para que tu gato lo lama directamente o sírvelo sobre su alimento.",
      "Refrigera cualquier sobrante siguiendo las instrucciones del empaque.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Inaba Churu Atún con Pollo es un premio de textura cremosa para gatos con taurina y vitamina E añadidas. El paquete contiene cuatro tubos individuales de 14 g (56 g en total).",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Abre un tubo por un extremo y presiónalo suavemente para que tu gato pueda lamer el contenido. También puedes servirlo en su plato. Consulta la porción recomendada en el empaque.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Ofrécelo como premio dentro de la alimentación habitual de tu gato. Sostén el tubo mientras lo lame para evitar que muerda el envase y sigue las indicaciones de conservación si sobra contenido.",
      },
    ],
  },
  "salaris-ad3e": {
    productId: "salaris-ad3e",
    speciesBadge: "Para perros y gatos",
    categoryBadge: "Bienestar diario",
    shortDescription:
      "Suplemento nutricional de aceite de salmón noruego con omega-3 y vitaminas A, D₃ y E para perros y gatos.",
    usageNote: "Consulta con tu veterinario la cantidad adecuada para tu mascota.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Salaris AD3E aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira en video cómo dosificar Salaris AD3E sobre el alimento diario de tu mascota.",
    tutorialUnavailableMessage:
      "El videotutorial de Salaris AD3E aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Usa el dosificador del frasco de 100 ml para medir la porción indicada para el peso de tu mascota.",
      "Agrega el aceite directamente sobre su ración de comida diaria o según indicación veterinaria.",
      "Cierra bien el envase después de cada uso y guárdalo lejos del calor.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Salaris AD₃E de Petmedica es un suplemento líquido a base de aceite de salmón noruego enriquecido con vitaminas A, D₃ y E. Tiene sabor a salmón y viene en un frasco de 100 ml con dosificador de uso oral.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Administra el suplemento según la indicación de tu médico veterinario. Sigue la cantidad y la frecuencia que te indique para tu perro o gato.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Conserva el frasco en un lugar fresco y seco, protegido de la luz solar directa.",
      },
    ],
  },
  "applaws-para-gato": {
    productId: "applaws-para-gato",
    speciesBadge: "Para gatos",
    categoryBadge: "Bienestar diario",
    shortDescription:
      "Alimento húmedo para gatos con filete de atún y cangrejo, en lata de 70 g.",
    usageNote: "Revisa la guía de alimentación antes de servir.",
    has3DResource: true,
    threeDUnavailableMessage:
      "La vista interactiva 3D para Applaws para gato aún no está disponible.",
    hasTutorialResource: true,
    tutorialCardText:
      "Mira en video cómo servir Applaws atún con cangrejo para consentir a tu gato.",
    tutorialUnavailableMessage:
      "El videotutorial de Applaws para gato aún no está disponible mientras preparamos nuevo material audiovisual.",
    tutorialSteps: [
      "Consulta la tabla de ración diaria en la etiqueta de la lata de 70 g según el peso de tu gato.",
      "Sirve el contenido en un plato limpio a temperatura ambiente acompañado de agua fresca.",
      "Si queda alimento en la lata, tápalo y refrigéralo según el plazo del envase.",
    ],
    accordions: [
      {
        id: "descripcion",
        title: "Descripción",
        content:
          "Esta receta de Applaws combina filete de atún con cangrejo en alimento húmedo natural para gatos. Viene en una lata de 70 g que puedes reconocer por la franja azul de la etiqueta.",
      },
      {
        id: "modo-de-uso",
        title: "Modo de uso",
        content:
          "Consulta la guía de alimentación del envase para elegir la porción adecuada para tu gato. Abre la lata y sirve la porción en su plato.",
      },
      {
        id: "precauciones",
        title: "Precauciones",
        content:
          "Si queda alimento después de servir, sigue las indicaciones del envase sobre refrigeración y plazo de consumo. Mantén agua fresca siempre disponible.",
      },
    ],
  },
};
