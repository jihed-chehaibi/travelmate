import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 4000;
const UPLOADS_DIR = path.join(__dirname, "uploads");
const DB_PATH = path.join(__dirname, "data", "trips.json");

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Fonctions pour gérer les trips
function loadTrips() {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    console.warn("No trips.json found, starting empty DB.");
    return [];
  }
}

function saveTrips(trips) {
  fs.writeFileSync(DB_PATH, JSON.stringify(trips, null, 2), "utf8");
}

let trips = loadTrips();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());
app.use("/uploads", express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    const safeExt = ext ? ext : "";
    cb(null, `${Date.now()}-${uuidv4()}${safeExt}`);
  }
});
const upload = multer({ storage });

// Route de santé
app.get("/health", (req, res) => res.json({ ok: true, ts: Date.now(), tripsCount: trips.length }));

// Route pour uploader une image (sans auth)
app.post("/uploads", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  console.log('File uploaded:', fileUrl);
  return res.status(201).json({ url: fileUrl });
});

// Route pour créer un trip (sans auth)
app.post("/trips", (req, res) => {
  console.log('=== POST /trips ===');
  console.log('Body:', req.body);
  
  try {
    const payload = req.body || {};
    
    // Validation basique
    if (!payload.title || !payload.destination) {
      return res.status(400).json({ error: "Title and destination are required" });
    }
    
    const id = uuidv4();
    const newTrip = {
      id,
      title: payload.title || "Sans titre",
      destination: payload.destination || "",
      startDate: payload.startDate || "",
      endDate: payload.endDate || "",
      image: payload.image || "",
      description: payload.description || "",
      photos: Array.isArray(payload.photos) ? payload.photos : [],
      location: payload.location || { lat: 0, lng: 0 },
      createdAt: new Date().toISOString(),
      createdBy: payload.createdBy || "anonymous",
      updatedAt: new Date().toISOString(),
      favorite: payload.favorite || false
    };
    
    console.log('Creating new trip:', newTrip.id, newTrip.title);
    
    trips.push(newTrip);
    saveTrips(trips);
    
    console.log('Trip saved successfully. Total trips:', trips.length);
    
    return res.status(201).json(newTrip);
  } catch (error) {
    console.error('Error creating trip:', error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Route pour obtenir tous les trips (sans auth)
app.get("/trips", (req, res) => {
  console.log('=== GET /trips ===');
  console.log('Returning', trips.length, 'trips');
  return res.json(trips);
});

// Route pour obtenir un trip spécifique (sans auth)
app.get("/trips/:id", (req, res) => {
  const { id } = req.params;
  console.log('=== GET /trips/:id ===', id);
  
  const trip = trips.find(t => t.id === id);
  if (!trip) {
    console.log('Trip not found:', id);
    return res.status(404).json({ error: "Trip not found" });
  }
  
  console.log('Trip found:', trip.title);
  return res.json(trip);
});

// Route pour mettre à jour un trip (sans auth)
app.put("/trips/:id", (req, res) => {
  const { id } = req.params;
  const payload = req.body || {};
  
  console.log('=== PUT /trips/:id ===', id);
  console.log('Update data:', payload);
  
  const idx = trips.findIndex(t => t.id === id);
  if (idx === -1) {
    console.log('Trip not found for update:', id);
    return res.status(404).json({ error: "Trip not found" });
  }
  
  // Mettre à jour le trip
  trips[idx] = {
    ...trips[idx],
    ...payload,
    id, // Garder l'ID original
    updatedAt: new Date().toISOString()
  };
  
  saveTrips(trips);
  
  console.log('Trip updated successfully:', trips[idx].title);
  return res.json(trips[idx]);
});

// Route pour supprimer un trip (sans auth)
app.delete("/trips/:id", (req, res) => {
  const { id } = req.params;
  
  console.log('=== DELETE /trips/:id ===', id);
  
  const initialLength = trips.length;
  trips = trips.filter(t => t.id !== id);
  
  if (trips.length === initialLength) {
    console.log('Trip not found for deletion:', id);
    return res.status(404).json({ error: "Trip not found" });
  }
  
  saveTrips(trips);
  
  console.log('Trip deleted successfully. Remaining trips:', trips.length);
  return res.json({ success: true, message: "Trip deleted" });
});

// Route pour ajouter une photo à un trip (sans auth)
app.post("/trips/:id/photos", (req, res) => {
  const { id } = req.params;
  const { uri } = req.body || {};
  
  console.log('=== POST /trips/:id/photos ===', id);
  console.log('Photo URI:', uri);
  
  const idx = trips.findIndex(t => t.id === id);
  if (idx === -1) return res.status(404).json({ error: "Trip not found" });
  
  if (uri) {
    trips[idx].photos = [...(trips[idx].photos || []), uri];
    
    // Si le trip n'a pas d'image principale, utiliser la première photo
    if (!trips[idx].image && trips[idx].photos.length > 0) {
      trips[idx].image = trips[idx].photos[0];
    }
    
    trips[idx].updatedAt = new Date().toISOString();
    saveTrips(trips);
  }
  
  console.log('Photo added to trip:', trips[idx].title);
  return res.json({ ok: true, photos: trips[idx].photos });
});

app.post("/auth/register", async (req, res) => {
  console.log('=== POST /auth/register ===');
  console.log('Body:', req.body);
  
  const { email, password, name } = req.body || {};
  
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Email, password and name are required' });
  }

  try {
    // Charger les utilisateurs existants
    const users = loadUsers();
    
    // Vérifier si l'utilisateur existe déjà
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      console.log('User already exists:', email);
      return res.status(409).json({ error: 'User already exists' });
    }

    const userId = uuidv4();
    
    // HASHER LE MOT DE PASSE AVEC BCRYPT
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Créer le nouvel utilisateur
    const newUser = {
      id: userId,
      name: name,
      email: email,
      password: hashedPassword,
      roles: ["user"],
      createdAt: new Date().toISOString()
    };

    // Sauvegarder dans la base
    users.push(newUser);
    saveUsers(users);
    
    console.log('✅ User registered successfully:', email);

    // Vérifier JWT secrets
    const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';
    const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret-change-me';

    // Générer les tokens
    const accessToken = jwt.sign(
      { userId, email, roles: newUser.roles },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const refreshToken = jwt.sign(
      { userId, email },
      JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      accessToken,
      refreshToken,
      expiresIn: 3600,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        roles: newUser.roles
      }
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Dans server.js - ROUTE LOGIN
app.post("/auth/login", async (req, res) => {
  console.log('=== POST /auth/login ===');
  console.log('Body:', req.body);
  
  const { email, password } = req.body || {};
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    // Charger les utilisateurs depuis le fichier
    const users = loadUsers();
    console.log('Users in DB:', users.length);
    
    // Chercher l'utilisateur
    const user = users.find(u => u.email === email);
    console.log('Found user:', user ? 'Yes' : 'No');
    
    if (!user) {
      console.log('User not found with email:', email);
      return res.status(404).json({ error: 'User not found' });
    }

    // VÉRIFICATION AVEC BCRYPT
    console.log('Stored password hash:', user.password.substring(0, 30) + '...');
    console.log('Provided password:', password);
    
    // Vérifier le mot de passe avec bcrypt
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      console.log('Password mismatch - bcrypt compare failed');
      return res.status(401).json({ error: 'Invalid password' });
    }

    console.log('✅ Password verification successful');

    // IMPORTANT : Vérifiez que JWT_SECRET est défini
    const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';
    const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret-change-me';

    if (!JWT_SECRET || JWT_SECRET === 'fallback-secret-change-me') {
      console.warn('⚠️ WARNING: Using fallback JWT secret. Set JWT_SECRET in .env for production!');
    }

    // Générer les tokens
    const accessToken = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        roles: user.roles 
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    console.log('✅ Login successful for user:', user.email);
    console.log('✅ Access token generated');
    
    return res.json({
      accessToken,
      refreshToken,
      expiresIn: 3600,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roles: user.roles
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    
    // Donner plus de détails sur l'erreur
    if (error.message.includes('jwt')) {
      return res.status(500).json({ 
        error: 'JWT configuration error',
        details: 'JWT_SECRET might not be properly configured'
      });
    }
    
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Routes pour le journal de voyage

// Obtenir toutes les entrées du journal d'un trip
app.get("/trips/:id/journal", (req, res) => {
  const { id } = req.params;
  console.log('=== GET /trips/:id/journal ===', id);
  
  const trip = trips.find(t => t.id === id);
  if (!trip) {
    return res.status(404).json({ error: "Trip not found" });
  }
  
  const journalEntries = trip.journal || [];
  console.log('Returning', journalEntries.length, 'journal entries');
  return res.json(journalEntries);
});

// Obtenir une entrée spécifique du journal
app.get("/trips/:tripId/journal/:entryId", (req, res) => {
  const { tripId, entryId } = req.params;
  console.log('=== GET /trips/:tripId/journal/:entryId ===', tripId, entryId);
  
  const trip = trips.find(t => t.id === tripId);
  if (!trip) {
    return res.status(404).json({ error: "Trip not found" });
  }
  
  const journalEntries = trip.journal || [];
  const entry = journalEntries.find(e => e.id === entryId);
  
  if (!entry) {
    return res.status(404).json({ error: "Journal entry not found" });
  }
  
  return res.json(entry);
});

// Créer une nouvelle entrée de journal
app.post("/trips/:id/journal", (req, res) => {
  const { id } = req.params;
  const payload = req.body || {};
  
  console.log('=== POST /trips/:id/journal ===', id);
  console.log('Payload:', payload);
  
  const trip = trips.find(t => t.id === id);
  if (!trip) {
    return res.status(404).json({ error: "Trip not found" });
  }
  
  // Initialiser le journal s'il n'existe pas
  if (!trip.journal) {
    trip.journal = [];
  }
  
  const entryId = `journal-${Date.now()}-${uuidv4().substring(0, 8)}`;
  const newEntry = {
    id: entryId,
    date: payload.date || new Date().toISOString(),
    title: payload.title || "Nouvelle entrée",
    content: payload.content || "",
    photos: Array.isArray(payload.photos) ? payload.photos : [],
    location: payload.location || null,
    mood: payload.mood || "neutral",
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  trip.journal.push(newEntry);
  trip.updatedAt = new Date().toISOString();
  saveTrips(trips);
  
  console.log('Journal entry created:', entryId);
  return res.status(201).json(newEntry);
});

// Mettre à jour une entrée de journal
app.put("/trips/:tripId/journal/:entryId", (req, res) => {
  const { tripId, entryId } = req.params;
  const payload = req.body || {};
  
  console.log('=== PUT /trips/:tripId/journal/:entryId ===', tripId, entryId);
  
  const trip = trips.find(t => t.id === tripId);
  if (!trip || !trip.journal) {
    return res.status(404).json({ error: "Trip or journal not found" });
  }
  
  const entryIndex = trip.journal.findIndex(e => e.id === entryId);
  if (entryIndex === -1) {
    return res.status(404).json({ error: "Journal entry not found" });
  }
  
  // Mettre à jour l'entrée
  trip.journal[entryIndex] = {
    ...trip.journal[entryIndex],
    ...payload,
    id: entryId, // Garder l'ID original
    updatedAt: new Date().toISOString()
  };
  
  trip.updatedAt = new Date().toISOString();
  saveTrips(trips);
  
  console.log('Journal entry updated:', entryId);
  return res.json(trip.journal[entryIndex]);
});

// Supprimer une entrée de journal
app.delete("/trips/:tripId/journal/:entryId", (req, res) => {
  const { tripId, entryId } = req.params;
  
  console.log('=== DELETE /trips/:tripId/journal/:entryId ===', tripId, entryId);
  
  const trip = trips.find(t => t.id === tripId);
  if (!trip || !trip.journal) {
    return res.status(404).json({ error: "Trip or journal not found" });
  }
  
  const initialLength = trip.journal.length;
  trip.journal = trip.journal.filter(e => e.id !== entryId);
  
  if (trip.journal.length === initialLength) {
    return res.status(404).json({ error: "Journal entry not found" });
  }
  
  trip.updatedAt = new Date().toISOString();
  saveTrips(trips);
  
  console.log('Journal entry deleted:', entryId);
  return res.json({ success: true, message: "Journal entry deleted" });
});

const USERS_DB_PATH = path.join(__dirname, "data", "users.json");
function loadUsers() {
  try {
    const raw = fs.readFileSync(USERS_DB_PATH, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    console.warn("No users.json found, starting empty DB.");
    return [];
  }
}

function saveUsers(users) {
  fs.writeFileSync(USERS_DB_PATH, JSON.stringify(users, null, 2), "utf8");
}
// 404 handler
app.use((req, res) => res.status(404).json({ error: "Not found" }));

app.listen(PORT, () => {
  console.log(`Mock backend running on http://localhost:${PORT}`);
  console.log(`Uploads directory: ${UPLOADS_DIR}`);
  console.log(`Database file: ${DB_PATH}`);
  console.log(`Initial trips loaded: ${trips.length}`);
});