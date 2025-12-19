import { config } from "@/utils/env";


export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  photos: string[];
  location?: { lat: number; lng: number } | null;
  mood: 'happy' | 'excited' | 'neutral' | 'tired' | 'sad' | 'stressed';
  tags: string[];
  createdAt: string;
  updatedAt: string;
}
export interface Trip {
    id?: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    description: string;
    image?: string;
    photos?: string[];
    location?: { lat: number; lng: number };
    createdAt?: string;
    createdBy?: string;
    updatedAt?: string;
    favorite?: boolean;
    journal?: JournalEntry[];
}

export const API = {
    // Upload d'image
    async uploadImage(uri: string): Promise<string> {
        try {
            console.log('Uploading image:', uri.substring(0, 50) + '...');
            
            const formData = new FormData();
            const filename = uri.split('/').pop() || 'photo.jpg';
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : 'image/jpeg';

            formData.append('file', {
                uri,
                name: filename,
                type,
            } as any);

            const response = await fetch(`${config.mockBackendUrl}/uploads`, {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json',
                }
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Upload error:', errorText);
                throw new Error('Erreur upload image');
            }

            const data = await response.json();
            console.log('Upload successful:', data.url);
            return data.url;
        } catch (error) {
            console.error('Upload failed:', error);
            throw error;
        }
    },

    // Créer un trip
    async createTrip(trip: Trip) {
        try {
            console.log('Creating trip:', trip.title);
            
            const response = await fetch(`${config.mockBackendUrl}/trips`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(trip)
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Create trip error:', errorText);
                throw new Error('Erreur création voyage');
            }

            const data = await response.json();
            console.log('Trip created successfully:', data.id);
            return data;
        } catch (error) {
            console.error('Create trip failed:', error);
            throw error;
        }
    },

    // Obtenir tous les trips
    async getTrips(): Promise<Trip[]> {
        try {
            console.log('Fetching trips from:', config.mockBackendUrl);
            
            const response = await fetch(`${config.mockBackendUrl}/trips`, {
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });

            console.log('Response status:', response.status);
            
            if (!response.ok) {
                console.error('Fetch trips error:', response.status, response.statusText);
                return [];
            }

            const data = await response.json();
            console.log('Trips received:', data.length);
            
            if (!Array.isArray(data)) {
                console.error('Expected array but got:', typeof data);
                return [];
            }
            
            return data;
        } catch (error) {
            console.error('Error fetching trips:', error);
            return [];
        }
    },

    // Obtenir un trip spécifique
    async getTrip(id: string): Promise<Trip | null> {
        try {
            console.log('Fetching trip:', id);
            
            const response = await fetch(`${config.mockBackendUrl}/trips/${id}`, {
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            });

            if (!response.ok) {
                console.error('Fetch trip error:', response.status);
                return null;
            }

            return await response.json();
        } catch (error) {
            console.error('Error fetching trip:', error);
            return null;
        }
    },

    // Mettre à jour un trip
    async updateTrip(id: string, trip: Partial<Trip>): Promise<Trip | null> {
        try {
            console.log('Updating trip:', id);
            
            const response = await fetch(`${config.mockBackendUrl}/trips/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(trip)
            });

            if (!response.ok) {
                console.error('Update trip error:', response.status);
                return null;
            }

            return await response.json();
        } catch (error) {
            console.error('Error updating trip:', error);
            return null;
        }
    },

    // Supprimer un trip
    async deleteTrip(id: string): Promise<boolean> {
        try {
            console.log('Deleting trip:', id);
            
            const response = await fetch(`${config.mockBackendUrl}/trips/${id}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                console.error('Delete trip error:', response.status);
                return false;
            }

            console.log('Trip deleted successfully');
            return true;
        } catch (error) {
            console.error('Error deleting trip:', error);
            return false;
        }
    },

    // Ajouter une photo à un trip
    async addPhotoToTrip(id: string, photoUri: string): Promise<string[] | null> {
        try {
            console.log('Adding photo to trip:', id);
            
            const response = await fetch(`${config.mockBackendUrl}/trips/${id}/photos`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ uri: photoUri })
            });

            if (!response.ok) {
                console.error('Add photo error:', response.status);
                return null;
            }

            const data = await response.json();
            return data.photos || [];
        } catch (error) {
            console.error('Error adding photo:', error);
            return null;
        }
    } ,
    // Journal de voyage
  async getJournalEntries(tripId: string): Promise<JournalEntry[]> {
    try {
      const response = await fetch(`${config.mockBackendUrl}/trips/${tripId}/journal`);
      if (!response.ok) return [];
      return await response.json();
    } catch (error) {
      console.error('Error fetching journal entries:', error);
      return [];
    }
  },

  async getJournalEntry(tripId: string, entryId: string): Promise<JournalEntry | null> {
    try {
      const response = await fetch(`${config.mockBackendUrl}/trips/${tripId}/journal/${entryId}`);
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('Error fetching journal entry:', error);
      return null;
    }
  },

  async createJournalEntry(tripId: string, entry: Partial<JournalEntry>): Promise<JournalEntry | null> {
    try {
      const response = await fetch(`${config.mockBackendUrl}/trips/${tripId}/journal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('Error creating journal entry:', error);
      return null;
    }
  },

  async updateJournalEntry(tripId: string, entryId: string, entry: Partial<JournalEntry>): Promise<JournalEntry | null> {
    try {
      const response = await fetch(`${config.mockBackendUrl}/trips/${tripId}/journal/${entryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('Error updating journal entry:', error);
      return null;
    }
  },

  async deleteJournalEntry(tripId: string, entryId: string): Promise<boolean> {
    try {
      const response = await fetch(`${config.mockBackendUrl}/trips/${tripId}/journal/${entryId}`, {
        method: 'DELETE'
      });
      return response.ok;
    } catch (error) {
      console.error('Error deleting journal entry:', error);
      return false;
    }
  },

  // Fonctions pour les favoris
  async toggleFavorite(tripId: string, isFavorite: boolean): Promise<Trip | null> {
    try {
      console.log('Toggling favorite for trip:', tripId, 'isFavorite:', isFavorite);
      
      const response = await fetch(`${config.mockBackendUrl}/trips/${tripId}/favorite`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ favorite: isFavorite })
      });

      if (!response.ok) {
        console.error('Toggle favorite error:', response.status);
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('Error toggling favorite:', error);
      return null;
    }
  },

  async getFavoriteTrips(): Promise<Trip[]> {
    try {
      console.log('Fetching favorite trips');
      
      const response = await fetch(`${config.mockBackendUrl}/trips?favorite=true`, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log('Favorite trips response status:', response.status);
      
      if (!response.ok) {
        console.error('Fetch favorite trips error:', response.status);
        return [];
      }

      const data = await response.json();
      console.log('Favorite trips received:', data.length);
      
      if (!Array.isArray(data)) {
        console.error('Expected array but got:', typeof data);
        return [];
      }
      
      return data;
    } catch (error) {
      console.error('Error fetching favorite trips:', error);
      return [];
    }
  },

  async getTripsWithFilters(filters?: {
    upcoming?: boolean;
    past?: boolean;
    favorite?: boolean;
    search?: string;
  }): Promise<Trip[]> {
    try {
      let url = `${config.mockBackendUrl}/trips`;
      const params = new URLSearchParams();
      
      if (filters?.favorite) {
        params.append('favorite', 'true');
      }
      
      if (filters?.search) {
        params.append('search', filters.search);
      }
      
      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
      
      console.log('Fetching trips with filters:', filters);
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Fetch trips with filters error:', response.status);
        return [];
      }

      let data = await response.json();
      
      if (!Array.isArray(data)) {
        console.error('Expected array but got:', typeof data);
        return [];
      }
      
      // Filtrer côté client si le backend ne le fait pas
      if (filters?.upcoming || filters?.past) {
        const now = new Date();
        data = data.filter(trip => {
          if (!trip.startDate) return false;
          
          const tripDate = new Date(trip.startDate);
          
          if (filters.upcoming && !filters.past) {
            return tripDate >= now;
          }
          
          if (filters.past && !filters.upcoming) {
            return tripDate < now;
          }
          
          return true;
        });
      }
      
      console.log('Filtered trips received:', data.length);
      return data;
    } catch (error) {
      console.error('Error fetching filtered trips:', error);
      return [];
    }
  }



};