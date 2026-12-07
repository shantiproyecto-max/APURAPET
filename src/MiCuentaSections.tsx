import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { useAccount } from "./AuthContext";
import PillSelect from "./PillSelect";
import { catalogProducts, type CatalogProduct } from "./productSheetsData";
import {
  DEPARTAMENTOS,
  formatSoles,
  getDistritos,
  getProvincias,
  validateDeliveryForm,
} from "./checkoutData";
import {
  BrandBadgeLogo,
  EyeToggleIcon,
  PencilActionIcon,
  Sparks,
  TrashActionIcon,
} from "./AccountIcons";
import {
  CARE_GUIDE_RECOMMENDATIONS,
  DEFAULT_NOTIFICATION_PREFS,
  ORDER_STATUS_META,
  compressPetPhotoToDataUrl,
  formatShortDateEs,
  type DemoAuthUser,
  type NotificationPrefs,
  type PetProfile,
  type PetSpecies,
  type SavedAddress,
  type SavedOrder,
  type SavedPaymentBrand,
  type SavedPaymentKind,
  type SavedPaymentMethod,
  type UserAccountDoc,
} from "./accountTypes";
import {
  deleteAllUserAccountData,
  deleteDemoPaymentMethod,
  deletePetProfile,
  deleteUserAddress,
  saveDemoPaymentMethod,
  savePetProfile,
  saveUserAddress,
  saveUserSettings,
  setDefaultDemoPaymentMethod,
  setDefaultUserAddress,
} from "./accountService";
import { subscribeNewsletter, unsubscribeNewsletter } from "./emailApi";

/* ==================== 4. MIS MASCOTAS ==================== */

function PetAvatar({ pet, assetBase }: { pet: PetProfile; assetBase: string }) {
  if (pet.photoDataUrl) {
    return <img src={pet.photoDataUrl} alt={pet.name} className="acc-pet-photo-img" />;
  }
  const fallback =
    pet.species === "Gato"
      ? `${assetBase}/76c0f.png`
      : pet.species === "Otro"
        ? `${assetBase}/4a9b4.png`
        : `${assetBase}/fff8d.png`;
  return <img src={fallback} alt={pet.name} className="acc-pet-photo-img" />;
}

