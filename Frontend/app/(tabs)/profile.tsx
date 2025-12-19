import { useAuth } from '@/contexts/auth-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { 
  View, 
  StyleSheet, 
  ScrollView, 
  Text, 
  TouchableOpacity, 
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  Image,
  Platform
} from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useState, useEffect } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { API } from '@/services/api';

export default function ProfileScreen() {
    const router = useRouter();
    const { logout, user, isLoading, updateProfile, updatePassword } = useAuth();
    
    // États pour les modales
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [passwordModalVisible, setPasswordModalVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    
    // États pour les formulaires
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [profileImage, setProfileImage] = useState<string | null>(null);
    
    // États pour le changement de mot de passe
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    // Initialiser les champs avec les données de l'utilisateur
    useEffect(() => {
        if (user) {
            setName(user.name || '');
            setEmail(user.email || '');
            setProfileImage((user as any).profileImage || null);
        }
    }, [user]);

    const stats = [
        { label: 'Voyages', value: '12', icon: 'map-outline', colors: ['#a855f7', '#ec4899'] as const },
        { label: 'Photos', value: '250', icon: 'camera', colors: ['#3b82f6', '#06b6d4'] as const },
        { label: 'Favoris', value: '12', icon: 'heart-outline', colors: ['#ef4444', '#f43f5e'] as const }
    ];

    // Gestion de la déconnexion
    const handleLogout = async () => {
        Alert.alert(
            'Déconnexion',
            'Êtes-vous sûr de vouloir vous déconnecter ?',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Déconnexion',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await logout();
                            router.replace('/login');
                        } catch (error) {
                            console.error('Erreur lors de la déconnexion:', error);
                            Alert.alert('Erreur', 'Impossible de se déconnecter');
                        }
                    }
                }
            ]
        );
    };

    // Sélectionner une image de profil
    const pickProfileImage = async () => {
        try {
            const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
            
            if (!permissionResult.granted) {
                Alert.alert('Permission requise', 'Nous avons besoin de votre permission pour accéder à vos photos.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setUploading(true);
                try {
                    // Uploader l'image
                    const uploadedUrl = await API.uploadImage(result.assets[0].uri);
                    setProfileImage(uploadedUrl);
                } catch (error) {
                    console.error('Erreur lors du téléchargement de l\'image:', error);
                    Alert.alert('Erreur', 'Impossible de télécharger l\'image');
                } finally {
                    setUploading(false);
                }
            }
        } catch (error) {
            console.error('Erreur lors de la sélection de l\'image:', error);
            Alert.alert('Erreur', 'Impossible de sélectionner l\'image');
        }
    };

    // Mettre à jour le profil
    const handleUpdateProfile = async () => {
        if (!name.trim() || !email.trim()) {
            Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
            return;
        }

        if (!validateEmail(email)) {
            Alert.alert('Erreur', 'Veuillez entrer une adresse email valide');
            return;
        }

        setLoading(true);
        try {
            const updateData: any = {
                name: name.trim(),
                email: email.trim(),
            };

            if (profileImage) {
                updateData.profileImage = profileImage;
            }

            await updateProfile(updateData);
            setEditModalVisible(false);
            Alert.alert('Succès', 'Profil mis à jour avec succès');
        } catch (error: any) {
            console.error('Erreur lors de la mise à jour du profil:', error);
            Alert.alert('Erreur', error.message || 'Impossible de mettre à jour le profil');
        } finally {
            setLoading(false);
        }
    };

    // Changer le mot de passe
    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            Alert.alert('Erreur', 'Veuillez remplir tous les champs');
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert('Erreur', 'Les nouveaux mots de passe ne correspondent pas');
            return;
        }

        if (newPassword.length < 6) {
            Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
            return;
        }

        setLoading(true);
        try {
            await updatePassword(currentPassword, newPassword);
            setPasswordModalVisible(false);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            Alert.alert('Succès', 'Mot de passe modifié avec succès');
        } catch (error: any) {
            console.error('Erreur lors du changement de mot de passe:', error);
            Alert.alert('Erreur', error.message || 'Impossible de modifier le mot de passe');
        } finally {
            setLoading(false);
        }
    };

    // Valider l'email
    const validateEmail = (email: string) => {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    };

    // Si le chargement est en cours
    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#a855f7" />
                    <Text style={styles.loadingText}>Chargement du profil...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header avec dégradé */}
                <LinearGradient
                    colors={['#a855f7', '#ec4899']}
                    style={styles.header}
                >
                    <Text style={styles.headerTitle}>Profil</Text>

                    {/* Carte de profil */}
                    <View style={styles.profileCard}>
                        <View style={styles.profileHeader}>
                            {/* Avatar avec initiale ou image */}
                            <TouchableOpacity onPress={pickProfileImage} disabled={uploading}>
                                <View style={styles.avatarContainer}>
                                    {profileImage ? (
                                        <Image 
                                            source={{ uri: profileImage }} 
                                            style={styles.avatarImage}
                                        />
                                    ) : (
                                        <View style={styles.avatar}>
                                            <Text style={styles.avatarText}>
                                                {user?.name?.charAt(0).toUpperCase() || 'U'}
                                            </Text>
                                        </View>
                                    )}
                                    {uploading && (
                                        <View style={styles.avatarOverlay}>
                                            <ActivityIndicator size="small" color="white" />
                                        </View>
                                    )}
                                    <View style={styles.editAvatarButton}>
                                        <Ionicons name="camera" size={16} color="white" />
                                    </View>
                                </View>
                            </TouchableOpacity>
                            <View style={styles.profileInfo}>
                                {/* Nom de l'utilisateur connecté */}
                                <Text style={styles.profileName}>
                                    {user?.name || 'Utilisateur'}
                                </Text>
                                {/* Email de l'utilisateur connecté */}
                                <Text style={styles.profileEmail}>
                                    {user?.email || 'Non connecté'}
                                </Text>
                                
                                <TouchableOpacity 
                                    style={styles.editProfileButton}
                                    onPress={() => setEditModalVisible(true)}
                                >
                                    <Ionicons name="create-outline" size={16} color="#a855f7" />
                                    <Text style={styles.editProfileText}>Modifier le profil</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                        
                        {/* Statistiques */}
                        <View style={styles.statsGrid}>
                            {stats.map((stat, idx) => (
                                <View key={idx} style={styles.statItem}>
                                    <LinearGradient
                                        colors={stat.colors}
                                        style={styles.statIcon}
                                    >
                                        <Ionicons name={stat.icon as any} size={24} color="white" />
                                    </LinearGradient>
                                    <Text style={styles.statValue}>{stat.value}</Text>
                                    <Text style={styles.statLabel}>{stat.label}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                </LinearGradient>

                {/* Contenu */}
                <View style={styles.content}>
                    {/* Options de menu */}
                    {user && (
                        <>
                            <TouchableOpacity 
                                style={styles.menuItem}
                                onPress={() => setEditModalVisible(true)}
                            >
                                <LinearGradient
                                    colors={['#10b981', '#34d399']}
                                    style={styles.menuItemIcon}
                                >
                                    <Ionicons name='person-outline' size={24} color='white' />
                                </LinearGradient>
                                <View style={styles.menuItemContent}>
                                    <Text style={styles.menuItemTitle}>Informations personnelles</Text>
                                    <Text style={styles.menuItemSubTitle}>Modifier vos informations de profil</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={styles.menuItem}
                                onPress={() => setPasswordModalVisible(true)}
                            >
                                <LinearGradient
                                    colors={['#f59e0b', '#fbbf24']}
                                    style={styles.menuItemIcon}
                                >
                                    <Ionicons name='shield-outline' size={24} color='white' />
                                </LinearGradient>
                                <View style={styles.menuItemContent}>
                                    <Text style={styles.menuItemTitle}>Sécurité</Text>
                                    <Text style={styles.menuItemSubTitle}>Changer votre mot de passe</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.menuItem}>
                                <LinearGradient
                                    colors={['#3b82f6', '#06b6d4']}
                                    style={styles.menuItemIcon}
                                >
                                    <Ionicons name='notifications-outline' size={24} color='white' />
                                </LinearGradient>
                                <View style={styles.menuItemContent}>
                                    <Text style={styles.menuItemTitle}>Notifications</Text>
                                    <Text style={styles.menuItemSubTitle}>Gérer vos préférences de notifications</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.menuItem}>
                                <LinearGradient
                                    colors={['#8b5cf6', '#a855f7']}
                                    style={styles.menuItemIcon}
                                >
                                    <Ionicons name='settings-outline' size={24} color='white' />
                                </LinearGradient>
                                <View style={styles.menuItemContent}>
                                    <Text style={styles.menuItemTitle}>Paramètres</Text>
                                    <Text style={styles.menuItemSubTitle}>Préférences de l'application</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                            </TouchableOpacity>
                        </>
                    )}

                    {/* Option Déconnexion */}
                    <TouchableOpacity
                        style={[styles.menuItem, styles.logoutMenuItem]}
                        onPress={handleLogout}
                        disabled={isLoading}
                    >
                        <LinearGradient
                            colors={['#ef4444', '#f43f5e']}
                            style={styles.menuItemIcon}
                        >
                            <Ionicons name='log-out-outline' size={24} color='white' />
                        </LinearGradient>
                        <View style={styles.menuItemContent}>
                            <Text style={styles.menuItemTitle}>Déconnexion</Text>
                            <Text style={styles.menuItemSubTitle}>
                                {user?.email === 'Non connecté' 
                                    ? 'Connectez-vous pour accéder à toutes les fonctionnalités' 
                                    : 'Se déconnecter de votre compte'}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Modal de modification du profil */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={editModalVisible}
                onRequestClose={() => setEditModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Modifier le profil</Text>
                            <TouchableOpacity 
                                onPress={() => setEditModalVisible(false)}
                                disabled={loading}
                            >
                                <Ionicons name="close" size={24} color="#6b7280" />
                            </TouchableOpacity>
                        </View>
                        
                        <ScrollView style={styles.modalContent}>
                            {/* Photo de profil */}
                            <View style={styles.avatarSection}>
                                <TouchableOpacity 
                                    onPress={pickProfileImage} 
                                    disabled={uploading || loading}
                                    style={styles.avatarModalContainer}
                                >
                                    {profileImage ? (
                                        <Image 
                                            source={{ uri: profileImage }} 
                                            style={styles.avatarModalImage}
                                        />
                                    ) : (
                                        <View style={styles.avatarModal}>
                                            <Text style={styles.avatarModalText}>
                                                {name.charAt(0).toUpperCase() || 'U'}
                                            </Text>
                                        </View>
                                    )}
                                    {uploading && (
                                        <View style={styles.avatarOverlay}>
                                            <ActivityIndicator size="small" color="white" />
                                        </View>
                                    )}
                                    <View style={styles.editAvatarModalButton}>
                                        <Ionicons name="camera" size={16} color="white" />
                                    </View>
                                </TouchableOpacity>
                                <Text style={styles.avatarLabel}>Changer la photo de profil</Text>
                            </View>

                            {/* Formulaire */}
                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Nom complet *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Votre nom"
                                    placeholderTextColor="#9ca3af"
                                    editable={!loading}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Adresse email *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={email}
                                    onChangeText={setEmail}
                                    placeholder="votre@email.com"
                                    placeholderTextColor="#9ca3af"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    editable={!loading}
                                />
                            </View>

                            {loading && (
                                <View style={styles.loadingContainerModal}>
                                    <ActivityIndicator size="small" color="#a855f7" />
                                    <Text style={styles.loadingTextModal}>Mise à jour en cours...</Text>
                                </View>
                            )}
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity 
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setEditModalVisible(false)}
                                disabled={loading}
                            >
                                <Text style={styles.cancelButtonText}>Annuler</Text>
                            </TouchableOpacity>
                            
                            <TouchableOpacity 
                                style={[styles.modalButton, styles.saveButton]}
                                onPress={handleUpdateProfile}
                                disabled={loading}
                            >
                                <Text style={styles.saveButtonText}>
                                    {loading ? 'En cours...' : 'Enregistrer'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal de changement de mot de passe */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={passwordModalVisible}
                onRequestClose={() => setPasswordModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Changer le mot de passe</Text>
                            <TouchableOpacity 
                                onPress={() => setPasswordModalVisible(false)}
                                disabled={loading}
                            >
                                <Ionicons name="close" size={24} color="#6b7280" />
                            </TouchableOpacity>
                        </View>
                        
                        <ScrollView style={styles.modalContent}>
                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Mot de passe actuel *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={currentPassword}
                                    onChangeText={setCurrentPassword}
                                    placeholder="Entrez votre mot de passe actuel"
                                    placeholderTextColor="#9ca3af"
                                    secureTextEntry
                                    editable={!loading}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Nouveau mot de passe *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={newPassword}
                                    onChangeText={setNewPassword}
                                    placeholder="Entrez le nouveau mot de passe"
                                    placeholderTextColor="#9ca3af"
                                    secureTextEntry
                                    editable={!loading}
                                />
                                <Text style={styles.helperText}>
                                    Minimum 6 caractères
                                </Text>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Confirmer le mot de passe *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    placeholder="Confirmez le nouveau mot de passe"
                                    placeholderTextColor="#9ca3af"
                                    secureTextEntry
                                    editable={!loading}
                                />
                            </View>

                            {loading && (
                                <View style={styles.loadingContainerModal}>
                                    <ActivityIndicator size="small" color="#a855f7" />
                                    <Text style={styles.loadingTextModal}>Modification en cours...</Text>
                                </View>
                            )}
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity 
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setPasswordModalVisible(false)}
                                disabled={loading}
                            >
                                <Text style={styles.cancelButtonText}>Annuler</Text>
                            </TouchableOpacity>
                            
                            <TouchableOpacity 
                                style={[styles.modalButton, styles.saveButton]}
                                onPress={handleChangePassword}
                                disabled={loading}
                            >
                                <Text style={styles.saveButtonText}>
                                    {loading ? 'En cours...' : 'Modifier'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f9fafb'
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 16 : 32,
        paddingBottom: 128,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 32
    },
    profileCard: {
        backgroundColor: 'white',
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
        gap: 16
    },
    avatarContainer: {
        position: 'relative',
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#a855f7',
        justifyContent: 'center',
        alignItems: 'center'
    },
    avatarImage: {
        width: 80,
        height: 80,
        borderRadius: 40,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: 'white'
    },
    avatarOverlay: {
        position: 'absolute',
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    editAvatarButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#a855f7',
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'white',
    },
    profileInfo: {
        flex: 1
    },
    profileName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 4
    },
    profileEmail: {
        fontSize: 14,
        color: '#6b7280',
        marginBottom: 12
    },
    editProfileButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f3e8ff',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        alignSelf: 'flex-start',
        gap: 4
    },
    editProfileText: {
        fontSize: 12,
        color: '#a855f7',
        fontWeight: '600'
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 12
    },
    statItem: {
        flex: 1,
        alignItems: 'center'
    },
    statIcon: {
        width: 48,
        height: 48,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 2
    },
    statLabel: {
        fontSize: 12,
        color: '#6b7280'
    },
    content: {
        padding: 24,
        marginTop: -80,
    },
    menuItem: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2
    },
    logoutMenuItem: {
        marginTop: 20,
    },
    menuItemIcon: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16
    },
    menuItemContent: {
        flex: 1
    },
    menuItemTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
        marginBottom: 4
    },
    menuItemSubTitle: {
        fontSize: 12,
        color: '#6b7280'
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#6b7280'
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        maxHeight: '90%',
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
    modalContent: {
        maxHeight: 400,
    },
    avatarSection: {
        alignItems: 'center',
        marginBottom: 24,
    },
    avatarModalContainer: {
        position: 'relative',
        marginBottom: 8,
    },
    avatarModal: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#a855f7',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarModalImage: {
        width: 100,
        height: 100,
        borderRadius: 50,
    },
    avatarModalText: {
        fontSize: 40,
        fontWeight: 'bold',
        color: 'white'
    },
    editAvatarModalButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#a855f7',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'white',
    },
    avatarLabel: {
        fontSize: 12,
        color: '#6b7280',
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
    },
    helperText: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 4,
    },
    input: {
        backgroundColor: '#f9fafb',
        borderWidth: 1,
        borderColor: '#e5e7eb',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: '#111827',
    },
    loadingContainerModal: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 16,
        gap: 8,
    },
    loadingTextModal: {
        fontSize: 14,
        color: '#6b7280',
    },
    modalFooter: {
        flexDirection: 'row',
        gap: 12,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#f3f4f6',
    },
    modalButton: {
        flex: 1,
        paddingVertical: 16,
        alignItems: 'center',
        borderRadius: 12,
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: '#f3f4f6',
    },
    saveButton: {
        backgroundColor: '#a855f7',
    },
    cancelButtonText: {
        color: '#374151',
        fontSize: 16,
        fontWeight: '600',
    },
    saveButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});