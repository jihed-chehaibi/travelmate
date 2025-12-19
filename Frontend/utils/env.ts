

export const config = {
  // Backend URLs
  mockBackendUrl: process.env.EXPO_PUBLIC_MOCK_BACKEND_URL || '192.168.100.21:4000',
  jsonplaceholderUrl: process.env.EXPO_PUBLIC_JSONPLACEHOLDER_URL || 'https://jsonplaceholder.typicode.com',
  
  // Debug mode
  debugMode: process.env.EXPO_PUBLIC_DEBUG_MODE === 'true',
} as const;

// Type pour l'autocomplétion
export type Config = typeof config;
