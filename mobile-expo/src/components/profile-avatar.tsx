
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

import { Brand, Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { supabase } from '@/lib/supabase';

const COLORS = Colors.light;
const BUCKET = 'profile-avatars';
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type Props = {
  initials: string;
};

type AvatarRow = {
  avatar_path: string;
};

export default function ProfileAvatar({ initials }: Props) {
  const { user, isAuthenticated } = useAuth();

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const loadAvatar = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setAvatarPath(null);
      setAvatarUrl(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('profile_avatars')
        .select('avatar_path')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      const row = data as AvatarRow | null;

      if (row?.avatar_path) {
        const { data: publicData } = supabase.storage
          .from(BUCKET)
          .getPublicUrl(row.avatar_path);

        setAvatarPath(row.avatar_path);
        setAvatarUrl(publicData.publicUrl);
      } else {
        setAvatarPath(null);
        setAvatarUrl(null);
      }
    } catch (error) {
      console.error('Error cargando foto de perfil:', error);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    void loadAvatar();
  }, [loadAvatar]);

  const pickAvatar = async () => {
    if (!isAuthenticated || !user?.id || uploading) return;

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permiso necesario',
          'Necesitamos permiso para acceder a tus fotografías.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];
      const mimeType = asset.mimeType || 'image/jpeg';

      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
      ) {
        Alert.alert(
          'Formato no compatible',
          'Seleccioná una imagen JPG, PNG o WebP.',
        );
        return;
      }

      if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE) {
        Alert.alert(
          'Imagen demasiado grande',
          'La foto no puede superar los 5 MB.',
        );
        return;
      }

      setUploading(true);

      const response = await fetch(asset.uri);
      const blob = await response.blob();

      if (blob.size > MAX_FILE_SIZE) {
        throw new Error('La imagen supera el límite de 5 MB.');
      }

      const extension =
        mimeType === 'image/png'
          ? 'png'
          : mimeType === 'image/webp'
            ? 'webp'
            : 'jpg';

      const newPath = `${user.id}/avatar-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(newPath, blob, {
          contentType: mimeType,
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: databaseError } = await supabase
        .from('profile_avatars')
        .upsert(
          {
            user_id: user.id,
            avatar_path: newPath,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: 'user_id',
          },
        );

      if (databaseError) {
        await supabase.storage.from(BUCKET).remove([newPath]);
        throw databaseError;
      }

      const oldPath = avatarPath;

      const { data: publicData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(newPath);

      setAvatarPath(newPath);
      setAvatarUrl(publicData.publicUrl);

      if (oldPath && oldPath !== newPath) {
        const { error: removeError } = await supabase.storage
          .from(BUCKET)
          .remove([oldPath]);

        if (removeError) {
          console.error(
            'No se pudo eliminar la foto anterior:',
            removeError,
          );
        }
      }

      Alert.alert(
        'Foto actualizada',
        'Tu foto de perfil se guardó correctamente.',
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar tu foto.';

      Alert.alert('Error', message);
    } finally {
      setUploading(false);
    }
  };

  const deleteAvatar = async () => {
    if (!user?.id || !avatarPath || uploading) return;

    Alert.alert(
      'Eliminar foto',
      '¿Querés eliminar tu foto de perfil?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setUploading(true);

              const { error: databaseError } = await supabase
                .from('profile_avatars')
                .delete()
                .eq('user_id', user.id);

              if (databaseError) throw databaseError;

              const { error: storageError } = await supabase.storage
                .from(BUCKET)
                .remove([avatarPath]);

              setAvatarPath(null);
              setAvatarUrl(null);

              if (storageError) {
                console.error(
                  'No se pudo eliminar el archivo anterior:',
                  storageError,
                );
              }

              Alert.alert(
                'Foto eliminada',
                'Tu foto de perfil fue eliminada.',
              );
            } catch (error) {
              const message =
                error instanceof Error
                  ? error.message
                  : 'No se pudo eliminar la foto.';

              Alert.alert('Error', message);
            } finally {
              setUploading(false);
            }
          },
        },
      ],
    );
  };

  const openAvatarOptions = () => {
    if (!isAuthenticated || uploading || loading) return;

    if (avatarUrl) {
      Alert.alert(
        'Foto de perfil',
        '¿Qué querés hacer?',
        [
          {
            text: 'Cambiar foto',
            onPress: () => void pickAvatar(),
          },
          {
            text: 'Eliminar foto',
            style: 'destructive',
            onPress: () => void deleteAvatar(),
          },
          {
            text: 'Cancelar',
            style: 'cancel',
          },
        ],
      );
    } else {
      Alert.alert(
        'Foto de perfil',
        'Agregá una fotografía a tu perfil.',
        [
          {
            text: 'Seleccionar foto',
            onPress: () => void pickAvatar(),
          },
          {
            text: 'Cancelar',
            style: 'cancel',
          },
        ],
      );
    }
  };

  return (
    <Pressable
      style={styles.avatar}
      onPress={openAvatarOptions}
      disabled={!isAuthenticated || uploading || loading}
      accessibilityRole="button"
      accessibilityLabel="Administrar foto de perfil"
    >
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={styles.image}
        />
      ) : (
        <Text style={styles.initials}>
          {initials}
        </Text>
      )}

      {loading || uploading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={Brand.white} />
        </View>
      ) : isAuthenticated ? (
        <View style={styles.editBadge}>
          <Ionicons
            name="camera"
            size={13}
            color={Brand.white}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    position: 'relative',
  },
  image: {
    width: 76,
    height: 76,
    borderRadius: 25,
    resizeMode: 'cover',
  },
  initials: {
    fontSize: 27,
    fontWeight: '900',
    color: COLORS.primary,
  },
  editBadge: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 25,
    backgroundColor: 'rgba(20, 43, 74, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
