
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Boxes,
  CheckCircle, ClipboardList, Package, PackageCheck, RefreshCw,
  Search, ShieldAlert, Warehouse, X, Gem, Plus, Pencil,
  Trash2, ImagePlus,
} from "lucide-react";

import { getCostumes } from "../../services/costumeService";
import {
  getInventorySummary,
  getLowStockItems,
  adjustCostumeStock,
} from "../../services/inventoryService";

import {
  getAccessories,
  addAccessory,
  updateAccessory,
  deleteAccessory,
  getAccessoryInventorySummary,
  getLowStockAccessories,
  adjustAccessoryStock,
} from "../../services/accessoryService";

import "./Inventory.css";

const LOW_STOCK_THRESHOLD = 5;

const adjustmentOptions = [
  { value: "add", label: "Add new stock" },
  { value: "remove", label: "Remove available stock" },
  { value: "damage", label: "Mark as damaged" },
  { value: "mark_missing", label: "Mark as missing" },
  { value: "restore_damaged", label: "Restore damaged stock" },
  { value: "restore_missing", label: "Restore missing stock" },
];

const emptyAccessoryForm = {
  name: "",
  category: "",
  description: "",
  sellingPrice: "",
  rentalPrice: "",
  isRentAvailable: true,
  isBuyAvailable: true,
  initialStock: "0",
  images: [],
};

const getCategoryName = (item) => {
  if (typeof item.category === "object") {
    return item.category?.name || "Uncategorized";
  }
  return item.categoryName || item.category || "Uncategorized";
};

const getItemImage = (item) => item.image || item.images?.[0] || "";

const getStockValue = (item, field) => {
  if (field === "availableStock") {
    return Number(item.availableStock ?? item.availableQuantity ?? 0);
  }
  return Number(item[field] ?? 0);
};

const readImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });

