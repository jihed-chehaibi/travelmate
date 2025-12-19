import React from 'react';
import { Image } from 'expo-image';
import { Platform, StyleSheet, ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';

import { HelloWave } from '@/components/hello-wave';
import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/auth-context'; // Import du contexte d'authentification

export const IMAGES_SOURCES = {
  paris: require('@/assets/images/paris.jpeg'),
  tokyo: require('@/assets/images/tokyo.jpeg'),
  bali: require('@/assets/images/bali.jpeg'),
};

export default function HomeScreen() {
  // Utiliser le contexte d'authentification pour récupérer l'utilisateur
  const { user, isLoading, isAuthenticated } = useAuth();
  
  // Récupérer le prénom de l'utilisateur ou utiliser une valeur par défaut
  const getUserFirstName = () => {
    if (!user || !user.name) {
      return 'Amis'; // Valeur par défaut si pas d'utilisateur
    }
    
    // Extraire le prénom (premier mot du nom complet)
    const firstName = user.name.split(' ')[0];
    return firstName;
  };

  const stats = [
    { label: 'Trips', value: 12, icon: 'airplane-outline' },
    { label: 'Photos', value: 240, icon: 'camera-outline' },
    { label: 'Countries', value: 20, icon: 'globe-outline' },
  ] as const;

  const upcomingTrips = [
    {
      id: '1',
      title: 'Trip to Paris',
      date: '10-20 Dec',
      daysLeft: 8,
      image: 'paris'
    },
    {
      id: '2',
      title: 'Trip to Tokyo',
      date: '10-15 Jan',
      daysLeft: 29,
      image: 'tokyo'
    },
  ];

  const activities = [
    { icon: 'walk-outline', text: 'Went for a walk in the park', time: '2 hours ago' },
    { icon: 'camera-outline', text: 'Added 5 new photos to "Summer Trip"', time: '1 day ago' },
    { icon: 'airplane-outline', text: 'Booked a flight to New York', time: '3 days ago' },
  ] as const;

  // Message de bienvenue personnalisé
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Hello';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView>
        {/* Header */}
        <LinearGradient colors={['#a855f7', '#ec4899']} style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greetingText}>
                {getGreeting()}{isLoading ? '...' : ''} , {getUserFirstName()} 🙂
              </Text>
             
              
            </View>
            <TouchableOpacity style={styles.notificationBtn}>
              <Ionicons 
                name="notifications-outline" 
                size={24} 
                color="rgba(255, 255, 255, 0.8)" 
              />
              {!isAuthenticated && (
                <View style={styles.authBadge}>
                  <Text style={styles.authBadgeText}>!</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Stats */}
          <View style={styles.statsContainer}>
            {stats.map((stat, index) => (
              <View key={index} style={styles.statCard}>
                <Ionicons name={stat.icon} color="#fff" style={styles.statIcon} />
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        {/* Content */}
        <View style={styles.homeContent}>
          {/* Upcoming trips */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Trips</Text>
              <TouchableOpacity>
                <Text style={styles.homeSeeAllBtn}>See All</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {upcomingTrips.map((trip) => (
          <TouchableOpacity
            key={trip.id}
            style={styles.tripCard}
          >
            <Image
              source={IMAGES_SOURCES[trip.image as keyof typeof IMAGES_SOURCES] || trip.image}
              style={styles.tripImage}
            />
            <View style={styles.tripInfo}>
              <Text style={styles.tripTitle}>{trip.title}</Text>
              <View style={styles.tripDate}>
                <Ionicons name="calendar-outline" size={16} color="#6b7280" />
                <Text style={styles.tripDateText}>{trip.date}</Text>
              </View>
              <View style={styles.tripBadge}>
                <Text style={styles.tripBadgeText}>Dans {trip.daysLeft} jours</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={{ ...styles.sectionTitle, paddingHorizontal: 12 }}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity>
              <LinearGradient colors={['#a855f7', '#ec4899']} style={styles.quickActionCard}>
                <Ionicons name="add-circle-outline" size={24} color="#fff" />
                <Text style={styles.quickActionLabel}>New Trip</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity>
              <LinearGradient colors={['#3b82f6', '#06b6d4']} style={styles.quickActionCard}>
                <Ionicons name="camera-outline" size={24} color="#fff" />
                <Text style={styles.quickActionLabel}>Add Photo</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity>
              <LinearGradient colors={['#10b981', '#059669']} style={styles.quickActionCard}>
                <Ionicons name="map-outline" size={24} color="#fff" />
                <Text style={styles.quickActionLabel}>Explore</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={{ paddingHorizontal: 12 }}>
            <Text style={{ ...styles.sectionTitle, paddingHorizontal: 12 }}>Recent Activity</Text>

            {activities.map((activity, idx) => (
              <View style={styles.activityCard} key={idx}>
                <Text style={styles.activityIcon}>
                  <Ionicons name={activity.icon} size={24} color="#6b7280" />
                </Text>
                <View>
                  <Text style={styles.activityText}>{activity.text}</Text>
                  <Text style={styles.activityTime}>{activity.time}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Message si non connecté */}
        {!isLoading && !isAuthenticated && (
          <View style={styles.notLoggedInContainer}>
            <LinearGradient 
              colors={['#fef3c7', '#fde68a']} 
              style={styles.notLoggedInCard}
            >
              <Ionicons name="information-circle-outline" size={24} color="#d97706" />
              <View style={styles.notLoggedInTextContainer}>
                <Text style={styles.notLoggedInTitle}>Connectez-vous</Text>
                <Text style={styles.notLoggedInSubtitle}>
                  Pour enregistrer vos voyages et accéder à toutes les fonctionnalités
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.loginButton}
                onPress={() => {
                  // Navigation vers la page de login
                  // Vous devrez peut-être importer useRouter d'expo-router
                  // const router = useRouter();
                  // router.push('/login');
                }}
              >
                <Text style={styles.loginButtonText}>Se connecter</Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb'
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24
  },
  greetingText: {
    color: 'rgba(255, 255, 255, 1)',
    fontSize: 30,
    fontWeight: 'bold',
  },
  firstnameText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 4,
  },
  userEmail: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    marginTop: 2,
  },
  notificationBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  authBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  authBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center'
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  statValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold'
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
  },
  homeContent: {
    padding: 24,
    paddingBottom: 0,
    marginBottom: 0,
  },
  section: {
    marginBottom: 24,
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  homeSeeAllBtn: {
    color: '#a855f7',
    fontSize: 14,
    fontWeight: 'bold'
  },
  tripCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    marginBottom: 12,
    marginHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tripImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  tripInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  tripTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  tripDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  tripDateText: {
    color: '#6b7280',
    fontSize: 14,
  },
  tripBadge: {
    backgroundColor: '#ede9fe',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  tripBadgeText: {
    color: '#7c3aed',
    fontSize: 12,
    fontWeight: 'bold',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
  },
  quickActionCard: {
    width: 110,
    height: 110,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActionLabel: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '600',
  },
  activityCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    marginTop: 8,
  },
  activityIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  activityText: {
    fontSize: 14,
    color: '#111827',
    marginBottom: 4,
  },
  activityTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
  notLoggedInContainer: {
    padding: 12,
    marginTop: 8,
    marginBottom: 24,
  },
  notLoggedInCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  notLoggedInTextContainer: {
    flex: 1,
  },
  notLoggedInTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 2,
  },
  notLoggedInSubtitle: {
    fontSize: 12,
    color: '#92400e',
    opacity: 0.8,
  },
  loginButton: {
    backgroundColor: '#a855f7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
});