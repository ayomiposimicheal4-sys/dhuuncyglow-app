import { useFocusEffect } from '@react-navigation/native';
import React, { useState, useEffect, createContext, useContext, useRef } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  SafeAreaView, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform, Switch, Image, Modal, Clipboard,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import * as ImagePicker from 'expo-image-picker';

// ─── Supabase ───────────────────────────────────────────────────────────────
const supabase = createClient(
  'https://jhnrlomzmoikiclsfalq.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpobnJsb216bW9pa2ljbHNmYWxxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3ODc2MjAsImV4cCI6MjA5MDM2MzYyMH0.TLxkzR4fVgfZmmSq2D8s8xwWnEpNGR-xUrK7Bpprxhg',
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }
);

// ─── Admin emails ────────────────────────────────────────────────────────────
const ADMIN_EMAILS = ['ayomiposimicheal4@gmail.com', 'dhuncyglowng@gmail.com'];
const isAdmin = (email) => ADMIN_EMAILS.includes((email || '').toLowerCase().trim());

// ─── Bank details ────────────────────────────────────────────────────────────
const BANK = { name: 'VFD Bank', account: '1027453670', holder: 'DHUNCYGLOW NG' };

// ─── Telegram ────────────────────────────────────────────────────────────────
const TELEGRAM_TOKEN = '8747158818:AAF7KLIdFW02cYqfJZ21vGHBDZ0guO9QJGA';
const TELEGRAM_CHAT_ID = '2119448788';
const sendTelegramAlert = async (msg) => {
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: `🛍️ DHUNCYGLOW\n\n${msg}`, parse_mode: 'Markdown' }),
    });
  } catch (e) { console.log('Telegram error:', e); }
};

// ─── Push notifications setup ─────────────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: true }),
});
const registerForPushNotifications = async () => {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    return token;
  } catch (e) { return null; }
};
const sendLocalNotification = async (title, body) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  } catch (e) {}
};

// ─── Colors ──────────────────────────────────────────────────────────────────
const lightColors = {
  cream: '#F7F3EE', beige: '#EDE5D8', sand: '#D9CCBA',
  sage: '#4A6741', sageLight: '#6B8F61', sagePale: '#EAF0E8',
  terra: '#B5622A', bark: '#2C2416', muted: '#8A7B6A',
  white: '#FFFFFF', card: '#FDFAF7', bg: '#F7F3EE',
  text: '#2C2416', subtext: '#8A7B6A', border: '#EDE5D8',
  inputBg: '#FFFFFF', danger: '#B5622A', success: '#4A6741',
};
const darkColors = {
  cream: '#1A1A1A', beige: '#252525', sand: '#333333',
  sage: '#6B8F61', sageLight: '#8BAF7F', sagePale: '#1E2B1C',
  terra: '#D4783A', bark: '#F0EBE3', muted: '#8A8A8A',
  white: '#2C2C2C', card: '#222222', bg: '#1A1A1A',
  text: '#F0EBE3', subtext: '#8A8A8A', border: '#333333',
  inputBg: '#2C2C2C', danger: '#D4783A', success: '#6B8F61',
};

// ─── Theme context ───────────────────────────────────────────────────────────
const ThemeCtx = createContext();
function ThemeProvider({ children }) {
  const [dark, setDark] = useState(false);
  const colors = dark ? darkColors : lightColors;
  return <ThemeCtx.Provider value={{ dark, setDark, colors }}>{children}</ThemeCtx.Provider>;
}
const useTheme = () => useContext(ThemeCtx);

// ─── Cart context ────────────────────────────────────────────────────────────
const CartCtx = createContext();
function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const addToCart = p => setCart(prev => {
    const ex = prev.find(x => x.id === p.id);
    if (ex) return prev.map(x => x.id === p.id ? { ...x, qty: x.qty + 1 } : x);
    return [...prev, { ...p, qty: 1 }];
  });
  const changeQty = (id, d) => setCart(prev => prev.map(x => x.id === id ? { ...x, qty: x.qty + d } : x).filter(x => x.qty > 0));
  const clearCart = () => setCart([]);
  const totalItems = cart.reduce((s, x) => s + x.qty, 0);
  const subtotal = cart.reduce((s, x) => s + x.price * x.qty, 0);
  return <CartCtx.Provider value={{ cart, addToCart, changeQty, clearCart, totalItems, subtotal }}>{children}</CartCtx.Provider>;
}
const useCart = () => useContext(CartCtx);

