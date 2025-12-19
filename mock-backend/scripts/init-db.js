import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');

// Créer le répertoire data s'il n'existe pas
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialiser trips.json s'il n'existe pas
const tripsPath = path.join(dataDir, 'trips.json');
if (!fs.existsSync(tripsPath)) {
  fs.writeFileSync(tripsPath, JSON.stringify([], null, 2));
  console.log('✅ trips.json créé');
}

// Initialiser users.json s'il n'existe pas
const usersPath = path.join(dataDir, 'users.json');
if (!fs.existsSync(usersPath)) {
  fs.writeFileSync(usersPath, JSON.stringify([], null, 2));
  console.log('✅ users.json créé');
}

// Initialiser uploads directory
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('✅ uploads directory créé');
}

console.log('✅ Base de données initialisée avec succès');