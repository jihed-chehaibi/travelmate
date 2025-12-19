// Créez reset-users.js dans mock-backend
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function resetUsers() {
  const usersPath = path.join(__dirname, 'data', 'users.json');
  
  // Mot de passe connu : "password123"
  const hashedPassword = await bcrypt.hash("password123", 10);
  
  const users = [
    {
      "id": "test-user-1",
      "name": "Test User",
      "email": "test@example.com",
      "password": hashedPassword,
      "roles": ["user"],
      "createdAt": new Date().toISOString()
    }
  ];
  
  fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));
  console.log('✅ users.json reset with test user');
  console.log('   Email: test@example.com');
  console.log('   Password: password123');
}

resetUsers();