// ─── Products ─────────────────────────────────────────────────────────────────
const fmt = n => '₦' + Math.round(n).toLocaleString('en-NG');
const products = [
  { id: 1, name: 'Vitamin C Face Serum', tag: 'Serum', desc: 'Brightens skin tone, fades dark spots & gives a radiant glow', price: 15000, emoji: '💧', cat: 'serum',
    image: require('./assets/product1.jpg') },
  { id: 2, name: 'Flawless Face Oil', tag: 'Serum', desc: 'With Green Tea extract. Restores skin radiance and fights ageing', price: 15000, emoji: '✨', cat: 'serum',
    image: require('./assets/product2.jpg') },
  { id: 3, name: 'Acne Face Cleanser', tag: 'Cleanser', desc: 'Antioxidant-rich cleanser that fights acne, pimples & breakouts', price: 15000, emoji: '🌿', cat: 'cleanser',
    image: require('./assets/product4.jpg') },
  { id: 4, name: 'Flawless Face Cleanser', tag: 'Cleanser', desc: 'With Green Tea extract for a deep clean and clear complexion', price: 15000, emoji: '🫧', cat: 'cleanser',
    image: require('./assets/product4.jpg') },
  { id: 5, name: 'Face Soap', tag: 'Cleanser', desc: 'Gentle daily face soap for clean, fresh and healthy skin', price: 15000, emoji: '🧼', cat: 'cleanser',
    image: require('./assets/product4.jpg') },
  { id: 6, name: 'Pimples Face Soap', tag: 'Cleanser', desc: 'Antibacterial soap that clears pimples and prevents future breakouts', price: 15000, emoji: '🫧', cat: 'cleanser',
    image: require('./assets/product4.jpg') },
  { id: 7, name: 'Acne Clay Mask', tag: 'Mask', desc: 'Draws out impurities, unclogs pores and fights chronic acne', price: 15000, emoji: '🏔️', cat: 'mask',
    image: require('./assets/product5.jpg') },
  { id: 8, name: 'Wild Face Scrub', tag: 'Scrub', desc: 'Exfoliates dead skin cells for a smoother, brighter complexion', price: 15000, emoji: '🌾', cat: 'scrub',
    image: require('./assets/product4.jpg') },
  { id: 9, name: 'Lightening Body Scrub', tag: 'Scrub', desc: 'Brightening body scrub for even skin tone and radiant glow', price: 15000, emoji: '✨', cat: 'scrub',
    image: require('./assets/product6.jpg') },
  { id: 10, name: 'Exfoliating Body Bomb', tag: 'Body', desc: 'Deep exfoliating body treatment for silky smooth skin', price: 15000, emoji: '💣', cat: 'body',
    image: require('./assets/product6.jpg') },
  { id: 11, name: 'Glow Body Butter', tag: 'Body', desc: 'Rich whipped butter that deeply moisturises and gives a healthy glow', price: 15000, emoji: '🧴', cat: 'body',
    image: require('./assets/product7.jpg') },
  { id: 12, name: 'Caramel Body Milk', tag: 'Body', desc: 'Lightweight caramel body lotion for soft, nourished skin all day', price: 15000, emoji: '🥛', cat: 'body',
    image: require('./assets/product8.jpg') },
  { id: 13, name: 'Natural Fairness Lotion', tag: 'Body', desc: 'Evens out skin tone naturally for a fair and radiant complexion', price: 15000, emoji: '💙', cat: 'body',
    image: require('./assets/product8.jpg') },
  { id: 14, name: 'Luxe Carrot & Papaya Cream', tag: 'Body', desc: 'Brightens, sunburns & firms skin with carrot and papaya extracts', price: 15000, emoji: '🥕', cat: 'body',
    image: require('./assets/product8.jpg') },
  { id: 15, name: 'Glow Black Soap', tag: 'Cleanser', desc: 'Traditional black soap with aloe vera for gentle deep cleansing', price: 15000, emoji: '🖤', cat: 'cleanser',
    image: require('./assets/product4.jpg') },
  { id: 16, name: 'Customized Body Soap', tag: 'Cleanser', desc: 'Custom-formulated body soap tailored to your skin needs', price: 15000, emoji: '🫙', cat: 'cleanser',
    image: require('./assets/product4.jpg') },
  { id: 17, name: 'Pimples Face Cream', tag: 'Moisturiser', desc: 'Antiacne cream that clears pimples and calms inflamed skin', price: 15000, emoji: '🌸', cat: 'moisturiser',
    image: require('./assets/product1.jpg') },
  { id: 18, name: 'Caramel Face Cream', tag: 'Moisturiser', desc: 'With Vitamin E. Nourishes caramel skin tone for a bright even glow', price: 15000, emoji: '🍯', cat: 'moisturiser',
    image: require('./assets/product2.jpg') },
  { id: 19, name: 'Face Mist', tag: 'Moisturiser', desc: 'Refreshing face mist that hydrates and sets your skin all day', price: 15000, emoji: '💦', cat: 'moisturiser',
    image: require('./assets/product3.jpg') },
  { id: 20, name: 'Aqua SPF 50+ Sunscreen', tag: 'SPF', desc: 'Dermatologically tested. All-around safe sun block. No white cast.', price: 15000, emoji: '☀️', cat: 'spf',
    image: require('./assets/product5.jpg') },
  { id: 21, name: 'Pink Lips Balm', tag: 'Lips', desc: 'Moisturises and naturally pinks your lips for a healthy plump look', price: 15000, emoji: '💋', cat: 'lips',
    image: require('./assets/product7.jpg') },
  { id: 22, name: 'Stretch Mark Scrub', tag: 'Body', desc: 'Targets and fades stretch marks with consistent use', price: 15000, emoji: '🌿', cat: 'body',
    image: require('./assets/product6.jpg') },
  { id: 23, name: 'Stretch Mark Cream', tag: 'Body', desc: 'Fades stretch marks and restores smooth even skin texture', price: 15000, emoji: '🧴', cat: 'body',
    image: require('./assets/product6.jpg') },
  { id: 24, name: 'Acne Full Set', tag: 'Set', desc: 'Complete antiacne kit: cleanser, clay mask, face cream, soap & mist', price: 25000, emoji: '⚡', cat: 'set',
    image: require('./assets/product1.jpg') },
  { id: 25, name: 'Caramel Full Set', tag: 'Set', desc: 'Full caramel routine: body milk, face cream, cleanser, oil & more', price: 48500, emoji: '🍫', cat: 'set',
    image: require('./assets/product2.jpg') },
  { id: 26, name: 'Lightening Mini Set', tag: 'Set', desc: '5 products for light-skinned baddies. Radiant & even skin tone', price: 38000, emoji: '🌟', cat: 'set',
    image: require('./assets/product3.jpg') },
  { id: 27, name: 'Lightening Full Set', tag: 'Set', desc: '7 products to glow, lighten, restore & maintain light skin', price: 50500, emoji: '💫', cat: 'set',
    image: require('./assets/product8.jpg') },
];

