
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';

import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  createBusiness,
  type MarketMediaAsset,
} from '@/data/market-store';

const C = Colors.light;

export default function CreateBusinessScreen() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Formosa');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [website, setWebsite] = useState('');
  const [hours, setHours] = useState('');
  const [logo, setLogo] = useState<MarketMediaAsset | null>(null);
  const [cover, setCover] = useState<MarketMediaAsset | null>(null);
  const [saving, setSaving] = useState(false);

  async function pickImage(kind: 'logo' | 'cover') {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permiso necesario',
        'Necesitamos acceso a tus imágenes para seleccionar una foto.',
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: kind === 'logo' ? [1, 1] : [16, 9],
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];

    const selected: MarketMediaAsset = {
      uri: asset.uri,
      type: asset.type,
      mimeType: asset.mimeType,
      fileName: asset.fileName,
      fileSize: asset.fileSize,
    };

    if (kind === 'logo') setLogo(selected);
    else setCover(selected);
  }

  async function handleSave() {
    if (!name.trim() || !category.trim()) {
      Alert.alert(
        'Datos incompletos',
        'Ingresá el nombre y el rubro del comercio.',
      );
      return;
    }

    try {
      setSaving(true);

      await createBusiness(
        {
          name: name.trim(),
          category: category.trim(),
          description: description.trim(),
          address: address.trim(),
          city: city.trim(),
          phone: phone.trim(),
          whatsapp: whatsapp.trim(),
          instagram: instagram.trim(),
          website: website.trim(),
          hours: hours.trim(),
        },
        { logo, cover },
      );

      Alert.alert(
        'Comercio creado',
        'Ya podés administrar sus publicaciones.',
        [
          {
            text: 'Continuar',
            onPress: () => router.replace('/business'),
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        'No se pudo crear el comercio',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error inesperado.',
      );
    } finally {
      setSaving(false);
    }
  }

  function field(
    label: string,
    value: string,
    setter: (value: string) => void,
    placeholder: string,
    multiline = false,
    keyboardType: 'default' | 'phone-pad' | 'url' = 'default',
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          value={value}
          onChangeText={setter}
          placeholder={placeholder}
          placeholderTextColor={C.textSecondary}
          multiline={multiline}
          keyboardType={keyboardType}
          autoCapitalize={keyboardType === 'url' ? 'none' : 'sentences'}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && styles.multiline]}
        />
      </View>
    );
  }

  function imagePicker(
    label: string,
    asset: MarketMediaAsset | null,
    kind: 'logo' | 'cover',
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>

        {asset ? (
          <Image source={{ uri: asset.uri }} style={styles.preview} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imagePlaceholderText}>
              No seleccionaste una imagen
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => pickImage(kind)}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryButtonText}>
            {asset ? 'Cambiar imagen' : 'Seleccionar imagen'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen
        options={{ title: 'Crear comercio', headerShown: true }}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Tu comercio en FORMO</Text>
        <Text style={styles.subtitle}>
          Completá los datos para presentar tu comercio y comenzar a publicar
          productos, promociones y novedades.
        </Text>

        {imagePicker('Logo del comercio', logo, 'logo')}
        {imagePicker('Portada del comercio', cover, 'cover')}

        {field('Nombre del comercio *', name, setName, 'Ej. Almacén del barrio')}
        {field('Rubro *', category, setCategory, 'Ej. Gastronomía, indumentaria')}
        {field('Descripción', description, setDescription, 'Contá qué ofrece tu comercio', true)}
        {field('Dirección', address, setAddress, 'Calle y número')}
        {field('Ciudad', city, setCity, 'Formosa')}
        {field('Teléfono', phone, setPhone, 'Número de contacto', false, 'phone-pad')}
        {field('WhatsApp', whatsapp, setWhatsapp, 'Número con código de área', false, 'phone-pad')}
        {field('Instagram', instagram, setInstagram, '@usuario')}
        {field('Sitio web', website, setWebsite, 'https://', false, 'url')}
        {field('Horarios de atención', hours, setHours, 'Ej. Lunes a viernes de 8 a 12 y de 16 a 20', true)}

        <TouchableOpacity
          style={[styles.primaryButton, saving && styles.disabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Crear comercio</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  content: { padding: Spacing.four, paddingBottom: 48 },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: C.text,
    marginBottom: 8,
  },
  subtitle: {
    color: C.textSecondary,
    lineHeight: 21,
    marginBottom: 24,
  },
  field: { marginBottom: 18 },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
    marginBottom: 7,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    paddingHorizontal: 14,
    color: C.text,
    fontSize: 15,
  },
  multiline: { minHeight: 105, paddingTop: 12 },
  preview: {
    width: '100%',
    height: 170,
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: C.border,
    borderStyle: 'dashed',
    borderRadius: Radius.medium,
    backgroundColor: C.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    color: C.textSecondary,
    fontSize: 13,
  },
  secondaryButton: {
    minHeight: 42,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: C.primary,
    fontWeight: '700',
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: Radius.medium,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: { opacity: 0.65 },
});
