
import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, Tags } from "lucide-react";
import "./Categories.css";

import {
  getCategories,
  addCategory,
  updateCategory,
  deleteCategory,
  CATEGORIES_UPDATED_EVENT,
} from "../../services/categoryService";

import { getCostumes } from "../../services/costumeService";

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [costumes, setCostumes] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [categoryData, costumeData] = await Promise.all([
        getCategories(),
        getCostumes(),
      ]);

      setCategories(categoryData);
      setCostumes(costumeData);
    } catch (error) {
      console.error("Error loading categories:", error);
      alert("Unable to load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleCategoryUpdate = () => loadData();
    const handleStorageUpdate = () => loadData();

    window.addEventListener(
      CATEGORIES_UPDATED_EVENT,
      handleCategoryUpdate
    );
    window.addEventListener("storage", handleStorageUpdate);

    return () => {
      window.removeEventListener(
        CATEGORIES_UPDATED_EVENT,
        handleCategoryUpdate
      );
      window.removeEventListener("storage", handleStorageUpdate);
    };
  }, []);

  const getCostumeCount = (category) => {
    return costumes.filter(
      (costume) =>
        costume.category?.toLowerCase() === category.toLowerCase()
    ).length;
  };

  const openAddModal = () => {
    setEditingCategory(null);
    setCategoryName("");
    setShowModal(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setCategoryName(category);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setCategoryName("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      if (editingCategory) {
        const usedByCostumes = getCostumeCount(editingCategory);

        if (usedByCostumes > 0) {
          const confirmed = window.confirm(
            `This category is used by ${usedByCostumes} costume(s). ` +
            "Rename it and update those costumes too?"
          );

          if (!confirmed) return;

          // Update the category in the costume records as well.
          const updatedCostumes = costumes.map((costume) =>
            costume.category?.toLowerCase() ===
            editingCategory.toLowerCase()
              ? { ...costume, category: categoryName.trim() }
              : costume
          );

          // Save through the existing costume service.
          const { updateCostume } = await import(
            "../../services/costumeService"
          );

          for (const costume of updatedCostumes) {
            if (
              costume.category?.toLowerCase() ===
              categoryName.trim().toLowerCase()
            ) {
              const original = costumes.find(
                (item) => String(item.id) === String(costume.id)
              );

              if (
                original &&
                original.category?.toLowerCase() ===
                  editingCategory.toLowerCase()
              ) {
                await updateCostume(costume.id, costume);
              }
            }
          }
        }

        await updateCategory(editingCategory, categoryName);
        alert("Category updated successfully.");
      } else {
        await addCategory(categoryName);
        alert("Category added successfully.");
      }

      closeModal();
      await loadData();
    } catch (error) {
      alert(error.message || "Something went wrong.");
    }
  };

  const handleDelete = async (category) => {
    const count = getCostumeCount(category);

    if (count > 0) {
      alert(
        `Cannot delete "${category}" because ${count} costume(s) use it. ` +
        "Move those costumes to another category first."
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${category}"?`
    );

    if (!confirmed) return;

    try {
      await deleteCategory(category);
      await loadData();
      alert("Category deleted successfully.");
    } catch (error) {
      alert(error.message || "Unable to delete category.");
    }
  };

  if (loading) {
    return <div className="admin-categories-page">Loading categories...</div>;
  }

  return (
    <div className="admin-categories-page">
      <div className="admin-categories-header">
        <div>
          <h1>Category Management</h1>
          <p>Manage the categories used to organize your costumes.</p>
        </div>

        <button className="category-add-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add Category
        </button>
      </div>

      <div className="category-summary">
        <div className="category-summary-icon">
          <Tags size={25} />
        </div>
        <div>
          <h2>{categories.length}</h2>
          <p>Total Categories</p>
        </div>
      </div>

      <div className="category-grid">
        {categories.map((category) => (
          <div className="category-card" key={category}>
            <div className="category-card-top">
              <div className="category-icon">
                <Tags size={22} />
              </div>

              <div className="category-actions">
                <button
                  title="Edit category"
                  onClick={() => openEditModal(category)}
                >
                  <Pencil size={17} />
                </button>

                <button
                  title="Delete category"
                  onClick={() => handleDelete(category)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>

            <h3>{category}</h3>
            <p>
              {getCostumeCount(category)}{" "}
              {getCostumeCount(category) === 1 ? "Costume" : "Costumes"}
            </p>
          </div>
        ))}
      </div>

      {categories.length === 0 && (
        <div className="category-empty">
          No categories found. Add your first category.
        </div>
      )}

      {showModal && (
        <div className="category-modal-overlay">
          <div className="category-modal">
            <div className="category-modal-header">
              <h2>
                {editingCategory ? "Edit Category" : "Add Category"}
              </h2>

              <button onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="categoryName">Category Name</label>

              <input
                id="categoryName"
                type="text"
                placeholder="Enter category name"
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                required
                autoFocus
              />

              <div className="category-modal-actions">
                <button type="button" onClick={closeModal}>
                  Cancel
                </button>

                <button type="submit">
                  {editingCategory ? "Save Changes" : "Add Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