const Inventory = () => {
  const [activeTab, setActiveTab] = useState("costumes");
  const [costumes, setCostumes] = useState([]);
  const [accessories, setAccessories] = useState([]);

  const [summary, setSummary] = useState({
    totalCostumes: 0, totalStock: 0, availableStock: 0,
    reservedStock: 0, rentedStock: 0, damagedStock: 0, missingStock: 0,
  });

  const [accessorySummary, setAccessorySummary] = useState({
    totalAccessories: 0, totalStock: 0, availableStock: 0,
    reservedStock: 0, rentedStock: 0, damagedStock: 0, missingStock: 0,
  });

  const [lowStockItems, setLowStockItems] = useState([]);
  const [lowStockAccessories, setLowStockAccessories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");

  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [adjustmentType, setAdjustmentType] = useState("add");
  const [adjustmentQuantity, setAdjustmentQuantity] = useState("1");
  const [adjustmentError, setAdjustmentError] = useState("");
  const [savingAdjustment, setSavingAdjustment] = useState(false);

  // Accessory form state
  const [showAccessoryModal, setShowAccessoryModal] = useState(false);
  const [editingAccessory, setEditingAccessory] = useState(null);
  const [accessoryForm, setAccessoryForm] = useState(emptyAccessoryForm);
  const [accessoryImages, setAccessoryImages] = useState([]);
  const [accessoryError, setAccessoryError] = useState("");
  const [savingAccessory, setSavingAccessory] = useState(false);

  const loadInventory = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      else setRefreshing(true);

      setPageError("");

      const [
        costumeData,
        inventorySummary,
        lowStockData,
        accessoryData,
        accessoryInventorySummary,
        lowAccessoryData,
      ] = await Promise.all([
        getCostumes(),
        getInventorySummary(),
        getLowStockItems(LOW_STOCK_THRESHOLD),
        getAccessories(),
        getAccessoryInventorySummary(),
        getLowStockAccessories(),
      ]);

      setCostumes(Array.isArray(costumeData) ? costumeData : []);
      setSummary(inventorySummary);
      setLowStockItems(Array.isArray(lowStockData) ? lowStockData : []);
      setAccessories(Array.isArray(accessoryData) ? accessoryData : []);
      setAccessorySummary(accessoryInventorySummary);
      setLowStockAccessories(
        Array.isArray(lowAccessoryData) ? lowAccessoryData : []
      );
    } catch (error) {
      console.error("Failed to load inventory:", error);
      setPageError(error.message || "Unable to load inventory.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();

    const handleUpdate = () => loadInventory(false);

    window.addEventListener("kamdhenu-costumes-updated", handleUpdate);
    window.addEventListener("kamdhenu-accessories-updated", handleUpdate);

    return () => {
      window.removeEventListener("kamdhenu-costumes-updated", handleUpdate);
      window.removeEventListener("kamdhenu-accessories-updated", handleUpdate);
    };
  }, [loadInventory]);

  const currentItems = activeTab === "costumes" ? costumes : accessories;
  const currentLowStock =
    activeTab === "costumes" ? lowStockItems : lowStockAccessories;
  const currentSummary =
    activeTab === "costumes" ? summary : accessorySummary;

  const filteredItems = useMemo(() => {
    return currentItems.filter((item) => {
      const name = String(item.name || "").toLowerCase();
      const category = getCategoryName(item).toLowerCase();
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        !search || name.includes(search) || category.includes(search);

      const available = getStockValue(item, "availableStock");

      const matchesFilter =
        filter === "all" ||
        (filter === "low" && available <= LOW_STOCK_THRESHOLD) ||
        (filter === "available" && available > LOW_STOCK_THRESHOLD) ||
        (filter === "out" && available === 0);

      return matchesSearch && matchesFilter;
    });
  }, [currentItems, searchTerm, filter]);

  // ---------------- ACCESSORY FORM ----------------

  const openAddAccessory = () => {
    setEditingAccessory(null);
    setAccessoryForm(emptyAccessoryForm);
    setAccessoryImages([]);
    setAccessoryError("");
    setShowAccessoryModal(true);
  };

  const openEditAccessory = (accessory) => {
    setEditingAccessory(accessory);

    setAccessoryForm({
      name: accessory.name || "",
      category: getCategoryName(accessory) === "Uncategorized"
        ? ""
        : getCategoryName(accessory),
      description: accessory.description || "",
      sellingPrice: accessory.sellingPrice ?? "",
      rentalPrice: accessory.rentalPrice ?? "",
      isRentAvailable: accessory.isRentAvailable ?? true,
      isBuyAvailable: accessory.isBuyAvailable ?? true,
      initialStock: "0",
      images: accessory.images || (accessory.image ? [accessory.image] : []),
    });

    setAccessoryImages(
      accessory.images || (accessory.image ? [accessory.image] : [])
    );

    setAccessoryError("");
    setShowAccessoryModal(true);
  };

  const closeAccessoryModal = () => {
    if (savingAccessory) return;
    setShowAccessoryModal(false);
    setEditingAccessory(null);
    setAccessoryImages([]);
    setAccessoryError("");
  };

  const handleAccessoryImageChange = async (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    try {
      const newImages = await Promise.all(files.map(readImage));

      setAccessoryImages((previous) => [...previous, ...newImages]);
      setAccessoryError("");
    } catch (error) {
      setAccessoryError(error.message);
    }

    event.target.value = "";
  };

  const removeAccessoryImage = (index) => {
    setAccessoryImages((previous) =>
      previous.filter((_, imageIndex) => imageIndex !== index)
    );
  };

  const handleAccessorySubmit = async (event) => {
    event.preventDefault();

    const sellingPrice =
      accessoryForm.sellingPrice === ""
        ? null
        : Number(accessoryForm.sellingPrice);

    const rentalPrice =
      accessoryForm.rentalPrice === ""
        ? null
        : Number(accessoryForm.rentalPrice);

    const initialStock = Number(accessoryForm.initialStock);

    if (!accessoryForm.name.trim() || !accessoryForm.category.trim()) {
      setAccessoryError("Accessory name and category are required.");
      return;
    }

    if (
      (sellingPrice !== null &&
        (!Number.isFinite(sellingPrice) || sellingPrice < 0)) ||
      (rentalPrice !== null &&
        (!Number.isFinite(rentalPrice) || rentalPrice < 0))
    ) {
      setAccessoryError("Enter valid non-negative prices.");
      return;
    }

    if (
      !editingAccessory &&
      (!Number.isInteger(initialStock) || initialStock < 0)
    ) {
      setAccessoryError("Initial stock must be a non-negative whole number.");
      return;
    }

    if (!accessoryForm.isRentAvailable && !accessoryForm.isBuyAvailable) {
      setAccessoryError("Enable at least one option: Rent or Buy.");
      return;
    }

    try {
      setSavingAccessory(true);
      setAccessoryError("");

      const payload = {
        name: accessoryForm.name.trim(),
        category: accessoryForm.category.trim(),
        description: accessoryForm.description.trim(),
        sellingPrice,
        rentalPrice,
        isRentAvailable: accessoryForm.isRentAvailable,
        isBuyAvailable: accessoryForm.isBuyAvailable,
        images: accessoryImages,
        image: accessoryImages[0] || "",
      };

      if (editingAccessory) {
        await updateAccessory(editingAccessory.id, payload);
      } else {
        await addAccessory({
          ...payload,
          totalStock: initialStock,
        });
      }

      setShowAccessoryModal(false);
      setEditingAccessory(null);
      setAccessoryImages([]);
      await loadInventory(false);
    } catch (error) {
      console.error("Accessory save failed:", error);
      setAccessoryError(error.message || "Unable to save accessory.");
    } finally {
      setSavingAccessory(false);
    }
  };

  const handleDeleteAccessory = async (accessory) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${accessory.name}"?`
    );

    if (!confirmed) return;

    try {
      await deleteAccessory(accessory.id);
      await loadInventory(false);
    } catch (error) {
      window.alert(error.message || "Unable to delete accessory.");
    }
  };

  // ---------------- STOCK ADJUSTMENT ----------------

  const openAdjustmentModal = (item) => {
    setSelectedItem(item);
    setAdjustmentType("add");
    setAdjustmentQuantity("1");
    setAdjustmentError("");
    setShowAdjustmentModal(true);
  };

  const closeAdjustmentModal = () => {
    if (savingAdjustment) return;
    setShowAdjustmentModal(false);
    setSelectedItem(null);
    setAdjustmentError("");
  };

  const handleAdjustmentSubmit = async (event) => {
    event.preventDefault();
    if (!selectedItem) return;

    const quantity = Number(adjustmentQuantity);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setAdjustmentError("Enter a valid positive whole number.");
      return;
    }

    try {
      setSavingAdjustment(true);
      setAdjustmentError("");

      if (activeTab === "costumes") {
        await adjustCostumeStock(selectedItem.id, {
          type: adjustmentType,
          quantity,
        });
      } else {
        await adjustAccessoryStock(selectedItem.id, {
          type: adjustmentType,
          quantity,
        });
      }

      setShowAdjustmentModal(false);
      setSelectedItem(null);
      await loadInventory(false);
    } catch (error) {
      setAdjustmentError(error.message || "Unable to update stock.");
    } finally {
      setSavingAdjustment(false);
    }
  };

  const getAdjustmentDescription = () => {
    const descriptions = {
      add: "New pieces will be added to total and available stock.",
      remove: "Pieces will be permanently removed from available stock.",
      damage: "Pieces will move from available stock to damaged stock.",
      mark_missing: "Pieces will move from available stock to missing stock.",
      restore_damaged: "Pieces will move from damaged to available stock.",
      restore_missing: "Pieces will move from missing to available stock.",
    };
    return descriptions[adjustmentType];
  };

  const statCards = [
    {
      title: activeTab === "costumes"
        ? "Total Costume Designs"
        : "Total Accessory Designs",
      value: activeTab === "costumes"
        ? summary.totalCostumes
        : accessorySummary.totalAccessories,
      description: "Different inventory items",
      icon: Package,
      color: "purple",
    },
    {
      title: "Total Physical Stock",
      value: currentSummary.totalStock,
      description: "Total pieces owned",
      icon: Warehouse,
      color: "blue",
    },
    {
      title: "Available Stock",
      value: currentSummary.availableStock,
      description: "Ready for new bookings",
      icon: PackageCheck,
      color: "green",
    },
    {
      title: "Reserved Stock",
      value: currentSummary.reservedStock,
      description: "Allocated to confirmed bookings",
      icon: ClipboardList,
      color: "orange",
    },
    {
      title: "Rented Stock",
      value: currentSummary.rentedStock,
      description: "Currently handed over",
      icon: ArrowUpFromLine,
      color: "cyan",
    },
    {
      title: "Damaged Stock",
      value: currentSummary.damagedStock,
      description: "Pieces requiring repair or inspection",
      icon: ShieldAlert,
      color: "red",
    },
    {
      title: "Missing Stock",
      value: currentSummary.missingStock,
      description: "Pieces not returned or currently unaccounted for",
      icon: AlertTriangle,
      color: "orange",
    },
  ];

  return (
    <div className="inventory-page">
      <div className="inventory-header">
        <div>
          <span className="inventory-eyebrow">ADMINISTRATION</span>
          <h1>Inventory Management</h1>
          <p>Manage costume and accessory quantities and monitor physical stock.</p>
        </div>

        <button
          className="inventory-refresh-btn"
          onClick={() => loadInventory(false)}
          disabled={loading || refreshing}
          type="button"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "inventory-spinning" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {pageError && (
        <div className="inventory-error">
          <AlertTriangle size={18} />
          <span>{pageError}</span>
          <button type="button" onClick={() => loadInventory()}>
            Retry
          </button>
        </div>
      )}

      <div className="inventory-tabs">
        <button
          type="button"
          className={`inventory-tab ${activeTab === "costumes" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("costumes");
            setSearchTerm("");
            setFilter("all");
          }}
        >
          <Package size={18} />
          Costumes
          <span>{costumes.length}</span>
        </button>

        <button
          type="button"
          className={`inventory-tab ${activeTab === "accessories" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("accessories");
            setSearchTerm("");
            setFilter("all");
          }}
        >
          <Gem size={18} />
          Accessories
          <span>{accessories.length}</span>
        </button>
      </div>

      <section className="inventory-stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="inventory-stat-card" key={card.title}>
              <div className={`inventory-stat-icon ${card.color}`}>
                <Icon size={21} />
              </div>
              <div className="inventory-stat-content">
                <span>{card.title}</span>
                <strong>
                  {loading ? "—" : Number(card.value || 0).toLocaleString("en-IN")}
                </strong>
                <small>{card.description}</small>
              </div>
            </div>
          );
        })}
      </section>

      <section className="inventory-alert-section">
        <div className="inventory-section-heading">
          <div className="inventory-heading-icon warning">
            <AlertTriangle size={19} />
          </div>
          <div>
            <h2>Low Stock Alerts</h2>
            <p>
              {activeTab === "costumes" ? "Costumes" : "Accessories"} with{" "}
              {LOW_STOCK_THRESHOLD} or fewer available pieces.
            </p>
          </div>
          <span className="inventory-alert-count">
            {loading ? "—" : currentLowStock.length} items
          </span>
        </div>

        {!loading && currentLowStock.length === 0 ? (
          <div className="inventory-empty-alert">
            <CheckCircle size={20} />
            <span>No low-stock items right now.</span>
          </div>
        ) : (
          <div className="inventory-low-stock-list">
            {currentLowStock.slice(0, 5).map((item) => (
              <div className="inventory-low-stock-item" key={item.id}>
                <div className="inventory-low-stock-info">
                  <strong>{item.name}</strong>
                  <span>{getCategoryName(item)}</span>
                </div>
                <span className="inventory-low-stock-quantity">
                  {getStockValue(item, "availableStock")} available
                </span>
                <button type="button" onClick={() => openAdjustmentModal(item)}>
                  Adjust
                </button>
              </div>
            ))}
            {loading && (
              <p className="inventory-loading-text">Loading low-stock items...</p>
            )}
          </div>
        )}
      </section>

      <section className="inventory-table-section">
        <div className="inventory-table-header inventory-table-header-actions">
          <div>
            <h2>
              {activeTab === "costumes" ? "Costume Stock" : "Accessory Stock"}
            </h2>
            <p>
              View and manage stock quantities for each{" "}
              {activeTab === "costumes" ? "costume" : "accessory"}.
            </p>
          </div>

          {activeTab === "accessories" && (
            <button
              type="button"
              className="inventory-add-accessory-btn"
              onClick={openAddAccessory}
            >
              <Plus size={17} />
              Add Accessory
            </button>
          )}
        </div>

        <div className="inventory-toolbar">
          <div className="inventory-search">
            <Search size={18} />
            <input
              type="text"
              placeholder={`Search ${activeTab === "costumes" ? "costume" : "accessory"} or category...`}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            className="inventory-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All items</option>
            <option value="low">Low stock</option>
            <option value="available">Available stock above 5</option>
            <option value="out">Out of stock</option>
          </select>
        </div>

        <div className="inventory-table-wrapper">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>{activeTab === "costumes" ? "Costume" : "Accessory"}</th>
                <th>Category</th>
                <th>Total</th>
                <th>Available</th>
                <th>Reserved</th>
                <th>Rented</th>
                <th>Damaged</th>
                <th>Missing</th>
                {activeTab === "accessories" && (
                  <>
                    <th>Buy Price</th>
                    <th>Rent Price</th>
                  </>
                )}
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={activeTab === "accessories" ? 11 : 9}
                    className="inventory-table-message"
                  >
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeTab === "accessories" ? 11 : 9}
                    className="inventory-table-message"
                  >
                    {activeTab === "accessories"
                      ? "No accessories found. Click Add Accessory to create one."
                      : "No costumes found."}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const available = getStockValue(item, "availableStock");
                  const isLowStock = available <= LOW_STOCK_THRESHOLD;

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="inventory-costume-cell">
                          {getItemImage(item) ? (
                            <img src={getItemImage(item)} alt={item.name} />
                          ) : (
                            <div className="inventory-no-image">
                              {activeTab === "costumes" ? (
                                <Package size={19} />
                              ) : (
                                <Gem size={19} />
                              )}
                            </div>
                          )}
                          <div>
                            <strong>{item.name}</strong>
                            <small>ID: {item.id}</small>
                          </div>
                        </div>
                      </td>

                      <td>{getCategoryName(item)}</td>
                      <td><strong>{getStockValue(item, "totalStock")}</strong></td>
                      <td>
                        <span className={`inventory-available-value ${isLowStock ? "low" : ""}`}>
                          {available}
                          {isLowStock && <AlertTriangle size={13} />}
                        </span>
                      </td>
                      <td>{getStockValue(item, "reservedStock")}</td>
                      <td>{getStockValue(item, "rentedStock")}</td>
                      <td>{getStockValue(item, "damagedStock")}</td>
                      <td>{getStockValue(item, "missingStock")}</td>

                      {activeTab === "accessories" && (
                        <>
                          <td>
                            {item.sellingPrice != null
                              ? `₹${Number(item.sellingPrice).toLocaleString("en-IN")}`
                              : "—"}
                          </td>
                          <td>
                            {item.rentalPrice != null
                              ? `₹${Number(item.rentalPrice).toLocaleString("en-IN")}`
                              : "—"}
                          </td>
                        </>
                      )}

                      <td>
                        <div className="inventory-action-buttons">
                          <button
                            type="button"
                            className="inventory-adjust-btn"
                            onClick={() => openAdjustmentModal(item)}
                          >
                            Adjust Stock
                          </button>

                          {activeTab === "accessories" && (
                            <>
                              <button
                                type="button"
                                className="inventory-icon-action edit"
                                title="Edit accessory"
                                onClick={() => openEditAccessory(item)}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="inventory-icon-action delete"
                                title="Delete accessory"
                                onClick={() => handleDeleteAccessory(item)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="inventory-table-footer">
          Showing {loading ? 0 : filteredItems.length} of {currentItems.length}{" "}
          {activeTab === "costumes" ? "costumes" : "accessories"}
        </div>
      </section>

      {/* ADD / EDIT ACCESSORY MODAL */}
      {showAccessoryModal && (
        <div
          className="inventory-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAccessoryModal();
          }}
        >
          <div
            className="inventory-accessory-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="accessory-modal-title"
          >
            <div className="inventory-modal-header">
              <div>
                <span>ACCESSORY MANAGEMENT</span>
                <h2 id="accessory-modal-title">
                  {editingAccessory ? "Edit Accessory" : "Add New Accessory"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeAccessoryModal}
                disabled={savingAccessory}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleAccessorySubmit}>
              <label>Accessory Name *</label>
              <input
                type="text"
                value={accessoryForm.name}
                onChange={(event) =>
                  setAccessoryForm({ ...accessoryForm, name: event.target.value })
                }
                placeholder="e.g. Shivaji Maharaj Crown"
                required
              />

              <label>Category *</label>
              <input
                type="text"
                value={accessoryForm.category}
                onChange={(event) =>
                  setAccessoryForm({
                    ...accessoryForm,
                    category: event.target.value,
                  })
                }
                placeholder="e.g. Crown, Jewellery, Weapon, Hat"
                required
              />

              <label>Description</label>
              <textarea
                rows="3"
                value={accessoryForm.description}
                onChange={(event) =>
                  setAccessoryForm({
                    ...accessoryForm,
                    description: event.target.value,
                  })
                }
                placeholder="Enter accessory details..."
              />

              <label>Accessory Photos</label>
              <label className="inventory-image-upload">
                <ImagePlus size={19} />
                <span>Choose photos</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAccessoryImageChange}
                />
              </label>

              {accessoryImages.length > 0 && (
                <div className="inventory-accessory-image-grid">
                  {accessoryImages.map((image, index) => (
                    <div key={`${index}-${image.slice(0, 20)}`}>
                      <img src={image} alt={`Accessory ${index + 1}`} />
                      <button
                        type="button"
                        onClick={() => removeAccessoryImage(index)}
                        aria-label="Remove photo"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="inventory-accessory-price-grid">
                <div>
                  <label>Buying Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={accessoryForm.sellingPrice}
                    onChange={(event) =>
                      setAccessoryForm({
                        ...accessoryForm,
                        sellingPrice: event.target.value,
                      })
                    }
                    placeholder="0"
                  />
                </div>

                <div>
                  <label>Rental Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={accessoryForm.rentalPrice}
                    onChange={(event) =>
                      setAccessoryForm({
                        ...accessoryForm,
                        rentalPrice: event.target.value,
                      })
                    }
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="inventory-accessory-options">
                <label>
                  <input
                    type="checkbox"
                    checked={accessoryForm.isRentAvailable}
                    onChange={(event) =>
                      setAccessoryForm({
                        ...accessoryForm,
                        isRentAvailable: event.target.checked,
                      })
                    }
                  />
                  Available for Rent
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={accessoryForm.isBuyAvailable}
                    onChange={(event) =>
                      setAccessoryForm({
                        ...accessoryForm,
                        isBuyAvailable: event.target.checked,
                      })
                    }
                  />
                  Available for Buy
                </label>
              </div>

              {!editingAccessory && (
                <>
                  <label>Initial Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={accessoryForm.initialStock}
                    onChange={(event) =>
                      setAccessoryForm({
                        ...accessoryForm,
                        initialStock: event.target.value,
                      })
                    }
                    required
                  />
                  <small className="inventory-form-hint">
                    This will be saved as total and available stock.
                  </small>
                </>
              )}

              {editingAccessory && (
                <div className="inventory-form-hint inventory-edit-stock-note">
                  Stock is not changed here. Use Adjust Stock in the inventory table.
                </div>
              )}

              {accessoryError && (
                <div className="inventory-adjustment-error">
                  <AlertTriangle size={16} />
                  {accessoryError}
                </div>
              )}

              <div className="inventory-modal-actions">
                <button
                  type="button"
                  className="inventory-cancel-btn"
                  onClick={closeAccessoryModal}
                  disabled={savingAccessory}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inventory-save-btn"
                  disabled={savingAccessory}
                >
                  {savingAccessory
                    ? "Saving..."
                    : editingAccessory
                      ? "Save Changes"
                      : "Add Accessory"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXISTING STOCK ADJUSTMENT MODAL */}
      {showAdjustmentModal && selectedItem && (
        <div
          className="inventory-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAdjustmentModal();
          }}
        >
          <div
            className="inventory-adjustment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-modal-title"
          >
            <div className="inventory-modal-header">
              <div>
                <span>STOCK MANAGEMENT</span>
                <h2 id="inventory-modal-title">Adjust Stock</h2>
              </div>
              <button
                type="button"
                onClick={closeAdjustmentModal}
                disabled={savingAdjustment}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <div className="inventory-selected-costume">
              {getItemImage(selectedItem) ? (
                <img src={getItemImage(selectedItem)} alt={selectedItem.name} />
              ) : (
                <div className="inventory-no-image"><Package size={20} /></div>
              )}
              <div>
                <strong>{selectedItem.name}</strong>
                <span>{getCategoryName(selectedItem)}</span>
              </div>
            </div>

            <div className="inventory-current-stock">
              {["totalStock", "availableStock", "damagedStock", "missingStock"].map(
                (field) => (
                  <div key={field}>
                    <span>
                      {field === "totalStock"
                        ? "Total"
                        : field === "availableStock"
                          ? "Available"
                          : field === "damagedStock"
                            ? "Damaged"
                            : "Missing"}
                    </span>
                    <strong>{getStockValue(selectedItem, field)}</strong>
                  </div>
                )
              )}
            </div>

            <form onSubmit={handleAdjustmentSubmit}>
              <label htmlFor="inventory-adjustment-type">Adjustment type</label>
              <select
                id="inventory-adjustment-type"
                value={adjustmentType}
                onChange={(event) => setAdjustmentType(event.target.value)}
              >
                {adjustmentOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <label htmlFor="inventory-adjustment-quantity">Quantity</label>
              <input
                id="inventory-adjustment-quantity"
                type="number"
                min="1"
                step="1"
                value={adjustmentQuantity}
                onChange={(event) => setAdjustmentQuantity(event.target.value)}
                required
              />

              <div className="inventory-adjustment-note">
                <ArrowDownToLine size={17} />
                <span>{getAdjustmentDescription()}</span>
              </div>

              {adjustmentError && (
                <div className="inventory-adjustment-error">
                  <AlertTriangle size={16} />
                  {adjustmentError}
                </div>
              )}

              <div className="inventory-modal-actions">
                <button
                  type="button"
                  className="inventory-cancel-btn"
                  onClick={closeAdjustmentModal}
                  disabled={savingAdjustment}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inventory-save-btn"
                  disabled={savingAdjustment}
                >
                  {savingAdjustment ? "Saving..." : "Save Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
