import 'react-native-get-random-values';
import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Baloo2_400Regular,
  Baloo2_500Medium,
  Baloo2_600SemiBold,
  Baloo2_700Bold,
  Baloo2_800ExtraBold,
} from '@expo-google-fonts/baloo-2';

import { getDb } from '@/lib/db/database';
import { preloadAudio } from '@/lib/audio';
import { runDemo } from '@/lib/demo';
import { colors } from '@/theme';
import { LoadingScreen } from '@/components/LoadingScreen';
import type { RootStackParamList } from '@/navigation/types';
import { ProfilesScreen } from '@/screens/ProfilesScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { SemesterScreen } from '@/screens/SemesterScreen';
import { TopicSelectScreen } from '@/screens/TopicSelectScreen';
import { PracticeScreen } from '@/screens/PracticeScreen';
import { ResultScreen } from '@/screens/ResultScreen';
import { WheelScreen } from '@/screens/WheelScreen';
import { RewardsScreen } from '@/screens/RewardsScreen';
import { ParentGateScreen } from '@/screens/parent/ParentGateScreen';
import { ParentSettingsScreen } from '@/screens/parent/ParentSettingsScreen';
import { ParentProfilesEditScreen } from '@/screens/parent/ParentProfilesEditScreen';
import { ParentRewardsEditScreen } from '@/screens/parent/ParentRewardsEditScreen';
import { ParentHistoryScreen } from '@/screens/parent/ParentHistoryScreen';
import { ParentWheelConfigScreen } from '@/screens/parent/ParentWheelConfigScreen';
import { ParentPinScreen } from '@/screens/parent/ParentPinScreen';
import { startCloudSync } from '@/lib/sync/cloudSync';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [ready, setReady] = useState(false);
  const navRef = useNavigationContainerRef<RootStackParamList>();
  const [fontsLoaded] = useFonts({
    Baloo2_400Regular,
    Baloo2_500Medium,
    Baloo2_600SemiBold,
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
  });

  useEffect(() => {
    preloadAudio();
    (async () => {
      try {
        await getDb();
        startCloudSync();
      } catch (e) {
        console.error('DB init failed:', e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  if (!ready || !fontsLoaded) {
    return <LoadingScreen />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer ref={navRef} onReady={() => void runDemo(navRef)}>
          <StatusBar style="dark" />
          <Stack.Navigator
            initialRouteName="Profiles"
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen name="Profiles" component={ProfilesScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Semester" component={SemesterScreen} />
            <Stack.Screen name="TopicSelect" component={TopicSelectScreen} />
            <Stack.Screen name="Practice" component={PracticeScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="Result" component={ResultScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="Wheel" component={WheelScreen} />
            <Stack.Screen name="Rewards" component={RewardsScreen} />
            <Stack.Screen name="ParentGate" component={ParentGateScreen} />
            <Stack.Screen name="ParentSettings" component={ParentSettingsScreen} />
            <Stack.Screen name="ParentProfilesEdit" component={ParentProfilesEditScreen} />
            <Stack.Screen name="ParentRewardsEdit" component={ParentRewardsEditScreen} />
            <Stack.Screen name="ParentHistory" component={ParentHistoryScreen} />
            <Stack.Screen name="ParentWheelConfig" component={ParentWheelConfigScreen} />
            <Stack.Screen name="ParentPin" component={ParentPinScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

