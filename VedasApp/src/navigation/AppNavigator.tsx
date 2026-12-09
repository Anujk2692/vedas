import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {MiniAudioPlayer} from '../components/MiniAudioPlayer';
import {TextTranslateBar} from '../components/TextTranslateBar';
import {ScreenHeader, StackScreenHeader, TAB_HEADER_META} from '../components/ui/ScreenHeader';
import {VedasTabBar} from '../components/ui/VedasTabBar';
import {useAudioPlayer} from '../context/AudioPlayerContext';
import {useAuth} from '../context/AuthContext';
import {useUserPreferences} from '../context/UserPreferencesContext';
import {LoginScreen} from '../screens/LoginScreen';
import {AiGuruScreen} from '../screens/AiGuruScreen';
import {AartiDetailScreen} from '../screens/AartiDetailScreen';
import {AartiListScreen} from '../screens/AartiListScreen';
import {AudioPlayerScreen} from '../screens/AudioPlayerScreen';
import {AudioScreen} from '../screens/AudioScreen';
import {ChapterReaderScreen} from '../screens/ChapterReaderScreen';
import {ChildNameScreen} from '../screens/ChildNameScreen';
import {CultureHubScreen} from '../screens/CultureHubScreen';
import {DevotionalScreen} from '../screens/DevotionalScreen';
import {DeityDetailScreen} from '../screens/DeityDetailScreen';
import {FestivalDetailScreen} from '../screens/FestivalDetailScreen';
import {GyanScreen} from '../screens/GyanScreen';
import {HomeScreen} from '../screens/HomeScreen';
import {MeditationTimerScreen} from '../screens/MeditationTimerScreen';
// import {SubscriptionScreen} from '../screens/SubscriptionScreen';
import {KundliScreen} from '../screens/KundliScreen';
import {PanchangMuhuratScreen} from '../screens/PanchangMuhuratScreen';
import {PujaBookingScreen} from '../screens/PujaBookingScreen';
import {LiveConsultationScreen} from '../screens/LiveConsultationScreen';
import {PdfViewerScreen} from '../screens/PdfViewerScreen';
import {QuizListScreen} from '../screens/QuizListScreen';
import {QuizPlayScreen} from '../screens/QuizPlayScreen';
import {SearchScreen} from '../screens/SearchScreen';
import {SettingsScreen} from '../screens/SettingsScreen';
import {StudyPathDetailScreen} from '../screens/StudyPathDetailScreen';
import {TempleDetailScreen} from '../screens/TempleDetailScreen';
import {TopicDetailScreen} from '../screens/TopicDetailScreen';
import {VedaDetailScreen} from '../screens/VedaDetailScreen';
import {VideoPlayerScreen} from '../screens/VideoPlayerScreen';
import {VideoScreen} from '../screens/VideoScreen';
import {colors} from '../theme/colors';
import type {RootStackParamList, TabParamList} from './types';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const HIDDEN_MINI_PLAYER_ROUTES = new Set(['AudioPlayer', 'VideoPlayer']);

function TranslateBarLayer({
  activeRoute,
  hasMiniPlayer,
}: {
  activeRoute: string;
  hasMiniPlayer: boolean;
}) {
  const tabOffset = activeRoute === 'MainTabs' ? 68 : 0;
  const miniPlayerOffset = hasMiniPlayer && !HIDDEN_MINI_PLAYER_ROUTES.has(activeRoute) ? 72 : 0;
  return <TextTranslateBar bottomOffset={tabOffset + miniPlayerOffset} />;
}

function MiniPlayerBar({activeRoute}: {activeRoute: string}) {
  const insets = useSafeAreaInsets();
  const {currentTrack} = useAudioPlayer();

  if (!currentTrack || HIDDEN_MINI_PLAYER_ROUTES.has(activeRoute)) {
    return null;
  }

  const bottomOffset = activeRoute === 'MainTabs' ? 68 : 0;

  return (
    <View
      style={[styles.miniPlayerWrap, {bottom: bottomOffset + insets.bottom}]}
      pointerEvents="box-none">
      <MiniAudioPlayer
        onExpand={() => {
          if (navigationRef.isReady()) {
            navigationRef.navigate('AudioPlayer');
          }
        }}
      />
    </View>
  );
}

function OverlayBars({activeRoute}: {activeRoute: string}) {
  const {currentTrack} = useAudioPlayer();
  return (
    <>
      <TranslateBarLayer
        activeRoute={activeRoute}
        hasMiniPlayer={!!currentTrack}
      />
      <MiniPlayerBar activeRoute={activeRoute} />
    </>
  );
}

