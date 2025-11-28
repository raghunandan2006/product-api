/**
 * @author Your Real Name
 * @description Controller to manage User Registration and Login
 * @date 2025
 */

import { users, products } from "../database/memory.js"; // Import products to keep file structure valid
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// --- Setup File Persistence ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MEMORY_FILE = path.join(__dirname, "../database/memory.js");

const persistMemory = () => {
  try {
    // We must save both users and products to keep the file valid
    const content = `export const users = ${JSON.stringify(users, null, 2)};\n\nexport const products = ${JSON.stringify(products, null, 2)};\n`;
    fs.writeFileSync(MEMORY_FILE, content, "utf-8");
  } catch (error) {
    console.error("Failed to save user data:", error);
  }
};

// --- Controller Methods ---

export const register = async (req, res) => {
  const { name, email, password, role } = req.body;

  // 1. Validation
  if (!name || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  // 2. Check if user already exists
  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ message: "Email already exists" });
  }

  // 3. Safe ID Generation
  const maxId = users.length > 0 ? Math.max(...users.map(u => u.id)) : 0;
  
  // 4. Hash Password
  const hashed = await bcrypt.hash(password, 10);

  const newUser = {
    id: maxId + 1,
    name,
    email,
    password: hashed,
    role: role || "customer",
  };

  users.push(newUser);
  persistMemory(); // Save to file!

  // 5. Security: Remove password from the response
  const { password: _, ...userWithoutPassword } = newUser;

  res.status(201).json({ 
    message: "User registered successfully", 
    user: userWithoutPassword 
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  const user = users.find((u) => u.email === email);
  if (!user) return res.status(400).json({ message: "Invalid email" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ message: "Invalid password" });

  // Ensure you have a .env file with JWT_SECRET defined
  const secret = process.env.JWT_SECRET || "default_secret_key"; 

  const token = jwt.sign(
    { id: user.id, role: user.role },
    secret,
    { expiresIn: "1h" }
  );

  res.json({ message: "Login successful", token });
};