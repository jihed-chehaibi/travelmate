import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  KeyboardAvoidingView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { API } from '@/services/api';

export default function NewJournalEntryScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const router = useRouter();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Erreur', 'Le titre est requis');
      return;
    }

    if (!content.trim()) {
      Alert.alert('Erreur', 'Le contenu est requis');
      return;
    }

    try {
      setLoading(true);

      const entryData = {
        title: title.trim(),
        content: content.trim(),
        date: new Date().toISOString(),
        mood: 'neutral' as const,
        photos: [],
        tags: [],
      };

      await API.createJournalEntry(tripId!, entryData);
      
      Alert.alert('Succès', 'Entrée créée', [
        { 
          text: 'OK', 
          onPress: () => router.back() 
        }
      ]);
    } catch (error) {
      console.error('Error saving entry:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView}>
          {/* Header */}
          <LinearGradient colors={['#a855f7', '#ec4899']} style={styles.header}>
            <View style={styles.headerTop}>
              <TouchableOpacity onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={24} color="white" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Nouvelle entrée</Text>
              <View style={{ width: 24 }} /> {/* Espace pour aligner */}
            </View>
          </LinearGradient>

          {/* Formulaire */}
          <View style={styles.form}>
            {/* Titre */}
            <Text style={styles.label}>Titre</Text>
            <TextInput
              style={styles.titleInput}
              placeholder="Titre de l'entrée"
              placeholderTextColor="#9ca3af"
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />

            {/* Contenu */}
            <Text style={styles.label}>Contenu</Text>
            <TextInput
              style={styles.contentInput}
              placeholder="Racontez votre journée..."
              placeholderTextColor="#9ca3af"
              value={content}
              onChangeText={setContent}
              multiline
              numberOfLines={10}
              textAlignVertical="top"
            />

            {/* Note */}
            <View style={styles.noteBox}>
              <Ionicons name="information-circle" size={20} color="#6b7280" />
              <Text style={styles.noteText}>
                Vous pourrez ajouter des photos et des tags plus tard
              </Text>
            </View>
          </View>

          {/* Bouton de sauvegarde */}
          <TouchableOpacity 
            style={styles.saveButton} 
            onPress={handleSave}
            disabled={loading}
          >
            <LinearGradient
              colors={['#a855f7', '#ec4899']}
              style={styles.saveButtonGradient}
            >
              {loading ? (
                <Text style={styles.saveButtonText}>Enregistrement...</Text>
              ) : (
                <Text style={styles.saveButtonText}>Enregistrer</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  form: {
    padding: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  titleInput: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    fontSize: 18,
    color: '#111827',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  contentInput: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    color: '#111827',
    minHeight: 200,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    textAlignVertical: 'top',
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f3f4f6',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  saveButton: {
    marginHorizontal: 24,
    marginBottom: 40,
    borderRadius: 16,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    padding: 20,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});