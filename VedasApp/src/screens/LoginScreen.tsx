import React, {useState} from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {getApiBaseUrl, PRODUCTION_API_HOST} from '../api/config';
import {useAuth} from '../context/AuthContext';
import {colors} from '../theme/colors';

export function LoginScreen() {
  const {login, signup} = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [accountKey, setAccountKey] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    const key = accountKey.trim();
    if (!key || !password) {
      setError('Please enter your email/phone and password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        await signup({
          accountKey: key,
          displayName: displayName.trim() || key,
          password,
          phone: phone.trim() || undefined,
        });
      } else {
        await login({accountKey: key, password});
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const openWebGoogleSignIn = async () => {
    const rawBase = (await getApiBaseUrl()).replace(/\/api\/?$/, '');
    const isLocalOrLegacyRender = /^https?:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.|vedas-oax2\.onrender\.com)/i.test(rawBase);
    const loginOrigin = isLocalOrLegacyRender ? `https://${PRODUCTION_API_HOST}` : rawBase;
    const appRedirect = encodeURIComponent('vedasapp://auth');
    Linking.openURL(`${loginOrigin}/login?appRedirect=${appRedirect}`).catch(() => {});
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.title}>🕉 Sanatan Gyan</Text>
        <Text style={styles.subtitle}>
          Sign in or create an account to access all Scriptures, Aarti, Kundli, Panchang, Puja & AI Guru — all modules are free.
        </Text>

        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, mode === 'login' && styles.tabActive]}
            onPress={() => {
              setMode('login');
              setError('');
            }}>
            <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === 'signup' && styles.tabActive]}
            onPress={() => {
              setMode('signup');
              setError('');
            }}>
            <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>Sign Up</Text>
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {mode === 'signup' ? (
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            placeholderTextColor="#888"
            value={displayName}
            onChangeText={setDisplayName}
          />
        ) : null}

        <TextInput
          style={styles.input}
          placeholder="Email or Phone"
          placeholderTextColor="#888"
          autoCapitalize="none"
          keyboardType="email-address"
          value={accountKey}
          onChangeText={setAccountKey}
        />

        {mode === 'signup' ? (
          <TextInput
            style={styles.input}
            placeholder="Phone (Optional)"
            placeholderTextColor="#888"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
        ) : null}

        <TextInput
          style={styles.input}
          placeholder="Password (min 6 characters)"
          placeholderTextColor="#888"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit} disabled={busy}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {mode === 'signup' ? 'Create Account' : 'Sign In'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.googleBtn} onPress={openWebGoogleSignIn}>
          <Text style={styles.googleBtnText}>G  Continue with Google</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: '#fffdf8',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(196, 81, 0, 0.2)',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#7a2d00',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#5c4033',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 19,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(196, 81, 0, 0.25)',
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#c45100',
    borderColor: '#c45100',
  },
  tabText: {
    fontWeight: '700',
    color: '#7a2d00',
  },
  tabTextActive: {
    color: '#fff',
  },
  error: {
    backgroundColor: '#fdecec',
    color: '#9c1c1c',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 13,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(122, 45, 0, 0.25)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 15,
    color: '#2c1810',
    backgroundColor: '#fff',
  },
  primaryBtn: {
    backgroundColor: '#c45100',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  googleBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dadce0',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  googleBtnText: {
    color: '#3c4043',
    fontWeight: '700',
    fontSize: 15,
  },
});
