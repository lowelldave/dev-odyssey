import type { Tutorial } from '../../types';

export const MOBILE: Record<string, Tutorial> = {
  'mobile/rn-basics': {
    goal: 'Build your first native screens with React Native and Expo.',
    steps: [
      {
        title: 'Start with Expo',
        body: `\`npx create-expo-app\` creates a project. Start it, scan the QR code with Expo Go, and the app runs on your phone.

Metro is the bundler and development server. Fast Refresh shows your changes at once and keeps the component's state where it can. What you write with \`console.log\` appears in the terminal that runs the server.`,
        code: {
          lang: 'shell',
          src: `npx create-expo-app@latest quest
cd quest
npx expo start       # scan the QR code with Expo Go`,
        },
      },
      {
        title: 'The building blocks',
        body: `There is no HTML. You use components that become native views:

- \`View\` instead of \`div\`.
- \`Text\` for all text. Text outside of it is an error.
- \`Image\`, \`TextInput\`, \`ScrollView\`.
- \`Pressable\` for anything that can be tapped.

A remote image needs a width and height, because React Native does not know its size before it has loaded.`,
        code: {
          lang: 'tsx',
          src: `import { Image, Pressable, Text, View } from 'react-native';

export default function HeroCard() {
  return (
    <View>
      <Image source={{ uri: 'https://example.com/hero.png' }} style={{ width: 96, height: 96 }} />
      <Text>Ada, level 3</Text>
      <Pressable onPress={() => console.log('attack')}>
        <Text>Attack</Text>
      </Pressable>
    </View>
  );
}`,
        },
      },
      {
        title: 'Styling and layout',
        body: `Styles are objects, usually made with \`StyleSheet.create\`. Numbers are density-independent pixels, so \`16\` looks about the same size on every screen.

Layout is flexbox, with one difference from the web: the default direction is \`column\`. \`flex: 1\` makes a view fill the available space.

Use \`SafeAreaView\` from \`react-native-safe-area-context\`, so content is not hidden behind the notch or system bars.`,
        code: {
          lang: 'tsx',
          src: `import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

<SafeAreaView style={styles.screen}>
  <View style={styles.row}><Text>Gold</Text><Text>120</Text></View>
</SafeAreaView>

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});`,
        },
        tryIt: 'Rebuild the profile screen of an app you like, with only `View`, `Text` and `Image`.',
      },
      {
        title: 'Text input',
        body: '`TextInput` gives you the text itself through `onChangeText`, not an event. Choose the right keyboard for the content.',
        code: {
          lang: 'tsx',
          src: `const [email, setEmail] = useState('');

<TextInput
  value={email}
  onChangeText={setEmail}
  placeholder="Email"
  keyboardType="email-address"
  autoCapitalize="none"
/>`,
        },
      },
      {
        title: 'Long lists',
        body: `\`ScrollView\` renders everything at once, which is slow for long lists. \`FlatList\` renders only the rows near the screen. It needs \`data\` and \`renderItem\`, and \`keyExtractor\` gives each row a stable key.

\`refreshing\` and \`onRefresh\` add pull-to-refresh.`,
        code: {
          lang: 'tsx',
          src: `<FlatList
  data={quests}
  keyExtractor={(q) => String(q.id)}
  renderItem={({ item }) => <QuestRow quest={item} />}
  ListEmptyComponent={<Text>No quests yet</Text>}
  refreshing={loading}
  onRefresh={reload}
/>`,
        },
      },
      {
        title: 'Differences between iOS and Android',
        body: '`Platform.OS` tells you where the code runs. For whole components, use two files: `Button.ios.tsx` and `Button.android.tsx`, and React Native picks the right one.',
        code: {
          lang: 'tsx',
          src: `import { Platform } from 'react-native';

const padding = Platform.OS === 'ios' ? 12 : 8;
const shadow = Platform.select({
  ios: { shadowOpacity: 0.2, shadowRadius: 6 },
  android: { elevation: 4 },
});`,
        },
      },
    ],
    mistakes: [
      'Writing text directly inside a `View`.',
      'Using `ScrollView` with `map` for hundreds of rows.',
      'Forgetting width and height on remote images.',
    ],
    recap: [
      '`View`, `Text`, `Image` and `Pressable` replace HTML elements.',
      'Flexbox goes in columns by default, and numbers are density-independent.',
      '`FlatList` renders long lists efficiently.',
      'Expo Go runs the app on your phone in seconds.',
    ],
  },
  'mobile/navigation': {
    goal: `Connect screens with Expo Router and use the phone's features politely.`,
    steps: [
      {
        title: 'Files are screens',
        body: `Expo Router works like Next.js: files in \`app/\` are screens. \`app/index.tsx\` is \`/\`, and \`app/settings.tsx\` is \`/settings\`.

A \`_layout.tsx\` defines the navigator around the screens next to it. \`+not-found.tsx\` appears for unknown routes.`,
        code: {
          lang: 'tsx',
          caption: 'app/_layout.tsx',
          src: `import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="new-quest" options={{ presentation: 'modal', title: 'New quest' }} />
    </Stack>
  );
}`,
        },
      },
      {
        title: 'Stack, tabs and modals',
        body: `- Stack: screens on top of each other, with a history, so users can go back. Right for details.
- Tabs: the top-level sections of an app, always one tap away.
- Modal: a short task over the current screen, such as writing a post.`,
        code: {
          lang: 'tsx',
          caption: 'app/(tabs)/_layout.tsx',
          src: `import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Quests' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}`,
        },
      },
      {
        title: 'Moving and passing parameters',
        body: `Use \`<Link href="/settings">\` or \`router.push('/profile')\`. In \`app/post/[id].tsx\`, read the id with \`useLocalSearchParams()\`.

With a \`scheme\` in the app config, links such as \`myapp://post/5\` open that screen directly. This is called deep linking.`,
        code: {
          lang: 'tsx',
          caption: 'app/post/[id].tsx',
          src: `import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text } from 'react-native';

export default function Post() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Pressable onPress={() => router.push('/profile')}>
      <Text>Post {id}</Text>
    </Pressable>
  );
}
// app.json: { "expo": { "scheme": "myapp" } }`,
        },
        tryIt: 'Add a detail screen to a list, then open it directly with `npx uri-scheme open myapp://post/5 --ios` (or `--android`).',
      },
      {
        title: 'Permissions',
        body: `The camera, the location and notifications need the user's permission. Ask at the moment they use the feature, not at the first start, and say why.

On iOS, you must also write a usage description. The system shows it in the prompt, and apps without one are rejected.

If the answer is no, respect it: explain what is missing and offer a button that opens the settings.`,
        code: {
          lang: 'tsx',
          src: `import { CameraView, useCameraPermissions } from 'expo-camera';

const [permission, request] = useCameraPermissions();
if (!permission) return null;
if (!permission.granted) {
  return permission.canAskAgain
    ? <Button title="Allow the camera to scan codes" onPress={request} />
    : <Button title="Open settings" onPress={() => Linking.openSettings()} />;
}
return <CameraView style={{ flex: 1 }} />;`,
        },
      },
      {
        title: 'Device features',
        body: `Install Expo packages with \`npx expo install\`, which picks the version that fits your SDK.

- \`expo-location\`: foreground access works while the app is open. Background access needs an extra permission and a good reason.
- \`expo-notifications\`: remote push notifications need a real phone, not a simulator.`,
        code: {
          lang: 'tsx',
          src: `// npx expo install expo-location expo-notifications
import * as Location from 'expo-location';

const { status } = await Location.requestForegroundPermissionsAsync();
if (status === 'granted') {
  const { coords } = await Location.getCurrentPositionAsync();
  console.log(coords.latitude, coords.longitude);
}`,
        },
      },
      {
        title: 'Saving data',
        body: `\`AsyncStorage\` keeps small, harmless things such as a theme. It is not encrypted.

Login tokens belong in \`SecureStore\`, which uses the Keychain on iOS and the Keystore on Android.`,
        code: {
          lang: 'tsx',
          src: `import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

await AsyncStorage.setItem('theme', 'dark');

await SecureStore.setItemAsync('token', token);
const saved = await SecureStore.getItemAsync('token');`,
        },
      },
    ],
    mistakes: [
      'Asking for every permission at the first start.',
      'Storing a token in `AsyncStorage`.',
      'Installing native packages with plain `npm install`, and getting the wrong version.',
    ],
    recap: [
      'Files in `app/` are screens; `_layout.tsx` is the navigator.',
      'Stacks go deeper, tabs switch sections, modals are short tasks.',
      'Ask for permissions in context, and handle a no.',
      'Tokens go in `SecureStore`, preferences in `AsyncStorage`.',
    ],
  },
  'mobile/ship-mobile': {
    goal: 'Build the app, test it with real people and publish it in both stores.',
    steps: [
      {
        title: 'App configuration',
        body: '`app.json` or `app.config.ts` holds the name, icon, version and identifiers. The iOS `bundleIdentifier` and the Android `package` identify your app everywhere, so they must be unique. After the first release, you cannot change them.',
        code: {
          lang: 'json',
          caption: 'app.json',
          src: `{
  "expo": {
    "name": "Quest Log",
    "slug": "quest-log",
    "version": "1.0.0",
    "icon": "./assets/icon.png",
    "ios": { "bundleIdentifier": "com.ada.questlog" },
    "android": { "package": "com.ada.questlog" }
  }
}`,
        },
      },
      {
        title: 'Building with EAS',
        body: `EAS Build makes the native files in the cloud, so you do not need a Mac to build for iOS. It can also create and store the signing credentials for you.

The profiles in \`eas.json\` describe kinds of builds. A development build is your own version of Expo Go, with your native modules included.

Android produces an \`.aab\` (App Bundle), which Google Play requires for new apps. iOS produces an \`.ipa\`. With \`autoIncrement\`, the build number goes up by itself, because stores refuse a number they have seen.`,
        code: {
          lang: 'json',
          caption: 'eas.json',
          src: `{
  "build": {
    "development": { "developmentClient": true, "distribution": "internal" },
    "preview": { "distribution": "internal", "channel": "preview" },
    "production": { "autoIncrement": true, "channel": "production" }
  }
}`,
        },
      },
      {
        title: 'Testing with people',
        body: `Test on real phones. Speed, the camera, sensors, notifications and permissions all behave differently in a simulator.

- iOS: TestFlight gives beta versions to testers.
- Android: the internal testing track in Google Play does the same, before production.`,
        code: {
          lang: 'shell',
          src: `npm install -g eas-cli
eas login
eas build --platform android --profile preview    # an installable test build
eas build --platform all --profile production`,
        },
        tryIt: 'Make a preview build and give it to someone who has never seen the app. Watch them without helping.',
      },
      {
        title: 'What the stores want',
        body: `For the App Store you need a membership in the Apple Developer Program (99 US dollars a year). Google Play has a one-time fee.

Both want an icon, screenshots, a description and a privacy policy, and ask which data you collect. Apple also reviews every version. Common reasons for rejection are crashes, missing permission texts, and no test account for the reviewer.

\`eas submit\` uploads a build from the command line.`,
        code: {
          lang: 'shell',
          src: `eas submit --platform ios
eas submit --platform android`,
        },
      },
      {
        title: 'Updates over the air',
        body: `EAS Update sends new JavaScript and images straight to installed apps, without a store review. It is ideal for fixing a bug quickly.

It cannot change native code. If you add a native module or upgrade the Expo SDK, you need a new build.

\`runtimeVersion\` makes sure an update reaches only the builds it fits. Channels decide who gets it: preview first, then production.`,
        code: {
          lang: 'shell',
          src: `eas update --channel preview --message "Fix crash on login"
eas update --channel production --message "Fix crash on login"

# app.json:  "runtimeVersion": { "policy": "appVersion" }`,
        },
      },
      {
        title: 'After the release',
        body: `You cannot see a user's screen. Add a crash reporting service such as Sentry, so you learn about errors with the device and the steps that led to them.

Release in stages: Google Play can give a new version to 10% of users first. Watch the crash rate before you continue.`,
        code: {
          lang: 'tsx',
          src: `import * as Sentry from '@sentry/react-native';

Sentry.init({ dsn: process.env.EXPO_PUBLIC_SENTRY_DSN });
export default Sentry.wrap(App);`,
        },
      },
    ],
    mistakes: [
      'Testing only in the simulator.',
      'Sending an update that needs native code the installed app does not have.',
      'Submitting without a privacy policy or a test account.',
    ],
    recap: [
      'EAS Build makes the binaries, EAS Submit uploads them, EAS Update patches the JavaScript.',
      'Native changes need a new build.',
      'Test with TestFlight and internal testing before releasing.',
      'Stores need an icon, screenshots, a description and a privacy policy.',
    ],
  },
};
