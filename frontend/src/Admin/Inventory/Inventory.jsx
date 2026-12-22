
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  CheckCircle,
  ClipboardList,
  Package,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldAlert,
  Warehouse,
  X,
} from "lucide-react";

import { getCostumes } from "../../services/costumeService";
import {
  getInventorySummary,
  getLowStockItems,
  adjustCostumeStock,
} from "../../services/inventoryService";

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

const getCategoryName = (costume) => {
  if (typeof costume.category === "object") {
    return costume.category?.name || "Uncategorized";
  }

  return (
    costume.categoryName ||
    costume.category ||
    "Uncategorized"
  );
};

const getCostumeImage = (costume) =>
  costume.image || costume.images?.[0] || "";

const getStockValue = (costume, field) => {
  if (field === "availableStock") {
    return Number(
      costume.availableStock ?? costume.availableQuantity ?? 0
    );
  }

  return Number(costume[field] ?? 0);
};

const Inventory = () => {
  const [costumes, setCostumes] = useState([]);
  const [summary, setSummary] = useState({
    totalCostumes: 0,
    totalStock: 0,
    availableStock: 0,
    reservedStock: 0,
    rentedStock: 0,
    damagedStock: 0,
    missingStock: 0,
  });

  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");

  const [showAdjustmentModal, setShowAdjustmentModal] =
    useState(false);

  const [selectedCostume, setSelectedCostume] = useState(null);
  const [adjustmentType, setAdjustmentType] = useState("add");
  const [adjustmentQuantity, setAdjustmentQuantity] = useState("1");
  const [adjustmentError, setAdjustmentError] = useState("");
  const [savingAdjustment, setSavingAdjustment] = useState(false);

  const loadInventory = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setPageError("");

      const [
        costumeData,
        inventorySummary,
        lowStockData,
      ] = await Promise.all([
        getCostumes(),
        getInventorySummary(),
        getLowStockItems(LOW_STOCK_THRESHOLD),
      ]);

      setCostumes(Array.isArray(costumeData) ? costumeData : []);
      setSummary(inventorySummary);
      setLowStockItems(
        Array.isArray(lowStockData) ? lowStockData : []
      );
    } catch (error) {
      console.error("Failed to load inventory:", error);
      setPageError(
        error.message || "Unable to load inventory. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const filteredCostumes = useMemo(() => {
    return costumes.filter((costume) => {
      const name = String(costume.name || "").toLowerCase();
      const category = getCategoryName(costume).toLowerCase();
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        !search ||
        name.includes(search) ||
        category.includes(search);

      const available = getStockValue(costume, "availableStock");
      const matchesFilter =
        filter === "all" ||
        (filter === "low" &&
          available <= LOW_STOCK_THRESHOLD) ||
        (filter === "available" && available > LOW_STOCK_THRESHOLD) ||
        (filter === "out" && available === 0);

      return matchesSearch && matchesFilter;
    });
  }, [costumes, searchTerm, filter]);

  const openAdjustmentModal = (costume) => {
    setSelectedCostume(costume);
    setAdjustmentType("add");
    setAdjustmentQuantity("1");
    setAdjustmentError("");
    setShowAdjustmentModal(true);
  };

  const closeAdjustmentModal = () => {
    if (savingAdjustment) return;

    setShowAdjustmentModal(false);
    setSelectedCostume(null);
    setAdjustmentError("");
  };

  const handleAdjustmentSubmit = async (event) => {
    event.preventDefault();

    if (!selectedCostume) return;

    const quantity = Number(adjustmentQuantity);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setAdjustmentError("Enter a valid positive whole number.");
      return;
    }

    try {
      setSavingAdjustment(true);
      setAdjustmentError("");

      await adjustCostumeStock(selectedCostume.id, {
        type: adjustmentType,
        quantity,
      });

      setShowAdjustmentModal(false);
      setSelectedCostume(null);

      await loadInventory(false);
    } catch (error) {
      console.error("Stock adjustment failed:", error);
      setAdjustmentError(
        error.message || "Unable to update stock."
      );
    } finally {
      setSavingAdjustment(false);
    }
  };

  const getAdjustmentDescription = () => {
    const descriptions = {
      add: "New pieces will be added to both total stock and available stock.",
      remove: "Pieces will be permanently removed from available stock.",
      damage: "Pieces will move from available stock to damaged stock.",
      mark_missing: "Pieces will move from available stock to missing stock.",
      restore_damaged: "Pieces will move from damaged stock to available stock.",
      restore_missing: "Pieces will move from missing stock to available stock.",
    };

    return descriptions[adjustmentType];
  };

  const statCards = [
    {
      title: "Total Costumes",
      value: summary.totalCostumes,
      description: "Different costume designs",
      icon: Package,
      color: "purple",
    },
    {
      title: "Total Physical Stock",
      value: summary.totalStock,
      description: "Total pieces owned",
      icon: Warehouse,
      color: "blue",
    },
    {
      title: "Available Stock",
      value: summary.availableStock,
      description: "Ready for new bookings",
      icon: PackageCheck,
      color: "green",
    },
    {
      title: "Reserved Stock",
      value: summary.reservedStock,
      description: "Allocated to confirmed bookings",
      icon: ClipboardList,
      color: "orange",
    },
    {
      title: "Rented Stock",
      value: summary.rentedStock,
      description: "Currently handed over",
      icon: ArrowUpFromLine,
      color: "cyan",
    },
    {
      title: "Damaged / Missing",
      value: summary.damagedStock + summary.missingStock,
      description: `${summary.damagedStock} damaged · ${summary.missingStock} missing`,
      icon: ShieldAlert,
      color: "red",
    },
  ];

  return (
    <div className="inventory-page">
      <div className="inventory-header">
        <div>
          <span className="inventory-eyebrow">
            ADMINISTRATION
          </span>
          <h1>Inventory Management</h1>
          <p>
            Monitor costume quantities and manage your physical stock.
          </p>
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
          <button
            type="button"
            onClick={() => loadInventory()}
          >
            Retry
          </button>
        </div>
      )}

      <section className="inventory-stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              className="inventory-stat-card"
              key={card.title}
            >
              <div className={`inventory-stat-icon ${card.color}`}>
                <Icon size={21} />
              </div>

              <div className="inventory-stat-content">
                <span>{card.title}</span>
                <strong>
                  {loading ? "—" : card.value.toLocaleString("en-IN")}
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
              Costumes with {LOW_STOCK_THRESHOLD} or fewer available pieces.
            </p>
          </div>

          <span className="inventory-alert-count">
            {loading ? "—" : lowStockItems.length} items
          </span>
        </div>

        {!loading && lowStockItems.length === 0 ? (
          <div className="inventory-empty-alert">
            <CheckCircle size={20} />
            <span>No low-stock costumes right now.</span>
          </div>
        ) : (
          <div className="inventory-low-stock-list">
            {lowStockItems.slice(0, 5).map((costume) => (
              <div
                className="inventory-low-stock-item"
                key={costume.id}
              >
                <div className="inventory-low-stock-info">
                  <strong>{costume.name}</strong>
                  <span>{getCategoryName(costume)}</span>
                </div>

                <span className="inventory-low-stock-quantity">
                  {getStockValue(costume, "availableStock")} available
                </span>

                <button
                  type="button"
                  onClick={() => openAdjustmentModal(costume)}
                >
                  Adjust
                </button>
              </div>
            ))}

            {!loading && lowStockItems.length > 5 && (
              <p className="inventory-more-alerts">
                + {lowStockItems.length - 5} more low-stock costumes.
                View them in the inventory table below.
              </p>
            )}

            {loading && (
              <p className="inventory-loading-text">
                Loading low-stock items...
              </p>
            )}
          </div>
        )}
      </section>

      <section className="inventory-table-section">
        <div className="inventory-table-header">
          <div>
            <h2>Costume Stock</h2>
            <p>
              View and manage stock quantities for each costume.
            </p>
          </div>
        </div>

        <div className="inventory-toolbar">
          <div className="inventory-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search costume or category..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            className="inventory-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All costumes</option>
            <option value="low">Low stock</option>
            <option value="available">Available stock above 5</option>
            <option value="out">Out of stock</option>
          </select>
        </div>

        <div className="inventory-table-wrapper">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Costume</th>
                <th>Category</th>
                <th>Total</th>
                <th>Available</th>
                <th>Reserved</th>
                <th>Rented</th>
                <th>Damaged</th>
                <th>Missing</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="inventory-table-message">
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredCostumes.length === 0 ? (
                <tr>
                  <td colSpan="9" className="inventory-table-message">
                    No costumes found.
                  </td>
                </tr>
              ) : (
                filteredCostumes.map((costume) => {
                  const available = getStockValue(
                    costume,
                    "availableStock"
                  );

                  const isLowStock =
                    available <= LOW_STOCK_THRESHOLD;

                  return (
                    <tr key={costume.id}>
                      <td>
                        <div className="inventory-costume-cell">
                          {getCostumeImage(costume) ? (
                            <img
                              src={getCostumeImage(costume)}
                              alt={costume.name}
                            />
                          ) : (
                            <div className="inventory-no-image">
                              <Package size={19} />
                            </div>
                          )}

                          <div>
                            <strong>{costume.name}</strong>
                            <small>ID: {costume.id}</small>
                          </div>
                        </div>
                      </td>

                      <td>{getCategoryName(costume)}</td>

                      <td>
                        <strong>
                          {getStockValue(costume, "totalStock")}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={`inventory-available-value ${
                            isLowStock ? "low" : ""
                          }`}
                        >
                          {available}
                          {isLowStock && (
                            <AlertTriangle size={13} />
                          )}
                        </span>
                      </td>

                      <td>
                        {getStockValue(costume, "reservedStock")}
                      </td>
                      <td>
                        {getStockValue(costume, "rentedStock")}
                      </td>
                      <td>
                        {getStockValue(costume, "damagedStock")}
                      </td>
                      <td>
                        {getStockValue(costume, "missingStock")}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="inventory-adjust-btn"
                          onClick={() => openAdjustmentModal(costume)}
                        >
                          Adjust Stock
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="inventory-table-footer">
          Showing {loading ? 0 : filteredCostumes.length} of{" "}
          {costumes.length} costumes
        </div>
      </section>

      {showAdjustmentModal && selectedCostume && (
        <div
          className="inventory-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAdjustmentModal();
            }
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
              {getCostumeImage(selectedCostume) ? (
                <img
                  src={getCostumeImage(selectedCostume)}
                  alt={selectedCostume.name}
                />
              ) : (
                <div className="inventory-no-image">
                  <Package size={20} />
                </div>
              )}

              <div>
                <strong>{selectedCostume.name}</strong>
                <span>{getCategoryName(selectedCostume)}</span>
              </div>
            </div>

            <div className="inventory-current-stock">
              <div>
                <span>Total</span>
                <strong>
                  {getStockValue(selectedCostume, "totalStock")}
                </strong>
              </div>
              <div>
                <span>Available</span>
                <strong>
                  {getStockValue(selectedCostume, "availableStock")}
                </strong>
              </div>
              <div>
                <span>Damaged</span>
                <strong>
                  {getStockValue(selectedCostume, "damagedStock")}
                </strong>
              </div>
              <div>
                <span>Missing</span>
                <strong>
                  {getStockValue(selectedCostume, "missingStock")}
                </strong>
              </div>
            </div>

            <form onSubmit={handleAdjustmentSubmit}>
              <label htmlFor="inventory-adjustment-type">
                Adjustment type
              </label>

              <select
                id="inventory-adjustment-type"
                value={adjustmentType}
                onChange={(event) =>
                  setAdjustmentType(event.target.value)
                }
              >
                {adjustmentOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>

              <label htmlFor="inventory-adjustment-quantity">
                Quantity
              </label>

              <input
                id="inventory-adjustment-quantity"
                type="number"
                min="1"
                step="1"
                value={adjustmentQuantity}
                onChange={(event) =>
                  setAdjustmentQuantity(event.target.value)
                }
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
                  {savingAdjustment
                    ? "Saving..."
                    : "Save Adjustment"}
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
