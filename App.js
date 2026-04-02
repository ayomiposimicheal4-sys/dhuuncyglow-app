import React, { useState, useEffect, createContext, useContext } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  SafeAreaView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://jhnrlomzmoikiclsfalq.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpobnJsb216bW9pa2ljbHNmYWxxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3ODc2MjAsImV4cCI6MjA5MDM2MzYyMH0.TLxkzR4fVgfZmmSq2D8s8xwWnEpNGR-xUrK7Bpprxhg',
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }
);

const TELEGRAM_TOKEN = '8747158818:AAF7KLIdFW02cYqfJZ21vGHBDZ0guO9QJGA';
const TELEGRAM_CHAT_ID = '2119448788';
const sendTelegramAlert = async (orderDetails) => {
  const message = `NEW DHUNCYGLOW ORDER!\n\n${orderDetails}\n\nSent from Dhuncyglow App`;
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message, parse_mode: 'Markdown' }),
    });
  } catch (e) { console.log('Telegram error:', e); }
};

const colors = {
  cream:'#F7F3EE', beige:'#EDE5D8', sand:'#D9CCBA',
  sage:'#4A6741', sageLight:'#6B8F61', sagePale:'#EAF0E8',
  terra:'#B5622A', bark:'#2C2416', muted:'#8A7B6A',
  white:'#FFFFFF', card:'#FDFAF7',
};

const products = [
  {id:1,name:'Vitamin C Face Serum',tag:'Serum',desc:'Brightens skin tone, fades dark spots & gives a radiant glow',price:15000,emoji:'💧',cat:'serum'},
  {id:2,name:'Flawless Face Oil',tag:'Serum',desc:'With Green Tea extract. Restores skin radiance and fights ageing',price:15000,emoji:'✨',cat:'serum'},
  {id:3,name:'Acne Face Cleanser',tag:'Cleanser',desc:'Antioxidant-rich cleanser that fights acne, pimples & breakouts',price:15000,emoji:'🌿',cat:'cleanser'},
  {id:4,name:'Flawless Face Cleanser',tag:'Cleanser',desc:'With Green Tea extract for a deep clean and clear complexion',price:15000,emoji:'🫧',cat:'cleanser'},
  {id:5,name:'Face Soap',tag:'Cleanser',desc:'Gentle daily face soap for clean, fresh and healthy skin',price:15000,emoji:'🧼',cat:'cleanser'},
  {id:6,name:'Pimples Face Soap',tag:'Cleanser',desc:'Antibacterial soap that clears pimples and prevents future breakouts',price:15000,emoji:'🫧',cat:'cleanser'},
  {id:7,name:'Acne Clay Mask',tag:'Mask',desc:'Draws out impurities, unclogs pores and fights chronic acne',price:15000,emoji:'🏔️',cat:'mask'},
  {id:8,name:'Wild Face Scrub',tag:'Scrub',desc:'Exfoliates dead skin cells for a smoother, brighter complexion',price:15000,emoji:'🌾',cat:'scrub'},
  {id:9,name:'Lightening Body Scrub',tag:'Scrub',desc:'Brightening body scrub for even skin tone and radiant glow',price:15000,emoji:'✨',cat:'scrub'},
  {id:10,name:'Exfoliating Body Bomb',tag:'Body',desc:'Deep exfoliating body treatment for silky smooth skin',price:15000,emoji:'💣',cat:'body'},
  {id:11,name:'Glow Body Butter',tag:'Body',desc:'Rich whipped butter that deeply moisturises and gives a healthy glow',price:15000,emoji:'🧴',cat:'body'},
  {id:12,name:'Caramel Body Milk',tag:'Body',desc:'Lightweight caramel body lotion for soft, nourished skin all day',price:15000,emoji:'🥛',cat:'body'},
  {id:13,name:'Natural Fairness Lotion',tag:'Body',desc:'Evens out skin tone naturally for a fair and radiant complexion',price:15000,emoji:'💙',cat:'body'},
  {id:14,name:'Luxe Carrot & Papaya Cream',tag:'Body',desc:'Brightens, sunburns & firms skin with carrot and papaya extracts',price:15000,emoji:'🥕',cat:'body'},
  {id:15,name:'Glow Black Soap',tag:'Cleanser',desc:'Traditional black soap with aloe vera for gentle deep cleansing',price:15000,emoji:'🖤',cat:'cleanser'},
  {id:16,name:'Customized Body Soap',tag:'Cleanser',desc:'Custom-formulated body soap tailored to your skin needs',price:15000,emoji:'🫙',cat:'cleanser'},
  {id:17,name:'Pimples Face Cream',tag:'Moisturiser',desc:'Antiacne cream that clears pimples and calms inflamed skin',price:15000,emoji:'🌸',cat:'moisturiser'},
  {id:18,name:'Caramel Face Cream',tag:'Moisturiser',desc:'With Vitamin E. Nourishes caramel skin tone for a bright even glow',price:15000,emoji:'🍯',cat:'moisturiser'},
  {id:19,name:'Face Mist',tag:'Moisturiser',desc:'Refreshing face mist that hydrates and sets your skin all day',price:15000,emoji:'💦',cat:'moisturiser'},
  {id:20,name:'Aqua SPF 50+ Sunscreen',tag:'SPF',desc:'Dermatologically tested. All-around safe sun block. No white cast.',price:15000,emoji:'☀️',cat:'spf'},
  {id:21,name:'Pink Lips Balm',tag:'Lips',desc:'Moisturises and naturally pinks your lips for a healthy plump look',price:15000,emoji:'💋',cat:'lips'},
  {id:22,name:'Stretch Mark Scrub',tag:'Body',desc:'Targets and fades stretch marks with consistent use',price:15000,emoji:'🌿',cat:'body'},
  {id:23,name:'Stretch Mark Cream',tag:'Body',desc:'Fades stretch marks and restores smooth even skin texture',price:15000,emoji:'🧴',cat:'body'},
  {id:24,name:'Acne Full Set',tag:'Set',desc:'Complete antiacne kit: cleanser, clay mask, face cream, soap & mist',price:25000,emoji:'⚡',cat:'set'},
  {id:25,name:'Caramel Full Set',tag:'Set',desc:'Full caramel routine: body milk, face cream, cleanser, oil & more',price:48500,emoji:'🍫',cat:'set'},
  {id:26,name:'Lightening Mini Set',tag:'Set',desc:'5 products for light-skinned baddies. Radiant & even skin tone',price:38000,emoji:'🌟',cat:'set'},
  {id:27,name:'Lightening Full Set',tag:'Set',desc:'7 products to glow, lighten, restore & maintain light skin',price:50500,emoji:'💫',cat:'set'},
];

