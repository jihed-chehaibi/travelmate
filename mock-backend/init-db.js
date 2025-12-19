import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');

// Créer le répertoire data s'il n'existe pas
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('✅ Created data directory');
}

// Initialiser users.json
const usersPath = path.join(dataDir, 'users.json');
if (!fs.existsSync(usersPath)) {
  const defaultUser = [
    {
      "id": "9bbc1354-dbf9-48d3-8cbc-e2f771c88101",
      "name": "Test User",
      "email": "test@examplee.com",
      "password": "password123",
      "roles": ["user"],
      "createdAt": new Date().toISOString()
    }
  ];
  fs.writeFileSync(usersPath, JSON.stringify(defaultUser, null, 2));
  console.log('✅ Created users.json with default user');
  console.log('   Email: test@example.com');
  console.log('   Password: password123');
} else {
  console.log('📁 users.json already exists');
}

// Initialiser trips.json
const tripsPath = path.join(dataDir, 'trips.json');
if (!fs.existsSync(tripsPath)) {
  fs.writeFileSync(tripsPath, JSON.stringify([], null, 2));
  console.log('✅ Created empty trips.json');
} else {
  console.log('📁 trips.json already exists');
}

console.log('✅ Database initialization complete');