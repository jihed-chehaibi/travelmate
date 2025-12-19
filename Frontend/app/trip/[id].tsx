import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  Image, 
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  Share,
  Platform  // Ajout de l'import Platform
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { API } from '@/services/api';
import { useAuth } from '@/contexts/auth-context';
import * as Linking from 'expo-linking';
import { config } from '@/utils/env'; 


const { width } = Dimensions.get('window');

// Les images locales
const LOCAL_IMAGES = {
  paris: require('@/assets/images/paris.jpeg'),
  tokyo: require('@/assets/images/tokyo.jpeg'),
  bali: require('@/assets/images/bali.jpeg'),
};

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  
  const [trip, setTrip] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  // Fonction pour obtenir la source d'image correcte
  const getImageSource = (imageUrl: string) => {
    // Images locales
    if (imageUrl && LOCAL_IMAGES[imageUrl as keyof typeof LOCAL_IMAGES]) {
      return LOCAL_IMAGES[imageUrl as keyof typeof LOCAL_IMAGES];
    }
    
    // URLs web ou locales
    if (imageUrl && (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('file://'))) {
      return { uri: imageUrl };
    }
    
    return LOCAL_IMAGES.bali; // Image par défaut
  };

  // Fonction pour formater la date
  const formatDate = (dateString: string) => {
    if (!dateString) return 'Non défini';
    
    try {
      // Gérer le format "09/12/2025"
      if (dateString.includes('/')) {
        const [day, month, year] = dateString.split('/');
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        return date.toLocaleDateString('fr-FR', { 
          day: 'numeric', 
          month: 'long', 
          year: 'numeric' 
        });
      }
      
      // Gérer le format ISO "2024-12-15"
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Date invalide';
      }
      return date.toLocaleDateString('fr-FR', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (error) {
      return dateString;
    }
  };

  // Calculer la durée du voyage
  const calculateDuration = () => {
    if (!trip?.startDate || !trip?.endDate) return '';
    
    try {
      const start = new Date(trip.startDate);
      const end = new Date(trip.endDate);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) return '';
      
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return `${diffDays} ${diffDays > 1 ? 'jours' : 'jour'}`;
    } catch (error) {
      return '';
    }
  };

  // Charger les détails du voyage
  useEffect(() => {
    // Dans fetchTrip :
const fetchTrip = async () => {
  try {
    setLoading(true);
    setError('');
    
    // Utilisation directe sans auth
    const response = await fetch(`${config.mockBackendUrl}/trips/${id}`);
    if (!response.ok) {
      throw new Error('Impossible de charger le voyage');
    }
    const data = await response.json();
    setTrip(data);
  } catch (err: any) {
    console.error('Erreur lors du chargement:', err);
    setError(err.message || 'Erreur inconnue');
  } finally {
    setLoading(false);
  }
};

// Dans handleDelete :
const handleDelete = async () => {
  try {
    const response = await fetch(`${config.mockBackendUrl}/trips/${id}`, {
      method: 'DELETE',
    });
    
    if (response.ok) {
      Alert.alert('Succès', 'Le voyage a été supprimé.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } else {
      throw new Error('Échec de la suppression');
    }
  } catch (error) {
    Alert.alert('Erreur', 'Impossible de supprimer le voyage.');
  }
};

    if (id) {
      fetchTrip();
    }
  }, [id]);

  // Fallback : chercher dans un mock local
  const getFallbackTripData = async (tripId: string): Promise<any | null> => {
    try {
      // Essayez de récupérer depuis les données mockées
      const mockTrips = [
        {
          id: "1",
          title: "Aventure à Bali",
          destination: "Bali, Indonésie",
          startDate: "2024-08-15",
          endDate: "2024-08-30",
          image: "bali",
          description: "Exploration des temples et plages paradisiaques",
          photos: [
            "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400",
            "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=400",
            "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=400"
          ],
          location: {
            lat: -8.3405,
            lng: 115.092
          },
          activities: ["Visite des temples", "Surf", "Randonnée", "Yoga"]
        },
        {
          id: "2",
          title: "Paris Romantique",
          destination: "Paris, France",
          startDate: "2024-12-15",
          endDate: "2024-12-20",
          image: "paris",
          description: "Week-end romantique à la ville lumière",
          photos: [
            "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400",
            "https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?w=400"
          ],
          location: {
            lat: 48.8566,
            lng: 2.3522
          },
          activities: ["Tour Eiffel", "Musée du Louvre", "Croisière sur la Seine", "Restaurant gastronomique"]
        }
      ];
      
      const foundTrip = mockTrips.find(trip => trip.id === tripId);
      return foundTrip || null;
    } catch (error) {
      return null;
    }
  };

  // Fonction pour partager le voyage
  const handleShare = async () => {
    if (!trip) return;
    
    try {
      await Share.share({
        title: trip.title,
        message: `Découvrez mon voyage à ${trip.destination}: ${trip.title}\n\n${trip.description || ''}`,
      });
    } catch (error) {
      console.error('Erreur lors du partage:', error);
      Alert.alert('Erreur', 'Impossible de partager le voyage');
    }
  };

  // Fonction pour ouvrir la localisation dans Maps
  const handleOpenLocation = () => {
    if (!trip?.location?.lat || !trip?.location?.lng) {
      Alert.alert('Information', 'La localisation n\'est pas disponible pour ce voyage.');
      return;
    }
    
    const { lat, lng } = trip.location;
    
    // Vérifier si les coordonnées ne sont pas à 0
    if (lat === 0 && lng === 0) {
      Alert.alert('Information', 'La localisation précise n\'est pas disponible.');
      return;
    }
    
    // Créer l'URL pour ouvrir dans l'application de cartes
    const url = Platform.select({
      ios: `maps://?q=${lat},${lng}`,
      android: `geo://${lat},${lng}?q=${lat},${lng}`,
      default: `https://maps.google.com/?q=${lat},${lng}`
    });
    
    if (url) {
      Linking.openURL(url).catch(() => {
        Alert.alert('Erreur', 'Impossible d\'ouvrir l\'application de cartes.');
      });
    }
  };

  // Fonction pour éditer le voyage
  const handleEdit = () => {
    if (trip) {
      router.push({
        pathname: '/modal/edit-trip',
        params: { id: trip.id }
      } as any); // Cast pour résoudre l'erreur TypeScript
    }
  };

  // Fonction pour supprimer le voyage
  const handleDelete = () => {
    Alert.alert(
      'Supprimer le voyage',
      'Êtes-vous sûr de vouloir supprimer ce voyage ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const backendUrl = config.mockBackendUrl || 'http://localhost:4000';
              const response = await fetch(`${backendUrl}/trips/${id}`, {
                method: 'DELETE',
              });
              
              if (response.ok) {
                Alert.alert('Succès', 'Le voyage a été supprimé.', [
                  { text: 'OK', onPress: () => router.back() }
                ]);
              } else {
                throw new Error('Échec de la suppression');
              }
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer le voyage.');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#a855f7" />
          <Text style={styles.loadingText}>Chargement du voyage...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="warning-outline" size={64} color="#ef4444" />
          <Text style={styles.errorTitle}>Erreur</Text>
          <Text style={styles.errorText}>{error}</Text>
          <View style={styles.errorButtons}>
            <TouchableOpacity 
              style={[styles.retryButton, styles.secondaryButton]}
              onPress={() => router.back()}
            >
              <Text style={styles.retryButtonText}>Retour</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => {
                setLoading(true);
                setError('');
                // Recharger
                fetchTrip();
              }}
            >
              <Text style={styles.retryButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!trip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notFoundContainer}>
          <Ionicons name="airplane-outline" size={64} color="#6b7280" />
          <Text style={styles.notFoundTitle}>Voyage non trouvé</Text>
          <Text style={styles.notFoundText}>Le voyage que vous cherchez n'existe pas ou a été supprimé.</Text>
          <TouchableOpacity 
            style={styles.goBackButton}
            onPress={() => router.back()}
          >
            <Text style={styles.goBackButtonText}>Retour aux voyages</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const duration = calculateDuration();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
      >
        {/* Header avec image */}
        <View style={styles.imageContainer}>
          <Image 
            source={getImageSource(trip.image)}
            style={styles.headerImage}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.7)']}
            style={styles.imageGradient}
          />
          
          {/* Bouton retour */}
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          
          {/* Boutons d'action */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleShare}
            >
              <Ionicons name="share-outline" size={22} color="white" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleEdit}
            >
              <Ionicons name="create-outline" size={22} color="white" />
            </TouchableOpacity>
            
