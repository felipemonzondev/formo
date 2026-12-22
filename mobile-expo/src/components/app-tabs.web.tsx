
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { useMemo } from 'react';
import {
  Pressable,
  View,
  Text,
  StyleSheet,
} from 'react-native';

import FormoLogo from './formo-logo';
import {
  Brand,
  MaxContentWidth,
  Radius,
  Spacing,
} from '@/constants/theme';
import { useAppTheme } from '@/contexts/theme-context';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    styles: ReturnType<typeof createStyles>;
  };

type AppStyles = ReturnType<typeof createStyles>;

export default function AppTabs() {
  const { colors } = useAppTheme();

  const styles = useMemo(
    () => createStyles(colors),
    [colors],
  );

  return (
    <Tabs>
      <TabSlot style={styles.tabSlot} />

      <TabList asChild>
        <CustomTabList styles={styles}>
          <TabTrigger name="index" href="/" asChild>
            <TabButton styles={styles}>Inicio</TabButton>
          </TabTrigger>

          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton styles={styles}>Explorar</TabButton>
          </TabTrigger>

          <TabTrigger name="publish" href="/publish" asChild>
            <TabButton styles={styles}>Publicar</TabButton>
          </TabTrigger>

          <TabTrigger name="messages" href="/messages" asChild>
            <TabButton styles={styles}>Mensajes</TabButton>
          </TabTrigger>

          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton styles={styles}>Perfil</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

function TabButton({
  children,
  isFocused,
  styles,
  ...props
}: TabButtonProps) {
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        styles.tabButton,
        isFocused && styles.tabButtonActive,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.tabButtonContent}>
        <View
          style={[
            styles.activeIndicator,
            { opacity: isFocused ? 1 : 0 },
          ]}
        />

        <Text
          style={[
            styles.tabLabel,
            isFocused && styles.tabLabelActive,
          ]}
        >
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

function CustomTabList(
  props: TabListProps & { styles: AppStyles },
) {
  const { styles, ...tabListProps } = props;

  return (
    <View
      {...tabListProps}
      style={styles.navigationWrapper}
    >
      <View style={styles.navigation}>
        <View style={styles.logoContainer}>
          <FormoLogo size={34} />
        </View>

        <View style={styles.tabsContainer}>
          {props.children}
        </View>

        <View style={styles.taglineContainer}>
          <View style={styles.taglineDot} />
        </View>
      </View>
    </View>
  );
}

function createStyles(
  colors: ReturnType<typeof useAppTheme>['colors'],
) {
  return StyleSheet.create({
    tabSlot: {
      minHeight: '100%',
      paddingBottom: 92,
    },
    navigationWrapper: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
      backgroundColor: colors.backgroundElement,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    navigation: {
      width: '100%',
      maxWidth: MaxContentWidth,
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.three,
    },
    logoContainer: {
      flexShrink: 0,
    },
    tabsContainer: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.one,
    },
    tabButton: {
      minHeight: 44,
      paddingHorizontal: Spacing.three,
      justifyContent: 'center',
      borderRadius: Radius.medium,
    },
    tabButtonActive: {
      backgroundColor: colors.backgroundSelected,
    },
    tabButtonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.two,
    },
    activeIndicator: {
      width: 5,
      height: 5,
      borderRadius: Radius.full,
      backgroundColor: Brand.turquoise,
    },
    tabLabel: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
    },
    tabLabelActive: {
      color: colors.primary,
    },
    taglineContainer: {
      width: 12,
      alignItems: 'center',
    },
    taglineDot: {
      width: 8,
      height: 8,
      borderRadius: Radius.full,
      backgroundColor: Brand.turquoise,
    },
    pressed: {
      opacity: 0.65,
    },
  });
}