export function MascotasSection({
  uid,
  assetBase,
  pets,
  orders,
  onAddToCart,
  navigateTo,
}: {
  uid: string;
  assetBase: string;
  pets: PetProfile[];
  orders: SavedOrder[];
  onAddToCart: (product: CatalogProduct) => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
}) {
  const [sortBy, setSortBy] = useState<"recent" | "name" | "species">("recent");
  const [editingPet, setEditingPet] = useState<PetProfile | null>(null);

  const [name, setName] = useState("");
  const [species, setSpecies] = useState<PetSpecies>("Perro");
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const [confirmDeletePet, setConfirmDeletePet] = useState<PetProfile | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [historyPet, setHistoryPet] = useState<PetProfile | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const formCardRef = useRef<HTMLElement>(null);

  const resetForm = () => {
    setEditingPet(null);
    setName("");
    setSpecies("Perro");
    setBreed("");
    setAge("");
    setWeight("");
    setPhotoDataUrl("");
    setPhotoError("");
    setFormError("");
  };

  const startEdit = (pet: PetProfile) => {
    setEditingPet(pet);
    setName(pet.name);
    setSpecies(pet.species);
    setBreed(pet.breed);
    setAge(pet.age);
    setWeight(pet.weight);
    setPhotoDataUrl(pet.photoDataUrl);
    setPhotoError("");
    setFormError("");
    setFormSuccess("");
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoError("");
    try {
      const dataUrl = await compressPetPhotoToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "No pudimos procesar la foto.");
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!name.trim()) {
      setFormError("Ingresa el nombre de tu mascota.");
      return;
    }
    if (!age.trim()) {
      setFormError("Ingresa la edad de tu mascota.");
      return;
    }

    setSaving(true);
    try {
      await savePetProfile(
        uid,
        {
          name: name.trim(),
          species,
          breed: breed.trim(),
          age: age.trim(),
          weight: weight.trim(),
          photoDataUrl,
        },
        editingPet?.id,
      );
      const savedName = name.trim();
      const wasEdit = Boolean(editingPet);
      resetForm();
      setFormSuccess(
        wasEdit
          ? `Actualizamos los datos de ${savedName}.`
          : `¡${savedName} se agregó a tus mascotas!`,
      );
    } catch (err) {
      // Preserve form state on error so the user can retry without retyping
      setFormError(
        err instanceof Error ? err.message : "No pudimos guardar a tu mascota. Intenta nuevamente.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pet: PetProfile) => {
    setDeletingId(pet.id);
    try {
      await deletePetProfile(uid, pet.id);
      if (editingPet?.id === pet.id) resetForm();
      setConfirmDeletePet(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No se pudo eliminar la mascota.");
    } finally {
      setDeletingId(null);
    }
  };

  const sortedPets = [...pets].sort((a, b) => {
    if (sortBy === "name") return a.name.localeCompare(b.name, "es");
    if (sortBy === "species") return a.species.localeCompare(b.species, "es");
    return b.createdAtMs - a.createdAtMs;
  });

  // Match personalized guides & catalog items to registered pets' species
  const registeredSpecies = Array.from(new Set(pets.map((p) => p.species)));
  const guides = CARE_GUIDE_RECOMMENDATIONS.filter(
    (g) => registeredSpecies.length === 0 || g.species.some((sp) => registeredSpecies.includes(sp)),
  ).slice(0, 3);

  const recommendedProducts = catalogProducts
    .filter((prod) => {
      if (registeredSpecies.length === 0) return true;
      return registeredSpecies.some((sp) => {
        if (sp === "Perro") return prod.tags.some((t) => t.toLowerCase().includes("perro"));
        if (sp === "Gato") return prod.tags.some((t) => t.toLowerCase().includes("gato"));
        return true;
      });
    })
    .slice(0, 3);

  const getPetHistoryEntries = (pet: PetProfile) => {
    const speciesTag = pet.species === "Gato" ? "gato" : pet.species === "Perro" ? "perro" : "";
    const matched: { orderNumber: string; dateMs: number; statusLabel: string; itemName: string; qty: number }[] = [];
    for (const ord of orders) {
      for (const item of ord.items) {
        const catProd = catalogProducts.find((c) => c.id === item.productId);
        const tagsText = catProd ? `${catProd.tags.join(" ")} ${catProd.name}`.toLowerCase() : item.name.toLowerCase();
        if (!speciesTag || tagsText.includes(speciesTag) || tagsText.includes("perro") === tagsText.includes("gato")) {
          matched.push({
            orderNumber: ord.orderNumber,
            dateMs: ord.createdAtMs,
            statusLabel: ORDER_STATUS_META[ord.status].label,
            itemName: item.name,
            qty: item.quantity,
          });
        }
      }
    }
    return matched;
  };

  return (
    <div className="acc-section-stack">
      <div className="acc-block-head">
        <h2>
          Tus mascotas registradas <Sparks className="is-inline" />
        </h2>
        <label className="acc-sort-label">
          <span>Ordenar por:</span>
          <PillSelect
            ariaLabel="Ordenar mascotas"
            className="acc-sort-select"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: "recent", label: "Más recientes" },
              { value: "name", label: "Nombre A–Z" },
              { value: "species", label: "Especie" },
            ]}
          />
        </label>
      </div>

      {sortedPets.length === 0 ? (
        <div className="acc-empty-box">
          <strong>Aún no has registrado mascotas</strong>
          <p>
            Agrega a tus engreídos en el formulario de abajo para recibir recomendaciones y guías de
            cuidado a medida.
          </p>
        </div>
      ) : (
        <div className="acc-pet-list">
          {sortedPets.map((pet) => (
            <article className="acc-pet-row-card" key={pet.id}>
              <div className="acc-pet-row-left">
                <div className="acc-pet-avatar-circle">
                  <PetAvatar pet={pet} assetBase={assetBase} />
                </div>
                <div className="acc-pet-row-info">
                  <div className="acc-pet-title-line">
                    <h3>{pet.name}</h3>
                    <span className={`acc-species-chip is-${pet.species.toLowerCase()}`}>
                      {pet.species}
                    </span>
                  </div>
                  <p>
                    {[
                      pet.breed || null,
                      pet.age,
                      pet.weight ? `${pet.weight}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="acc-pet-inline-actions">
                    <button type="button" className="acc-text-action" onClick={() => startEdit(pet)}>
                      <PencilActionIcon />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      className="acc-text-action is-danger"
                      onClick={() => setConfirmDeletePet(pet)}
                    >
                      <TrashActionIcon />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="acc-mint-pill-btn"
                onClick={() => setHistoryPet(pet)}
              >
                <span>Ver historial</span>
                <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Confirm delete dialog inline */}
      {confirmDeletePet && (
        <div className="acc-confirm-inline" role="alertdialog" aria-labelledby="del-pet-title">
          <div>
            <strong id="del-pet-title">¿Eliminar a {confirmDeletePet.name}?</strong>
            <p>Esta acción quitará su perfil de tus mascotas registradas.</p>
          </div>
          <div className="acc-confirm-inline-btns">
            <button
              type="button"
              className="acc-outline-btn"
              onClick={() => setConfirmDeletePet(null)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="acc-danger-btn"
              disabled={deletingId === confirmDeletePet.id}
              onClick={() => handleDelete(confirmDeletePet)}
            >
              {deletingId === confirmDeletePet.id ? "Eliminando..." : "Sí, eliminar"}
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Mint Card */}
      <section className="acc-mint-form-card" ref={formCardRef} aria-labelledby="acc-pet-form-title">
        <div className="acc-mint-form-head">
          <h3 id="acc-pet-form-title">
            {editingPet ? `Editar a ${editingPet.name}` : "Agregar una nueva mascota"}
          </h3>
          {editingPet && (
            <button type="button" className="acc-link-muted" onClick={resetForm}>
              Cancelar edición
            </button>
          )}
        </div>

        <form className="acc-pet-form-grid" onSubmit={handleSubmit} noValidate>
          <div className="acc-pet-photo-upload">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handlePhotoChange}
            />
            <button
              type="button"
              className="acc-photo-dropzone"
              onClick={() => fileInputRef.current?.click()}
            >
              {photoDataUrl ? (
                <img src={photoDataUrl} alt="Vista previa de mascota" />
              ) : (
                <div className="acc-photo-placeholder">
                  <svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M5 10.5a2 2 0 0 1 2-2h2.2l1.3-2h7l1.3 2H21a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-10Z" />
                    <circle cx="14" cy="15.2" r="3.6" />
                  </svg>
                  <span>Subir foto</span>
                </div>
              )}
            </button>
            {photoDataUrl && (
              <button
                type="button"
                className="acc-photo-clear"
                onClick={() => setPhotoDataUrl("")}
              >
                Quitar foto
              </button>
            )}
            {photoError && (
              <p className="prf-error" role="alert">
                {photoError}
              </p>
            )}
          </div>

          <div className="acc-pet-fields">
            <div className="acc-field-row is-two">
              <div className="acc-field">
                <label htmlFor="pet-name">
                  Nombre <span>*</span>
                </label>
                <input
                  id="pet-name"
                  type="text"
                  placeholder="Ej. Toby"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="acc-field">
                <label htmlFor="pet-species">
                  Especie <span>*</span>
                </label>
                <select
                  id="pet-species"
                  value={species}
                  onChange={(e) => setSpecies(e.target.value as PetSpecies)}
                >
                  <option value="Perro">Perro</option>
                  <option value="Gato">Gato</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
            </div>

            <div className="acc-field-row is-three">
              <div className="acc-field">
                <label htmlFor="pet-breed">Raza</label>
                <input
                  id="pet-breed"
                  type="text"
                  placeholder="Ej. Golden Retriever"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                />
              </div>

              <div className="acc-field">
                <label htmlFor="pet-age">
                  Edad <span>*</span>
                </label>
                <input
                  id="pet-age"
                  type="text"
                  placeholder="Ej. 3 años"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>

              <div className="acc-field">
                <label htmlFor="pet-weight">Peso</label>
                <input
                  id="pet-weight"
                  type="text"
                  placeholder="Ej. 18 kg"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>
            </div>

            {formError && (
              <p className="prf-error" role="alert">
                {formError}
              </p>
            )}
            {formSuccess && (
              <p className="prf-info-alert" role="status">
                {formSuccess}
              </p>
            )}

            <div className="acc-pet-submit-row">
              <button type="submit" className="acc-primary-btn" disabled={saving}>
                <span>
                  {saving
                    ? "Guardando..."
                    : editingPet
                      ? "Guardar cambios"
                      : "Agregar mascota"}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Personalized care guides */}
      <section className="acc-sub-block" aria-labelledby="acc-tips-title">
        <div className="acc-block-head">
          <h2 id="acc-tips-title">
            Consejos personalizados <Sparks className="is-inline" />
          </h2>
        </div>

        <div className="acc-guides-grid">
          {guides.map((guide) => (
            <a
              key={guide.id}
              href={guide.href}
              className="acc-guide-card"
              onClick={(e) => navigateTo(e, guide.href)}
            >
              <img src={`${assetBase}/${guide.image}`} alt={guide.title} />
              <div className="acc-guide-copy">
                <h3>{guide.title}</h3>
                <p>{guide.subtitle}</p>
                <span>Leer guía →</span>
              </div>
            </a>
          ))}
        </div>

        <div className="acc-mini-reco-strip">
          {recommendedProducts.map((item) => (
            <div className="acc-mini-reco-card" key={item.id}>
              <img src={`${assetBase}/${item.image}`} alt={item.name} />
              <div className="acc-mini-reco-info">
                <a href={`/productos/${item.id}`} onClick={(e) => navigateTo(e, `/productos/${item.id}`)}>
                  {item.name}
                </a>
                <strong>{item.price}</strong>
              </div>
              <button
                type="button"
                className="acc-cart-icon-btn"
                aria-label={`Agregar ${item.name} al carrito`}
                onClick={() => onAddToCart(item)}
              >
                + Carrito
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Pet history modal */}
      {historyPet && (
        <div
          className="acc-modal-backdrop"
          role="presentation"
          onClick={() => setHistoryPet(null)}
        >
          <section
            className="acc-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pet-history-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="acc-modal-close"
              aria-label="Cerrar historial"
              onClick={() => setHistoryPet(null)}
            >
              ×
            </button>
            <h3 id="pet-history-title">Historial de cuidado · {historyPet.name}</h3>
            <p className="acc-modal-sub">
              {historyPet.species}
              {historyPet.breed ? ` · ${historyPet.breed}` : ""} · {historyPet.age}
            </p>
            {(() => {
              const entries = getPetHistoryEntries(historyPet);
              if (entries.length === 0) {
                return (
                  <div className="acc-empty-box is-compact">
                    <strong>Aún no hay registros en el historial de {historyPet.name}</strong>
                    <p>
                      Cuando completes pedidos con productos para {historyPet.species.toLowerCase()}
                      , aparecerán aquí.
                    </p>
                  </div>
                );
              }
              return (
                <ul className="acc-history-list">
                  {entries.map((entry, idx) => (
                    <li key={`${entry.orderNumber}-${idx}`}>
                      <div>
                        <strong>{entry.itemName}</strong>
                        <span>
                          Pedido #{entry.orderNumber} (Demo) · {formatShortDateEs(entry.dateMs)}
                        </span>
                      </div>
                      <span className="acc-status-badge is-prep">
                        {entry.qty} u. · {entry.statusLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </section>
        </div>
      )}
    </div>
  );
}

/* ==================== 6. DIRECCIONES ==================== */

export function DireccionesSection({
  uid,
  addresses,
  accountName,
  accountEmail,
  accountPhone,
}: {
  uid: string;
  addresses: SavedAddress[];
  accountName: string;
  accountEmail: string;
  accountPhone: string;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState("Casa");
  const [nombre, setNombre] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [correo, setCorreo] = useState("");
  const [celular, setCelular] = useState("");
  const [departamento, setDepartamento] = useState("Lima");
  const [provincia, setProvincia] = useState("Lima");
  const [distrito, setDistrito] = useState("");
  const [direccion, setDireccion] = useState("");
  const [interior, setInterior] = useState("");
  const [referencia, setReferencia] = useState("");
  const [isDefault, setIsDefault] = useState(false);

  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionMsg, setActionMsg] = useState("");

  const openNewForm = () => {
    const parts = accountName.trim().split(/\s+/);
    setEditingId(null);
    setLabel("Casa");
    setNombre(parts[0] || "");
    setApellidos(parts.slice(1).join(" "));
    setCorreo(accountEmail || "");
    setCelular(accountPhone.replace(/[^\d]/g, "").slice(-9) || "");
    setDepartamento("Lima");
    setProvincia("Lima");
    setDistrito("");
    setDireccion("");
    setInterior("");
    setReferencia("");
    setIsDefault(addresses.length === 0);
    setFormError("");
    setFormOpen(true);
  };

  const openEditForm = (addr: SavedAddress) => {
    setEditingId(addr.id);
    setLabel(addr.label);
    setNombre(addr.nombre);
    setApellidos(addr.apellidos);
    setCorreo(addr.correo);
    setCelular(addr.celular);
    setDepartamento(addr.departamento);
    setProvincia(addr.provincia);
    setDistrito(addr.distrito);
    setDireccion(addr.direccion);
    setInterior(addr.interior);
    setReferencia(addr.referencia);
    setIsDefault(addr.isDefault);
    setFormError("");
    setFormOpen(true);
  };

  const provincias = getProvincias(departamento);
  const distritos = getDistritos(departamento, provincia);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");

    const deliveryCheck = validateDeliveryForm({
      nombre,
      apellidos,
      correo,
      celular,
      departamento,
      provincia,
      distrito,
      direccion,
      interior,
      referencia,
    });

    if (Object.keys(deliveryCheck).length > 0) {
      const firstErr = Object.values(deliveryCheck)[0];
      setFormError(firstErr || "Completa los campos obligatorios de la dirección.");
      return;
    }

    setSaving(true);
    try {
      await saveUserAddress(
        uid,
        {
          label: label.trim() || "Casa",
          nombre,
          apellidos,
          correo,
          celular,
          departamento,
          provincia,
          distrito,
          direccion,
          interior,
          referencia,
          isDefault,
        },
        addresses,
        editingId ?? undefined,
      );
      setFormOpen(false);
      setActionMsg(editingId ? "Dirección actualizada." : "Dirección guardada.");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No pudimos guardar la dirección.");
    } finally {
      setSaving(false);
    }
  };

  const getPinTone = (idx: number, def: boolean) => {
    if (def) return "is-green";
    if (idx % 2 === 1) return "is-blue";
    return "is-coral";
  };

  return (
    <div className="acc-section-stack">
      <div className="acc-block-head">
        <h2>
          Mis direcciones guardadas <Sparks className="is-inline" />
        </h2>
        <button type="button" className="acc-primary-btn is-sm" onClick={openNewForm}>
          <span>+ Agregar nueva dirección</span>
        </button>
      </div>

      {actionMsg && (
        <p className="prf-info-alert" role="status">
          {actionMsg}
        </p>
      )}

      {formOpen && (
        <form className="acc-form-panel" onSubmit={handleSubmit} noValidate>
          <div className="acc-mint-form-head">
            <h3>{editingId ? "Editar dirección" : "Nueva dirección"}</h3>
            <button type="button" className="acc-link-muted" onClick={() => setFormOpen(false)}>
              Cerrar
            </button>
          </div>

          <div className="acc-field-row is-three">
            <div className="acc-field">
              <label htmlFor="addr-label">
                Etiqueta <span>*</span>
              </label>
              <input
                id="addr-label"
                type="text"
                placeholder="Casa, Trabajo, Departamento"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-nombre">
                Nombre <span>*</span>
              </label>
              <input
                id="addr-nombre"
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-apellidos">
                Apellidos <span>*</span>
              </label>
              <input
                id="addr-apellidos"
                type="text"
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
              />
            </div>
          </div>

          <div className="acc-field-row is-two">
            <div className="acc-field">
              <label htmlFor="addr-correo">
                Correo <span>*</span>
              </label>
              <input
                id="addr-correo"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-celular">
                Celular (9 dígitos) <span>*</span>
              </label>
              <input
                id="addr-celular"
                type="tel"
                inputMode="numeric"
                maxLength={12}
                value={celular}
                onChange={(e) => setCelular(e.target.value.replace(/[^\d]/g, "").slice(0, 9))}
              />
            </div>
          </div>

          <div className="acc-field-row is-three">
            <div className="acc-field">
              <label htmlFor="addr-dep">
                Departamento <span>*</span>
              </label>
              <select
                id="addr-dep"
                value={departamento}
                onChange={(e) => {
                  setDepartamento(e.target.value);
                  setProvincia("");
                  setDistrito("");
                }}
              >
                <option value="">Selecciona</option>
                {DEPARTAMENTOS.map((dep) => (
                  <option key={dep} value={dep}>
                    {dep}
                  </option>
                ))}
              </select>
            </div>
            <div className="acc-field">
              <label htmlFor="addr-prov">
                Provincia <span>*</span>
              </label>
              <select
                id="addr-prov"
                value={provincia}
                disabled={!departamento}
                onChange={(e) => {
                  setProvincia(e.target.value);
                  setDistrito("");
                }}
              >
                <option value="">Selecciona</option>
                {provincias.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>
            <div className="acc-field">
              <label htmlFor="addr-dist">
                Distrito <span>*</span>
              </label>
              <select
                id="addr-dist"
                value={distrito}
                disabled={!provincia}
                onChange={(e) => setDistrito(e.target.value)}
              >
                <option value="">Selecciona</option>
                {distritos.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="acc-field-row is-two">
            <div className="acc-field">
              <label htmlFor="addr-dir">
                Dirección <span>*</span>
              </label>
              <input
                id="addr-dir"
                type="text"
                placeholder="Av. Primavera 245"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
              />
            </div>
            <div className="acc-field">
              <label htmlFor="addr-int">Dpto., piso o interior</label>
              <input
                id="addr-int"
                type="text"
                placeholder="Dpto. 502"
                value={interior}
                onChange={(e) => setInterior(e.target.value)}
              />
            </div>
          </div>

          <div className="acc-field">
            <label htmlFor="addr-ref">Referencia (opcional)</label>
            <input
              id="addr-ref"
              type="text"
              placeholder="Frente al parque"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
            />
          </div>

          <label className="acc-checkbox-row">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            <span>Marcar como dirección predeterminada</span>
          </label>

          {formError && (
            <p className="prf-error" role="alert">
              {formError}
            </p>
          )}

          <div className="acc-form-actions">
            <button type="button" className="acc-outline-btn" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button type="submit" className="acc-primary-btn" disabled={saving}>
              <span>{saving ? "Guardando..." : "Guardar dirección"}</span>
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="acc-empty-box">
          <strong>No tienes direcciones guardadas</strong>
          <p>Guarda una dirección para autocompletar el paso de Entrega en futuras compras.</p>
        </div>
      ) : (
        <div className="acc-card-list">
          {addresses.map((addr, idx) => {
            const tone = getPinTone(idx, addr.isDefault);
            return (
              <article
                className={`acc-address-card${addr.isDefault ? " is-default" : ""}`}
                key={addr.id}
              >
                <div className="acc-address-left">
                  <span className={`acc-pin-circle ${tone}`} aria-hidden="true">
                    <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path
                        d="M11 19.2s-5.6-4.8-5.6-9.7a5.6 5.6 0 1 1 11.2 0c0 4.9-5.6 9.7-5.6 9.7Z"
                        strokeLinejoin="round"
                      />
                      <circle cx="11" cy="9.5" r="2" />
                    </svg>
                  </span>

                  <div className="acc-address-copy">
                    <div className="acc-address-pills">
                      <span className={`acc-tag-pill ${tone}`}>{addr.label}</span>
                      {addr.isDefault ? (
                        <span className="acc-default-pill">★ Predeterminada</span>
                      ) : (
                        <button
                          type="button"
                          className="acc-make-default-btn"
                          onClick={() => void setDefaultUserAddress(uid, addr.id, addresses)}
                        >
                          Elegir predeterminada
                        </button>
                      )}
                    </div>
                    <p className="acc-address-line">
                      {addr.direccion}
                      {addr.interior ? `, ${addr.interior}` : ""}
                    </p>
                    <p className="acc-address-sub">
                      {addr.distrito}, {addr.provincia}
                      {addr.departamento !== addr.provincia ? `, ${addr.departamento}` : ""}
                    </p>
                    <p className="acc-address-phone">
                      <span>📞</span> +51 {addr.celular}
                    </p>
                  </div>
                </div>

                <div className="acc-row-icon-actions">
                  <button
                    type="button"
                    className="acc-circle-icon-btn"
                    aria-label={`Editar dirección ${addr.label}`}
                    onClick={() => openEditForm(addr)}
                  >
                    <PencilActionIcon />
                  </button>
                  <button
                    type="button"
                    className="acc-circle-icon-btn is-danger"
                    aria-label={`Eliminar dirección ${addr.label}`}
                    onClick={() => {
                      setActionMsg("");
                      void deleteUserAddress(uid, addr.id);
                    }}
                  >
                    <TrashActionIcon />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <aside className="acc-tip-banner" aria-label="Tip ApuraPet">
        <div className="acc-tip-left">
          <svg viewBox="0 0 42 42" width="38" height="38" fill="none" aria-hidden="true">
            <path
              d="M7 13.5 21 7l14 6.5v15L21 35 7 28.5v-15Z"
              stroke="#B26E16"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path d="M7 13.5 21 20l14-6.5M21 20v15M14 10.3l14 6.5" stroke="#B26E16" strokeWidth="2.1" />
          </svg>
          <strong>Tip ApuraPet</strong>
          <Sparks className="is-inline" />
        </div>
        <p>
          Puedes guardar varias direcciones (casa, trabajo o la de tu familia) y elegir una como
          predeterminada.
        </p>
      </aside>
    </div>
  );
}

/* ==================== 7. MÉTODOS DE PAGO (DEMO) ==================== */

export function MetodosPagoSection({
  uid,
  paymentMethods,
}: {
  uid: string;
  paymentMethods: SavedPaymentMethod[];
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<SavedPaymentKind>("tarjeta");
  const [brand, setBrand] = useState<SavedPaymentBrand>("Visa");
  const [alias, setAlias] = useState("");
  const [last4, setLast4] = useState("");
  const [holderName, setHolderName] = useState("");
  const [phone, setPhone] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const openNewForm = () => {
    setEditingId(null);
    setKind("tarjeta");
    setBrand("Visa");
    setAlias("");
    setLast4("");
    setHolderName("");
    setPhone("");
    setIsDefault(paymentMethods.length === 0);
    setFormError("");
    setFormOpen(true);
  };

  const openEditForm = (pm: SavedPaymentMethod) => {
    setEditingId(pm.id);
    setKind(pm.kind);
    setBrand(pm.brand);
    setAlias(pm.alias);
    setLast4(pm.last4);
    setHolderName(pm.holderName);
    setPhone(pm.phone);
    setIsDefault(pm.isDefault);
    setFormError("");
    setFormOpen(true);
  };

  const handleKindChange = (nextKind: SavedPaymentKind) => {
    setKind(nextKind);
    if (nextKind === "yape") setBrand("Yape");
    else if (nextKind === "plin") setBrand("Plin");
    else if (brand === "Yape" || brand === "Plin") setBrand("Visa");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");

    if (!alias.trim()) {
      setFormError("Ingresa un alias descriptivo (ej. Visa Débito o Yape personal).");
      return;
    }

    if (kind === "tarjeta") {
      if (!/^\d{4}$/.test(last4.trim())) {
        setFormError("Ingresa exactamente los últimos 4 dígitos ficticios de la tarjeta.");
        return;
      }
    } else if (!/^\d{9}$/.test(phone.trim())) {
      setFormError("Ingresa un celular de prueba de 9 dígitos.");
      return;
    }

    setSaving(true);
    try {
      await saveDemoPaymentMethod(
        uid,
        {
          kind,
          brand,
          alias: alias.trim(),
          last4: last4.trim(),
          holderName: holderName.trim(),
          phone: phone.trim(),
          isDefault,
        },
        paymentMethods,
        editingId ?? undefined,
      );
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No pudimos guardar el método de pago.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="acc-section-stack">
      <div className="acc-block-head">
        <h2>
          Mis métodos de pago guardados <Sparks className="is-inline" />
        </h2>
      </div>

      {paymentMethods.length === 0 ? (
        <div className="acc-empty-box">
          <strong>No tienes métodos guardados</strong>
          <p>
            Agrega una tarjeta de demostración (solo alias y 4 dígitos ficticios) o un número Yape /
            Plin de prueba.
          </p>
        </div>
      ) : (
        <div className="acc-card-list">
          {paymentMethods.map((pm) => (
            <article
              className={`acc-pay-card${pm.isDefault ? " is-default" : ""}`}
              key={pm.id}
            >
              <button
                type="button"
                className="acc-pay-select-area"
                aria-label={`Seleccionar ${pm.alias} como predeterminado`}
                onClick={() => void setDefaultDemoPaymentMethod(uid, pm.id, paymentMethods)}
              >
                <span className={`acc-radio-dot${pm.isDefault ? " is-checked" : ""}`} />
                <BrandBadgeLogo brand={pm.brand} />
                <div className="acc-pay-meta">
                  <strong>
                    {pm.alias} <span className="acc-demo-mini-tag">Demo</span>
                  </strong>
                  <span>
                    {pm.kind === "tarjeta" ? `•••• ${pm.last4 || "0000"}` : `+51 ${pm.phone}`}
                  </span>
                </div>
              </button>

              <div className="acc-pay-right">
                {pm.isDefault && <span className="acc-default-pill">☆ Predeterminado</span>}
                <div className="acc-row-icon-actions">
                  <button
                    type="button"
                    className="acc-circle-icon-btn"
                    aria-label={`Editar ${pm.alias}`}
                    onClick={() => openEditForm(pm)}
                  >
                    <PencilActionIcon />
                  </button>
                  <button
                    type="button"
                    className="acc-circle-icon-btn is-danger"
                    aria-label={`Eliminar ${pm.alias}`}
                    onClick={() => void deleteDemoPaymentMethod(uid, pm.id)}
                  >
                    <TrashActionIcon />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="acc-pay-add-wrap">
        <button type="button" className="acc-primary-btn" onClick={openNewForm}>
          <span>+ Agregar método de pago</span>
        </button>
      </div>

      {formOpen && (
        <form className="acc-form-panel" onSubmit={handleSubmit} noValidate>
          <div className="acc-mint-form-head">
            <h3>{editingId ? "Editar método de pago (demo)" : "Nuevo método de pago (demo)"}</h3>
            <button type="button" className="acc-link-muted" onClick={() => setFormOpen(false)}>
              Cerrar
            </button>
          </div>

          <p className="acc-demo-security-note">
            Solo modo demostración: nunca pedimos ni guardamos números completos de tarjeta ni CVV.
          </p>

          <div className="acc-field-row is-two">
            <div className="acc-field">
              <label htmlFor="pm-kind">Tipo de método</label>
              <select
                id="pm-kind"
                value={kind}
                onChange={(e) => handleKindChange(e.target.value as SavedPaymentKind)}
              >
                <option value="tarjeta">Tarjeta (demo)</option>
                <option value="yape">Yape (demo)</option>
                <option value="plin">Plin (demo)</option>
              </select>
            </div>

            <div className="acc-field">
              <label htmlFor="pm-brand">Red / Billetera</label>
              <select
                id="pm-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value as SavedPaymentBrand)}
              >
                {kind === "tarjeta" ? (
                  <>
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="Amex">Amex</option>
                  </>
                ) : (
                  <option value={kind === "yape" ? "Yape" : "Plin"}>
                    {kind === "yape" ? "Yape" : "Plin"}
                  </option>
                )}
              </select>
            </div>
          </div>

          <div className="acc-field-row is-two">
            <div className="acc-field">
              <label htmlFor="pm-alias">
                Alias <span>*</span>
              </label>
              <input
                id="pm-alias"
                type="text"
                placeholder={kind === "tarjeta" ? "Ej. Visa Débito" : "Ej. Yape personal"}
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
              />
            </div>

            {kind === "tarjeta" ? (
              <div className="acc-field">
                <label htmlFor="pm-last4">
                  Últimos 4 dígitos ficticios <span>*</span>
                </label>
                <input
                  id="pm-last4"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="4582"
                  value={last4}
                  onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                />
              </div>
            ) : (
              <div className="acc-field">
                <label htmlFor="pm-phone">
                  Celular de prueba (9 dígitos) <span>*</span>
                </label>
                <input
                  id="pm-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  placeholder="987654321"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))}
                />
              </div>
            )}
          </div>

          {kind === "tarjeta" && (
            <div className="acc-field">
              <label htmlFor="pm-holder">Titular de referencia (opcional)</label>
              <input
                id="pm-holder"
                type="text"
                placeholder="Ej. Ana Torres"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
              />
            </div>
          )}

          <label className="acc-checkbox-row">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            <span>Definir como predeterminado</span>
          </label>

          {formError && (
            <p className="prf-error" role="alert">
              {formError}
            </p>
          )}

          <div className="acc-form-actions">
            <button type="button" className="acc-outline-btn" onClick={() => setFormOpen(false)}>
              Cancelar
            </button>
            <button type="submit" className="acc-primary-btn" disabled={saving}>
              <span>{saving ? "Guardando..." : "Guardar método"}</span>
            </button>
          </div>
        </form>
      )}

      <div className="acc-shield-banner">
        <span className="acc-shield-ico" aria-hidden="true">
          🛡️
        </span>
        <div>
          <strong>Tus pagos están protegidos</strong>
          <p>Usamos plataformas seguras y cifradas para cuidar tu información.</p>
        </div>
        <span className="acc-lock-big" aria-hidden="true">
          🔒
        </span>
      </div>

      <section className="acc-accepted-block" aria-label="Métodos de pago aceptados">
        <h3>
          Métodos de pago aceptados <Sparks className="is-inline" />
        </h3>
        <div className="acc-accepted-grid">
          <div className="acc-accepted-tile">
            <BrandBadgeLogo brand="Visa" />
          </div>
          <div className="acc-accepted-tile">
            <BrandBadgeLogo brand="Mastercard" />
          </div>
          <div className="acc-accepted-tile">
            <BrandBadgeLogo brand="Amex" />
          </div>
          <div className="acc-accepted-tile">
            <BrandBadgeLogo brand="Yape" />
          </div>
          <div className="acc-accepted-tile">
            <BrandBadgeLogo brand="Plin" />
          </div>
          <div className="acc-accepted-tile is-bank">
            <span>🏛️ Transferencia bancaria</span>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ==================== 8 & 9. NOTIFICACIONES Y CONFIGURACIÓN ==================== */

export function NotificacionesConfigSection({
  user,
  account,
  pets,
  addresses,
  paymentMethods,
  orders,
  activeFocus,
  navigateTo,
  navigateToPath,
}: {
  user: DemoAuthUser;
  account: UserAccountDoc | null;
  pets: PetProfile[];
  addresses: SavedAddress[];
  paymentMethods: SavedPaymentMethod[];
  orders: SavedOrder[];
  activeFocus: "notificaciones" | "configuracion";
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  navigateToPath: (path: string) => void;
}) {
  const { logout, refreshSessionUser } = useAccount();
  const [notifications, setNotifications] = useState<NotificationPrefs>(
    account?.notifications ?? DEFAULT_NOTIFICATION_PREFS,
  );
  const [fullName, setFullName] = useState(account?.fullName || user.displayName || "");
  const [email, setEmail] = useState(account?.email || user.email || "");
  const [phone, setPhone] = useState(account?.phone || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const saveLockRef = useRef(false);

  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [deleteAllError, setDeleteAllError] = useState("");

  useEffect(() => {
    if (!account) return;
    setNotifications(account.notifications);
    setFullName(account.fullName);
    setEmail(account.email || user.email || "");
    setPhone(account.phone);
  }, [account, user.email]);

  const hasPasswordProvider = user.providerData.some((p) => p.providerId === "password");

  const handleRestore = () => {
    setNotifications(account?.notifications ?? DEFAULT_NOTIFICATION_PREFS);
    setFullName(account?.fullName || user.displayName || "");
    setEmail(account?.email || user.email || "");
    setPhone(account?.phone || "");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setFeedback(null);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saveLockRef.current || saving) return;
    setFeedback(null);

    if (newPassword || confirmPassword || currentPassword) {
      if (newPassword !== confirmPassword) {
        setFeedback({ kind: "error", text: "La nueva contraseña y su confirmación no coinciden." });
        return;
      }
    }

    const prevPromotions = account?.notifications.promotions ?? false;
    const promoChanged = notifications.promotions !== prevPromotions;

    saveLockRef.current = true;
    setSaving(true);
    try {
      const res = await saveUserSettings(user, {
        fullName,
        email,
        phone,
        language: "es-PE",
        notifications,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      let promoNote = "";
      let promoKind: "ok" | "error" = "ok";
      const targetEmail = (user.email || email).trim();
      if (promoChanged && notifications.promotions) {
        const newsRes = await subscribeNewsletter(targetEmail, "account-settings", true);
        if (newsRes.alreadySubscribed) {
          promoNote = " Tu correo ya estaba suscrito a nuestras novedades.";
        } else if (newsRes.saved) {
          promoNote = newsRes.emailSent
            ? " ¡Gracias por suscribirte! Te enviamos la confirmación a tu correo."
            : " ¡Gracias por suscribirte a nuestras promociones!";
        } else {
          promoKind = "error";
          promoNote = " Preferencias guardadas, pero no pudimos registrar tu suscripción.";
        }
      } else if (promoChanged && !notifications.promotions && targetEmail) {
        await unsubscribeNewsletter(targetEmail);
      }

      refreshSessionUser();

      if (res.passwordUpdated) {
        setFeedback({
          kind: promoKind,
          text: `Configuración y nueva contraseña guardadas correctamente.${promoNote}`,
        });
      } else {
        setFeedback({ kind: promoKind, text: `Cambios guardados correctamente.${promoNote}` });
      }
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "No se pudieron guardar los cambios.",
      });
    } finally {
      saveLockRef.current = false;
      setSaving(false);
    }
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account,
      pets,
      addresses,
      paymentMethods,
      orders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `apurapet-mis-datos-${user.uid.slice(0, 6)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    setDeletingAll(true);
    setDeleteAllError("");
    try {
      await deleteAllUserAccountData(user);
      await logout();
      setDataModalOpen(false);
      navigateToPath("/mi-perfil");
    } catch (err) {
      setDeleteAllError(
        err instanceof Error ? err.message : "No se pudo eliminar la cuenta local.",
      );
    } finally {
      setDeletingAll(false);
    }
  };

  const notifItems: {
    key: keyof NotificationPrefs;
    title: string;
    desc: string;
  }[] = [
    {
      key: "promotions",
      title: "Promociones y ofertas",
      desc: "Recibe descuentos exclusivos y novedades por correo.",
    },
    {
      key: "recommendations",
      title: "Novedades y recomendaciones",
      desc: "Contenido y productos recomendados para tus mascotas.",
    },
    {
      key: "orderStatus",
      title: "Estado de mis pedidos",
      desc: "Actualizaciones cuando tu pedido esté en camino.",
    },
    {
      key: "careReminders",
      title: "Recordatorios de cuidado",
      desc: "Avisos útiles para baño, suplementos y compras frecuentes.",
    },
  ];

  return (
    <form className="acc-settings-form" onSubmit={handleSave} noValidate>
      <div className="acc-settings-grid">
        {/* Left Column: Notifications & Privacy */}
        <div className="acc-settings-col">
          <section
            id="configuracion-notificaciones"
            className={`acc-settings-block${activeFocus === "notificaciones" ? " is-highlighted" : ""}`}
          >
            <h2>
              Notificaciones <Sparks className="is-inline" />
            </h2>
            <p className="acc-settings-sub">
              Elige qué tipo de comunicaciones deseas recibir.
            </p>

            <div className="acc-toggle-card">
              {notifItems.map((item) => {
                const checked = notifications[item.key];
                return (
                  <div className="acc-toggle-row" key={item.key}>
                    <div>
                      <strong>{item.title}</strong>
                      <span>{item.desc}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      aria-label={item.title}
                      className={`acc-switch${checked ? " is-on" : ""}`}
                      onClick={() =>
                        setNotifications((cur) => ({ ...cur, [item.key]: !cur[item.key] }))
                      }
                    >
                      <span />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="acc-settings-block">
            <h2>
              Privacidad y datos <Sparks className="is-inline" />
            </h2>
            <p className="acc-settings-sub">Controla cómo usamos tu información.</p>

            <div className="acc-privacy-card">
              <div className="acc-privacy-item">
                <div>
                  <strong>Administrar mis datos</strong>
                  <span>Consulta, descarga o elimina la información guardada de tu cuenta.</span>
                </div>
                <button
                  type="button"
                  className="acc-arrow-pill-btn"
                  aria-label="Administrar mis datos"
                  onClick={() => {
                    setConfirmDeleteAll(false);
                    setDeleteAllError("");
                    setDataModalOpen(true);
                  }}
                >
                  →
                </button>
              </div>

              <div className="acc-privacy-item">
                <div>
                  <strong>Política de privacidad</strong>
                  <span>Conoce cómo protegemos tus datos en ApuraPet.</span>
                </div>
                <a
                  href="/ayuda?documento=privacidad"
                  className="acc-arrow-pill-btn"
                  aria-label="Ver política de privacidad"
                  onClick={(e) => navigateTo(e, "/ayuda?documento=privacidad")}
                >
                  →
                </a>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Personal Info, Password, Language */}
        <div className="acc-settings-col">
          <section
            id="configuracion-datos"
            className={`acc-settings-block${activeFocus === "configuracion" ? " is-highlighted" : ""}`}
          >
            <h2>
              Datos personales <Sparks className="is-inline" />
            </h2>
            <p className="acc-settings-sub">Mantén actualizada tu información de contacto.</p>

            <div className="acc-config-card">
              <div className="acc-field">
                <label htmlFor="cfg-fullname">Nombre completo</label>
                <input
                  id="cfg-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="acc-field">
                <label htmlFor="cfg-email">Correo electrónico</label>
                <input
                  id="cfg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="acc-field">
                <label htmlFor="cfg-phone">Teléfono</label>
                <div className="acc-phone-input-wrap">
                  <span className="acc-phone-prefix">+51</span>
                  <input
                    id="cfg-phone"
                    type="tel"
                    inputMode="numeric"
                    placeholder="987 654 321"
                    maxLength={12}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, ""))}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="acc-settings-block">
            <h2>
              Contraseña <Sparks className="is-inline" />
            </h2>
            <p className="acc-settings-sub">Actualiza tu contraseña para mantener tu cuenta segura.</p>

            <div className="acc-config-card">
              {!hasPasswordProvider ? (
                <p className="acc-provider-note">
                  Iniciaste sesión con Google. La contraseña se administra directamente desde tu
                  cuenta de Google.
                </p>
              ) : (
                <>
                  <div className="acc-field">
                    <label htmlFor="cfg-cur-pass">Contraseña actual</label>
                    <div className="acc-pass-wrap">
                      <input
                        id="cfg-cur-pass"
                        type={showCurrent ? "text" : "password"}
                        placeholder="••••••••"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="prf-eye-btn"
                        aria-label={showCurrent ? "Ocultar contraseña" : "Mostrar contraseña"}
                        onClick={() => setShowCurrent((v) => !v)}
                      >
                        <EyeToggleIcon visible={showCurrent} />
                      </button>
                    </div>
                  </div>

                  <div className="acc-field">
                    <label htmlFor="cfg-new-pass">Nueva contraseña</label>
                    <div className="acc-pass-wrap">
                      <input
                        id="cfg-new-pass"
                        type={showNew ? "text" : "password"}
                        placeholder="Mínimo 6 caracteres"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="prf-eye-btn"
                        aria-label={showNew ? "Ocultar contraseña" : "Mostrar contraseña"}
                        onClick={() => setShowNew((v) => !v)}
                      >
                        <EyeToggleIcon visible={showNew} />
                      </button>
                    </div>
                  </div>

                  <div className="acc-field">
                    <label htmlFor="cfg-conf-pass">Confirmar contraseña</label>
                    <div className="acc-pass-wrap">
                      <input
                        id="cfg-conf-pass"
                        type={showConfirm ? "text" : "password"}
                        placeholder="Repite la nueva contraseña"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="prf-eye-btn"
                        aria-label={showConfirm ? "Ocultar contraseña" : "Mostrar contraseña"}
                        onClick={() => setShowConfirm((v) => !v)}
                      >
                        <EyeToggleIcon visible={showConfirm} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="acc-settings-block">
            <h2>
              Idioma <Sparks className="is-inline" />
            </h2>
            <p className="acc-settings-sub">Idioma del sitio disponible actualmente.</p>
            <div className="acc-config-card">
              <div className="acc-field">
                <label htmlFor="cfg-lang">Idioma preferido</label>
                <select id="cfg-lang" value="es-PE" disabled>
                  <option value="es-PE">Español (Perú)</option>
                </select>
                <span className="acc-helper-note">
                  Por ahora toda la experiencia de ApuraPet está disponible en Español (Perú).
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {feedback && (
        <div
          className={feedback.kind === "ok" ? "prf-info-alert" : "prf-submit-error"}
          role="status"
        >
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="acc-settings-footer">
        <button type="button" className="acc-outline-btn" onClick={handleRestore}>
          Cancelar
        </button>
        <button type="submit" className="acc-primary-btn" disabled={saving}>
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>

      {/* Manage Data Modal */}
      {dataModalOpen && (
        <div
          className="acc-modal-backdrop"
          role="presentation"
          onClick={() => setDataModalOpen(false)}
        >
          <section
            className="acc-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="data-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="acc-modal-close"
              aria-label="Cerrar"
              onClick={() => setDataModalOpen(false)}
            >
              ×
            </button>
            <h3 id="data-modal-title">Administrar mis datos</h3>
            <p className="acc-modal-sub">
              Resumen de información vinculada a <strong>{user.email}</strong>.
            </p>

            <ul className="acc-data-summary-list">
              <li>
                <span>Mascotas registradas</span>
                <strong>{pets.length}</strong>
              </li>
              <li>
                <span>Direcciones guardadas</span>
                <strong>{addresses.length}</strong>
              </li>
              <li>
                <span>Métodos de pago (demo)</span>
                <strong>{paymentMethods.length}</strong>
              </li>
              <li>
                <span>Pedidos (demo)</span>
                <strong>{orders.length}</strong>
              </li>
              <li>
                <span>Productos en favoritos</span>
                <strong>{account?.favoriteIds.length ?? 0}</strong>
              </li>
            </ul>

            <div className="acc-data-actions">
              <button type="button" className="acc-mint-pill-btn" onClick={handleExportData}>
                Descargar mis datos (JSON)
              </button>

              {!confirmDeleteAll ? (
                <button
                  type="button"
                  className="acc-danger-outline-btn"
                  onClick={() => setConfirmDeleteAll(true)}
                >
                  Eliminar mi cuenta y datos
                </button>
              ) : (
                <div className="acc-confirm-inline is-modal">
                  <p>
                    ¿Seguro? Se eliminarán permanentemente tu perfil, mascotas, direcciones, métodos
                    de pago y pedidos guardados.
                  </p>
                  {deleteAllError && (
                    <p className="prf-error" role="alert">
                      {deleteAllError}
                    </p>
                  )}
                  <div className="acc-confirm-inline-btns">
                    <button
                      type="button"
                      className="acc-outline-btn"
                      onClick={() => setConfirmDeleteAll(false)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="acc-danger-btn"
                      disabled={deletingAll}
                      onClick={handleDeleteAccount}
                    >
                      {deletingAll ? "Eliminando..." : "Confirmar eliminación"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </form>
  );
}