<TouchableOpacity 
  style={styles.actionButton}
  onPress={() => router.push(`/journal/${trip.id}` as any)}
>
  <Ionicons name="book-outline" size={22} color="white" />
</TouchableOpacity>

            <TouchableOpacity 
              style={[styles.actionButton, styles.deleteButton]}
              onPress={handleDelete}
            >
              <Ionicons name="trash-outline" size={22} color="white" />
            </TouchableOpacity>
          </View>
          
          {/* Titre sur l'image */}
          <View style={styles.imageTitleContainer}>
            <Text style={styles.imageTitle}>{trip.title || 'Sans titre'}</Text>
            <View style={styles.imageSubtitle}>
              <Ionicons name="location-outline" size={16} color="white" />
              <Text style={styles.imageSubtitleText}>{trip.destination || 'Destination inconnue'}</Text>
            </View>
          </View>
        </View>

        {/* Informations principales */}
        <View style={styles.content}>
          {/* Dates */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={20} color="#a855f7" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Dates du voyage</Text>
                <Text style={styles.infoValue}>
                  {trip.startDate && trip.endDate 
                    ? `${formatDate(trip.startDate)} - ${formatDate(trip.endDate)}`
                    : 'Dates non définies'
                  }
                </Text>
                {duration && (
                  <Text style={styles.infoSubValue}>{duration}</Text>
                )}
              </View>
            </View>
          </View>

          {/* Localisation */}
          {trip.location && (trip.location.lat !== 0 || trip.location.lng !== 0) && (
            <TouchableOpacity 
              style={styles.infoSection}
              onPress={handleOpenLocation}
            >
              <View style={styles.infoRow}>
                <Ionicons name="map-outline" size={20} color="#a855f7" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Localisation</Text>
                  <Text style={styles.infoValue}>
                    {trip.destination || 'Localisation non spécifiée'}
                  </Text>
                  <Text style={styles.infoSubValue}>Appuyez pour ouvrir dans Maps</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}

          {/* Description */}
          {trip.description && (
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.descriptionText}>
                {trip.description}
              </Text>
            </View>
          )}

          {/* Photos */}
          {trip.photos && trip.photos.length > 0 && (
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>
                Photos ({trip.photos.length})
              </Text>
              
              {/* Galerie */}
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.photosScroll}
                contentContainerStyle={styles.photosContainer}
              >
                {trip.photos.map((photo: string, index: number) => (
                  <TouchableOpacity 
                    key={index}
                    style={[
                      styles.photoItem,
                      activePhotoIndex === index && styles.activePhotoItem
                    ]}
                    onPress={() => setActivePhotoIndex(index)}
                  >
                    <Image 
                      source={{ uri: photo }}
                      style={styles.photoImage}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
              
              {/* Photo active en grand */}
              {trip.photos[activePhotoIndex] && (
                <View style={styles.activePhotoContainer}>
                  <Image 
                    source={{ uri: trip.photos[activePhotoIndex] }}
                    style={styles.activePhoto}
                    resizeMode="contain"
                  />
                </View>
              )}
            </View>
          )}

          {/* Activités */}
          {trip.activities && trip.activities.length > 0 && (
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>
                Activités ({trip.activities.length})
              </Text>
              <View style={styles.activitiesContainer}>
                {trip.activities.map((activity: string, index: number) => (
                  <View key={index} style={styles.activityItem}>
                    <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                    <Text style={styles.activityText}>{activity}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Informations supplémentaires */}
          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>Informations</Text>
            <View style={styles.additionalInfo}>
              <View style={styles.infoBadge}>
                <Ionicons name="camera" size={16} color="#6b7280" />
                <Text style={styles.infoBadgeText}>
                  {trip.photos?.length || 0} photos
                </Text>
              </View>
              
              {user?.name && (
                <View style={styles.infoBadge}>
                  <Ionicons name="person" size={16} color="#6b7280" />
                  <Text style={styles.infoBadgeText}>
                    {user.name}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Fonction fetchTrip pour le bouton Réessayer
function fetchTrip() {
  // Cette fonction sera définie dans le scope de l'effet
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ef4444',
    marginTop: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  errorButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  retryButton: {
    backgroundColor: '#a855f7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  secondaryButton: {
    backgroundColor: '#6b7280',
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  notFoundTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 16,
  },
  notFoundText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
  },
  goBackButton: {
    marginTop: 24,
    backgroundColor: '#a855f7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  goBackButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  imageContainer: {
    height: 300,
    position: 'relative',
  },
  headerImage: {
    width: '100%',
    height: '100%',
  },
  imageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 150,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtons: {
    position: 'absolute',
    top: 50,
    right: 16,
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.7)',
  },
  imageTitleContainer: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
  },
  imageTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  imageSubtitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  imageSubtitleText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
  },
  content: {
    padding: 24,
  },
  infoSection: {
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
  },
  infoSubValue: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 24,
  },
  photosScroll: {
    marginHorizontal: -24,
  },
  photosContainer: {
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  photoItem: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  activePhotoItem: {
    borderColor: '#a855f7',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  activePhotoContainer: {
    marginTop: 16,
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#f3f4f6',
  },
  activePhoto: {
    width: '100%',
    height: '100%',
  },
  activitiesContainer: {
    gap: 8,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  activityText: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
  },
  additionalInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  infoBadgeText: {
    fontSize: 12,
    color: '#6b7280',
  },
});