function tabHeader(name: keyof TabParamList) {
  const meta = TAB_HEADER_META[name];
  return () => (
    <ScreenHeader
      title={meta.title}
      subtitle={meta.subtitle}
      icon={meta.icon}
    />
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <VedasTabBar {...props} />}
      screenOptions={{
        headerShadowVisible: false,
        tabBarShowLabel: false,
      }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{headerShown: false}} />
      <Tab.Screen name="Gyan" component={GyanScreen} options={{header: tabHeader('Gyan')}} />
      <Tab.Screen
        name="Aarti"
        component={AartiListScreen}
        options={{header: tabHeader('Aarti')}}
      />
      <Tab.Screen
        name="Audio"
        component={AudioScreen}
        options={{header: tabHeader('Audio')}}
      />
      <Tab.Screen
        name="Video"
        component={VideoScreen}
        options={{header: tabHeader('Video')}}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{header: tabHeader('Search')}}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{header: tabHeader('Settings')}}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const [activeRoute, setActiveRoute] = useState('MainTabs');
  const {themeColors} = useUserPreferences();
  const {isLoggedIn, loading} = useAuth();

  if (!loading && !isLoggedIn) {
    return (
      <View style={[styles.root, {backgroundColor: themeColors.background}]}>
        <LoginScreen />
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onStateChange={() => {
        if (!navigationRef.isReady()) {
          return;
        }
        const route = navigationRef.getCurrentRoute();
        setActiveRoute(route?.name ?? 'MainTabs');
      }}>
      <View style={[styles.root, {backgroundColor: themeColors.background}]}>
        <Stack.Navigator
          screenOptions={{
            headerShadowVisible: false,
            contentStyle: {backgroundColor: themeColors.background},
          }}>
          <Stack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{headerShown: false}}
          />
          <Stack.Screen
            name="VedaDetail"
            component={VedaDetailScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader
                  title={route.params.title}
                  subtitle="Chapters · philosophy · learning guides"
                />
              ),
            })}
          />
          <Stack.Screen
            name="ChapterReader"
            component={ChapterReaderScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader
                  title={route.params.title}
                  subtitle={route.params.vedaTitle ?? 'Sacred mantras & translations'}
                />
              ),
            })}
          />
          <Stack.Screen
            name="AartiDetail"
            component={AartiDetailScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader
                  title={route.params.title}
                  subtitle="PDF · latest singers · listen & watch"
                />
              ),
            })}
          />
          <Stack.Screen
            name="TopicDetail"
            component={TopicDetailScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader title={route.params.title} subtitle="ज्ञान विषय · Knowledge topic" />
              ),
            })}
          />
          <Stack.Screen
            name="StudyPathDetail"
            component={StudyPathDetailScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader title={route.params.title} subtitle="अध्ययन योजना · Study path" />
              ),
            })}
          />
          <Stack.Screen
            name="AiGuru"
            component={AiGuruScreen}
            options={{
              header: () => (
                <StackScreenHeader title="AI Guru" subtitle="शास्त्र-आधारित मार्गदर्शन" />
              ),
            }}
          />
          <Stack.Screen
            name="MeditationTimer"
            component={MeditationTimerScreen}
            options={{
              header: () => (
                <StackScreenHeader title="Meditation Timer" subtitle="ध्यान · Daily practice" />
              ),
            }}
          />
          {/* <Stack.Screen
            name="Subscription"
            component={SubscriptionScreen}
            options={{
              header: () => (
                <StackScreenHeader title="Sanatan Plus" subtitle="One Subscription · All Devices" />
              ),
            }}
          /> */}
          <Stack.Screen
            name="Kundli"
            component={KundliScreen}
            options={{
              header: () => (
                <StackScreenHeader title="Kundli & Milan" subtitle="D1 · D9 · KP · Dasha · 36-Guna" />
              ),
            }}
          />
          <Stack.Screen
            name="PanchangMuhurat"
            component={PanchangMuhuratScreen}
            options={{
              header: () => (
                <StackScreenHeader title="Panchang & Muhurat" subtitle="Choghadiya · Rahu Kaal · Abhijit" />
              ),
            }}
          />
          <Stack.Screen
            name="PujaBooking"
            component={PujaBookingScreen}
            options={{
              header: () => (
                <StackScreenHeader title="Puja & Temple Audio" subtitle="Chadhava · Sankalp · Temple Bells" />
              ),
            }}
          />
          <Stack.Screen
            name="LiveConsultation"
            component={LiveConsultationScreen}
            options={{
              header: () => (
                <StackScreenHeader title="Live Consultation" subtitle="Chat · Audio · Video Call" />
              ),
            }}
          />
          <Stack.Screen
            name="QuizList"
            component={QuizListScreen}
            options={{
              header: () => (
                <StackScreenHeader title="Daily Quiz" subtitle="Learn · Check · Grow" />
              ),
            }}
          />
          <Stack.Screen
            name="QuizPlay"
            component={QuizPlayScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader title={route.params.title} subtitle="Interactive learning" />
              ),
            })}
          />
          <Stack.Screen
            name="CultureHub"
            component={CultureHubScreen}
            options={{
              header: () => (
                <StackScreenHeader
                  title="Deities · Temples · Festivals"
                  subtitle="Temple guide & Sanatan culture"
                />
              ),
            }}
          />
          <Stack.Screen
            name="ChildNames"
            component={ChildNameScreen}
            options={{
              header: () => (
                <StackScreenHeader
                  title="Child Name Studio"
                  subtitle="Parent blends & deity synonyms"
                />
              ),
            }}
          />
          <Stack.Screen
            name="Devotional"
            component={DevotionalScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader
                  title={route.params.title}
                  subtitle="Tap any stanza to listen"
                />
              ),
            })}
          />
          <Stack.Screen
            name="DeityDetail"
            component={DeityDetailScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader title={route.params.title} subtitle="Gods & Goddesses" />
              ),
            })}
          />
          <Stack.Screen
            name="TempleDetail"
            component={TempleDetailScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader title={route.params.title} subtitle="Temple guide" />
              ),
            })}
          />
          <Stack.Screen
            name="FestivalDetail"
            component={FestivalDetailScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader title={route.params.title} subtitle="Festival guide" />
              ),
            })}
          />
          <Stack.Screen
            name="PdfViewer"
            component={PdfViewerScreen}
            options={{headerShown: true}}
          />
          <Stack.Screen
            name="AudioPlayer"
            component={AudioPlayerScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="VideoPlayer"
            component={VideoPlayerScreen}
            options={({route}) => ({
              header: () => (
                <StackScreenHeader
                  variant="dark"
                  title={route.params.title}
                  subtitle={route.params.subtitle ?? 'Sacred video patha'}
                />
              ),
            })}
          />
        </Stack.Navigator>
        <OverlayBars activeRoute={activeRoute} />
      </View>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  miniPlayerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
});