// ─── AuthScreen ───────────────────────────────────────────────────────────────
function AuthScreen() {
  const { colors } = useTheme();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);
      // Register push notifications on first load
      await registerForPushNotifications();
    })();
  }, []);

  const tryBiometric = async () => {
    const saved = await AsyncStorage.getItem('dhuncy_biometric_email');
    const savedPw = await AsyncStorage.getItem('dhuncy_biometric_pw');
    if (!saved || !savedPw) {
      Alert.alert('Setup needed', 'Log in with your email first. You can enable Face ID / Fingerprint in Settings.');
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Log in to DhuncyGlow',
      fallbackLabel: 'Use Password',
    });
    if (result.success) {
      setLoading(true);
      const { error } = await supabase.auth.signInWithPassword({ email: saved, password: savedPw });
      setLoading(false);
      if (error) Alert.alert('Error', 'Biometric login failed. Please log in manually.');
    }
  };

  const sw = m => { setMode(m); setName(''); setEmail(''); setPassword(''); setConfirm(''); };

  const go = async () => {
    if (!email.trim() || !password.trim()) { Alert.alert('Missing Info', 'Please enter your email and password.'); return; }
    if (mode === 'signup') {
      if (!name.trim()) { Alert.alert('Missing Info', 'Please enter your name.'); return; }
      if (password.length < 6) { Alert.alert('Weak password', 'Use at least 6 characters.'); return; }
      if (password !== confirm) { Alert.alert('Passwords do not match', 'Please check and try again.'); return; }
    }
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() } } });
        if (error) throw error;
        Alert.alert('Account created! 🌿', 'Welcome to DhuncyGlow! Check your email to verify, then log in.', [{ text: 'OK', onPress: () => sw('login') }]);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        // Save for biometric
        await AsyncStorage.setItem('dhuncy_biometric_email', email.trim());
        await AsyncStorage.setItem('dhuncy_biometric_pw', password);
      }
    } catch (err) { Alert.alert('Error', err.message || 'Something went wrong.'); }
    finally { setLoading(false); }
  };

  const inp = { backgroundColor: colors.inputBg, borderWidth: 1.5, borderColor: colors.sand, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: colors.text, marginBottom: 12 };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28 }} keyboardShouldPersistTaps="handled">
                <Image source={require('./assets/icon.png')} style={{ width: 80, height: 80, borderRadius: 40, marginBottom: 16 }} resizeMode="contain" />
            <Text style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 3, color: colors.sageLight, fontWeight: '600', marginBottom: 6 }}>Natural Skincare</Text>
            <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text }}>Dhuncy<Text style={{ color: colors.sage }}>glow</Text></Text>
          <View style={{ backgroundColor: colors.white, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: colors.border }}>
            <View style={{ flexDirection: 'row', backgroundColor: colors.beige, borderRadius: 12, padding: 4, marginBottom: 24 }}>
              {['login', 'signup'].map(m => (
                <TouchableOpacity key={m} onPress={() => sw(m)} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', backgroundColor: mode === m ? colors.white : 'transparent' }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: mode === m ? colors.text : colors.muted }}>{m === 'login' ? 'Log In' : 'Sign Up'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 4 }}>{mode === 'login' ? 'Welcome back' : 'Start your glow journey'}</Text>
            <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 20 }}>{mode === 'login' ? 'Log in to shop and track orders.' : 'Same login works on dhuncyglow.com too.'}</Text>
            {mode === 'signup' && <TextInput style={inp} placeholder="Full name" placeholderTextColor={colors.muted} value={name} onChangeText={setName} autoCapitalize="words" />}
            <TextInput style={inp} placeholder="Email address" placeholderTextColor={colors.muted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <TextInput style={inp} placeholder="Password" placeholderTextColor={colors.muted} value={password} onChangeText={setPassword} secureTextEntry />
            {mode === 'signup' && <TextInput style={inp} placeholder="Confirm password" placeholderTextColor={colors.muted} value={confirm} onChangeText={setConfirm} secureTextEntry />}
            <TouchableOpacity onPress={go} disabled={loading} style={{ backgroundColor: loading ? colors.muted : colors.sage, paddingVertical: 16, borderRadius: 999, alignItems: 'center', marginTop: 4, marginBottom: 12 }}>
              {loading ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontSize: 15, fontWeight: '700' }}>{mode === 'login' ? 'Log In' : 'Create Account'}</Text>}
            </TouchableOpacity>
            {mode === 'login' && biometricAvailable && (
              <TouchableOpacity onPress={tryBiometric} style={{ borderWidth: 1.5, borderColor: colors.sage, paddingVertical: 14, borderRadius: 999, alignItems: 'center', marginBottom: 12, flexDirection: 'row', justifyContent: 'center' }}>
                <Text style={{ fontSize: 18, marginRight: 8 }}>🔒</Text>
                <Text style={{ color: colors.sage, fontSize: 14, fontWeight: '600' }}>Use Face ID / Fingerprint</Text>
              </TouchableOpacity>
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
              <Text style={{ fontSize: 13, color: colors.muted }}>{mode === 'login' ? 'No account? ' : 'Have an account? '}</Text>
              <TouchableOpacity onPress={() => sw(mode === 'login' ? 'signup' : 'login')}>
                <Text style={{ fontSize: 13, color: colors.sage, fontWeight: '700' }}>{mode === 'login' ? 'Sign Up' : 'Log In'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={{ textAlign: 'center', marginTop: 28, fontSize: 12, color: colors.muted }}>Plant-powered skincare for Nigerian skin 🌿</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── ShopScreen ───────────────────────────────────────────────────────────────
function ShopScreen({ onTab }) {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const { addToCart } = useCart();
  const cats = ['All', 'Serum', 'Cleanser', 'Mask', 'Scrub', 'Body', 'Moisturiser', 'SPF', 'Lips', 'Set'];
  const filtered = products.filter(p => {
    const mc = cat === 'All' || p.cat === cat.toLowerCase();
    const ms = !search || p.name.toLowerCase().includes(search.toLowerCase());
    return mc && ms;
  });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: colors.beige, padding: 24, paddingTop: 32 }}>
                <Image source={require('./assets/icon.png')} style={{ width: 80, height: 80, borderRadius: 40, marginBottom: 16 }} resizeMode="contain" />
            <TouchableOpacity onPress={() => onTab('settings')} style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.sand, marginTop: 4 }}>
              <Text style={{ fontSize: 16 }}>⚙️</Text>
            </TouchableOpacity>
          <Text style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: colors.sageLight, fontWeight: '600', marginBottom: 8 }}>Natural Skincare</Text>
          <Text style={{ fontSize: 32, fontWeight: '700', color: colors.text, lineHeight: 38, marginBottom: 8 }}>Glow like{'\n'}<Text style={{ color: colors.sage }}>never before.</Text></Text>
          <Text style={{ fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: 16 }}>Plant-powered skincare for Nigerian skin. @dhuncyglow_ng</Text>
          <TouchableOpacity onPress={() => onTab('quiz')} style={{ backgroundColor: colors.sage, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 999, alignSelf: 'flex-start' }}>
            <Text style={{ color: colors.white, fontWeight: '600', fontSize: 14 }}>Take Skin Quiz</Text>
          </TouchableOpacity>
        </View>
        <View style={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.sand, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 12 }}>
            <Text style={{ fontSize: 14, marginRight: 8 }}>🔍</Text>
            <TextInput style={{ flex: 1, fontSize: 14, color: colors.text }} placeholder="Search products..." placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} />
            {search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Text style={{ color: colors.muted, fontSize: 16 }}>✕</Text></TouchableOpacity>}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            {cats.map(c => (
              <TouchableOpacity key={c} onPress={() => setCat(c)} style={{ paddingVertical: 7, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: cat === c ? colors.sage : colors.sand, backgroundColor: cat === c ? colors.sage : colors.white, marginRight: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '500', color: cat === c ? colors.white : colors.muted }}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.text }}>Our Products</Text>
            <Text style={{ fontSize: 13, color: colors.muted }}>{filtered.length} items</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
            {filtered.map(p => (
              <View key={p.id} style={{ width: '50%', padding: 5 }}>
                <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
                  <View style={{ height: 110, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={p.image} style={{ width: '100%', height: 160, borderRadius: 12 }} resizeMode="cover" />
                  </View>
                  <View style={{ padding: 12 }}>
                    <Text style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: 1, color: colors.sageLight, fontWeight: '600', marginBottom: 4 }}>{p.tag}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 4 }} numberOfLines={1}>{p.name}</Text>
                    <Text style={{ fontSize: 11, color: colors.muted, marginBottom: 10 }} numberOfLines={2}>{p.desc}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>{fmt(p.price)}</Text>
                      <TouchableOpacity onPress={() => addToCart(p)} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: colors.white, fontSize: 20, fontWeight: '300', lineHeight: 24 }}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── PaymentModal ─────────────────────────────────────────────────────────────
