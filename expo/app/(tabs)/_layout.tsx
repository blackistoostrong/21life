import { Text } from '@/components/ui/text';
import { Tabs, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, useWindowDimensions, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '@/constants/theme';
import { useLanguage } from '@/contexts/language-context';
import { resolveTabBarHeight, tabBarHorizontalInset } from '@/lib/layout';

type TabIconProps = {
  name: keyof typeof Ionicons.glyphMap;
  focusedName: keyof typeof Ionicons.glyphMap;
  color: ColorValue;
  focused: boolean;
};

function TabIcon({ name, focusedName, color, focused }: TabIconProps) {
  return <Ionicons name={focused ? focusedName : name} size={22} color={color} />;
}

export default function TabsLayout() {
  const { copy, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const path = usePathname();
  const compact = width < 700 && (width < 400 || fontScale > 1.1 || language === 'it');
  const currentLabel = path === '/cards' ? (language === 'it' ? 'Carte' : 'Cards')
    : path === '/profile' ? copy('profile') : path === '/stats' ? copy('statsTab')
    : path === '/settings' ? copy('settings') : language === 'it' ? 'Gruppi' : 'Groups';
  const captionHeight = compact ? Math.ceil(19 * Math.min(2, fontScale)) + 4 : 0;
  const tabBarHeight = compact ? 56 + captionHeight + Math.max(spacing.sm, insets.bottom) : resolveTabBarHeight(insets.bottom) + Math.max(0, fontScale - 1) * 32;
  const horizontalInset = tabBarHorizontalInset(width);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: width >= 700 ? 'left' : 'bottom',
        tabBarLabelPosition: width >= 700 ? 'beside-icon' : 'below-icon',
        tabBarActiveBackgroundColor: width >= 700 ? colors.selectionTint : 'transparent',
        tabBarButton: ({style,children,onPress,onLongPress,accessibilityState,accessibilityLabel,testID,'aria-selected':selected,'aria-label':ariaLabel}) => <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole="tab" accessibilityState={{...accessibilityState,selected: typeof selected === 'boolean' ? selected : accessibilityState?.selected}} accessibilityLabel={ariaLabel ?? accessibilityLabel} testID={testID} style={[style,{minHeight:48}]}>{children}</Pressable>,
        tabBarItemStyle: { minHeight: width >= 700 ? 56 + Math.max(0, fontScale - 1) * 24 : 48 },
        tabBarShowLabel: !compact,
        tabBarBackground: compact ? () => <Text accessible={false} pointerEvents="none"
          style={{position: 'absolute', top: 52, left: 8, right: 8, textAlign: 'center', color: colors.primaryMuted, fontWeight: '600', fontSize: 13}}
          maxFontSizeMultiplier={2}>{currentLabel}</Text> : undefined,
        tabBarLabel: ({children,color}) => <Text maxFontSizeMultiplier={2} style={{color,fontSize:12,fontFamily:'Inter_600SemiBold',textAlign:width >= 700 ? 'left' : 'center'}}>{children}</Text>,
        headerTransparent: true,
        headerTitleStyle: { color: colors.foreground, fontWeight: '700' },
        headerTintColor: colors.foreground,
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.borderSoft,
          borderTopWidth: 1,
          height: width >= 700 ? undefined : tabBarHeight,
          width: width >= 700 ? 200 : undefined,
          minWidth: width >= 700 ? 200 : undefined,
          paddingTop: width >= 700 ? Math.max(insets.top, spacing.md) : spacing.xs,
          paddingBottom: Math.max(spacing.sm, insets.bottom) + captionHeight,
          paddingLeft: width >= 700 ? 12 : horizontalInset,
          paddingRight: width >= 700 ? 12 : horizontalInset,
        },
        tabBarActiveTintColor: colors.primaryMuted,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          fontFamily: 'Inter_600SemiBold',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: language === 'it' ? 'Gruppi' : 'Groups',
          tabBarAccessibilityLabel: language === 'it' ? 'Gruppi' : 'Groups',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="grid-outline" focusedName="grid" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: copy('statsTab'),
          tabBarAccessibilityLabel: copy('statsTab'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="bar-chart-outline" focusedName="bar-chart" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen name="cards" options={{
        title: language === 'it' ? 'Carte' : 'Cards',
          tabBarAccessibilityLabel: language === 'it' ? 'Carte' : 'Cards',
        tabBarIcon: ({ color, focused }) => <TabIcon name="albums-outline" focusedName="albums" color={color} focused={focused} />,
      }} />
      <Tabs.Screen
        name="profile"
        options={{
          title: copy('profile'),
          tabBarButtonTestID: 'tab-profile',
          tabBarAccessibilityLabel: copy('profile'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="person-outline" focusedName="person" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="notification-settings"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: copy('settings'),
          tabBarAccessibilityLabel: copy('settings'),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="settings-outline" focusedName="settings" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
