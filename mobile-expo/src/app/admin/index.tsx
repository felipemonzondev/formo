
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Brand, Colors, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { supabase } from '@/lib/supabase';

const COLORS = Colors.light;

export default function AdminScreen() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [checkError, setCheckError] = useState(false);

  const verifyAccess = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated || !user || user.is_anonymous) {
      setAuthorized(false);
      setChecking(false);
      router.replace('/login' as never);
      return;
    }

    setChecking(true);
    setCheckError(false);

    try {
      const { data, error } = await supabase.rpc(
        'is_current_user_admin',
      );

      if (error) throw error;

      if (data !== true) {
        setAuthorized(false);
        router.replace('/(tabs)/profile' as never);
        return;
      }

      setAuthorized(true);
    } catch (error) {
      console.error(
        'Error verificando permisos administrativos:',
        error,
      );
      setAuthorized(false);
      setCheckError(true);
    } finally {
      setChecking(false);
    }
  }, [authLoading, isAuthenticated, user?.id]);

  useFocusEffect(
    useCallback(() => {
      void verifyAccess();
    }, [verifyAccess]),
  );

  if (authLoading || checking) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>
          Verificando permisos administrativos...
        </Text>
      </SafeAreaView>
    );
  }

  if (checkError) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <View style={styles.errorIcon}>
          <Ionicons
            name="alert-circle-outline"
            size={30}
            color={COLORS.danger}
          />
        </View>

        <Text style={styles.errorTitle}>
          No se pudo verificar el acceso
        </Text>

        <Text style={styles.errorDescription}>
          No fue posible comprobar tus permisos con el servidor.
          Por seguridad, el panel permanece bloqueado.
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => void verifyAccess()}
        >
          <Text style={styles.primaryButtonText}>Reintentar</Text>
        </Pressable>

        <Pressable
          style={styles.backButton}
          onPress={() => router.replace('/(tabs)/profile' as never)}
        >
          <Text style={styles.backButtonText}>Volver al perfil</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (!authorized) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>
          Comprobando acceso...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backIcon}
            onPress={() => router.replace('/(tabs)/profile' as never)}
          >
            <Ionicons
              name="arrow-back"
              size={21}
              color={COLORS.text}
            />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>FORMO · CONTROL INTERNO</Text>
            <Text style={styles.title}>Administración</Text>
          </View>
        </View>

        <View style={styles.welcomeCard}>
          <View style={styles.welcomeIcon}>
            <Ionicons
              name="shield-checkmark"
              size={30}
              color={Brand.white}
            />
          </View>

          <View style={styles.welcomeText}>
            <Text style={styles.welcomeTitle}>
              Acceso administrativo verificado
            </Text>
            <Text style={styles.welcomeDescription}>
              Tu cuenta tiene permisos de administración registrados
              en el servidor de FORMO.
            </Text>
          </View>

          <View style={styles.verifiedBadge}>
            <Ionicons
              name="checkmark-circle"
              size={17}
              color={COLORS.success}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Herramientas</Text>

        <View style={styles.toolCard}>
          <View style={styles.toolIcon}>
            <Ionicons
              name="hardware-chip-outline"
              size={24}
              color={COLORS.primary}
            />
          </View>

          <View style={styles.toolInfo}>
            <Text style={styles.toolTitle}>
              Inteligencia artificial
            </Text>
            <Text style={styles.toolDescription}>
              La configuración de proveedores, modelos y registros
              se incorporará durante la implementación del backend de IA.
            </Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>
                Pendiente de implementación
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.toolCard,
            pressed && styles.toolCardPressed,
          ]}
          onPress={() => router.push('/admin/users' as never)}
        >
          <View style={styles.toolIcon}>
            <Ionicons
              name="people-outline"
              size={24}
              color={COLORS.primary}
            />
          </View>

          <View style={styles.toolInfo}>
            <Text style={styles.toolTitle}>
              Gestión de usuarios
            </Text>
            <Text style={styles.toolDescription}>
              Consultá perfiles, buscá usuarios y revisá sus tipos
              de cuenta y fechas de registro.
            </Text>
            <View style={styles.activeBadge}>
              <Text style={styles.activeStatusText}>
                Consulta disponible
              </Text>
            </View>
          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color={COLORS.textSecondary}
          />
        </Pressable>

        <View style={styles.securityCard}>
          <Ionicons
            name="lock-closed-outline"
            size={21}
            color={COLORS.success}
          />
          <View style={styles.securityText}>
            <Text style={styles.securityTitle}>
              Protección del panel
            </Text>
            <Text style={styles.securityDescription}>
              El permiso se comprueba directamente contra Supabase.
              Si no puede verificarse, el acceso permanece bloqueado.
            </Text>
          </View>
        </View>

        <Pressable
          style={styles.backButton}
          onPress={() => router.replace('/(tabs)/profile' as never)}
        >
          <Text style={styles.backButtonText}>Volver al perfil</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: 45,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 14,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 25,
  },
  backIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: Brand.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    color: COLORS.primary,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 3,
  },
  welcomeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: Brand.navy,
    borderRadius: Radius.extraLarge,
    padding: 18,
    marginBottom: 28,
  },
  welcomeIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeText: {
    flex: 1,
  },
  welcomeTitle: {
    color: Brand.white,
    fontSize: 14,
    fontWeight: '900',
  },
  welcomeDescription: {
    color: '#D4DFEF',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  verifiedBadge: {
    alignSelf: 'flex-start',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 13,
  },
  toolCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    backgroundColor: Brand.white,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 12,
  },
  toolCardPressed: {
    opacity: 0.75,
  },
  toolIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolInfo: {
    flex: 1,
  },
  toolTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.text,
  },
  toolDescription: {
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF5E5',
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginTop: 10,
  },
  statusText: {
    color: '#98651B',
    fontSize: 9,
    fontWeight: '800',
  },
  activeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EAF8F1',
    borderRadius: Radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginTop: 10,
  },
  activeStatusText: {
    color: COLORS.success,
    fontSize: 9,
    fontWeight: '800',
  },
  securityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: '#EAF8F1',
    borderRadius: Radius.large,
    padding: 16,
    marginTop: 10,
  },
  securityText: {
    flex: 1,
  },
  securityTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.text,
  },
  securityDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  errorIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#FCECEC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 18,
  },
  errorDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  primaryButton: {
    minHeight: 48,
    backgroundColor: COLORS.primary,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginTop: 22,
    width: '100%',
  },
  primaryButtonText: {
    color: Brand.white,
    fontSize: 13,
    fontWeight: '900',
  },
  backButton: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    marginTop: 14,
  },
  backButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
});
