🚀 TravelMate — Application Mobile de Gestion de Voyages

TravelMate est une application mobile développée avec Expo (React Native + TypeScript) permettant aux utilisateurs de planifier, organiser et suivre leurs voyages.
L’application repose sur une architecture frontend mobile + mock backend REST, idéale pour le développement, les tests et la démonstration fonctionnelle.

📌 Aperçu du projet

TravelMate offre une expérience mobile moderne pour la gestion de voyages :

Visualisation détaillée des voyages

Gestion d’activités et journal de voyage

Carte interactive et fonctionnalités sociales

Interface fluide avec animations

📁 Architecture du projet
travelmate/
│
├── frontend/           # Application mobile Expo (React Native & TypeScript)
│
└── mock-backend/       # Backend mock (Node.js / Express)

✨ Fonctionnalités principales
🧳 Gestion des voyages

📄 Écran détail voyage
*Affichage complet d’un voyage incluant :

-Photos

-Destination

-Dates

-Liste des activités associées

⭐ Favoris

-Marquer un voyage comme favori

-Accès rapide à la liste des voyages favoris

🔍 Recherche & filtres

-Recherche par destination

-Filtres par statut : voyages à venir, passés, en cours (à venir)

🗺️ Activités & planification

✏️ CRUD Activités

-Créer, modifier et supprimer des activités dans un voyage

-Organisation claire des étapes du voyage

📝 Journal de voyage

-Système de notes par voyage

-Ajout de contenu riche (texte, dates, commentaires)

🧭 Carte & visualisation

🗺️ Carte interactive

-Affichage des voyages sur une carte

-Intégration de react-native-maps

-Visualisation géographique des destinations

👤 Utilisateur & social

👤 Profil utilisateur

-Modification des informations du profil

-Upload d’avatar

-Statistiques personnelles (nombre de voyages, activités, etc.)

📤 Partage social

-Partager un voyage avec d’autres utilisateurs

-Fonctionnalité de partage externe (applications sociales)

🎨 Expérience utilisateur

🎞️ Animations & transitions

-Transitions fluides entre écrans

-Animations de listes et composants

-Intégration de Reanimated pour une UX moderne

🧩 Technologies utilisées
📱 Frontend

Expo

React Native

TypeScript

React Navigation

React Native Maps

Reanimated

🛠️ Backend (Mock)

Node.js

Express

API REST mock

Multer (upload fichiers)

JWT (authentification simulée)

🛠️ Installation & Lancement
📌 Prérequis

Node.js ≥ 18

npm ou yarn

Expo Go installé sur le téléphone

Téléphone et PC sur le même réseau Wi-Fi

▶️ Lancer le backend mock
cd mock-backend
npm install
npm run dev


Serveur disponible sur :

http://<IP_DE_TON_PC>:4000

▶️ Lancer le frontend Expo
cd frontend
npm install
npx expo start


Scanne le QR Code avec Expo Go.

📱 Configuration Expo Go (IMPORTANT)

⚠️ Sur téléphone, ne jamais utiliser localhost pour l’API.

1️⃣ Trouver l’IP locale du PC
ipconfig   # Windows
ifconfig   # Mac / Linux


Exemple :

192.168.1.15

2️⃣ Modifier l’URL du backend

Dans le fichier API du frontend (ex : services/api.ts) :

export const BASE_URL = "http://192.168.1.15:4000";

3️⃣ Redémarrer Expo
npx expo start -c
