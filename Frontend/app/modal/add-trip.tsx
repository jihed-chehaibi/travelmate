import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
  Platform,
  ActivityIndicator
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { API } from "@/services/api";
import { OFFLINE } from "@/services/offline"; // Si vous avez une gestion offline
import { useAuth } from "@/contexts/auth-context"; // Pour lier le trip à l'utilisateur
import DateTimePicker from '@react-native-community/datetimepicker'; // Pour un meilleur sélecteur de date
import Ionicons from '@expo/vector-icons/Ionicons';

export default function AddTripScreen() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  // Pour le sélecteur de date
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(new Date());
  const [tempEndDate, setTempEndDate] = useState(new Date());

  // Sélection d'images améliorée
  const pickImages = async () => {
    try {
      // Demander la permission si ce n'est pas déjà fait
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Permission requise',
            'Nous avons besoin de votre permission pour accéder à vos photos.',
            [{ text: 'OK' }]
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        aspect: [4, 3],
        quality: 0.8,
        selectionLimit: 10, // Limite à 10 images
      });

      if (!result.canceled && result.assets) {
        const newImages = result.assets.map(asset => asset.uri);
        setImages(prev => [...prev, ...newImages]);
      }
    } catch (error) {
      console.error('Erreur lors de la sélection des images:', error);
      Alert.alert(
        'Erreur',
        'Impossible de sélectionner des images. Veuillez réessayer.'
      );
    }
  };

  // Prendre une photo avec la caméra
  const takePhoto = async () => {
    try {
      // Demander la permission caméra
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Autorisez l\'accès à la caméra.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImages(prev => [...prev, result.assets[0].uri]);
      }
    } catch (error) {
      console.error('Erreur avec la caméra:', error);
      Alert.alert('Erreur', 'Impossible d\'accéder à la caméra.');
    }
  };

  // Formater la date pour l'affichage
  const formatDateForDisplay = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  // Formater la date pour l'API
  const formatDateForAPI = (date: Date) => {
    return date.toISOString().split('T')[0]; // Format YYYY-MM-DD
  };

  // Gestion du sélecteur de date de début
  const onStartDateChange = (event: any, selectedDate?: Date) => {
    setShowStartDatePicker(false);
    if (selectedDate) {
      setTempStartDate(selectedDate);
      setStartDate(formatDateForAPI(selectedDate));
    }
  };

  // Gestion du sélecteur de date de fin
  const onEndDateChange = (event: any, selectedDate?: Date) => {
    setShowEndDatePicker(false);
    if (selectedDate) {
      setTempEndDate(selectedDate);
      setEndDate(formatDateForAPI(selectedDate));
    }
  };

  // Supprimer une image
  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  // Valider le formulaire
  const validateForm = () => {
    const errors: string[] = [];

    if (!title.trim()) errors.push("Le titre est requis");
    if (!destination.trim()) errors.push("La destination est requise");
    
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (start > end) {
        errors.push("La date de début doit être avant la date de fin");
      }
    }

    if (images.length === 0) {
      errors.push("Ajoutez au moins une photo");
    }

    return errors;
  };

  // Sauvegarder le voyage
  const handleSaveTrip = async () => {
  try {
    setIsUploading(true);
    
    // Upload des images
    const uploadedPhotos: string[] = [];
    for (const imgUri of images) {
      try {
        const url = await API.uploadImage(imgUri);
        uploadedPhotos.push(url);
      } catch (uploadError) {
        console.error('Failed to upload image:', uploadError);
      }
    }

    // Création du trip
    const trip = {
      title: title.trim(),
      destination: destination.trim(),
      startDate: startDate || '',
      endDate: endDate || '',
      description: description.trim(),
      photos: uploadedPhotos,
      image: uploadedPhotos[0] || "",
      location: { lat: 0, lng: 0 },
      createdAt: new Date().toISOString(),
      createdBy: 'anonymous', // Ou user?.id si vous gardez l'auth
      updatedAt: new Date().toISOString(),
      favorite: false
    };

    const newTrip = await API.createTrip(trip);
    
    Alert.alert('Succès', 'Voyage créé avec succès !', [
      {
        text: 'OK',
        onPress: () => {
          resetForm();
          router.back();
        }
      }
    ]);

  } catch (err: any) {
    console.error('Error creating trip:', err);
    Alert.alert('Erreur', err.message || 'Impossible de créer le voyage');
  } finally {
    setIsUploading(false);
  }
};

  // Sauvegarde hors ligne
  const saveTripOffline = async () => {
    try {
      const trip = {
        title: title.trim(),
        destination: destination.trim(),
        startDate: startDate || '',
        endDate: endDate || '',
        description: description.trim(),
        photos: images, // Garder les URIs locales
        image: images[0] || "",
        location: { lat: 0, lng: 0 },
        createdAt: new Date().toISOString(),
        createdBy: user?.id || 'anonymous'
      };

      await OFFLINE.addToQueue({
        type: 'CREATE',
        endpoint: '/trips',
        method: 'POST',
        payload: trip
      });

      Alert.alert(
        "Sauvegardé hors ligne",
        "Votre voyage a été sauvegardé localement et sera synchronisé lorsque vous serez connecté.",
        [
          {
            text: "OK",
            onPress: () => {
              resetForm();
              router.back();
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error saving offline:', error);
      Alert.alert("Erreur", "Impossible de sauvegarder hors ligne.");
    }
  };

  // Réinitialiser le formulaire
  const resetForm = () => {
    setTitle("");
    setDestination("");
    setStartDate("");
    setEndDate("");
    setDescription("");
    setImages([]);
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      {/* En-tête */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.heading}>Nouveau voyage</Text>
      </View>

      {/* Formulaire */}
      <View style={styles.form}>
        {/* Titre */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Titre <Text style={styles.required}>*</Text>
          </Text>
          <TextInput 
            style={styles.input} 
            value={title} 
            onChangeText={setTitle} 
            placeholder="Ex: Vacances à Bali"
            maxLength={100}
          />
        </View>

        {/* Destination */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Destination <Text style={styles.required}>*</Text>
          </Text>
          <TextInput 
            style={styles.input} 
            value={destination} 
            onChangeText={setDestination} 
            placeholder="Ex: Bali, Indonésie"
            maxLength={100}
          />
        </View>

        {/* Dates */}
        <View style={styles.dateRow}>
          <View style={styles.dateInput}>
            <Text style={styles.label}>Date de début</Text>
            <TouchableOpacity 
              style={styles.dateButton}
              onPress={() => setShowStartDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color="#6b7280" />
              <Text style={styles.dateButtonText}>
                {startDate ? formatDateForDisplay(new Date(startDate)) : "Sélectionner"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.dateInput}>
            <Text style={styles.label}>Date de fin</Text>
            <TouchableOpacity 
              style={styles.dateButton}
              onPress={() => setShowEndDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color="#6b7280" />
              <Text style={styles.dateButtonText}>
                {endDate ? formatDateForDisplay(new Date(endDate)) : "Sélectionner"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {showStartDatePicker && (
          <DateTimePicker
            value={tempStartDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onStartDateChange}
          />
        )}

        {showEndDatePicker && (
          <DateTimePicker
            value={tempEndDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onEndDateChange}
          />
        )}

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            numberOfLines={4}
            value={description}
            onChangeText={setDescription}
            placeholder="Décrivez votre voyage, les activités prévues, etc."
            maxLength={500}
          />
          <Text style={styles.charCount}>
            {description.length}/500 caractères
          </Text>
        </View>

        {/* Photos */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Photos <Text style={styles.required}>*</Text>
          </Text>
          <Text style={styles.subLabel}>
            Sélectionnez au moins une photo (max 10)
          </Text>
          
          {/* Galerie d'images */}
          {images.length > 0 && (
            <View style={styles.imageGallery}>
              {images.map((uri, idx) => (
                <View key={idx} style={styles.imageContainer}>
                  <Image source={{ uri }} style={styles.imagePreview} />
                  <TouchableOpacity 
                    style={styles.removeImageButton}
                    onPress={() => removeImage(idx)}
                  >
                    <Ionicons name="close-circle" size={24} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Boutons d'ajout d'images */}
          <View style={styles.imageButtons}>
            <TouchableOpacity 
              style={[styles.imageButton, styles.galleryButton]}
              onPress={pickImages}
            >
              <Ionicons name="images-outline" size={20} color="#6366f1" />
              <Text style={styles.imageButtonText}>Galerie</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.imageButton, styles.cameraButton]}
              onPress={takePhoto}
            >
              <Ionicons name="camera-outline" size={20} color="#10b981" />
              <Text style={styles.imageButtonText}>Caméra</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bouton de sauvegarde */}
        <TouchableOpacity 
          onPress={handleSaveTrip} 
          disabled={isUploading}
          style={styles.saveButtonContainer}
        >
          <LinearGradient
            colors={["#a855f7", "#ec4899"]}
            style={[styles.saveButton, isUploading && styles.saveButtonDisabled]}
          >
            {isUploading ? (
              <View style={styles.uploadingContainer}>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={styles.saveButtonText}>
                  Création en cours...
                </Text>
              </View>
            ) : (
              <View style={styles.saveButtonContent}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                <Text style={styles.saveButtonText}>
                  Créer le voyage
                </Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Indicateur d'images */}
        {images.length === 0 && (
          <View style={styles.imageHint}>
            <Ionicons name="image-outline" size={48} color="#d1d5db" />
            <Text style={styles.imageHintText}>
              Ajoutez des photos pour rendre votre voyage plus vivant !
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    marginRight: 12,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    flex: 1,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: "#111827",
    marginBottom: 8,
  },
  subLabel: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 12,
  },
  required: {
    color: "#ef4444",
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#111827",
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: "#9ca3af",
    textAlign: 'right',
    marginTop: 4,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  dateInput: {
    flex: 1,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  dateButtonText: {
    fontSize: 16,
    color: "#111827",
    flex: 1,
  },
  imageGallery: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  imageContainer: {
    position: 'relative',
  },
  imagePreview: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  imageButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  imageButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    gap: 8,
  },
  galleryButton: {
    borderColor: '#6366f1',
  },
  cameraButton: {
    borderColor: '#10b981',
  },
  imageButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonContainer: {
    marginTop: 8,
    marginBottom: 32,
  },
  saveButton: {
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  imageHint: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
  },
  imageHintText: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: 'center',
    marginTop: 12,
  },
});