🚀 TravelMate — Mobile App avec Expo & Mock Backend

TravelMate est une application mobile conçue avec Expo (React Native + TypeScript) pour visualiser, gérer et consulter des voyages (trips).
Elle utilise un serveur mock backend (Node.js/Express) pour simuler une API REST simple à des fins de développement.

🧰 Table des matières

📌 Aperçu

📦 Structure du projet

🧪 Fonctionnalités principales

🧩 Technologies utilisées

🛠️ Installation & Setup (Local)

- Backend

- Frontend

📱 Guide Expo Go (Téléphone)

🧠 Conseils pour contribution

📄 License

📌 Aperçu

* Cette application mobile offre :

* Affichage de listes de voyages

* Navigation mobile cross-platform iOS / Android

* Communication avec un backend mock pour les données de trips

* Architecture claire séparant frontend et backend

📁 Structure du projet
travelmate/
│
├── Frontend/           # Application Expo (React Native & TS)
│
└── mock-backend/       # API Mock (Express)

🧪 Fonctionnalités principales

✔ Voir la liste des voyages
✔ Visualiser les détails d’un trip
✔ Consommer des données REST du mock backend
✔ Compatible Expo Go pour tests sur téléphone

🧩 Technologies utilisées
🧠 Frontend

+ Expo (React Native)

+ TypeScript

+ React Navigation

+ Axios / fetch (API calls)

🛠️ Mock Backend

* Node.js

* Express

* JSON / API simulée

🛠️ Installation & Setup (Local)
📌 Prérequis

Assure-toi d’avoir installé sur ta machine :

node >= 18
npm ou yarn
Expo CLI

▶️ Backend (mock)

Ouvre un terminal à la racine :

cd mock-backend
npm install
npm run dev


💡 Par défaut, le serveur mock écoute sur :

http://<IP_DE_TON_PC>:4000

▶️ Frontend (Expo)

Ouvre un autre terminal :

cd Frontend
npm install
npx expo start


Expo démarre :

un QR Code s’affiche

ouvre-le avec Expo Go sur ton téléphone

📱 Guide Expo Go (Téléphone)

⚠️ Sur téléphone, ne jamais utiliser localhost comme URL du backend.
App Expo ne comprend pas localhost quand l’app tourne sur le tel.

🔍 1) Trouver ton IP locale

Dans un terminal :

# Windows
ipconfig

# Mac / Linux
ifconfig


📌 Exemple d’IP trouvée :

192.168.1.42

📌 2) Mettre à jour l’URL du backend

Dans ton frontend, cherche le fichier API ou config (par exemple services/api.ts) et remplace :

❌ Mauvais :

const BASE_URL = "http://localhost:4000";


✅ Correct :

const BASE_URL = "http://192.168.1.42:4000";

🔄 3) Relancer Expo
npx expo start -c


Scanne le QR Code avec Expo Go.
