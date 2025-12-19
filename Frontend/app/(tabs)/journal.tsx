import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  RefreshControl,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { API, JournalEntry } from '@/services/api';
import { useAuth } from '@/contexts/auth-context';

const MOOD_ICONS = {
  happy: 'happy-outline',
  excited: 'rocket-outline',
  neutral: 'ellipse-outline',
  tired: 'bed-outline',
  sad: 'sad-outline',
  stressed: 'alert-circle-outline'
} as const;

const MOOD_COLORS = {
  happy: ['#fbbf24', '#f59e0b'],
  excited: ['#ec4899', '#db2777'],
  neutral: ['#6b7280', '#4b5563'],
  tired: ['#8b5cf6', '#7c3aed'],
  sad: ['#3b82f6', '#1d4ed8'],
  stressed: ['#ef4444', '#dc2626']
} as const;

export default function JournalScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);

  const loadTrips = async () => {
    try {
      const data = await API.getTrips();
      setTrips(data);
      if (data.length > 0 && !selectedTrip && data[0].id) {
        setSelectedTrip(data[0].id);
      }
    } catch (error) {
      console.error('Error loading trips:', error);
    }
  };

  const loadJournalEntries = async (tripId: string) => {
    try {
      const entries = await API.getJournalEntries(tripId);
      // Trier par date (plus récent en premier)
      entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setJournalEntries(entries);
    } catch (error) {
      console.error('Error loading journal entries:', error);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  useEffect(() => {
    if (selectedTrip) {
      loadJournalEntries(selectedTrip);
    }
  }, [selectedTrip]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTrips();
    if (selectedTrip) {
      await loadJournalEntries(selectedTrip);
    }
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTripTitle = (tripId: string) => {
    const trip = trips.find(t => t.id === tripId);
    return trip?.title || 'Voyage inconnu';
  };

  const renderJournalEntry = ({ item }: { item: JournalEntry }) => (
    <TouchableOpacity
      style={styles.entryCard}
      onPress={() => router.push(`/journal/entry/${selectedTrip}/${item.id}` as any)}
    >
      <LinearGradient
        colors={MOOD_COLORS[item.mood]}
        style={styles.entryHeader}
      >
        <View style={styles.entryHeaderContent}>
          <Ionicons name={MOOD_ICONS[item.mood]} size={24} color="white" />
          <Text style={styles.entryTitle} numberOfLines={2}>{item.title}</Text>
        </View>
        <Text style={styles.entryDate}>{formatDate(item.date)}</Text>
      </LinearGradient>
      
      <View style={styles.entryContent}>
        <Text style={styles.entryPreview} numberOfLines={3}>
          {item.content || 'Aucun contenu'}
        </Text>
        
        {item.photos.length > 0 && (
          <View style={styles.entryPhotos}>
            <Image source={{ uri: item.photos[0] }} style={styles.entryPhoto} />
            {item.photos.length > 1 && (
              <View style={styles.photoCountBadge}>
                <Text style={styles.photoCountText}>+{item.photos.length - 1}</Text>
              </View>
            )}
          </View>
        )}
        
        {item.tags.length > 0 && (
          <View style={styles.tagsContainer}>
            {item.tags.slice(0, 3).map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>#{tag}</Text>
              </View>
            ))}
            {item.tags.length > 3 && (
              <Text style={styles.moreTagsText}>+{item.tags.length - 3}</Text>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="book-outline" size={48} color="#a855f7" />
          <Text style={styles.loadingText}>Chargement du journal...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#a855f7', '#ec4899']} style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Journal de Voyage</Text>
          <Text style={styles.headerSubtitle}>
            Capturez vos souvenirs et émotions
          </Text>
        </View>
      </LinearGradient>

      {/* Sélecteur de voyage */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.tripSelector}
        contentContainerStyle={styles.tripSelectorContent}
      >
        {trips.map(trip => (
          <TouchableOpacity
            key={trip.id}
            style={[
              styles.tripButton,
              selectedTrip === trip.id && styles.selectedTripButton
            ]}
            onPress={() => setSelectedTrip(trip.id)}
          >
            <Text
              style={[
                styles.tripButtonText,
                selectedTrip === trip.id && styles.selectedTripButtonText
              ]}
              numberOfLines={1}
            >
              {trip.title}
            </Text>
            {selectedTrip === trip.id && (
              <View style={styles.selectedIndicator} />
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Liste des entrées */}
      <FlatList
        data={journalEntries}
        renderItem={renderJournalEntry}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.journalList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#a855f7']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>Aucune entrée</Text>
            <Text style={styles.emptySubtitle}>
              Commencez à écrire votre journal pour ce voyage
            </Text>
            <TouchableOpacity
              style={styles.createEntryButton}
              onPress={() => {
                if (selectedTrip) {
                  router.push(`/journal/new/${selectedTrip}` as any);
                } else {
                  Alert.alert('Sélectionnez d\'abord un voyage');
                }
              }}
            >
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.createEntryText}>Nouvelle entrée</Text>
            </TouchableOpacity>
          </View>
        }
        ListHeaderComponent={
          journalEntries.length > 0 ? (
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderTitle}>
                {getTripTitle(selectedTrip || '')}
              </Text>
              <Text style={styles.listHeaderSubtitle}>
                {journalEntries.length} entrée{journalEntries.length > 1 ? 's' : ''}
              </Text>
            </View>
          ) : null
        }
      />

      {/* Bouton flottant */}
      {selectedTrip && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push(`/journal/new/${selectedTrip}` as any)}
        >
          <Ionicons name="add" size={28} color="white" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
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
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerContent: {
    marginTop: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  tripSelector: {
    backgroundColor: 'white',
    paddingVertical: 12,
  },
  tripSelectorContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tripButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  selectedTripButton: {
    backgroundColor: '#a855f7',
  },
  tripButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  selectedTripButtonText: {
    color: 'white',
  },
  selectedIndicator: {
    position: 'absolute',
    bottom: -6,
    left: '50%',
    transform: [{ translateX: -4 }],
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#a855f7',
  },
  journalList: {
    padding: 16,
    paddingBottom: 100,
  },
  listHeader: {
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  listHeaderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  listHeaderSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  entryCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  entryHeader: {
    padding: 16,
  },
  entryHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  entryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
  },
  entryDate: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  entryContent: {
    padding: 16,
  },
  entryPreview: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  entryPhotos: {
    position: 'relative',
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  entryPhoto: {
    width: '100%',
    height: '100%',
  },
  photoCountBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  photoCountText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '600',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  tag: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  moreTagsText: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: 'white',
    borderRadius: 20,
    marginTop: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  createEntryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#a855f7',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
    gap: 8,
  },
  createEntryText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 80,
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
    elevation: 5,
  },
});