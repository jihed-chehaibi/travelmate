import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API, Trip } from '@/services/api';

const LOCAL_IMAGES = {
  paris: require('@/assets/images/paris.jpeg'),
  tokyo: require('@/assets/images/tokyo.jpeg'),
  bali: require('@/assets/images/bali.jpeg'),
};

type TabType = 'all' | 'upcoming' | 'past' | 'favorites';

export default function TabTwoScreen() {
  const router = useRouter();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState<TabType>('all');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState({
    upcoming: false,
    past: false,
    favorites: false,
  });

  // Charger les favoris depuis AsyncStorage
  const loadFavorites = async (): Promise<Set<string>> => {
    try {
      const favoritesJson = await AsyncStorage.getItem('trip_favorites');
      if (favoritesJson) {
        const favoriteIds = JSON.parse(favoritesJson);
        return new Set(favoriteIds);
      }
      return new Set();
    } catch (error) {
      console.error('Error loading favorites:', error);
      return new Set();
    }
  };

  // Sauvegarder les favoris dans AsyncStorage
  const saveFavorites = async (favoriteSet: Set<string>) => {
    try {
      await AsyncStorage.setItem(
        'trip_favorites',
        JSON.stringify(Array.from(favoriteSet))
      );
    } catch (error) {
      console.error('Error saving favorites:', error);
    }
  };

  // Charger les voyages depuis l'API
  const loadTrips = async () => {
    try {
      setLoading(true);
      console.log('Loading trips...');
      
      // Charger d'abord les favoris locaux
      const localFavorites = await loadFavorites();
      setFavorites(localFavorites);
      
      // Charger les voyages depuis l'API
      const data = await API.getTrips();
      console.log('Loaded trips:', data.length);
      
      // Fusionner avec les favoris locaux
      const tripsWithFavorites = data.map(trip => ({
        ...trip,
        favorite: localFavorites.has(trip.id || '') || trip.favorite || false
      }));
      
      setTrips(tripsWithFavorites);
    } catch (error: any) {
      console.error('Error loading trips:', error);
      Alert.alert('Erreur', error.message || 'Impossible de charger les voyages');
      setTrips([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadTrips();
  };

  // Basculer un favori
  const toggleFavorite = async (tripId: string) => {
    if (!tripId) return;
    
    try {
      const newFavorites = new Set(favorites);
      const isCurrentlyFavorite = newFavorites.has(tripId);
      const newFavoriteStatus = !isCurrentlyFavorite;
      
      // Mettre à jour l'état local immédiatement pour une réactivité rapide
      if (isCurrentlyFavorite) {
        newFavorites.delete(tripId);
      } else {
        newFavorites.add(tripId);
      }
      
      setFavorites(newFavorites);
      
      // Mettre à jour AsyncStorage
      await saveFavorites(newFavorites);
      
      // Mettre à jour l'état des voyages
      setTrips(prevTrips => 
        prevTrips.map(trip => 
          trip.id === tripId 
            ? { ...trip, favorite: newFavoriteStatus }
            : trip
        )
      );
      
      // Essayer de mettre à jour l'API si disponible
      try {
        await API.toggleFavorite(tripId, newFavoriteStatus);
      } catch (apiError) {
        console.log('API favorite update failed, using local storage only');
        // Continue avec le stockage local seulement
      }
      
    } catch (error) {
      console.error('Error toggling favorite:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour les favoris');
    }
  };

  const getImageSource = (trip: Trip) => {
    if (trip.image && LOCAL_IMAGES[trip.image as keyof typeof LOCAL_IMAGES]) {
      return LOCAL_IMAGES[trip.image as keyof typeof LOCAL_IMAGES];
    }
    if (trip.image && (trip.image.startsWith('http') || trip.image.startsWith('file://'))) {
      return { uri: trip.image };
    }
    if (trip.photos?.[0]) {
      return { uri: trip.photos[0] };
    }
    return LOCAL_IMAGES.bali;
  };

  const filterTrips = () => {
    let filtered = [...trips];
    
    // Filtre par recherche
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(trip => 
        trip.title?.toLowerCase().includes(query) ||
        trip.destination?.toLowerCase().includes(query)
      );
    }
    
    // Filtres par onglet
    const now = new Date();
    switch (selectedTab) {
      case 'upcoming':
        filtered = filtered.filter(trip => {
          if (!trip.startDate) return false;
          const tripDate = new Date(trip.startDate);
          return tripDate >= now;
        });
        break;
        
      case 'past':
        filtered = filtered.filter(trip => {
          if (!trip.endDate) return false;
          const tripDate = new Date(trip.endDate);
          return tripDate < now;
        });
        break;
        
      case 'favorites':
        filtered = filtered.filter(trip => favorites.has(trip.id || ''));
        break;
        
      default:
        // 'all' - pas de filtre supplémentaire
        break;
    }
    
    // Filtres supplémentaires
    if (selectedFilters.upcoming) {
      filtered = filtered.filter(trip => {
        if (!trip.startDate) return false;
        const tripDate = new Date(trip.startDate);
        return tripDate >= now;
      });
    }
    
    if (selectedFilters.past) {
      filtered = filtered.filter(trip => {
        if (!trip.endDate) return false;
        const tripDate = new Date(trip.endDate);
        return tripDate < now;
      });
    }
    
    if (selectedFilters.favorites) {
      filtered = filtered.filter(trip => favorites.has(trip.id || ''));
    }
    
    return filtered;
  };

  const clearFilters = () => {
    setSelectedFilters({
      upcoming: false,
      past: false,
      favorites: false,
    });
    setSearchQuery('');
  };

  const handleTabChange = (tab: TabType) => {
    setSelectedTab(tab);
    // Si on change d'onglet, on réinitialise certains filtres
    if (tab === 'favorites') {
      setSelectedFilters(prev => ({ ...prev, favorites: true }));
    } else if (tab === 'upcoming') {
      setSelectedFilters(prev => ({ ...prev, upcoming: true, past: false }));
    } else if (tab === 'past') {
      setSelectedFilters(prev => ({ ...prev, past: true, upcoming: false }));
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#a855f7" />
          <Text style={styles.loadingText}>Chargement des voyages...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const filteredTrips = filterTrips();
  const hasActiveFilters = selectedFilters.upcoming || selectedFilters.past || selectedFilters.favorites;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mes Voyages</Text>
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9ca3af" />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher par destination..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9ca3af"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#9ca3af" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity 
            style={styles.filterButton} 
            onPress={() => setFilterModalVisible(true)}
          >
            <Ionicons name="filter" size={24} color="white" />
            {hasActiveFilters && (
              <View style={styles.filterBadge} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#a855f7']}
            tintColor="#a855f7"
          />
        }
      >
        {/* Tabs */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.tabs}
          contentContainerStyle={styles.tabsContent}
        >
          {[
            { id: 'all' as TabType, label: 'Tous' },
            { id: 'upcoming' as TabType, label: 'À venir' },
            { id: 'past' as TabType, label: 'Passés' },
            { id: 'favorites' as TabType, label: 'Favoris' }
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, selectedTab === tab.id && styles.activeTab]}
              onPress={() => handleTabChange(tab.id)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, selectedTab === tab.id && styles.activeTabText]}>
                {tab.label}
              </Text>
              {tab.id === 'favorites' && favorites.size > 0 && (
                <View style={styles.favoriteBadge}>
                  <Text style={styles.favoriteBadgeText}>{favorites.size}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Afficher les filtres actifs */}
        {hasActiveFilters && (
          <View style={styles.activeFiltersContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.activeFiltersContent}
            >
              {selectedFilters.upcoming && (
                <View style={styles.activeFilterTag}>
                  <Text style={styles.activeFilterText}>À venir</Text>
                  <TouchableOpacity 
                    onPress={() => setSelectedFilters(prev => ({ ...prev, upcoming: false }))}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="close" size={16} color="#a855f7" />
                  </TouchableOpacity>
                </View>
              )}
              {selectedFilters.past && (
                <View style={styles.activeFilterTag}>
                  <Text style={styles.activeFilterText}>Passés</Text>
                  <TouchableOpacity 
                    onPress={() => setSelectedFilters(prev => ({ ...prev, past: false }))}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="close" size={16} color="#a855f7" />
                  </TouchableOpacity>
                </View>
              )}
              {selectedFilters.favorites && (
                <View style={styles.activeFilterTag}>
                  <Text style={styles.activeFilterText}>Favoris</Text>
                  <TouchableOpacity 
                    onPress={() => setSelectedFilters(prev => ({ ...prev, favorites: false }))}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="close" size={16} color="#a855f7" />
                  </TouchableOpacity>
                </View>
              )}
              <TouchableOpacity 
                style={styles.clearFiltersButton}
                onPress={clearFilters}
                activeOpacity={0.7}
              >
                <Text style={styles.clearFiltersText}>Tout effacer</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}

        {/* Trips List */}
        <View style={styles.tripsList}>
          {filteredTrips.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons 
                name={
                  selectedTab === 'favorites' ? "heart-outline" : 
                  selectedTab === 'upcoming' ? "calendar-outline" :
                  selectedTab === 'past' ? "time-outline" :
                  "airplane-outline"
                } 
                size={64} 
                color="#d1d5db" 
              />
              <Text style={styles.emptyTitle}>
                {searchQuery ? 'Aucun voyage trouvé' : 
                 selectedTab === 'favorites' ? 'Aucun voyage favori' :
                 selectedTab === 'upcoming' ? 'Aucun voyage à venir' :
                 selectedTab === 'past' ? 'Aucun voyage passé' :
                 'Aucun voyage'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery ? 'Essayez une autre recherche' : 
                 selectedTab === 'favorites' ? 'Ajoutez des voyages en favoris' :
                 'Créez votre premier voyage !'}
              </Text>
              {!searchQuery && selectedTab === 'all' && (
                <TouchableOpacity
                  style={styles.createButton}
                  onPress={() => router.push('/modal/add-trip')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add" size={20} color="white" />
                  <Text style={styles.createButtonText}>Créer un voyage</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredTrips.map((trip) => (
              <TouchableOpacity
                key={trip.id}
                style={styles.tripCard}
                onPress={() => router.push(`/trip/${trip.id}` as any)}
                activeOpacity={0.9}
              >
                <View style={styles.tripImageContainer}>
                  <Image source={getImageSource(trip)} style={styles.tripImage} />
                  <View style={styles.imageOverlay} />
                  <View style={styles.imageContent}>
                    <View style={styles.titleRow}>
                      <Text style={styles.tripTitle} numberOfLines={1}>
                        {trip.title}
                      </Text>
                      <TouchableOpacity 
                        style={styles.favoriteButton}
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleFavorite(trip.id || '');
                        }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons 
                          name={favorites.has(trip.id || '') ? "heart" : "heart-outline"} 
                          size={24} 
                          color={favorites.has(trip.id || '') ? "#ef4444" : "white"} 
                        />
                      </TouchableOpacity>
                    </View>
                    <View style={styles.location}>
                      <Ionicons name="location-outline" size={16} color="white" />
                      <Text style={styles.locationText} numberOfLines={1}>
                        {trip.destination}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.tripInfo}>
                  <View style={styles.date}>
                    <Ionicons name="calendar-outline" size={16} color="#6b7280" />
                    <Text style={styles.dateText} numberOfLines={1}>
                      {trip.startDate ? new Date(trip.startDate).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : 'Non défini'} - 
                      {trip.endDate ? new Date(trip.endDate).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : 'Non défini'}
                    </Text>
                  </View>
                  <View style={styles.photos}>
                    {trip.photos && trip.photos.length > 0 ? (
                      <>
                        <View style={styles.photoCircle} />
                        <View style={[styles.photoCircle, styles.photoCircle2]} />
                        <View style={[styles.photoCircle, styles.photoCircle3]}>
                          <Text style={styles.photoCount}>
                            {trip.photos.length > 99 ? '99+' : trip.photos.length}
                          </Text>
                        </View>
                      </>
                    ) : (
                      <Text style={styles.noPhotos}>Pas de photos</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Modal des filtres */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.modalOverlayTouchable}
            activeOpacity={1}
            onPress={() => setFilterModalVisible(false)}
          />
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtres</Text>
              <TouchableOpacity 
                onPress={() => setFilterModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.filterOptions}>
              <TouchableOpacity 
                style={[
                  styles.filterOption,
                  selectedFilters.upcoming && styles.filterOptionActive
                ]}
                onPress={() => setSelectedFilters(prev => ({ ...prev, upcoming: !prev.upcoming }))}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name={selectedFilters.upcoming ? "checkmark-circle" : "ellipse-outline"} 
                  size={20} 
                  color={selectedFilters.upcoming ? "#a855f7" : "#6b7280"} 
                />
                <Text style={[
                  styles.filterOptionText,
                  selectedFilters.upcoming && styles.filterOptionTextActive
                ]}>
                  Voyages à venir
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.filterOption,
                  selectedFilters.past && styles.filterOptionActive
                ]}
                onPress={() => setSelectedFilters(prev => ({ ...prev, past: !prev.past }))}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name={selectedFilters.past ? "checkmark-circle" : "ellipse-outline"} 
                  size={20} 
                  color={selectedFilters.past ? "#a855f7" : "#6b7280"} 
                />
                <Text style={[
                  styles.filterOptionText,
                  selectedFilters.past && styles.filterOptionTextActive
                ]}>
                  Voyages passés
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.filterOption,
                  selectedFilters.favorites && styles.filterOptionActive
                ]}
                onPress={() => setSelectedFilters(prev => ({ ...prev, favorites: !prev.favorites }))}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name={selectedFilters.favorites ? "checkmark-circle" : "ellipse-outline"} 
                  size={20} 
                  color={selectedFilters.favorites ? "#a855f7" : "#6b7280"} 
                />
                <Text style={[
                  styles.filterOptionText,
                  selectedFilters.favorites && styles.filterOptionTextActive
                ]}>
                  Favoris seulement
                </Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={clearFilters}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>Réinitialiser</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.applyButton}
                onPress={() => setFilterModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.applyButtonText}>Appliquer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/modal/add-trip')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color="white" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f9fafb' 
  },
  centered: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  loadingText: { 
    marginTop: 16, 
    fontSize: 16, 
    color: '#6b7280' 
  },
  header: { 
    backgroundColor: '#fff', 
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
  },
  title: { 
    fontSize: 32, 
    fontWeight: 'bold', 
    color: '#111827', 
    marginBottom: 16 
  },
  searchContainer: { 
    flexDirection: 'row', 
    gap: 12 
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    gap: 12,
  },
  searchInput: { 
    flex: 1, 
    fontSize: 16, 
    color: '#111827',
    padding: 0,
  },
  filterButton: {
    width: 48,
    height: 48,
    backgroundColor: '#a855f7',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    backgroundColor: '#ef4444',
    borderRadius: 4,
  },
  tabs: { 
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  tabsContent: {
    paddingRight: 20,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'white',
    marginRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  activeTab: { 
    backgroundColor: '#a855f7',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  tabText: { 
    fontSize: 14, 
    color: '#6b7280', 
    fontWeight: '600' 
  },
  activeTabText: { 
    color: 'white' 
  },
  favoriteBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  activeFiltersContainer: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
  },
  activeFiltersContent: {
    alignItems: 'center',
  },
  activeFilterTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e9d5ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    gap: 4,
  },
  activeFilterText: {
    color: '#a855f7',
    fontSize: 12,
    fontWeight: '600',
  },
  clearFiltersButton: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  clearFiltersText: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '600',
  },
  tripsList: { 
    padding: 20, 
    gap: 20,
    paddingBottom: 100,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: 'white',
    borderRadius: 20,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyTitle: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#111827', 
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtitle: { 
    fontSize: 14, 
    color: '#6b7280', 
    marginTop: 4, 
    textAlign: 'center',
    lineHeight: 20,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#a855f7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
    gap: 8,
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  createButtonText: { 
    color: 'white', 
    fontSize: 14, 
    fontWeight: '600' 
  },
  tripCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  tripImageContainer: { 
    position: 'relative', 
    height: 192 
  },
  tripImage: { 
    width: '100%', 
    height: '100%' 
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  imageContent: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  tripTitle: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: 'white',
    flex: 1,
    marginRight: 8,
  },
  favoriteButton: {
    padding: 4,
  },
  location: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4 
  },
  locationText: { 
    color: 'rgba(255,255,255,0.95)', 
    fontSize: 14,
    flex: 1,
  },
  tripInfo: { 
    padding: 16, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
  },
  date: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8,
    flex: 1,
  },
  dateText: { 
    color: '#6b7280', 
    fontSize: 13,
    flex: 1,
  },
  photos: { 
    flexDirection: 'row', 
    alignItems: 'center',
    marginLeft: 8,
  },
  photoCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#d1d5db',
    borderWidth: 2,
    borderColor: 'white',
    marginLeft: -8,
  },
  photoCircle2: { 
    backgroundColor: '#9ca3af' 
  },
  photoCircle3: {
    backgroundColor: '#6b7280',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCount: { 
    fontSize: 10, 
    color: 'white', 
    fontWeight: '600' 
  },
  noPhotos: { 
    fontSize: 12, 
    color: '#9ca3af', 
    fontStyle: 'italic' 
  },
  fab: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 90 : 80,
    right: 24,
    width: 56,
    height: 56,
    backgroundColor: '#a855f7',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  // Styles pour le modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalOverlayTouchable: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '50%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  filterOptions: {
    gap: 12,
    marginBottom: 32,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
  },
  filterOptionActive: {
    backgroundColor: '#f3e8ff',
  },
  filterOptionText: {
    fontSize: 16,
    color: '#6b7280',
    flex: 1,
  },
  filterOptionTextActive: {
    color: '#a855f7',
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: 'white',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#a855f7',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});