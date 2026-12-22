
const CATEGORY_STORAGE_KEY = "kamdhenu-categories";
export const CATEGORIES_UPDATED_EVENT = "kamdhenu-categories-updated";

const defaultCategories = [
  "Historical",
  "Mythological",
  "Traditional",
  "Dance",
  "Fancy Dress",
];

const saveCategories = (categories) => {
  localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(categories));
  window.dispatchEvent(new Event(CATEGORIES_UPDATED_EVENT));
};

export const getCategories = async () => {
  const stored = localStorage.getItem(CATEGORY_STORAGE_KEY);

  if (stored === null) {
    saveCategories(defaultCategories);
    return defaultCategories;
  }

  try {
    const categories = JSON.parse(stored);
    return Array.isArray(categories) ? categories : defaultCategories;
  } catch {
    saveCategories(defaultCategories);
    return defaultCategories;
  }
};

export const addCategory = async (name) => {
  const categories = await getCategories();
  const cleanName = name.trim();

  if (!cleanName) {
    throw new Error("Category name is required.");
  }

  const exists = categories.some(
    (category) => category.toLowerCase() === cleanName.toLowerCase()
  );

  if (exists) {
    throw new Error("This category already exists.");
  }

  const updated = [...categories, cleanName];
  saveCategories(updated);
  return updated;
};

export const updateCategory = async (oldName, newName) => {
  const categories = await getCategories();
  const cleanName = newName.trim();

  if (!cleanName) {
    throw new Error("Category name is required.");
  }

  const exists = categories.some(
    (category) =>
      category.toLowerCase() === cleanName.toLowerCase() &&
      category.toLowerCase() !== oldName.toLowerCase()
  );

  if (exists) {
    throw new Error("This category already exists.");
  }

  const updated = categories.map((category) =>
    category === oldName ? cleanName : category
  );

  saveCategories(updated);
  return updated;
};

export const deleteCategory = async (name) => {
  const categories = await getCategories();
  const updated = categories.filter((category) => category !== name);

  saveCategories(updated);
  return updated;
};
