
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import {
  Pressable,
  View,
  Text,
  StyleSheet,
} from 'react-native';

import FormoLogo from './formo-logo';
import { Brand, Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={styles.tabSlot} />

      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Inicio</TabButton>
          </TabTrigger>

          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>Explorar</TabButton>
          </TabTrigger>

          <TabTrigger name="publish" href="/publish" asChild>
            <TabButton>Publicar</TabButton>
          </TabTrigger>

          <TabTrigger name="messages" href="/messages" asChild>
            <TabButton>Mensajes</TabButton>
          </TabTrigger>

          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton>Perfil</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

function TabButton({
  children,
  isFocused,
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

function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.navigationWrapper}>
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

const styles = StyleSheet.create({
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
    backgroundColor: Colors.light.backgroundElement,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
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
    backgroundColor: Colors.light.backgroundSelected,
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
    color: Colors.light.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: Brand.primary,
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