function PaymentModal({ visible, order, onClose, onPaid }) {
  const { colors } = useTheme();
  const [receipt, setReceipt] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyAccount = () => {
    Clipboard.setString(BANK.account);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pickReceipt = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photos to upload a receipt.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!result.canceled) setReceipt(result.assets[0].uri);
  };

  const confirmPayment = async () => {
    setUploading(true);
    await onPaid(receipt);
    setUploading(false);
  };

  if (!order) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
        <ScrollView contentContainerStyle={{ padding: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: colors.text }}>Complete Payment</Text>
            <TouchableOpacity onPress={onClose}><Text style={{ fontSize: 24, color: colors.muted }}>✕</Text></TouchableOpacity>
          </View>

          {/* Order summary */}
          <View style={{ backgroundColor: colors.sagePale, borderRadius: 16, padding: 16, marginBottom: 20 }}>
            <Text style={{ fontSize: 13, color: colors.sage, fontWeight: '600', marginBottom: 4 }}>Order Total</Text>
            <Text style={{ fontSize: 28, fontWeight: '800', color: colors.sage }}>{fmt(order.total)}</Text>
            <Text style={{ fontSize: 12, color: colors.muted, marginTop: 4 }}>Order #{order.ref}</Text>
          </View>

          {/* Bank details */}
          <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 20, marginBottom: 20 }}>
            <Text style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, color: colors.muted, marginBottom: 12 }}>Transfer To</Text>
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 2 }}>Bank Name</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{BANK.name}</Text>
            </View>
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 2 }}>Account Number</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: 2 }}>{BANK.account}</Text>
                <TouchableOpacity onPress={copyAccount} style={{ backgroundColor: copied ? colors.sage : colors.beige, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: copied ? colors.white : colors.muted }}>{copied ? 'Copied!' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View>
              <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 2 }}>Account Name</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{BANK.holder}</Text>
            </View>
          </View>

          {/* Receipt upload */}
          <View style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 10 }}>Upload Payment Receipt <Text style={{ color: colors.muted, fontWeight: '400', fontSize: 13 }}>(optional but faster)</Text></Text>
            <TouchableOpacity onPress={pickReceipt} style={{ borderWidth: 1.5, borderColor: colors.sand, borderRadius: 14, borderStyle: 'dashed', padding: 20, alignItems: 'center', backgroundColor: receipt ? colors.sagePale : colors.white }}>
              {receipt ? (
                <>
                  <Image source={{ uri: receipt }} style={{ width: 120, height: 120, borderRadius: 10, marginBottom: 8 }} />
                  <Text style={{ fontSize: 13, color: colors.sage, fontWeight: '600' }}>Receipt added ✓ Tap to change</Text>
                </>
              ) : (
                <>
                  <Text style={{ fontSize: 32, marginBottom: 8 }}>📎</Text>
                  <Text style={{ fontSize: 14, color: colors.muted }}>Tap to upload receipt</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={confirmPayment} disabled={uploading} style={{ backgroundColor: uploading ? colors.muted : colors.sage, paddingVertical: 16, borderRadius: 999, alignItems: 'center', marginBottom: 12 }}>
            {uploading ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>✅ I've Paid — Confirm Payment</Text>}
          </TouchableOpacity>

          <Text style={{ textAlign: 'center', fontSize: 12, color: colors.muted, lineHeight: 18 }}>
            After confirming, your order goes for review. You'll get a tracking code once payment is verified — usually within minutes.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ─── CartScreen ───────────────────────────────────────────────────────────────
function CartScreen({ onTab, userEmail }) {
  const { colors } = useTheme();
  const { cart, changeQty, clearCart, subtotal } = useCart();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentModal, setPaymentModal] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  const total = subtotal + 1500;

  const proceedToPayment = () => {
    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Missing Info', 'Please fill in your name, phone and delivery address.');
      return;
    }
    const ref = 'DG-' + Date.now().toString().slice(-6);
    setCurrentOrder({ ref, name, phone, address, items: cart, total, subtotal });
    setPaymentModal(true);
  };

  const handlePaymentConfirmed = async (receiptUri) => {
    if (!currentOrder) return;
    const items = currentOrder.items.map(x => `${x.name} x${x.qty}`).join(', ');
    const msg = `🧾 NEW ORDER\nRef: ${currentOrder.ref}\nName: ${currentOrder.name}\nPhone: ${currentOrder.phone}\nAddress: ${currentOrder.address}\nItems: ${items}\nTotal: ${fmt(currentOrder.total)}\nReceipt: ${receiptUri ? 'Uploaded ✓' : 'Not uploaded'}`;
    await sendTelegramAlert(msg);

    // Save order to AsyncStorage for tracking
    const orders = JSON.parse(await AsyncStorage.getItem('dhuncy_orders') || '[]');
   const newOrder = { ...currentOrder, status: 'pending', createdAt: new Date().toISOString(), receipt: receiptUri };
   orders.unshift(newOrder);
   await AsyncStorage.setItem('dhuncy_orders', JSON.stringify(orders));
   try {
     await supabase.from('dhuncy_orders').upsert({
       ref: newOrder.ref, name: newOrder.name, email: newOrder.email,
       phone: newOrder.phone, address: newOrder.address,
       items: newOrder.items, total: newOrder.total,
       status: 'pending', created_at: newOrder.createdAt, tracking_code: newOrder.ref,
     }, { onConflict: 'ref' });
   } catch(e) { console.log('Supabase save error:', e); }

    setPaymentModal(false);
    clearCart();
    setName(''); setPhone(''); setAddress('');
    setCurrentOrder(null);

    await sendLocalNotification('Order placed! 🌿', `Order ${currentOrder.ref} is pending payment verification.`);
    Alert.alert('Order submitted! 🌿', `Order ${currentOrder.ref} is being reviewed. You'll get a tracking code once payment is confirmed.`);
  };

  if (!cart.length) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <Text style={{ fontSize: 64, marginBottom: 16 }}>🛒</Text>
      <Text style={{ fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 8 }}>Cart is empty</Text>
      <TouchableOpacity onPress={() => onTab('shop')} style={{ backgroundColor: colors.sage, paddingVertical: 14, paddingHorizontal: 32, borderRadius: 999 }}>
        <Text style={{ color: colors.white, fontWeight: '600' }}>Browse Products</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ padding: 16, paddingTop: 24, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: colors.text }}>Your Cart</Text>
        <TouchableOpacity onPress={clearCart}><Text style={{ color: colors.terra, fontSize: 13 }}>Clear all</Text></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {cart.map(item => (
          <View key={item.id} style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{ width: 56, height: 56, borderRadius: 12, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
              <Image source={item.image} style={{ width: 60, height: 60, borderRadius: 8 }} resizeMode="cover" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 2 }}>{item.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <TouchableOpacity onPress={() => changeQty(item.id, -1)} style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 16, color: colors.text }}>-</Text>
                </TouchableOpacity>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginHorizontal: 12 }}>{item.qty}</Text>
                <TouchableOpacity onPress={() => changeQty(item.id, 1)} style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.sand, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 16, color: colors.text }}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>{fmt(item.price * item.qty)}</Text>
          </View>
        ))}
        <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: colors.muted }}>Subtotal</Text><Text style={{ color: colors.text }}>{fmt(subtotal)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: colors.muted }}>Delivery</Text><Text style={{ color: colors.text }}>₦1,500</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>Total</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{fmt(total)}</Text>
          </View>
        </View>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12 }}>Your Details</Text>
        <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 24 }}>
          <TextInput value={name} onChangeText={setName} placeholder="Full Name" placeholderTextColor={colors.muted} style={{ borderWidth: 1, borderColor: colors.sand, borderRadius: 10, padding: 12, fontSize: 14, color: colors.text, backgroundColor: colors.inputBg, marginBottom: 12 }} />
          <TextInput value={phone} onChangeText={setPhone} placeholder="WhatsApp Number" placeholderTextColor={colors.muted} keyboardType="phone-pad" style={{ borderWidth: 1, borderColor: colors.sand, borderRadius: 10, padding: 12, fontSize: 14, color: colors.text, backgroundColor: colors.inputBg, marginBottom: 12 }} />
          <TextInput value={address} onChangeText={setAddress} placeholder="Delivery Address" placeholderTextColor={colors.muted} multiline style={{ borderWidth: 1, borderColor: colors.sand, borderRadius: 10, padding: 12, fontSize: 14, color: colors.text, backgroundColor: colors.inputBg, minHeight: 60 }} />
        </View>
        <TouchableOpacity onPress={proceedToPayment} style={{ backgroundColor: colors.sage, paddingVertical: 16, borderRadius: 999, alignItems: 'center', marginBottom: 32 }}>
          <Text style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>Proceed to Payment — {fmt(total)}</Text>
        </TouchableOpacity>
      </ScrollView>
      <PaymentModal visible={paymentModal} order={currentOrder} onClose={() => setPaymentModal(false)} onPaid={handlePaymentConfirmed} />
    </SafeAreaView>
  );
}

