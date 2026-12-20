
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

import { useAuth } from '@/contexts/auth-context';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  createBusiness,
  type MarketMediaAsset,
} from '@/data/market-store';

const C = Colors.light;

const MAX_NAME_LENGTH = 80;
const MAX_CATEGORY_LENGTH = 50;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_ADDRESS_LENGTH = 180;
const MAX_CITY_LENGTH = 80;
const MAX_PHONE_LENGTH = 30;
const MAX_SOCIAL_LENGTH = 100;
const MAX_WEBSITE_LENGTH = 200;
const MAX_HOURS_LENGTH = 300;

export default function CreateBusinessScreen() {
  const { loading: authLoading, isAuthenticated, isGuest } = useAuth();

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
  const [pickingImage, setPickingImage] = useState(false);

  const canManageBusinesses = isAuthenticated && !isGuest;

  async function pickImage(kind: 'logo' | 'cover') {
    if (pickingImage || saving) return;

    try {
      setPickingImage(true);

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

      if (kind === 'logo') {
        setLogo(selected);
      } else {
        setCover(selected);
      }
    } catch (error) {
      console.error('Error al seleccionar imagen:', error);

      Alert.alert(
        'No se pudo seleccionar la imagen',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al abrir la galería.',
      );
    } finally {
      setPickingImage(false);
    }
  }

  function validateForm() {
    const cleanName = name.trim();
    const cleanCategory = category.trim();
    const cleanCity = city.trim();

    if (!cleanName || !cleanCategory) {
      Alert.alert(
        'Datos incompletos',
        'Ingresá el nombre y el rubro del comercio.',
      );
      return false;
    }

    if (cleanName.length < 2) {
      Alert.alert(
        'Nombre inválido',
        'El nombre del comercio debe tener al menos 2 caracteres.',
      );
      return false;
    }

    if (cleanCategory.length < 2) {
      Alert.alert(
        'Rubro inválido',
        'El rubro debe tener al menos 2 caracteres.',
      );
      return false;
    }

    if (!cleanCity) {
      Alert.alert(
        'Ciudad obligatoria',
        'Ingresá la ciudad donde se encuentra tu comercio.',
      );
      return false;
    }

    if (website.trim()) {
      const normalizedWebsite = /^https?:\/\//i.test(website.trim())
        ? website.trim()
        : `https://${website.trim()}`;

      try {
        const parsed = new URL(normalizedWebsite);

        if (!parsed.hostname.includes('.')) {
          throw new Error('URL inválida');
        }
      } catch {
        Alert.alert(
          'Sitio web inválido',
          'Ingresá una dirección válida, por ejemplo https://tusitio.com.',
        );
        return false;
      }
    }

    return true;
  }

  async function handleSave() {
    if (saving || pickingImage) return;

    if (!canManageBusinesses) {
      Alert.alert(
        'Necesitás una cuenta',
        'Iniciá sesión o creá una cuenta para registrar tu comercio.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Iniciar sesión',
            onPress: () => router.push('/login'),
          },
          {
            text: 'Crear cuenta',
            onPress: () => router.push('/register'),
          },
        ],
      );
      return;
    }

    if (!validateForm()) return;

    try {
      setSaving(true);

      const normalizedWebsite = website.trim()
        ? /^https?:\/\//i.test(website.trim())
          ? website.trim()
          : `https://${website.trim()}`
        : '';

      await createBusiness(
        {
          name: name.trim(),
          category: category.trim(),
          description: description.trim(),
          address: address.trim(),
          city: city.trim(),
          phone: phone.trim(),
          whatsapp: whatsapp.trim(),
          instagram: instagram.trim().replace(/^@/, ''),
          website: normalizedWebsite,
          hours: hours.trim(),
        },
        { logo, cover },
      );

      Alert.alert(
        'Comercio creado',
        'Tu comercio ya está registrado. Ahora podés administrar sus publicaciones.',
        [
          {
            text: 'Continuar',
            onPress: () => router.replace('/business'),
          },
        ],
      );
    } catch (error) {
      console.error('Error al crear comercio:', error);

      Alert.alert(
        'No se pudo crear el comercio',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error inesperado. Intentá nuevamente.',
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
    options?: {
      multiline?: boolean;
      keyboardType?: 'default' | 'phone-pad' | 'url';
      maxLength?: number;
      autoCapitalize?: 'none' | 'sentences' | 'words';
    },
  ) {
    const multiline = options?.multiline ?? false;

    return (
      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>

          {options?.maxLength && (
            <Text style={styles.characterCount}>
              {value.length}/{options.maxLength}
            </Text>
          )}
        </View>

        <TextInput
          value={value}
          onChangeText={setter}
          placeholder={placeholder}
          placeholderTextColor={C.textSecondary}
          multiline={multiline}
          keyboardType={options?.keyboardType ?? 'default'}
          maxLength={options?.maxLength}
          autoCapitalize={
            options?.autoCapitalize ??
            (options?.keyboardType === 'url' ? 'none' : 'sentences')
          }
          autoCorrect={options?.keyboardType === 'url' ? false : true}
          textAlignVertical={multiline ? 'top' : 'center'}
          editable={!saving && !pickingImage}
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
          style={[
            styles.secondaryButton,
            (saving || pickingImage) && styles.disabled,
          ]}
          onPress={() => pickImage(kind)}
          disabled={saving || pickingImage}
          activeOpacity={0.8}
        >
          {pickingImage ? (
            <ActivityIndicator color={C.primary} />
          ) : (
            <Text style={styles.secondaryButtonText}>
              {asset ? 'Cambiar imagen' : 'Seleccionar imagen'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  if (authLoading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Verificando tu cuenta...</Text>
      </View>
    );
  }

  if (!canManageBusinesses) {
    return (
      <View style={styles.screen}>
        <Stack.Screen
          options={{ title: 'Crear comercio', headerShown: true }}
        />

        <View style={styles.accessContainer}>
          <View style={styles.accessIcon}>
            <Text style={styles.accessIconText}>F</Text>
          </View>

          <Text style={styles.accessTitle}>
            Registrá tu comercio en FORMO
          </Text>

          <Text style={styles.accessDescription}>
            Para crear y administrar un comercio necesitás una cuenta
            registrada. Iniciá sesión o creá una cuenta para continuar.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/register')}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Crear cuenta</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.accessSecondaryButton}
            onPress={() => router.push('/login')}
            activeOpacity={0.8}
          >
            <Text style={styles.accessSecondaryButtonText}>
              Iniciar sesión
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backLink}
            onPress={() => router.back()}
          >
            <Text style={styles.backLinkText}>Volver</Text>
          </TouchableOpacity>
        </View>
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Identidad del comercio</Text>
          <Text style={styles.sectionDescription}>
            Agregá imágenes para que las personas puedan reconocer tu negocio.
          </Text>

          {imagePicker('Logo del comercio', logo, 'logo')}
          {imagePicker('Portada del comercio', cover, 'cover')}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Información principal</Text>

          {field(
            'Nombre del comercio *',
            name,
            setName,
            'Ej. Almacén del barrio',
            { maxLength: MAX_NAME_LENGTH },
          )}

          {field(
            'Rubro *',
            category,
            setCategory,
            'Ej. Gastronomía, indumentaria',
            { maxLength: MAX_CATEGORY_LENGTH },
          )}

          {field(
            'Descripción',
            description,
            setDescription,
            'Contá qué ofrece tu comercio',
            {
              multiline: true,
              maxLength: MAX_DESCRIPTION_LENGTH,
            },
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ubicación</Text>

          {field(
            'Dirección',
            address,
            setAddress,
            'Calle y número',
            { maxLength: MAX_ADDRESS_LENGTH },
          )}

          {field(
            'Ciudad *',
            city,
            setCity,
            'Formosa',
            { maxLength: MAX_CITY_LENGTH },
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contacto</Text>

          {field(
            'Teléfono',
            phone,
            setPhone,
            'Número de contacto',
            {
              keyboardType: 'phone-pad',
              maxLength: MAX_PHONE_LENGTH,
            },
          )}

          {field(
            'WhatsApp',
            whatsapp,
            setWhatsapp,
            'Número con código de área',
            {
              keyboardType: 'phone-pad',
              maxLength: MAX_PHONE_LENGTH,
            },
          )}

          {field(
            'Instagram',
            instagram,
            setInstagram,
            '@usuario',
            {
              autoCapitalize: 'none',
              maxLength: MAX_SOCIAL_LENGTH,
            },
          )}

          {field(
            'Sitio web',
            website,
            setWebsite,
            'https://tusitio.com',
            {
              keyboardType: 'url',
              autoCapitalize: 'none',
              maxLength: MAX_WEBSITE_LENGTH,
            },
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Atención al público</Text>

          {field(
            'Horarios de atención',
            hours,
            setHours,
            'Ej. Lunes a viernes de 8 a 12 y de 16 a 20',
            {
              multiline: true,
              maxLength: MAX_HOURS_LENGTH,
            },
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            (saving || pickingImage) && styles.disabled,
          ]}
          onPress={handleSave}
          disabled={saving || pickingImage}
          activeOpacity={0.8}
        >
          {saving ? (
            <>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>
                Creando comercio...
              </Text>
            </>
          ) : (
            <Text style={styles.primaryButtonText}>Crear comercio</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          Los datos de tu comercio podrán modificarse posteriormente desde
          la sección Mis comercios.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: C.textSecondary,
    fontSize: 14,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: 48,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: C.text,
    marginBottom: 8,
  },
  subtitle: {
    color: C.textSecondary,
    lineHeight: 21,
    marginBottom: 26,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.text,
    marginBottom: 5,
  },
  sectionDescription: {
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 19,
    marginBottom: 16,
  },
  field: {
    marginBottom: 18,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
  },
  characterCount: {
    fontSize: 11,
    color: C.textSecondary,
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
  multiline: {
    minHeight: 105,
    paddingTop: 12,
  },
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
    flexDirection: 'row',
    gap: 9,
    marginTop: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.65,
  },
  accessContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  accessIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: `${C.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  accessIconText: {
    fontSize: 34,
    fontWeight: '900',
    color: C.primary,
  },
  accessTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  accessDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: C.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  accessSecondaryButton: {
    minHeight: 48,
    width: '100%',
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  accessSecondaryButtonText: {
    color: C.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  backLink: {
    padding: 14,
    marginTop: 8,
  },
  backLinkText: {
    color: C.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  footerNote: {
    fontSize: 12,
    lineHeight: 18,
    color: C.textSecondary,
    textAlign: 'center',
    marginTop: 16,
  },
});
