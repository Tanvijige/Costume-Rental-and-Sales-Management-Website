
import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Package,
  IndianRupee,
  Boxes,
  RefreshCw,
  ImagePlus,
  Star,
  Layers,
} from "lucide-react";

import {
  getCostumes,
  addCostume,
  updateCostume,
  deleteCostume,
  COSTUMES_UPDATED_EVENT,
} from "../../services/costumeService";

import {
  getAccessories,
  ACCESSORIES_UPDATED_EVENT,
} from "../../services/accessoryService";

import "./Costumes.css";

const emptyForm = {
  name: "",
  category: "",
  description: "",
  images: [],
  mainImageIndex: 0,
  rentPrice: "",
  salePrice: "",
  availableQuantity: "",
  isRentAvailable: true,
  isSaleAvailable: true,
  combos: [],
};

const createComboId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `combo-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

// Read, resize and compress one image.
const processImage = (file) => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error(`${file.name} is not a valid image.`));
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      reject(new Error(`${file.name} is larger than 8 MB.`));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const maxSize = 700;

        const scale = Math.min(
          1,
          maxSize / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Unable to process image."));
          return;
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };

      image.onerror = () => {
        reject(new Error(`Unable to load ${file.name}.`));
      };

      image.src = reader.result;
    };

    reader.onerror = () => {
      reject(new Error(`Unable to read ${file.name}.`));
    };

    reader.readAsDataURL(file);
  });
};

function Costumes() {
  const [costumes, setCostumes] = useState([]);
  const [accessories, setAccessories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });
  const [uploadingImages, setUploadingImages] = useState(false);

  // Load costumes.
  const loadCostumes = async () => {
    try {
      const data = await getCostumes();
      setCostumes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading costumes:", error);
      setCostumes([]);
    }
  };

  // Load accessories for combo configuration.
  const loadAccessories = async () => {
    try {
      const data = await getAccessories();
      setAccessories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading accessories:", error);
      setAccessories([]);
    }
  };

  useEffect(() => {
    loadCostumes();
    loadAccessories();

    window.addEventListener(COSTUMES_UPDATED_EVENT, loadCostumes);
    window.addEventListener(ACCESSORIES_UPDATED_EVENT, loadAccessories);
    window.addEventListener("storage", loadCostumes);
    window.addEventListener("storage", loadAccessories);

    return () => {
      window.removeEventListener(COSTUMES_UPDATED_EVENT, loadCostumes);
      window.removeEventListener(ACCESSORIES_UPDATED_EVENT, loadAccessories);
      window.removeEventListener("storage", loadCostumes);
      window.removeEventListener("storage", loadAccessories);
    };
  }, []);

  // Categories.
  const categories = useMemo(() => {
    return [
      "All",
      ...new Set(
        costumes.map((costume) => costume.category).filter(Boolean)
      ),
    ];
  }, [costumes]);

  // Search and filter.
  const filteredCostumes = useMemo(() => {
    return costumes.filter((costume) => {
      const matchesSearch =
        costume.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        costume.category?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" ||
        costume.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [costumes, searchTerm, categoryFilter]);

  // Statistics.
  // Total stock means the total physical quantity owned.
  const totalStock = costumes.reduce(
    (total, costume) =>
      total +
      Number(
        costume.totalStock ??
        costume.availableQuantity ??
        0
      ),
    0
  );

  const rentCount = costumes.filter(
    (costume) => costume.isRentAvailable
  ).length;

  const buyCount = costumes.filter(
    (costume) => costume.isSaleAvailable
  ).length;

  // Open Add modal.
  const openAddModal = () => {
    setEditingId(null);
    setFormData({ ...emptyForm, combos: [] });
    setModalOpen(true);
  };

  // Open Edit modal.
  const openEditModal = (costume) => {
    const existingImages =
      Array.isArray(costume.images) && costume.images.length > 0
        ? costume.images
        : costume.image
          ? [costume.image]
          : [];

    const existingMainIndex = Math.max(
      0,
      existingImages.indexOf(costume.image)
    );

    const existingCombos = Array.isArray(costume.combos)
      ? costume.combos.map((combo) => ({
          id: combo.id || createComboId(),
          name: combo.name || "",
          accessoryIds: Array.isArray(combo.accessoryIds)
            ? combo.accessoryIds.map(String)
            : [],
          rentalPrice: combo.rentalPrice ?? "",
        }))
      : [];

    setEditingId(costume.id);

    setFormData({
      name: costume.name || "",
      category: costume.category || "",
      description: costume.description || "",
      images: existingImages,
      mainImageIndex: existingMainIndex,
      rentPrice: costume.rentPrice ?? "",
      salePrice: costume.salePrice ?? "",

      // Display current available stock, but do not allow editing it.
      availableQuantity:
        costume.availableStock ??
        costume.availableQuantity ??
        0,

      isRentAvailable: Boolean(costume.isRentAvailable),
      isSaleAvailable: Boolean(costume.isSaleAvailable),
      combos: existingCombos,
    });

    setModalOpen(true);
  };

  // Handle regular inputs.
  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Add a new combo.
  const handleAddCombo = () => {
    setFormData((previous) => ({
      ...previous,
      combos: [
        ...previous.combos,
        {
          id: createComboId(),
          name: "",
          accessoryIds: [],
          rentalPrice: "",
        },
      ],
    }));
  };

  // Update a combo field.
  const handleComboChange = (comboId, field, value) => {
    setFormData((previous) => ({
      ...previous,
      combos: previous.combos.map((combo) =>
        combo.id === comboId
          ? { ...combo, [field]: value }
          : combo
      ),
    }));
  };

  // Select or deselect an accessory in a combo.
  const handleComboAccessoryChange = (
    comboId,
    accessoryId,
    checked
  ) => {
    setFormData((previous) => ({
      ...previous,
      combos: previous.combos.map((combo) => {
        if (combo.id !== comboId) return combo;

        const currentIds = combo.accessoryIds.map(String);
        const selectedId = String(accessoryId);

        const updatedIds = checked
          ? [...new Set([...currentIds, selectedId])]
          : currentIds.filter((id) => id !== selectedId);

        return {
          ...combo,
          accessoryIds: updatedIds,
        };
      }),
    }));
  };

  // Remove a combo.
  const handleRemoveCombo = (comboId) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this combo?"
    );

    if (!confirmed) return;

    setFormData((previous) => ({
      ...previous,
      combos: previous.combos.filter(
        (combo) => combo.id !== comboId
      ),
    }));
  };

  // Upload multiple images.
  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);

    if (files.length === 0) return;

    setUploadingImages(true);

    try {
      const uploadedImages = await Promise.all(
        files.map((file) => processImage(file))
      );

      setFormData((previous) => {
        const combinedImages = [
          ...previous.images,
          ...uploadedImages,
        ];

        return {
          ...previous,
          images: combinedImages,
          mainImageIndex:
            previous.images.length === 0
              ? 0
              : previous.mainImageIndex,
        };
      });
    } catch (error) {
      console.error("Image upload error:", error);
      alert(error.message || "Unable to upload images.");
    } finally {
      setUploadingImages(false);
      event.target.value = "";
    }
  };

  // Select main image.
  const handleSetMainImage = (index) => {
    setFormData((previous) => ({
      ...previous,
      mainImageIndex: index,
    }));
  };

  // Remove an individual image.
  const handleRemoveImage = (index) => {
    setFormData((previous) => {
      const updatedImages = previous.images.filter(
        (_, imageIndex) => imageIndex !== index
      );

      let updatedMainIndex = previous.mainImageIndex;

      if (updatedImages.length === 0) {
        updatedMainIndex = 0;
      } else if (index === previous.mainImageIndex) {
        updatedMainIndex = 0;
      } else if (index < previous.mainImageIndex) {
        updatedMainIndex -= 1;
      }

      return {
        ...previous,
        images: updatedImages,
        mainImageIndex: updatedMainIndex,
      };
    });
  };

  // Validate and prepare combo data.
  const prepareCombos = () => {
    const preparedCombos = [];

    for (let index = 0; index < formData.combos.length; index += 1) {
      const combo = formData.combos[index];
      const comboNumber = index + 1;

      if (!combo.name.trim()) {
        alert(`Please enter a name for Combo ${comboNumber}.`);
        return null;
      }

      if (!combo.accessoryIds.length) {
        alert(
          `Please select at least one accessory for "${combo.name}".`
        );
        return null;
      }

      const rentalPrice = Number(combo.rentalPrice);

      if (
        combo.rentalPrice === "" ||
        !Number.isFinite(rentalPrice) ||
        rentalPrice <= 0
      ) {
        alert(
          `Please enter a valid rental price greater than ₹0 for "${combo.name}".`
        );
        return null;
      }

      preparedCombos.push({
        id: combo.id || createComboId(),
        name: combo.name.trim(),
        accessoryIds: [...new Set(combo.accessoryIds.map(String))],
        rentalPrice,
      });
    }

    return preparedCombos;
  };

  // Add or update costume.
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.name.trim() || !formData.category.trim()) {
      alert("Please enter the costume name and category.");
      return;
    }

    if (uploadingImages) {
      alert("Please wait until image uploads finish.");
      return;
    }

    const preparedCombos = prepareCombos();

    if (preparedCombos === null) return;

    const mainImage =
      formData.images[formData.mainImageIndex] ||
      formData.images[0] ||
      "";

    const costumeData = {
      name: formData.name.trim(),
      category: formData.category.trim(),
      description: formData.description.trim(),

      // Keep image for existing components.
      image: mainImage,

      // Save all costume photos.
      images: formData.images,

      rentPrice: Number(formData.rentPrice || 0),
      salePrice: Number(formData.salePrice || 0),

      isRentAvailable: formData.isRentAvailable,
      isSaleAvailable: formData.isSaleAvailable,

      // Save combo configuration with the costume.
      combos: preparedCombos,
    };

    // Initial stock is assigned only when creating a new costume.
    // Existing inventory quantities are managed in Inventory Management.
    if (editingId === null) {
      const initialStock = Number(
        formData.availableQuantity || 0
      );

      if (!Number.isInteger(initialStock) || initialStock < 0) {
        alert("Please enter a valid initial stock quantity.");
        return;
      }

      costumeData.availableQuantity = initialStock;
    }

    try {
      let result;

      if (editingId !== null) {
        result = await updateCostume(editingId, costumeData);
      } else {
        result = await addCostume(costumeData);
      }

      if (!result.success) {
        alert(result.message || "Unable to save costume.");
        return;
      }

      await loadCostumes();

      setModalOpen(false);
      setEditingId(null);
      setFormData({ ...emptyForm });

      alert(result.message);
    } catch (error) {
      console.error("Error saving costume:", error);

      alert(
        "Unable to save costume. Your browser storage may be full."
      );
    }
  };

  // Delete costume.
  const handleDelete = async (costume) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${costume.name}"?`
    );

    if (!confirmed) return;

    try {
      const result = await deleteCostume(costume.id);

      if (!result.success) {
        alert(result.message || "Unable to delete costume.");
        return;
      }

      await loadCostumes();
      alert(result.message);
    } catch (error) {
      console.error("Error deleting costume:", error);
      alert("Something went wrong while deleting the costume.");
    }
  };

  const formatPrice = (price) => {
    return `₹${Number(price || 0).toLocaleString("en-IN")}`;
  };

  const getAccessoryName = (accessoryId) => {
    const accessory = accessories.find(
      (item) => String(item.id) === String(accessoryId)
    );

    return accessory?.name || "Accessory no longer available";
  };

  return (
    <div className="admin-costumes-page">

      {/* Header */}
      <div className="admin-costumes-header">
        <div>
          <h1>Costume Management</h1>
          <p>
            Manage your costume collection, prices and availability.
          </p>
        </div>

        <button
          type="button"
          className="admin-add-costume-btn"
          onClick={openAddModal}
        >
          <Plus size={18} />
          Add Costume
        </button>
      </div>

      {/* Statistics */}
      <div className="admin-costume-stats">

        <div className="admin-costume-stat-card">
          <div className="admin-costume-stat-icon">
            <Package size={21} />
          </div>
          <div>
            <span>Total Costumes</span>
            <h2>{costumes.length}</h2>
          </div>
        </div>

        <div className="admin-costume-stat-card">
          <div className="admin-costume-stat-icon">
            <Boxes size={21} />
          </div>
          <div>
            <span>Total Physical Stock</span>
            <h2>{totalStock}</h2>
          </div>
        </div>

        <div className="admin-costume-stat-card">
          <div className="admin-costume-stat-icon">
            <RefreshCw size={21} />
          </div>
          <div>
            <span>Available for Rent</span>
            <h2>{rentCount}</h2>
          </div>
        </div>

        <div className="admin-costume-stat-card">
          <div className="admin-costume-stat-icon">
            <IndianRupee size={21} />
          </div>
          <div>
            <span>Available for Sale</span>
            <h2>{buyCount}</h2>
          </div>
        </div>

      </div>

      {/* Search and Filter */}
      <div className="admin-costumes-toolbar">

        <div className="admin-costume-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search by costume name or category..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category === "All" ? "All Categories" : category}
            </option>
          ))}
        </select>

      </div>

      {/* Costumes Table */}
      <div className="admin-costumes-table-wrapper">

        <table className="admin-costumes-table">
          <thead>
            <tr>
              <th>Costume</th>
              <th>Category</th>
              <th>Rent Price</th>
              <th>Sale Price</th>
              <th>Stock</th>
              <th>Availability</th>
              <th>Combos</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredCostumes.length > 0 ? (
              filteredCostumes.map((costume) => {
                const mainImage =
                  costume.image ||
                  costume.images?.[0] ||
                  "";

                const availableStock = Number(
                  costume.availableStock ??
                  costume.availableQuantity ??
                  0
                );

                const physicalStock = Number(
                  costume.totalStock ??
                  costume.availableQuantity ??
                  0
                );

                return (
                  <tr key={costume.id}>
                    <td>
                      <div className="admin-costume-name-cell">
                        {mainImage ? (
                          <img src={mainImage} alt={costume.name} />
                        ) : (
                          <div className="admin-costume-image-placeholder">
                            <Package size={20} />
                          </div>
                        )}

                        <div>
                          <strong>{costume.name}</strong>
                          {costume.images?.length > 1 && (
                            <small>
                              {costume.images.length} photos
                            </small>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>{costume.category || "—"}</td>

                    <td>
                      {costume.isRentAvailable
                        ? formatPrice(costume.rentPrice)
                        : "—"}
                    </td>

                    <td>
                      {costume.isSaleAvailable
                        ? formatPrice(costume.salePrice)
                        : "—"}
                    </td>

                    <td>
                      <div>
                        <strong>{availableStock}</strong>
                        <small
                          style={{
                            display: "block",
                            color: "#777",
                          }}
                        >
                          Available / {physicalStock} Total
                        </small>
                      </div>
                    </td>

                    <td>
                      <div className="admin-costume-availability">
                        {costume.isRentAvailable && (
                          <span className="availability-rent">
                            Rent
                          </span>
                        )}

                        {costume.isSaleAvailable && (
                          <span className="availability-sale">
                            Buy
                          </span>
                        )}

                        {!costume.isRentAvailable &&
                          !costume.isSaleAvailable && (
                            <span className="availability-none">
                              Unavailable
                            </span>
                          )}
                      </div>
                    </td>

                    <td>
                      <span className="admin-costume-combo-count">
                        {Array.isArray(costume.combos)
                          ? costume.combos.length
                          : 0}
                      </span>
                    </td>

                    <td>
                      <div className="admin-costume-actions">
                        <button
                          type="button"
                          className="admin-costume-edit-btn"
                          title="Edit costume"
                          onClick={() => openEditModal(costume)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className="admin-costume-delete-btn"
                          title="Delete costume"
                          onClick={() => handleDelete(costume)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="8" className="admin-costumes-empty">
                  No costumes found.
                </td>
              </tr>
            )}
          </tbody>
        </table>

      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="admin-costume-modal-overlay"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="admin-costume-modal"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Modal Header */}
            <div className="admin-costume-modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Costume"
                    : "Add New Costume"}
                </h2>
                <p>Enter the costume details below.</p>
              </div>

              <button
                type="button"
                className="admin-costume-modal-close"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="admin-costume-form-grid">

                <div className="admin-costume-form-field">
                  <label>Costume Name *</label>
                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Shivaji Maharaj Costume"
                    required
                  />
                </div>

                <div className="admin-costume-form-field">
                  <label>Category *</label>
                  <input
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    placeholder="e.g. Historical"
                    required
                  />
                </div>

                <div className="admin-costume-form-field">
                  <label>Rent Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    name="rentPrice"
                    value={formData.rentPrice}
                    onChange={handleInputChange}
                    placeholder="Enter rent price"
                  />
                </div>

                <div className="admin-costume-form-field">
                  <label>Sale Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    name="salePrice"
                    value={formData.salePrice}
                    onChange={handleInputChange}
                    placeholder="Enter sale price"
                  />
                </div>

                {/* Stock field */}
                <div className="admin-costume-form-field">
                  <label>
                    {editingId !== null
                      ? "Current Available Stock"
                      : "Initial Stock Quantity"}
                  </label>

                  <input
                    type="number"
                    min="0"
                    name="availableQuantity"
                    value={formData.availableQuantity}
                    onChange={
                      editingId === null
                        ? handleInputChange
                        : undefined
                    }
                    readOnly={editingId !== null}
                    placeholder="Enter initial stock quantity"
                  />

                  {editingId !== null && (
                    <small>
                      Stock quantities can only be changed in
                      Inventory Management.
                    </small>
                  )}
                </div>

                {/* Multiple Image Upload */}
                <div className="admin-costume-form-field admin-costume-full-width">

                  <label>Costume Photos</label>

                  <div className="admin-costume-upload-box">
                    <ImagePlus size={28} />

                    <strong>Upload multiple costume photos</strong>

                    <span>
                      Select front, back, side, close-up and accessory photos.
                    </span>

                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                    />
                  </div>

                  <small>
                    Each image must be smaller than 8 MB.
                    Images are resized and compressed before saving.
                  </small>

                  {uploadingImages && (
                    <p className="admin-costume-upload-status">
                      Processing images...
                    </p>
                  )}

                  {/* Uploaded Image Gallery */}
                  {formData.images.length > 0 && (
                    <div className="admin-costume-upload-gallery">

                      {formData.images.map((image, index) => (
                        <div
                          className={
                            formData.mainImageIndex === index
                              ? "admin-costume-upload-item main-selected"
                              : "admin-costume-upload-item"
                          }
                          key={`${index}-${image.slice(0, 25)}`}
                        >

                          <img
                            src={image}
                            alt={`Costume view ${index + 1}`}
                          />

                          {formData.mainImageIndex === index && (
                            <span className="admin-costume-main-label">
                              Main Photo
                            </span>
                          )}

                          <div className="admin-costume-upload-actions">

                            <button
                              type="button"
                              onClick={() => handleSetMainImage(index)}
                              title="Set as main photo"
                              className="admin-costume-main-btn"
                            >
                              <Star size={15} />
                              Main
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              title="Remove photo"
                              className="admin-costume-image-delete-btn"
                            >
                              <Trash2 size={15} />
                            </button>

                          </div>
                        </div>
                      ))}

                    </div>
                  )}

                </div>

                <div className="admin-costume-form-field admin-costume-full-width">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Enter costume description"
                    rows="3"
                  />
                </div>

              </div>

              {/* Costume Combos */}
              <section className="admin-costume-combos-section">
                <div className="admin-costume-combos-heading">
                  <div>
                    <h3>
                      <Layers size={18} />
                      Costume Combos
                    </h3>
                    <p>
                      Create rental packages that include this costume
                      and selected accessories.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="admin-costume-add-combo-btn"
                    onClick={handleAddCombo}
                    disabled={!formData.isRentAvailable}
                    title={
                      !formData.isRentAvailable
                        ? "Enable costume rental to create combos"
                        : "Add a combo"
                    }
                  >
                    <Plus size={16} />
                    Add Combo
                  </button>
                </div>

                {!formData.isRentAvailable && (
                  <p className="admin-costume-combo-notice">
                    Enable "Available for Rent" to configure rental combos.
                    Existing combos will be preserved.
                  </p>
                )}

                {formData.isRentAvailable && accessories.length === 0 && (
                  <p className="admin-costume-combo-notice">
                    No accessories found. Add accessories in Inventory
                    Management before creating combos.
                  </p>
                )}

                {formData.combos.length === 0 ? (
                  <div className="admin-costume-no-combos">
                    <Layers size={24} />
                    <span>No combos added for this costume.</span>
                    <small>
                      You can add options such as Basic and Complete.
                    </small>
                  </div>
                ) : (
                  <div className="admin-costume-combo-list">
                    {formData.combos.map((combo, index) => (
                      <div
                        className="admin-costume-combo-card"
                        key={combo.id}
                      >
                        <div className="admin-costume-combo-card-header">
                          <h4>Combo {index + 1}</h4>

                          <button
                            type="button"
                            className="admin-costume-remove-combo-btn"
                            onClick={() => handleRemoveCombo(combo.id)}
                            title="Remove combo"
                          >
                            <Trash2 size={15} />
                            Remove
                          </button>
                        </div>

                        <div className="admin-costume-combo-fields">
                          <div className="admin-costume-form-field">
                            <label>Combo Name *</label>
                            <input
                              type="text"
                              value={combo.name}
                              onChange={(event) =>
                                handleComboChange(
                                  combo.id,
                                  "name",
                                  event.target.value
                                )
                              }
                              placeholder="e.g. Basic or Complete"
                            />
                          </div>

                          <div className="admin-costume-form-field">
                            <label>Combo Rental Price (₹) *</label>
                            <input
                              type="number"
                              min="1"
                              value={combo.rentalPrice}
                              onChange={(event) =>
                                handleComboChange(
                                  combo.id,
                                  "rentalPrice",
                                  event.target.value
                                )
                              }
                              placeholder="e.g. 550"
                            />
                          </div>
                        </div>

                        <div className="admin-costume-form-field admin-costume-combo-accessories">
                          <label>Included Accessories *</label>

                          {accessories.length > 0 ? (
                            <div className="admin-costume-accessory-options">
                              {accessories.map((accessory) => {
                                const accessoryId = String(accessory.id);
                                const isSelected =
                                  combo.accessoryIds
                                    .map(String)
                                    .includes(accessoryId);

                                const canBeRented =
                                  Boolean(accessory.isRentAvailable);

                                return (
                                  <label
                                    key={accessory.id}
                                    className={
                                      isSelected
                                        ? "admin-costume-accessory-option selected"
                                        : "admin-costume-accessory-option"
                                    }
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      disabled={
                                        !canBeRented && !isSelected
                                      }
                                      onChange={(event) =>
                                        handleComboAccessoryChange(
                                          combo.id,
                                          accessory.id,
                                          event.target.checked
                                        )
                                      }
                                    />

                                    {accessory.image ||
                                    accessory.images?.[0] ? (
                                      <img
                                        src={
                                          accessory.image ||
                                          accessory.images?.[0]
                                        }
                                        alt={accessory.name}
                                      />
                                    ) : (
                                      <span className="admin-costume-accessory-placeholder">
                                        <Package size={17} />
                                      </span>
                                    )}

                                    <span className="admin-costume-accessory-info">
                                      <strong>{accessory.name}</strong>
                                      <small>
                                        {canBeRented
                                          ? `Available stock: ${Number(
                                              accessory.availableStock ?? 0
                                            )}`
                                          : "Not available for rent"}
                                      </small>
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="admin-costume-combo-notice">
                              Add accessories first to select them here.
                            </p>
                          )}

                          <small>
                            Select the accessories included in this combo.
                            Accessories are included in the combo price and
                            will not be charged as separate cart items.
                          </small>
                        </div>

                        <div className="admin-costume-combo-price-note">
                          <IndianRupee size={17} />
                          <span>
                            Refundable deposit:
                            <strong>
                              {" "}
                              {formatPrice(combo.rentalPrice)}
                            </strong>
                            {" "} (same as combo rental price)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="admin-costume-combo-policy">
                  Combo pricing is entered manually. The refundable deposit
                  for a combo is equal to its full rental price, including
                  the selected accessories.
                </p>
              </section>

              {/* Availability */}
              <div className="admin-costume-availability-options">

                <label>
                  <input
                    type="checkbox"
                    name="isRentAvailable"
                    checked={formData.isRentAvailable}
                    onChange={handleInputChange}
                  />
                  Available for Rent
                </label>

                <label>
                  <input
                    type="checkbox"
                    name="isSaleAvailable"
                    checked={formData.isSaleAvailable}
                    onChange={handleInputChange}
                  />
                  Available for Buy
                </label>

              </div>

              {/* Modal Actions */}
              <div className="admin-costume-modal-actions">

                <button
                  type="button"
                  className="admin-costume-cancel-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-costume-save-btn"
                  disabled={uploadingImages}
                >
                  {uploadingImages
                    ? "Please Wait..."
                    : editingId !== null
                      ? "Update Costume"
                      : "Save Costume"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Costumes;
