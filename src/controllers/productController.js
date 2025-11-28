
import { products, users } from "../database/memory.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// --- Setup ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MEMORY_FILE = path.join(__dirname, "../database/memory.js");

// --- Helper: Save to File ---
const persistMemory = () => {
  try {
    const content = `export const users = ${JSON.stringify(users, null, 2)};\n\nexport const products = ${JSON.stringify(products, null, 2)};\n`;
    fs.writeFileSync(MEMORY_FILE, content, "utf-8");
  } catch (error) {
    console.error("Failed to persist data:", error);
  }
};

// --- Controller Methods ---

export const createProduct = (req, res) => {
  const { name, price, category } = req.body;

  // 1. Validation: Ensure required fields exist
  if (!name || !price) {
    return res.status(400).json({ message: "Name and Price are required" });
  }

  // 2. Safe ID Generation: Prevents duplicate IDs if a previous item was deleted
  // Finds the highest current ID and adds 1.
  const maxId = products.length > 0 ? Math.max(...products.map(p => p.id)) : 0;

  const newProduct = {
    id: maxId + 1,
    name,
    price: Number(price), // Ensure price is a number
    category: category || "Uncategorized",
  };

  products.push(newProduct);
  persistMemory();
  res.status(201).json({ message: "Product added", product: newProduct });
};

export const getProducts = (req, res) => {
  let result = [...products];

  // Filter by Category
  if (req.query.category) {
    result = result.filter(
      (p) => p.category.toLowerCase() === req.query.category.toLowerCase()
    );
  }

  // Pagination Logic
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 5;
  const start = (page - 1) * limit;
  const end = page * limit;

  const paginatedProducts = result.slice(start, end);

  res.json({
    meta: {
      page,
      limit,
      totalItems: result.length,
      totalPages: Math.ceil(result.length / limit),
    },
    products: paginatedProducts,
  });
};

export const getProductById = (req, res) => {
  const id = Number(req.params.id);
  const product = products.find((p) => p.id === id);
  
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  
  res.json({ product });
};

export const updateProduct = (req, res) => {
  const id = Number(req.params.id);
  const productIndex = products.findIndex((p) => p.id === id);

  if (productIndex === -1) {
    return res.status(404).json({ message: "Product not found" });
  }

  // Update only the found product
  const updatedProduct = { 
    ...products[productIndex], 
    ...req.body 
  };
  
  // Prevent ID from being changed via body
  updatedProduct.id = id; 

  products[productIndex] = updatedProduct;
  persistMemory();

  res.json({ message: "Updated", product: updatedProduct });
};

export const deleteProduct = (req, res) => {
  const id = Number(req.params.id);
  const index = products.findIndex((p) => p.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Product not found" });
  }

  products.splice(index, 1);
  persistMemory();

  res.json({ message: "Product deleted" });
};