const fmt = n => '\u20a6' + Math.round(n).toLocaleString('en-NG');
const CartCtx = createContext();

function CartProvider({children}) {
  const [cart, setCart] = useState([]);
  const addToCart = p => setCart(prev => {
    const ex = prev.find(x => x.id === p.id);
    if (ex) return prev.map(x => x.id === p.id ? {...x, qty: x.qty+1} : x);
    return [...prev, {...p, qty:1}];
  });
  const changeQty = (id,d) => setCart(prev => prev.map(x => x.id===id ? {...x,qty:x.qty+d} : x).filter(x => x.qty>0));
  const clearCart = () => setCart([]);
  const totalItems = cart.reduce((s,x) => s+x.qty, 0);
  const subtotal = cart.reduce((s,x) => s+x.price*x.qty, 0);
  return <CartCtx.Provider value={{cart,addToCart,changeQty,clearCart,totalItems,subtotal}}>{children}</CartCtx.Provider>;
}
const useCart = () => useContext(CartCtx);

function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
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
        const {error} = await supabase.auth.signUp({email: email.trim(), password, options: {data: {full_name: name.trim()}}});
        if (error) throw error;
        Alert.alert('Account created!', 'Welcome! Check your email to verify, then log in.', [{text:'OK', onPress:()=>sw('login')}]);
      } else {
        const {error} = await supabase.auth.signInWithPassword({email: email.trim(), password});
        if (error) throw error;
      }
    } catch (err) { Alert.alert('Error', err.message || 'Something went wrong.'); }
    finally { setLoading(false); }
  };
  const inp = {backgroundColor:colors.white,borderWidth:1.5,borderColor:colors.sand,borderRadius:14,paddingHorizontal:16,paddingVertical:14,fontSize:15,color:colors.bark,marginBottom:12};
  return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream}}>
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}>
        <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',padding:28}} keyboardShouldPersistTaps="handled">
          <View style={{alignItems:'center',marginBottom:36}}>
            <View style={{width:80,height:80,borderRadius:40,backgroundColor:colors.sagePale,alignItems:'center',justifyContent:'center',marginBottom:16}}>
              <Text style={{fontSize:40}}>🌿</Text>
            </View>
            <Text style={{fontSize:10,textTransform:'uppercase',letterSpacing:3,color:colors.sageLight,fontWeight:'600',marginBottom:6}}>Natural Skincare</Text>
            <Text style={{fontSize:28,fontWeight:'800',color:colors.bark}}>Dhuncy<Text style={{color:colors.sage}}>glow</Text></Text>
          </View>
          <View style={{backgroundColor:colors.white,borderRadius:24,padding:24,borderWidth:1,borderColor:colors.beige}}>
            <View style={{flexDirection:'row',backgroundColor:colors.beige,borderRadius:12,padding:4,marginBottom:24}}>
              {['login','signup'].map(m => (
                <TouchableOpacity key={m} onPress={()=>sw(m)} style={{flex:1,paddingVertical:10,borderRadius:10,alignItems:'center',backgroundColor:mode===m?colors.white:'transparent'}}>
                  <Text style={{fontSize:13,fontWeight:'700',color:mode===m?colors.bark:colors.muted}}>{m==='login'?'Log In':'Sign Up'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{fontSize:20,fontWeight:'700',color:colors.bark,marginBottom:4}}>{mode==='login'?'Welcome back':'Start your glow journey'}</Text>
            <Text style={{fontSize:13,color:colors.muted,marginBottom:20}}>{mode==='login'?'Log in to shop and track orders.':'Same login works on dhuncyglow.com too.'}</Text>
            {mode==='signup' && <TextInput style={inp} placeholder="Full name" placeholderTextColor={colors.muted} value={name} onChangeText={setName} autoCapitalize="words"/>}
            <TextInput style={inp} placeholder="Email address" placeholderTextColor={colors.muted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}/>
            <TextInput style={inp} placeholder="Password" placeholderTextColor={colors.muted} value={password} onChangeText={setPassword} secureTextEntry/>
            {mode==='signup' && <TextInput style={inp} placeholder="Confirm password" placeholderTextColor={colors.muted} value={confirm} onChangeText={setConfirm} secureTextEntry/>}
            <TouchableOpacity onPress={go} disabled={loading} style={{backgroundColor:loading?colors.muted:colors.sage,paddingVertical:16,borderRadius:999,alignItems:'center',marginTop:4,marginBottom:16}}>
              {loading ? <ActivityIndicator color={colors.white}/> : <Text style={{color:colors.white,fontSize:15,fontWeight:'700'}}>{mode==='login'?'Log In':'Create Account'}</Text>}
            </TouchableOpacity>
            <View style={{flexDirection:'row',justifyContent:'center'}}>
              <Text style={{fontSize:13,color:colors.muted}}>{mode==='login'?'No account? ':'Have an account? '}</Text>
              <TouchableOpacity onPress={()=>sw(mode==='login'?'signup':'login')}>
                <Text style={{fontSize:13,color:colors.sage,fontWeight:'700'}}>{mode==='login'?'Sign Up':'Log In'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={{textAlign:'center',marginTop:28,fontSize:12,color:colors.muted}}>Plant-powered skincare for Nigerian skin 🌿</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ShopScreen({onTab}) {
  const [search,setSearch] = useState('');
  const [cat,setCat] = useState('All');
  const {addToCart} = useCart();
  const cats = ['All','Serum','Cleanser','Mask','Scrub','Body','Moisturiser','SPF','Lips','Set'];
  const filtered = products.filter(p => {
    const mc = cat==='All' || p.cat===cat.toLowerCase();
    const ms = !search || p.name.toLowerCase().includes(search.toLowerCase());
    return mc && ms;
  });
  const handleLogout = () => Alert.alert('Log out','Are you sure?',[{text:'Cancel',style:'cancel'},{text:'Log out',style:'destructive',onPress:()=>supabase.auth.signOut()}]);
  return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream}}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{backgroundColor:colors.beige,padding:24,paddingTop:32}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'}}>
            <View style={{width:80,height:80,borderRadius:40,backgroundColor:colors.white,alignItems:'center',justifyContent:'center',marginBottom:16}}>
              <Text style={{fontSize:42}}>🌿</Text>
            </View>
            <TouchableOpacity onPress={handleLogout} style={{paddingVertical:6,paddingHorizontal:14,borderRadius:999,borderWidth:1,borderColor:colors.sand,marginTop:4}}>
              <Text style={{fontSize:11,color:colors.muted,fontWeight:'600'}}>Log out</Text>
            </TouchableOpacity>
          </View>
          <Text style={{fontSize:11,textTransform:'uppercase',letterSpacing:2,color:colors.sageLight,fontWeight:'600',marginBottom:8}}>Natural Skincare</Text>
          <Text style={{fontSize:32,fontWeight:'700',color:colors.bark,lineHeight:38,marginBottom:8}}>Glow like{'\n'}<Text style={{color:colors.sage}}>never before.</Text></Text>
          <Text style={{fontSize:14,color:colors.muted,lineHeight:20,marginBottom:16}}>Plant-powered skincare for Nigerian skin. @dhuncyglow_ng</Text>
          <TouchableOpacity onPress={()=>onTab('quiz')} style={{backgroundColor:colors.sage,paddingVertical:12,paddingHorizontal:24,borderRadius:999,alignSelf:'flex-start'}}>
            <Text style={{color:colors.white,fontWeight:'600',fontSize:14}}>Take Skin Quiz</Text>
          </TouchableOpacity>
        </View>
        <View style={{padding:16}}>
          <View style={{flexDirection:'row',alignItems:'center',backgroundColor:colors.white,borderWidth:1,borderColor:colors.sand,borderRadius:999,paddingHorizontal:16,paddingVertical:10,marginBottom:12}}>
            <Text style={{fontSize:14,marginRight:8}}>🔍</Text>
            <TextInput style={{flex:1,fontSize:14,color:colors.bark}} placeholder="Search products..." placeholderTextColor={colors.muted} value={search} onChangeText={setSearch}/>
            {search.length>0 && <TouchableOpacity onPress={()=>setSearch('')}><Text style={{color:colors.muted,fontSize:16}}>X</Text></TouchableOpacity>}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:16}}>
            {cats.map(c=>(
              <TouchableOpacity key={c} onPress={()=>setCat(c)} style={{paddingVertical:7,paddingHorizontal:16,borderRadius:999,borderWidth:1.5,borderColor:cat===c?colors.sage:colors.sand,backgroundColor:cat===c?colors.sage:colors.white,marginRight:8}}>
                <Text style={{fontSize:12,fontWeight:'500',color:cat===c?colors.white:colors.muted}}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
            <Text style={{fontSize:20,fontWeight:'700',color:colors.bark}}>Our Products</Text>
            <Text style={{fontSize:13,color:colors.muted}}>{filtered.length} items</Text>
          </View>
          <View style={{flexDirection:'row',flexWrap:'wrap',marginHorizontal:-5}}>
            {filtered.map(p=>(
              <View key={p.id} style={{width:'50%',padding:5}}>
                <View style={{backgroundColor:colors.card,borderRadius:16,borderWidth:1,borderColor:colors.beige,overflow:'hidden'}}>
                  <View style={{height:110,backgroundColor:colors.beige,alignItems:'center',justifyContent:'center'}}>
                    <Text style={{fontSize:44}}>{p.emoji}</Text>
                  </View>
                  <View style={{padding:12}}>
                    <Text style={{fontSize:9,textTransform:'uppercase',letterSpacing:1,color:colors.sageLight,fontWeight:'600',marginBottom:4}}>{p.tag}</Text>
                    <Text style={{fontSize:13,fontWeight:'600',color:colors.bark,marginBottom:4}} numberOfLines={1}>{p.name}</Text>
                    <Text style={{fontSize:11,color:colors.muted,marginBottom:10}} numberOfLines={2}>{p.desc}</Text>
                    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
                      <Text style={{fontSize:13,fontWeight:'700',color:colors.bark}}>{fmt(p.price)}</Text>
                      <TouchableOpacity onPress={()=>addToCart(p)} style={{width:30,height:30,borderRadius:15,backgroundColor:colors.sage,alignItems:'center',justifyContent:'center'}}>
                        <Text style={{color:colors.white,fontSize:20,fontWeight:'300',lineHeight:24}}>+</Text>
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

function CartScreen({onTab}) {
  const {cart,changeQty,clearCart,subtotal} = useCart();
  const [name,setName] = useState('');
  const [phone,setPhone] = useState('');
  const [address,setAddress] = useState('');
  const [loading,setLoading] = useState(false);
  const total = subtotal + 1500;
  const checkout = async () => {
    if (!name.trim()||!phone.trim()||!address.trim()) { Alert.alert('Missing Info','Please fill in all fields.'); return; }
    setLoading(true);
    const orderNum = 'DG-'+Date.now().toString().slice(-6);
    const items = cart.map(x=>`${x.name} x${x.qty}`).join(', ');
    await sendTelegramAlert(`Order: ${orderNum}\nName: ${name}\nPhone: ${phone}\nAddress: ${address}\nItems: ${items}\nTotal: ${fmt(total)}`);
    setLoading(false); clearCart(); setName(''); setPhone(''); setAddress('');
    Alert.alert('Order Placed!', `Order ${orderNum} confirmed! Opeyemi will contact you on WhatsApp shortly.`);
  };
  if (!cart.length) return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream,alignItems:'center',justifyContent:'center',padding:32}}>
      <Text style={{fontSize:64,marginBottom:16}}>🛒</Text>
      <Text style={{fontSize:20,fontWeight:'700',color:colors.bark,marginBottom:8}}>Cart is empty</Text>
      <TouchableOpacity onPress={()=>onTab('shop')} style={{backgroundColor:colors.sage,paddingVertical:14,paddingHorizontal:32,borderRadius:999}}>
        <Text style={{color:colors.white,fontWeight:'600'}}>Browse Products</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
  return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream}}>
      <View style={{padding:16,paddingTop:24,borderBottomWidth:1,borderBottomColor:colors.beige,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Text style={{fontSize:22,fontWeight:'700',color:colors.bark}}>Your Cart</Text>
        <TouchableOpacity onPress={clearCart}><Text style={{color:colors.terra,fontSize:13}}>Clear all</Text></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{padding:16,paddingBottom:40}}>
        {cart.map(item=>(
          <View key={item.id} style={{backgroundColor:colors.white,borderRadius:16,borderWidth:1,borderColor:colors.beige,padding:16,flexDirection:'row',alignItems:'center',marginBottom:12}}>
            <View style={{width:56,height:56,borderRadius:12,backgroundColor:colors.beige,alignItems:'center',justifyContent:'center',marginRight:12}}>
              <Text style={{fontSize:26}}>{item.emoji}</Text>
            </View>
            <View style={{flex:1}}>
              <Text style={{fontSize:14,fontWeight:'600',color:colors.bark,marginBottom:2}}>{item.name}</Text>
              <View style={{flexDirection:'row',alignItems:'center',marginTop:8}}>
                <TouchableOpacity onPress={()=>changeQty(item.id,-1)} style={{width:28,height:28,borderRadius:14,borderWidth:1,borderColor:colors.sand,alignItems:'center',justifyContent:'center'}}>
                  <Text style={{fontSize:16,color:colors.bark}}>-</Text>
                </TouchableOpacity>
                <Text style={{fontSize:14,fontWeight:'600',color:colors.bark,marginHorizontal:12}}>{item.qty}</Text>
                <TouchableOpacity onPress={()=>changeQty(item.id,1)} style={{width:28,height:28,borderRadius:14,borderWidth:1,borderColor:colors.sand,alignItems:'center',justifyContent:'center'}}>
                  <Text style={{fontSize:16,color:colors.bark}}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={{fontSize:14,fontWeight:'700',color:colors.bark}}>{fmt(item.price*item.qty)}</Text>
          </View>
        ))}
        <View style={{backgroundColor:colors.white,borderRadius:16,borderWidth:1,borderColor:colors.beige,padding:16,marginBottom:16}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:8}}><Text style={{color:colors.muted}}>Subtotal</Text><Text>{fmt(subtotal)}</Text></View>
          <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:8}}><Text style={{color:colors.muted}}>Delivery</Text><Text>NGN 1,500</Text></View>
          <View style={{flexDirection:'row',justifyContent:'space-between',borderTopWidth:1,borderTopColor:colors.beige,paddingTop:12,marginTop:4}}>
            <Text style={{fontSize:16,fontWeight:'700',color:colors.bark}}>Total</Text>
            <Text style={{fontSize:16,fontWeight:'700',color:colors.bark}}>{fmt(total)}</Text>
          </View>
        </View>
        <Text style={{fontSize:16,fontWeight:'700',color:colors.bark,marginBottom:12}}>Your Details</Text>
        <View style={{backgroundColor:colors.white,borderRadius:16,borderWidth:1,borderColor:colors.beige,padding:16,marginBottom:24}}>
          <TextInput value={name} onChangeText={setName} placeholder="Full Name" placeholderTextColor={colors.muted} style={{borderWidth:1,borderColor:colors.sand,borderRadius:10,padding:12,fontSize:14,color:colors.bark,marginBottom:12}}/>
          <TextInput value={phone} onChangeText={setPhone} placeholder="WhatsApp Number" placeholderTextColor={colors.muted} keyboardType="phone-pad" style={{borderWidth:1,borderColor:colors.sand,borderRadius:10,padding:12,fontSize:14,color:colors.bark,marginBottom:12}}/>
          <TextInput value={address} onChangeText={setAddress} placeholder="Delivery Address" placeholderTextColor={colors.muted} multiline style={{borderWidth:1,borderColor:colors.sand,borderRadius:10,padding:12,fontSize:14,color:colors.bark,minHeight:60}}/>
        </View>
        <TouchableOpacity onPress={checkout} disabled={loading} style={{backgroundColor:loading?colors.muted:colors.sage,paddingVertical:16,borderRadius:999,alignItems:'center',marginBottom:32}}>
          {loading?<ActivityIndicator color={colors.white}/>:<Text style={{color:colors.white,fontSize:16,fontWeight:'700'}}>Place Order - {fmt(total)}</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const quizQs=[
  {q:'Main skin concern?',opts:[{icon:'💧',l:'Dryness'},{icon:'🛢️',l:'Oiliness'},{icon:'⚡',l:'Acne & pimples'},{icon:'🌑',l:'Dark spots'}]},
  {q:'How does skin feel midday?',opts:[{icon:'🏜️',l:'Dry & tight'},{icon:'✨',l:'Balanced'},{icon:'💦',l:'Oily T-zone'},{icon:'🫧',l:'Very oily'}]},
  {q:'Skin sensitivity?',opts:[{icon:'🌹',l:'Very sensitive'},{icon:'🌿',l:'Slightly'},{icon:'🪨',l:'Not sensitive'},{icon:'❓',l:'Not sure'}]},
  {q:'Skincare goal?',opts:[{icon:'✨',l:'Brighten & glow'},{icon:'💧',l:'Hydrate & plump'},{icon:'🛡️',l:'Clear acne'},{icon:'🌟',l:'Even skin tone'}]},
];
const recoMap={0:[1,11,8],1:[19,14,10],2:[24,7,3],3:[26,9,2]};

function QuizScreen({onTab}) {
  const [step,setStep]=useState(0);
  const [answers,setAnswers]=useState({});
  const [sel,setSel]=useState(null);
  const [done,setDone]=useState(false);
  const {addToCart}=useCart();
  const handleNext=()=>{
    if(sel===null)return;
    const a={...answers,[step]:sel};
    setAnswers(a);
    if(step+1>=quizQs.length){setDone(true);}
    else{setStep(step+1);setSel(null);}
  };
  const recos=(recoMap[answers[3]]||recoMap[0]).map(id=>products.find(p=>p.id===id)).filter(Boolean);
  if(done) return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream}}>
      <ScrollView contentContainerStyle={{padding:24,alignItems:'center'}}>
        <Text style={{fontSize:64,marginBottom:16}}>🌿</Text>
        <Text style={{fontSize:24,fontWeight:'700',color:colors.sage,textAlign:'center',marginBottom:8}}>Your Glow Routine</Text>
        {recos.map(p=>(
          <View key={p.id} style={{flexDirection:'row',alignItems:'center',backgroundColor:colors.white,borderRadius:16,borderWidth:1,borderColor:colors.beige,padding:16,marginBottom:10,width:'100%'}}>
            <View style={{width:52,height:52,borderRadius:12,backgroundColor:colors.beige,alignItems:'center',justifyContent:'center',marginRight:12}}>
              <Text style={{fontSize:28}}>{p.emoji}</Text>
            </View>
            <View style={{flex:1}}>
              <Text style={{fontSize:14,fontWeight:'600',color:colors.bark,marginBottom:2}}>{p.name}</Text>
              <Text style={{fontSize:13,fontWeight:'700',color:colors.bark}}>{fmt(p.price)}</Text>
            </View>
            <TouchableOpacity onPress={()=>addToCart(p)} style={{width:34,height:34,borderRadius:17,backgroundColor:colors.sage,alignItems:'center',justifyContent:'center'}}>
              <Text style={{color:colors.white,fontSize:20}}>+</Text>
            </TouchableOpacity>
          </View>
        ))}
        <TouchableOpacity onPress={()=>{setStep(0);setAnswers({});setSel(null);setDone(false);}} style={{borderWidth:1.5,borderColor:colors.sage,paddingVertical:14,paddingHorizontal:32,borderRadius:999,marginTop:16}}>
          <Text style={{color:colors.sage,fontWeight:'600'}}>Retake Quiz</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
  const q=quizQs[step];
  return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream}}>
      <ScrollView contentContainerStyle={{padding:24}}>
        <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:16}}>
          <Text style={{fontSize:11,textTransform:'uppercase',letterSpacing:2,color:colors.sageLight,fontWeight:'600'}}>Skin Quiz</Text>
          <Text style={{fontSize:12,color:colors.muted}}>{step+1} / {quizQs.length}</Text>
        </View>
        <Text style={{fontSize:24,fontWeight:'700',color:colors.bark,marginBottom:24}}>{q.q}</Text>
        {q.opts.map((o,i)=>(
          <TouchableOpacity key={i} onPress={()=>setSel(i)} style={{flexDirection:'row',alignItems:'center',backgroundColor:sel===i?colors.sagePale:colors.white,borderWidth:1.5,borderColor:sel===i?colors.sage:colors.sand,borderRadius:14,padding:16,marginBottom:10}}>
            <Text style={{fontSize:26,marginRight:12}}>{o.icon}</Text>
            <Text style={{fontSize:15,fontWeight:'600',color:sel===i?colors.sage:colors.bark,flex:1}}>{o.l}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity onPress={handleNext} disabled={sel===null} style={{backgroundColor:colors.sage,paddingVertical:14,borderRadius:999,alignItems:'center',marginTop:12,opacity:sel===null?0.4:1}}>
          <Text style={{color:colors.white,fontSize:15,fontWeight:'600'}}>{step+1===quizQs.length?'See My Routine':'Next'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function TrackingScreen() {
  const [input,setInput]=useState('');
  const [loading,setLoading]=useState(false);
  const [order,setOrder]=useState(null);
  const track=()=>{
    if(!input.trim())return;
    setLoading(true);setOrder(null);
    setTimeout(()=>{setLoading(false);setOrder(input.trim().toUpperCase());},1000);
  };
  return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream}}>
      <ScrollView contentContainerStyle={{padding:24}}>
        <Text style={{fontSize:26,fontWeight:'700',color:colors.bark,textAlign:'center',marginBottom:24}}>Track your order</Text>
        <View style={{flexDirection:'row',marginBottom:8}}>
          <TextInput style={{flex:1,backgroundColor:colors.white,borderWidth:1.5,borderColor:colors.sand,borderRadius:999,paddingHorizontal:18,paddingVertical:13,fontSize:14,color:colors.bark,marginRight:10}} placeholder="e.g. DG-2024-0847" placeholderTextColor={colors.muted} value={input} onChangeText={setInput} autoCapitalize="characters"/>
          <TouchableOpacity onPress={track} style={{backgroundColor:colors.sage,paddingHorizontal:20,paddingVertical:13,borderRadius:999,justifyContent:'center'}}>
            <Text style={{color:colors.white,fontWeight:'600'}}>Track</Text>
          </TouchableOpacity>
        </View>
        {loading && <ActivityIndicator color={colors.sage} style={{marginVertical:20}}/>}
        {order && (
          <View style={{backgroundColor:colors.white,borderRadius:20,borderWidth:1,borderColor:colors.beige,padding:20}}>
            <Text style={{fontSize:18,fontWeight:'700',color:colors.bark,marginBottom:8}}>{order}</Text>
            <Text style={{color:colors.sage,fontWeight:'600'}}>Status: In Transit</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const tabs=[{key:'shop',icon:'🛍️',label:'Shop'},{key:'quiz',icon:'✨',label:'Quiz'},{key:'cart',icon:'🛒',label:'Cart'},{key:'tracking',icon:'📦',label:'Orders'}];

function AppInner() {
  const [active,setActive]=useState('shop');
  const {totalItems}=useCart();
  const render=()=>{
    if(active==='shop') return <ShopScreen onTab={setActive}/>;
    if(active==='cart') return <CartScreen onTab={setActive}/>;
    if(active==='quiz') return <QuizScreen onTab={setActive}/>;
    return <TrackingScreen/>;
  };
  return (
    <View style={{flex:1}}>
      {render()}
      <View style={{flexDirection:'row',backgroundColor:colors.white,borderTopWidth:1,borderTopColor:colors.beige,paddingBottom:Platform.OS==='ios'?20:8,paddingTop:8}}>
        {tabs.map(t=>(
          <TouchableOpacity key={t.key} style={{flex:1,alignItems:'center',paddingVertical:4}} onPress={()=>setActive(t.key)} activeOpacity={0.7}>
            <View style={{position:'relative'}}>
              <Text style={{fontSize:22}}>{t.icon}</Text>
              {t.key==='cart' && totalItems>0 && (
                <View style={{position:'absolute',top:-4,right:-8,backgroundColor:colors.terra,borderRadius:999,width:16,height:16,alignItems:'center',justifyContent:'center'}}>
                  <Text style={{color:colors.white,fontSize:9,fontWeight:'700'}}>{totalItems}</Text>
                </View>
              )}
            </View>
            <Text style={{fontSize:10,color:active===t.key?colors.sage:colors.muted,fontWeight:'500',marginTop:3}}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function AuthGate() {
  const [session,setSession]=useState(undefined);
  const [checking,setChecking]=useState(true);
  useEffect(()=>{
    supabase.auth.getSession().then(({data:{session}})=>{setSession(session);setChecking(false);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_,session)=>{setSession(session);setChecking(false);});
    return ()=>subscription.unsubscribe();
  },[]);
  if(checking) return (
    <SafeAreaView style={{flex:1,backgroundColor:colors.cream,alignItems:'center',justifyContent:'center'}}>
      <Text style={{fontSize:48,marginBottom:16}}>🌿</Text>
      <ActivityIndicator color={colors.sage}/>
    </SafeAreaView>
  );
  if(!session) return <AuthScreen/>;
  return <CartProvider><AppInner/></CartProvider>;
}

export default function App() {
  return <AuthGate/>;
}