// ─── TrackingScreen ───────────────────────────────────────────────────────────
function TrackingScreen() {
  const { colors } = useTheme();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      loadOrders();

  const loadOrders = async () => {
    const saved = JSON.parse(await AsyncStorage.getItem('dhuncy_orders') || '[]');
    if (saved.length === 0) { setOrders([]); setLoading(false); return; }
    try {
      const refs = saved.map(o => o.ref);
      const { data } = await supabase
        .from('dhuncy_orders')
        .select('ref, status, delivery_status, dispatched_at, delivered_at, trackingCode')
        .in('ref', refs);
      if (data && data.length > 0) {
        const merged = saved.map(o => {
          const live = data.find(d => d.ref === o.ref);
          return live ? { ...o, ...live } : o;
        });
        setOrders(merged);
        await AsyncStorage.setItem('dhuncy_orders', JSON.stringify(merged));
      } else {
        setOrders(saved);
      }
    } catch (e) {
      setOrders(saved);
    }
    setLoading(false);
  };

  const statusColor = (s) => {
    if (s === 'confirmed') return colors.success;
    if (s === 'rejected') return colors.danger;
    if (s === 'dispatched') return '#6B4FA0';
    return colors.terra;
  };
  const statusLabel = (s) => {
    if (s === 'confirmed') return '✅ Payment Confirmed';
    if (s === 'rejected') return '❌ Payment Rejected';
    if (s === 'dispatched') return '🚚 Out for Delivery';
    if (s === 'delivered') return '🎉 Delivered';
    return '⏳ Pending Verification';
  };

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.sage} /></SafeAreaView>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ padding: 20, paddingTop: 28, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: colors.text }}>My Orders</Text>
      </View>
      {orders.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>📦</Text>
          <Text style={{ fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 8 }}>No orders yet</Text>
          <Text style={{ fontSize: 14, color: colors.muted, textAlign: 'center' }}>Your orders will appear here after checkout.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {orders.map((order, i) => (
            <View key={i} style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{order.ref}</Text>
                  <Text style={{ fontSize: 12, color: colors.muted, marginTop: 2 }}>{new Date(order.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                </View>
                <View style={{ backgroundColor: statusColor(order.status) + '20', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: statusColor(order.status) }}>{statusLabel(order.status)}</Text>
                </View>
              </View>
              <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 8 }} numberOfLines={2}>
                {order.items?.map(x => `${x.name} x${x.qty}`).join(', ')}
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                <Text style={{ fontSize: 14, color: colors.muted }}>Total paid</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>{fmt(order.total)}</Text>
              </View>
              {order.trackingCode && (
                <View style={{ backgroundColor: colors.sagePale, borderRadius: 10, padding: 10, marginTop: 10 }}>
                  <Text style={{ fontSize: 11, color: colors.sage, fontWeight: '600' }}>TRACKING CODE</Text>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: colors.sage, letterSpacing: 2 }}>{order.trackingCode}</Text>
                </View>
              )}
              {order.status === 'rejected' && order.rejectReason && (
                <View style={{ backgroundColor: '#FFF0ED', borderRadius: 10, padding: 10, marginTop: 10 }}>
                  <Text style={{ fontSize: 12, color: colors.terra }}>{order.rejectReason}</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ─── AdminScreen ──────────────────────────────────────────────────────────────
function AdminScreen() {
  const { colors } = useTheme();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    const saved = JSON.parse(await AsyncStorage.getItem('dhuncy_orders') || '[]');
    if (saved.length === 0) { setOrders([]); setLoading(false); return; }
    try {
      const refs = saved.map(o => o.ref);
      const { data } = await supabase
        .from('dhuncy_orders')
        .select('ref, status, delivery_status, dispatched_at, delivered_at, trackingCode')
        .in('ref', refs);
      if (data && data.length > 0) {
        const merged = saved.map(o => {
          const live = data.find(d => d.ref === o.ref);
          return live ? { ...o, ...live } : o;
        });
        setOrders(merged);
        await AsyncStorage.setItem('dhuncy_orders', JSON.stringify(merged));
      } else {
        setOrders(saved);
      }
    } catch (e) {
      setOrders(saved);
    }
    setLoading(false);
  };

  const updateOrder = async (ref, updates) => {
    const saved = JSON.parse(await AsyncStorage.getItem('dhuncy_orders') || '[]');
    const updated = saved.map(o => o.ref === ref ? { ...o, ...updates } : o);
   try { await supabase.from('dhuncy_orders').update(updates).eq('ref', ref); } catch(e) { console.log('Supabase update error:', e); }
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <TouchableOpacity
                  onPress={async () => {
                    await updateOrder(order.ref, { status: 'dispatched', delivery_status: 'dispatched', dispatched_at: new Date().toISOString() });
                    await sendLocalNotification('🚚 Dispatched!', `Order ${order.ref} is on its way!`);
                    Alert.alert('Done', `Order ${order.ref} marked as Dispatched`);
                  }}
                  style={{ flex: 1, backgroundColor: '#6B4FA0', padding: 10, borderRadius: 10, alignItems: 'center' }}>
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>🚚 Dispatch</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={async () => {
                    await updateOrder(order.ref, { status: 'delivered', delivery_status: 'delivered', delivered_at: new Date().toISOString() });
                    await sendLocalNotification('🎉 Delivered!', `Order ${order.ref} has been delivered!`);
                    Alert.alert('Done', `Order ${order.ref} marked as Delivered`);
                  }}
                  style={{ flex: 1, backgroundColor: '#2ecc71', padding: 10, borderRadius: 10, alignItems: 'center' }}>
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>🎉 Delivered</Text>
                </TouchableOpacity>
              </View>
    await AsyncStorage.setItem('dhuncy_orders', JSON.stringify(updated));
    setOrders(updated);
  };

  const confirmPayment = async (order) => {
    const trackingCode = 'TRK-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    await updateOrder(order.ref, { status: 'confirmed', trackingCode });
    await sendTelegramAlert(`✅ ORDER CONFIRMED\nRef: ${order.ref}\nTracking: ${trackingCode}\nName: ${order.name}`);
    await sendLocalNotification('Payment confirmed! ✅', `Order ${order.ref} confirmed. Tracking: ${trackingCode}`);
    Alert.alert('Confirmed!', `Order ${order.ref} confirmed. Tracking code: ${trackingCode}`);
  };

  const rejectPayment = async () => {
    if (!selectedOrder) return;
    await updateOrder(selectedOrder.ref, { status: 'rejected', rejectReason: rejectReason || 'Payment could not be verified.' });
    await sendTelegramAlert(`❌ ORDER REJECTED\nRef: ${selectedOrder.ref}\nReason: ${rejectReason}`);
    await sendLocalNotification('Payment rejected ❌', `Order ${selectedOrder.ref} could not be verified.`);
    setRejectModal(false);
    setRejectReason('');
    setSelectedOrder(null);
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const otherOrders = orders.filter(o => o.status !== 'pending');

  const statusColor = (s) => {
    if (s === 'confirmed') return colors.success;
    if (s === 'rejected') return colors.danger;
    return colors.terra;
  };

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.sage} /></SafeAreaView>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ padding: 20, paddingTop: 28, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.sage }}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: colors.white }}>Admin Panel</Text>
        <Text style={{ fontSize: 13, color: colors.white + 'BB', marginTop: 2 }}>{pendingOrders.length} pending review</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {pendingOrders.length > 0 && (
          <>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12 }}>⏳ Pending ({pendingOrders.length})</Text>
            {pendingOrders.map((order, i) => (
              <View key={i} style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 2, borderColor: colors.terra, padding: 16, marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{order.ref}</Text>
                  <Text style={{ fontSize: 12, color: colors.muted }}>{new Date(order.createdAt).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
                <Text style={{ fontSize: 14, color: colors.text, fontWeight: '600', marginBottom: 2 }}>{order.name}</Text>
                <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 2 }}>📱 {order.phone}</Text>
                <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 8 }}>📍 {order.address}</Text>
                <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 12 }} numberOfLines={2}>{order.items?.map(x => `${x.name} x${x.qty}`).join(', ')}</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginBottom: 14 }}>
                  <Text style={{ fontSize: 14, color: colors.muted }}>Amount</Text>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{fmt(order.total)}</Text>
                </View>
                {order.receipt && (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={{ fontSize: 12, color: colors.sage, fontWeight: '600', marginBottom: 6 }}>RECEIPT UPLOADED</Text>
                    <Image source={{ uri: order.receipt }} style={{ width: '100%', height: 150, borderRadius: 10 }} resizeMode="contain" />
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity onPress={() => confirmPayment(order)} style={{ flex: 1, backgroundColor: colors.sage, paddingVertical: 12, borderRadius: 999, alignItems: 'center' }}>
                    <Text style={{ color: colors.white, fontWeight: '700', fontSize: 14 }}>✅ Confirm</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setSelectedOrder(order); setRejectModal(true); }} style={{ flex: 1, backgroundColor: colors.terra, paddingVertical: 12, borderRadius: 999, alignItems: 'center' }}>
                    <Text style={{ color: colors.white, fontWeight: '700', fontSize: 14 }}>❌ Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}

        {otherOrders.length > 0 && (
          <>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 12, marginTop: 8 }}>All Orders</Text>
            {otherOrders.map((order, i) => (
              <View key={i} style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>{order.ref}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: statusColor(order.status) }}>{order.status.toUpperCase()}</Text>
                </View>
                <Text style={{ fontSize: 13, color: colors.muted, marginTop: 4 }}>{order.name} · {fmt(order.total)}</Text>
                {order.trackingCode && <Text style={{ fontSize: 13, color: colors.sage, marginTop: 4 }}>Tracking: {order.trackingCode}</Text>}
                {(order.status === 'confirmed' || order.status === 'dispatched') && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    {order.status === 'confirmed' && (
                      <TouchableOpacity onPress={async () => {
                        await updateOrder(order.ref, { status: 'dispatched', delivery_status: 'dispatched', dispatched_at: new Date().toISOString() });
                        await sendLocalNotification('🚚 Dispatched!', `Order ${order.ref} is on its way!`);
                        Alert.alert('Done', `Order ${order.ref} marked as Dispatched`);
                      }} style={{ flex: 1, backgroundColor: '#6B4FA0', padding: 10, borderRadius: 10, alignItems: 'center' }}>
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>🚚 Dispatch</Text>
                      </TouchableOpacity>
                    )}
                    {order.status === 'dispatched' && (
                      <TouchableOpacity onPress={async () => {
                        await updateOrder(order.ref, { status: 'delivered', delivery_status: 'delivered', delivered_at: new Date().toISOString() });
                        await sendLocalNotification('🎉 Delivered!', `Order ${order.ref} has been delivered!`);
                        Alert.alert('Done', `Order ${order.ref} marked as Delivered`);
                      }} style={{ flex: 1, backgroundColor: '#2ecc71', padding: 10, borderRadius: 10, alignItems: 'center' }}>
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>🎉 Deliver</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            ))}
          </>
        )}

        {orders.length === 0 && (
          <View style={{ alignItems: 'center', paddingTop: 60 }}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>📋</Text>
            <Text style={{ fontSize: 18, fontWeight: '600', color: colors.text }}>No orders yet</Text>
          </View>
        )}
      </ScrollView>

      {/* Reject Modal */}
      <Modal visible={rejectModal} transparent animationType="slide">
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000066' }}>
          <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 16 }}>Reject Order {selectedOrder?.ref}</Text>
            <TextInput
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Reason (e.g. Payment not received)"
              placeholderTextColor={colors.muted}
              style={{ borderWidth: 1, borderColor: colors.sand, borderRadius: 12, padding: 14, fontSize: 14, color: colors.text, backgroundColor: colors.inputBg, marginBottom: 16 }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => setRejectModal(false)} style={{ flex: 1, borderWidth: 1, borderColor: colors.sand, paddingVertical: 14, borderRadius: 999, alignItems: 'center' }}>
                <Text style={{ color: colors.muted, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={rejectPayment} style={{ flex: 1, backgroundColor: colors.terra, paddingVertical: 14, borderRadius: 999, alignItems: 'center' }}>
                <Text style={{ color: colors.white, fontWeight: '700' }}>Reject Order</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── SettingsScreen ───────────────────────────────────────────────────────────
function SettingsScreen({ userEmail, onTab }) {
  const { colors, dark, setDark } = useTheme();
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    (async () => {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);
      const saved = await AsyncStorage.getItem('dhuncy_biometric_enabled');
      setBiometricEnabled(saved === 'true');
    })();
  }, []);

  const toggleBiometric = async (val) => {
    if (val) {
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Enable biometric login' });
      if (!result.success) return;
    }
    setBiometricEnabled(val);
    await AsyncStorage.setItem('dhuncy_biometric_enabled', val.toString());
  };

  const handleLogout = () => Alert.alert('Log out', 'Are you sure?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: () => supabase.auth.signOut() }
  ]);

  const row = (label, right, onPress) => (
    <TouchableOpacity onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Text style={{ fontSize: 15, color: colors.text }}>{label}</Text>
      {right}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ padding: 20, paddingTop: 28, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: colors.text }}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Account */}
        <Text style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, color: colors.muted, marginBottom: 8 }}>Account</Text>
        <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, marginBottom: 24 }}>
          {row('Email', <Text style={{ fontSize: 13, color: colors.muted }}>{userEmail}</Text>)}
          {row('Log Out', <Text style={{ fontSize: 14 }}>→</Text>, handleLogout)}
        </View>

        {/* Appearance */}
        <Text style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, color: colors.muted, marginBottom: 8 }}>Appearance</Text>
        <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, marginBottom: 24 }}>
          {row('Dark Mode', <Switch value={dark} onValueChange={setDark} trackColor={{ true: colors.sage }} thumbColor={colors.white} />)}
        </View>

        {/* Security */}
        {biometricAvailable && (
          <>
            <Text style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, color: colors.muted, marginBottom: 8 }}>Security</Text>
            <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, marginBottom: 24 }}>
              {row('Face ID / Fingerprint Login', <Switch value={biometricEnabled} onValueChange={toggleBiometric} trackColor={{ true: colors.sage }} thumbColor={colors.white} />)}
            </View>
          </>
        )}

        {/* About */}
        <Text style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, color: colors.muted, marginBottom: 8 }}>About</Text>
        <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, marginBottom: 24 }}>
          {row('Version', <Text style={{ fontSize: 13, color: colors.muted }}>1.0.0</Text>)}
          {row('dhuncyglow.com', <Text style={{ fontSize: 14 }}>→</Text>)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Quiz ─────────────────────────────────────────────────────────────────────
const quizQs = [
  { q: 'Main skin concern?', opts: [{ icon: '💧', l: 'Dryness' }, { icon: '🛢️', l: 'Oiliness' }, { icon: '⚡', l: 'Acne & pimples' }, { icon: '🌑', l: 'Dark spots' }] },
  { q: 'How does skin feel midday?', opts: [{ icon: '🏜️', l: 'Dry & tight' }, { icon: '✨', l: 'Balanced' }, { icon: '💦', l: 'Oily T-zone' }, { icon: '🫧', l: 'Very oily' }] },
  { q: 'Skin sensitivity?', opts: [{ icon: '🌹', l: 'Very sensitive' }, { icon: '🌿', l: 'Slightly' }, { icon: '🪨', l: 'Not sensitive' }, { icon: '❓', l: 'Not sure' }] },
  { q: 'Skincare goal?', opts: [{ icon: '✨', l: 'Brighten & glow' }, { icon: '💧', l: 'Hydrate & plump' }, { icon: '🛡️', l: 'Clear acne' }, { icon: '🌟', l: 'Even skin tone' }] },
];
const recoMap = { 0: [1, 11, 8], 1: [19, 14, 10], 2: [24, 7, 3], 3: [26, 9, 2] };

function QuizScreen({ onTab }) {
  const { colors } = useTheme();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [sel, setSel] = useState(null);
  const [done, setDone] = useState(false);
  const { addToCart } = useCart();
  const handleNext = () => {
    if (sel === null) return;
    const a = { ...answers, [step]: sel };
    setAnswers(a);
    if (step + 1 >= quizQs.length) { setDone(true); }
    else { setStep(step + 1); setSel(null); }
  };
  const recos = (recoMap[answers[3]] || recoMap[0]).map(id => products.find(p => p.id === id)).filter(Boolean);
  if (done) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 24, alignItems: 'center' }}>
        <Text style={{ fontSize: 64, marginBottom: 16 }}>🌿</Text>
        <Text style={{ fontSize: 24, fontWeight: '700', color: colors.sage, textAlign: 'center', marginBottom: 8 }}>Your Glow Routine</Text>
        {recos.map(p => (
          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 10, width: '100%' }}>
            <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
              <Image source={p.image} style={{ width: '100%', height: 220, borderRadius: 16 }} resizeMode="cover" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 2 }}>{p.name}</Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>{fmt(p.price)}</Text>
            </View>
            <TouchableOpacity onPress={() => addToCart(p)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.white, fontSize: 20 }}>+</Text>
            </TouchableOpacity>
          </View>
        ))}
        <TouchableOpacity onPress={() => { setStep(0); setAnswers({}); setSel(null); setDone(false); }} style={{ borderWidth: 1.5, borderColor: colors.sage, paddingVertical: 14, paddingHorizontal: 32, borderRadius: 999, marginTop: 16 }}>
          <Text style={{ color: colors.sage, fontWeight: '600' }}>Retake Quiz</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
  const q = quizQs[step];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
          <Text style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, color: colors.sageLight, fontWeight: '600' }}>Skin Quiz</Text>
          <Text style={{ fontSize: 12, color: colors.muted }}>{step + 1} / {quizQs.length}</Text>
        </View>
        <Text style={{ fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 24 }}>{q.q}</Text>
        {q.opts.map((o, i) => (
          <TouchableOpacity key={i} onPress={() => setSel(i)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: sel === i ? colors.sagePale : colors.white, borderWidth: 1.5, borderColor: sel === i ? colors.sage : colors.sand, borderRadius: 14, padding: 16, marginBottom: 10 }}>
            <Text style={{ fontSize: 26, marginRight: 12 }}>{o.icon}</Text>
            <Text style={{ fontSize: 15, fontWeight: '600', color: sel === i ? colors.sage : colors.text, flex: 1 }}>{o.l}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity onPress={handleNext} disabled={sel === null} style={{ backgroundColor: colors.sage, paddingVertical: 14, borderRadius: 999, alignItems: 'center', marginTop: 12, opacity: sel === null ? 0.4 : 1 }}>
          <Text style={{ color: colors.white, fontSize: 15, fontWeight: '600' }}>{step + 1 === quizQs.length ? 'See My Routine' : 'Next'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── AppInner ─────────────────────────────────────────────────────────────────
function AppInner({ userEmail }) {
  const { colors } = useTheme();
  const [active, setActive] = useState('shop');
  const { totalItems } = useCart();
  const adminUser = isAdmin(userEmail);

  const baseTabs = [
    { key: 'shop', icon: '🛍️', label: 'Shop' },
    { key: 'quiz', icon: '✨', label: 'Quiz' },
    { key: 'cart', icon: '🛒', label: 'Cart' },
    { key: 'tracking', icon: '📦', label: 'Orders' },
  ];
  const tabs = adminUser ? [...baseTabs, { key: 'admin', icon: '⚙️', label: 'Admin' }] : baseTabs;

  const render = () => {
    if (active === 'shop') return <ShopScreen onTab={setActive} />;
    if (active === 'cart') return <CartScreen onTab={setActive} userEmail={userEmail} />;
    if (active === 'quiz') return <QuizScreen onTab={setActive} />;
    if (active === 'settings') return <SettingsScreen userEmail={userEmail} onTab={setActive} />;
    if (active === 'admin' && adminUser) return <AdminScreen />;
    return <TrackingScreen />;
  };

  return (
    <View style={{ flex: 1 }}>
      {render()}
      <View style={{ flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: Platform.OS === 'ios' ? 20 : 8, paddingTop: 8 }}>
        {tabs.map(t => (
          <TouchableOpacity key={t.key} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }} onPress={() => setActive(t.key)} activeOpacity={0.7}>
            <View style={{ position: 'relative' }}>
              <Text style={{ fontSize: 22 }}>{t.icon}</Text>
              {t.key === 'cart' && totalItems > 0 && (
                <View style={{ position: 'absolute', top: -4, right: -8, backgroundColor: colors.terra, borderRadius: 999, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.white, fontSize: 9, fontWeight: '700' }}>{totalItems}</Text>
                </View>
              )}
            </View>
            <Text style={{ fontSize: 10, color: active === t.key ? colors.sage : colors.muted, fontWeight: '500', marginTop: 3 }}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ─── AuthGate ─────────────────────────────────────────────────────────────────
function AuthGate() {
  const { colors } = useTheme();
  const [session, setSession] = useState(undefined);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { setSession(session); setChecking(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => { setSession(session); setChecking(false); });
    return () => subscription.unsubscribe();
  }, []);
  if (checking) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 48, marginBottom: 16 }}>🌿</Text>
      <ActivityIndicator color={colors.sage} />
    </SafeAreaView>
  );
  if (!session) return <AuthScreen />;
  return (
    <CartProvider>
      <AppInner userEmail={session.user?.email} />
    </CartProvider>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <ThemeProvider>
      <AuthGate />
    </ThemeProvider>
  );
}
