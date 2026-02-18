import React, { useState, useEffect } from 'react';
import { 
  Milk, 
  Truck, 
  ShieldCheck, 
  Wallet, 
  Calendar, 
  Plus, 
  Trash2, 
  User, 
  LayoutDashboard,
  Settings,
  ShoppingBag,
  Menu,
  X,
  CreditCard,
  CheckCircle2,
  MapPin,
  Clock,
  Store,
  MessageCircle,
  Phone,
  Navigation,
  ExternalLink,
  LocateFixed,
  ShoppingBasket,
  QrCode,
  Smartphone,
  ArrowRight,
  Loader2,
  Zap,
  Edit3,
  Save
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query,
  getDoc,
  setDoc
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken 
} from 'firebase/auth';

// Firebase configuration
// Is line ko hatayein: const firebaseConfig = JSON.parse(__firebase_config);
// Aur is tarah se apna data likhein:

const firebaseConfig =  {
  apiKey: "AIzaSyBEQZSx72EpV9KyB82ttQLSXyo9pmoOyaY",
  authDomain: "milk-dariy-rewa.firebaseapp.com",
  projectId: "milk-dariy-rewa",
  storageBucket: "milk-dariy-rewa.firebasestorage.app",
  messagingSenderId: "387037561647",
  appId: "1:387037561647:web:4087071b85258c3f7cd7da",
  measurementId: "G-2CVK75HLRZ"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'rewa-milk-supply-v2';

const App = () => {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('home'); 
  const [isAdmin, setIsAdmin] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [subscriptions, setSubscriptions] = useState([]);
  const [oneTimeOrders, setOneTimeOrders] = useState([]); 
  const [allOrders, setAllOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [appConfig, setAppConfig] = useState({
    upiId: "9691731649@upi",
    contactNumber: "9691731649",
    location: "Rewa, Madhya Pradesh"
  });

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState(0);
  const [paymentStep, setPaymentStep] = useState('amount'); 
  const [paymentMethod, setPaymentMethod] = useState('upi');
  
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [orderType, setOrderType] = useState('subscription'); 
  const [customerAddress, setCustomerAddress] = useState("");
  const [currentCoords, setCurrentCoords] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  // Admin Pin Section
  const [adminPinInput, setAdminPinInput] = useState("");
  const [showAdminLogin, setShowAdminLogin] = useState(false);

  // Auth Setup
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currUser) => {
      setUser(currUser);
    });
    return () => unsubscribe();
  }, []);

  // Fetch App Data (Config & Products)
  useEffect(() => {
    if (!user) return;

    // Fetch Global Config (UPI, Phone, etc)
    const configDoc = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'settings');
    const unsubConfig = onSnapshot(configDoc, (snap) => {
      if (snap.exists()) {
        setAppConfig(snap.data());
      } else {
        setDoc(configDoc, appConfig);
      }
    });

    // Fetch Products
    const prodCol = collection(db, 'artifacts', appId, 'public', 'data', 'products');
    const unsubProds = onSnapshot(prodCol, (snap) => {
      const pList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (pList.length === 0) {
        // Initial Seed
        const initialProducts = [
          { name: 'Cow Milk (Full Cream)', price: 65, unit: 'Litre', image: 'https://images.unsplash.com/photo-1550583760-d80305277443?auto=format&fit=crop&w=600&q=80' },
          { name: 'Buffalo Milk', price: 80, unit: 'Litre', image: 'https://images.unsplash.com/photo-1563636619-e910009355dc?auto=format&fit=crop&w=600&q=80' },
          { name: 'Fresh Paneer', price: 350, unit: 'kg', image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80' },
          { name: 'Organic Ghee', price: 850, unit: 'kg', image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=600&q=80' },
        ];
        initialProducts.forEach(p => addDoc(prodCol, p));
      } else {
        setProducts(pList);
      }
    });

    // Fetch User Wallet
    const walletDoc = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'wallet');
    const unsubWallet = onSnapshot(walletDoc, (docSnap) => {
      if (docSnap.exists()) {
        setWalletBalance(docSnap.data().balance || 0);
      } else {
        setDoc(walletDoc, { balance: 0 });
      }
    });

    // Fetch Subscriptions & One-time
    const subCol = collection(db, 'artifacts', appId, 'users', user.uid, 'subscriptions');
    const unsubSubs = onSnapshot(subCol, (snapshot) => {
      setSubscriptions(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const orderCol = collection(db, 'artifacts', appId, 'users', user.uid, 'one_time_orders');
    const unsubOneTime = onSnapshot(orderCol, (snapshot) => {
      setOneTimeOrders(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    // Fetch All Orders (for Admin)
    const ordersCol = collection(db, 'artifacts', appId, 'public', 'data', 'all_orders');
    const unsubOrders = onSnapshot(ordersCol, (snapshot) => {
      setAllOrders(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubConfig();
      unsubProds();
      unsubWallet();
      unsubSubs();
      unsubOneTime();
      unsubOrders();
    };
  }, [user]);

  const fetchCurrentLocation = () => {
    setIsLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCurrentCoords({ lat: latitude, lng: longitude });
          setCustomerAddress(`📍 Rewa Live Point (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
          setIsLocating(false);
        },
        () => setIsLocating(false)
      );
    } else {
      setIsLocating(false);
    }
  };

  const handleOrderClick = (product, type) => {
    setSelectedProduct(product);
    setOrderType(type);
    setShowAddressModal(true);
  };

  const confirmFinalOrder = async () => {
    if (!user || !selectedProduct || !customerAddress) return;
    setPaymentStep('processing');
    setTimeout(async () => {
      try {
        const orderData = {
          name: selectedProduct.name,
          price: selectedProduct.price,
          quantity: 1,
          frequency: orderType === 'subscription' ? 'Daily' : 'One-time',
          orderType: orderType,
          startDate: new Date().toISOString(),
          userId: user.uid,
          address: customerAddress,
          coords: currentCoords,
          status: 'Active',
          paymentStatus: orderType === 'one-time' ? 'Paid (Direct UPI)' : 'Wallet'
        };
        
        if (orderType === 'subscription') {
          await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'subscriptions'), orderData);
        } else {
          await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'one_time_orders'), orderData);
        }

        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'all_orders'), {
          ...orderData,
          customerName: orderType === 'one-time' ? `Guest-${user.uid.slice(0, 5)}` : `User-${user.uid.slice(0, 5)}`,
          orderDate: new Date().toISOString()
        });
        
        setPaymentStep('success');
        setTimeout(() => {
          setShowAddressModal(false);
          setShowPaymentModal(false);
          setPaymentStep('amount');
          setView('profile');
        }, 2000);
      } catch (err) {
        console.error(err);
        setPaymentStep('method');
      }
    }, 1500);
  };

  const updateProductPrice = async (prodId, newPrice) => {
    const prodRef = doc(db, 'artifacts', appId, 'public', 'data', 'products', prodId);
    await updateDoc(prodRef, { price: Number(newPrice) });
  };

  const updateGlobalConfig = async (newConfig) => {
    const configRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'settings');
    await setDoc(configRef, newConfig);
  };

  const openMap = (order) => {
    let queryParam = encodeURIComponent(`${order.address}, Rewa, MP`);
    if (order.coords) queryParam = `${order.coords.lat},${order.coords.lng}`;
    window.open(`https://www.google.com/maps/search/?api=1&query=${queryParam}`, '_blank');
  };

  const verifyAdmin = () => {
    if (adminPinInput === "1234") { // Secret Admin Pin
      setIsAdmin(true);
      setShowAdminLogin(false);
      setView('admin');
    } else {
      setAdminPinInput("");
    }
  };

  const renderHome = () => (
    <div className="animate-fade-in">
      <div className="relative bg-blue-900 text-white py-24 px-6 rounded-[40px] overflow-hidden mb-12 shadow-2xl min-h-[500px] flex items-center">
        <img 
          src="https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1350&q=80" 
          alt="Rewa Dairy Farm" 
          className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-overlay"
        />
        <div className="relative z-10 max-w-3xl">
          <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest mb-4 inline-block">100% Pure & Shuddh</span>
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight drop-shadow-lg text-white">Rewa Milk Supply</h1>
          <p className="text-xl mb-10 opacity-100 leading-relaxed font-semibold text-blue-50 drop-shadow-md">Ab Rewa mein direct order karein, bina kisi jhanjhat ke. UPI se payment aur Live Location tracking ke saath.</p>
          <div className="flex flex-wrap gap-4">
            <button onClick={() => setView('shop')} className="bg-white text-blue-600 px-10 py-4 rounded-2xl font-black text-lg shadow-xl hover:scale-105 transition transform flex items-center gap-2">
              <Zap size={20} /> Order Karein
            </button>
            <button onClick={() => setView('track')} className="bg-blue-500/40 backdrop-blur-md border-2 border-white/30 text-white px-10 py-4 rounded-2xl font-black text-lg hover:bg-blue-500/60 transition">Track Delivery</button>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-16">
        {[
          { icon: <ShieldCheck className="text-green-500" />, title: 'Purity Check', desc: 'Rewa ki best lab mein har batch ki jaanch hoti hai.' },
          { icon: <Truck className="text-blue-500" />, title: 'Early 7 AM', desc: 'Rewa ke har kone mein subah 7 baje tak delivery.' },
          { icon: <Smartphone className="text-purple-500" />, title: 'Digital UPI', desc: 'Google Pay aur PhonePe se turant payment suvidha.' },
        ].map((item, idx) => (
          <div key={idx} className="bg-white p-10 rounded-[30px] shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 group">
            <div className="bg-gray-50 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-blue-50 transition">{item.icon}</div>
            <h3 className="text-2xl font-black mb-3 text-gray-900">{item.title}</h3>
            <p className="text-gray-500 leading-relaxed font-medium">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderShop = () => (
    <div className="animate-fade-in">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h2 className="text-4xl font-black mb-2 text-gray-900">Aaj Ke Products</h2>
          <p className="text-gray-500 font-medium">Shuddhata ka wada, aapke darwaze tak.</p>
        </div>
        <div className="bg-blue-100 text-blue-700 px-4 py-2 rounded-xl font-black flex items-center gap-2">
          <MapPin size={18} /> Rewa MP
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {products.map(product => (
          <div key={product.id} className="group bg-white rounded-[35px] overflow-hidden shadow-sm border border-gray-100 hover:shadow-2xl transition-all duration-300 flex flex-col">
            <div className="h-56 overflow-hidden relative">
              <img src={product.image} alt={product.name} className="w-full h-full object-cover transform group-hover:scale-110 transition duration-500" />
            </div>
            <div className="p-6 flex flex-col flex-grow">
              <h3 className="text-2xl font-black mb-1 text-gray-900">{product.name}</h3>
              <p className="text-gray-400 mb-6 font-bold text-[10px] tracking-widest uppercase">Per {product.unit}</p>
              <div className="mt-auto space-y-2">
                <span className="text-3xl font-black text-blue-600 block mb-4">₹{product.price}</span>
                <button 
                  onClick={() => handleOrderClick(product, 'subscription')}
                  className="w-full bg-blue-50 text-blue-600 py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-blue-100 transition"
                >
                  <Calendar size={18} /> Subscribe
                </button>
                <button 
                  onClick={() => handleOrderClick(product, 'one-time')}
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-200"
                >
                  <Zap size={18} /> Direct Buy
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAdminSettings = () => (
    <div className="animate-fade-in space-y-8">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Payment & Config Settings */}
        <div className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100">
           <h3 className="text-2xl font-black mb-6 text-gray-900 flex items-center gap-2"><Settings className="text-blue-600" /> Payment & App Settings</h3>
           <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Admin UPI ID (for QR & Direct Pay)</label>
                <input 
                  type="text" 
                  value={appConfig.upiId} 
                  onChange={(e) => setAppConfig({...appConfig, upiId: e.target.value})}
                  className="w-full bg-gray-50 p-4 rounded-2xl border-2 border-gray-100 outline-none focus:border-blue-600 font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">WhatsApp / Contact Number</label>
                <input 
                  type="text" 
                  value={appConfig.contactNumber} 
                  onChange={(e) => setAppConfig({...appConfig, contactNumber: e.target.value})}
                  className="w-full bg-gray-50 p-4 rounded-2xl border-2 border-gray-100 outline-none focus:border-blue-600 font-bold"
                />
              </div>
              <button 
                onClick={() => updateGlobalConfig(appConfig)}
                className="w-full bg-black text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 shadow-lg"
              >
                <Save size={18} /> Update App Settings
              </button>
           </div>
        </div>

        {/* Product Price Management */}
        <div className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100">
           <h3 className="text-2xl font-black mb-6 text-gray-900 flex items-center gap-2"><Edit3 className="text-orange-600" /> Manage Prices</h3>
           <div className="space-y-4">
              {products.map(p => (
                <div key={p.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                   <div className="flex items-center gap-3">
                      <img src={p.image} className="w-12 h-12 rounded-lg object-cover" alt="" />
                      <span className="font-bold text-gray-900 text-sm">{p.name}</span>
                   </div>
                   <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-gray-400">₹</span>
                      <input 
                        type="number" 
                        defaultValue={p.price}
                        onBlur={(e) => updateProductPrice(p.id, e.target.value)}
                        className="w-16 bg-white p-2 rounded-lg border border-gray-200 font-black text-center"
                      />
                   </div>
                </div>
              ))}
           </div>
        </div>
      </div>

      {/* Dispatch Table */}
      <div className="bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-8 bg-gray-50 border-b">
           <h3 className="font-black text-xl text-gray-900">Live Orders & Dispatch</h3>
        </div>
        <div className="overflow-x-auto text-left">
           <table className="w-full">
              <thead>
                 <tr className="text-left text-[10px] text-gray-400 font-black uppercase tracking-widest bg-gray-50/50">
                    <th className="px-8 py-6">Customer</th>
                    <th className="px-8 py-6">Item/Price</th>
                    <th className="px-8 py-6">Status</th>
                    <th className="px-8 py-6">Address</th>
                    <th className="px-8 py-6 text-center">Action</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                 {allOrders.map(order => (
                    <tr key={order.id} className="hover:bg-gray-50/50 transition">
                       <td className="px-8 py-6 font-black text-gray-900">{order.customerName}</td>
                       <td className="px-8 py-6 text-sm">
                         <span className="font-bold text-gray-900">{order.name}</span>
                         <p className="text-[10px] text-gray-400">₹{order.price} • {order.frequency}</p>
                       </td>
                       <td className="px-8 py-6">
                         <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${order.paymentStatus?.includes('Paid') ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
                           {order.paymentStatus}
                         </span>
                       </td>
                       <td className="px-8 py-6">
                         <div onClick={() => openMap(order)} className="flex items-center gap-2 text-blue-600 font-black cursor-pointer hover:underline text-xs">
                           <MapPin size={14} /> <span className="truncate max-w-[150px]">{order.address}</span>
                         </div>
                       </td>
                       <td className="px-8 py-6 text-center">
                         <button onClick={() => openMap(order)} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-[10px] font-black flex items-center gap-2 shadow-lg mx-auto">
                           <Navigation size={12} /> Navigate
                         </button>
                       </td>
                    </tr>
                 ))}
              </tbody>
           </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-50 px-6 py-5">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
            <div className="bg-blue-600 p-2 rounded-2xl text-white shadow-lg"><Milk size={28} /></div>
            <span className="text-3xl font-black tracking-tighter text-gray-900 uppercase">Rewa Milk</span>
          </div>

          <div className="hidden md:flex items-center gap-10 font-bold text-sm uppercase tracking-widest text-gray-400">
            <button onClick={() => setView('home')} className={view === 'home' ? 'text-blue-600 font-black' : 'hover:text-black transition'}>Home</button>
            <button onClick={() => setView('shop')} className={view === 'shop' ? 'text-blue-600 font-black' : 'hover:text-black transition'}>Direct Order</button>
            <button onClick={() => setView('track')} className={view === 'track' ? 'text-blue-600 font-black' : 'hover:text-black transition'}>Status</button>
            {isAdmin && <button onClick={() => setView('admin')} className="text-orange-600 font-black flex items-center gap-1"><LayoutDashboard size={16} /> Admin</button>}
          </div>

          <div className="flex items-center gap-4">
            <button onClick={() => setView('profile')} className="p-3 bg-gray-50 text-blue-600 rounded-2xl hover:bg-blue-100 transition shadow-sm">
              <User size={20} />
            </button>
            {!isAdmin && (
              <button onClick={() => setShowAdminLogin(true)} className="p-3 bg-gray-900 text-white rounded-2xl hover:bg-blue-600 transition shadow-lg">
                <Settings size={20} />
              </button>
            )}
            <div className="md:hidden">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)}><Menu /></button>
            </div>
          </div>
        </div>
      </nav>

      {/* Admin Secret Login Modal */}
      {showAdminLogin && (
        <div className="fixed inset-0 bg-black/90 z-[200] flex items-center justify-center p-6 backdrop-blur-xl">
           <div className="bg-white w-full max-w-sm rounded-[40px] p-10 animate-fade-in text-center relative">
             <button onClick={() => setShowAdminLogin(false)} className="absolute top-8 right-8 text-gray-400"><X /></button>
             <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"><Settings className="text-blue-600" size={32} /></div>
             <h2 className="text-2xl font-black mb-2 text-gray-900">Admin Login</h2>
             <p className="text-sm text-gray-500 mb-8 font-medium italic">Kripya apna secret PIN enter karein.</p>
             <input 
               type="password" 
               placeholder="Enter Pin" 
               maxLength={4}
               value={adminPinInput}
               onChange={(e) => setAdminPinInput(e.target.value)}
               className="w-full text-center text-3xl tracking-[10px] bg-gray-50 p-4 rounded-2xl border-2 border-gray-100 mb-6 outline-none focus:border-blue-600 font-black"
             />
             <button onClick={verifyAdmin} className="w-full bg-black text-white py-5 rounded-3xl font-black shadow-xl">Verify & Access</button>
           </div>
        </div>
      )}

      {/* Unified Payment & Checkout Modal */}
      {(showPaymentModal || showAddressModal) && (
        <div className="fixed inset-0 bg-black/80 z-[110] flex items-center justify-center p-6 backdrop-blur-md">
          <div className="bg-white w-full max-w-md rounded-[40px] p-10 animate-fade-in shadow-2xl relative">
            {paymentStep !== 'processing' && (
              <button onClick={() => { setShowPaymentModal(false); setShowAddressModal(false); setPaymentStep('amount'); }} className="absolute top-8 right-8 text-gray-400 hover:text-black">
                <X />
              </button>
            )}

            {/* Step: Address Input (For Order) */}
            {showAddressModal && !showPaymentModal && (
              <>
                <h2 className="text-3xl font-black mb-2 text-gray-900">{orderType === 'subscription' ? 'Daily Subscribe' : 'Direct Order'}</h2>
                <p className="text-gray-500 mb-8 font-medium">Bina account ke delivery ke liye location dein.</p>
                <div className="space-y-6 mb-8">
                  <button onClick={fetchCurrentLocation} disabled={isLocating} className="w-full py-4 rounded-2xl font-black flex items-center justify-center gap-3 transition border-2 border-blue-100 bg-blue-50 text-blue-600">
                    <LocateFixed size={20} className={isLocating ? 'animate-spin' : ''} />
                    {isLocating ? 'Locating...' : 'Use My GPS Location'}
                  </button>
                  <textarea 
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Ghar ka address, Rewa City, MP..."
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl p-4 focus:border-blue-600 outline-none transition h-28 font-bold"
                  />
                </div>
                <button onClick={() => { setRechargeAmount(selectedProduct.price); setPaymentStep('method'); setShowPaymentModal(true); }} disabled={!customerAddress} className={`w-full py-5 rounded-3xl font-black text-lg transition flex items-center justify-center gap-3 ${customerAddress ? 'bg-blue-600 text-white shadow-xl' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
                  Next: Payment <ArrowRight size={20} />
                </button>
              </>
            )}

            {/* Step: Payment Method (UPI) */}
            {showPaymentModal && paymentStep === 'method' && (
              <>
                <h2 className="text-3xl font-black mb-2 text-gray-900">Pay ₹{rechargeAmount}</h2>
                <p className="text-gray-500 mb-8 font-medium italic">Payment confirm hone par order turant active hoga.</p>
                <div className="bg-gray-100 p-8 rounded-[35px] mb-8 flex flex-col items-center gap-4 border-2 border-dashed border-blue-200">
                   <div className="bg-white p-4 rounded-2xl shadow-md"><QrCode size={160} className="text-gray-900" /></div>
                   <p className="text-[12px] font-black uppercase text-blue-600 tracking-widest text-center">Scan QR using PhonePe/GPay</p>
                   <p className="text-sm font-black text-gray-900 bg-white px-4 py-2 rounded-full shadow-sm">{appConfig.upiId}</p>
                </div>
                <button onClick={confirmFinalOrder} className="w-full bg-blue-600 text-white py-5 rounded-3xl font-black text-lg shadow-xl shadow-blue-200">
                  Paid? Confirm Order <CheckCircle2 size={24} className="ml-2" />
                </button>
              </>
            )}

            {paymentStep === 'processing' && (
              <div className="py-20 flex flex-col items-center text-center">
                <Loader2 size={64} className="text-blue-600 animate-spin mb-6" />
                <h2 className="text-3xl font-black text-gray-900">Verifying...</h2>
                <p className="text-gray-500 font-medium">Rewa Milk Supply is confirming your order.</p>
              </div>
            )}

            {paymentStep === 'success' && (
              <div className="py-20 flex flex-col items-center text-center animate-fade-in">
                <div className="bg-green-100 p-6 rounded-full text-green-600 mb-6"><CheckCircle2 size={64} /></div>
                <h2 className="text-3xl font-black text-green-600">Order Success!</h2>
                <p className="text-gray-500 font-bold">Aapka doodh subah 7 AM tak mil jayega.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {view === 'home' && renderHome()}
        {view === 'shop' && renderShop()}
        {view === 'admin' && isAdmin && renderAdminSettings()}
        {view === 'track' && (
          <div className="max-w-2xl mx-auto text-center animate-fade-in">
            <h2 className="text-4xl font-black mb-10 text-gray-900">Delivery Status</h2>
            <div className="bg-white p-12 rounded-[50px] shadow-2xl border border-gray-50">
               <Truck size={80} className="mx-auto text-blue-600 mb-8 animate-pulse" />
               <p className="text-xl font-black text-gray-700">Aapka doodh raste mein hai.</p>
               <p className="text-gray-400 mt-2 font-bold italic uppercase tracking-wider text-[10px]">Rewa Area Hub: Sector 45</p>
               <button onClick={() => setView('shop')} className="mt-8 bg-gray-900 text-white px-10 py-3 rounded-2xl font-black text-sm">Add More Items</button>
            </div>
          </div>
        )}
        {view === 'profile' && (
          <div className="max-w-5xl mx-auto animate-fade-in text-left">
             <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
                    <h3 className="text-2xl font-black mb-6 text-gray-900">Order History</h3>
                    <div className="space-y-4">
                        {[...subscriptions, ...oneTimeOrders].length === 0 ? <p className="opacity-30 font-bold italic py-4 text-center">No orders yet.</p> : (
                          [...subscriptions, ...oneTimeOrders].map((o, i) => (
                            <div key={i} className="flex justify-between items-center p-6 bg-gray-50 rounded-[25px]">
                               <div className="flex gap-4 items-center">
                                  <div className="bg-white p-4 rounded-2xl text-blue-600 shadow-sm"><Zap size={20}/></div>
                                  <div><h4 className="font-black text-gray-900 text-sm">{o.name}</h4><p className="text-[10px] font-black text-green-600 uppercase tracking-widest">{o.paymentStatus}</p></div>
                               </div>
                            </div>
                          ))
                        )}
                    </div>
                </div>
                <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100">
                    <h3 className="text-2xl font-black mb-6 text-gray-900">Rewa Wallet</h3>
                    <div className="bg-blue-600 text-white p-10 rounded-[35px] mb-8 shadow-2xl text-center">
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-2">Available Balance</p>
                        <h2 className="text-5xl font-black">₹{walletBalance}</h2>
                    </div>
                    <button onClick={() => { setRechargeAmount(500); setPaymentStep('method'); setShowPaymentModal(true); }} className="w-full bg-black text-white py-5 rounded-3xl font-black hover:bg-blue-700 transition shadow-lg shadow-blue-200">Recharge Wallet</button>
                </div>
             </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-gray-100 py-20 px-6 mt-20 text-center md:text-left">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="text-left">
            <div className="flex items-center gap-2 mb-6">
              <div className="bg-blue-600 p-2 rounded-xl text-white shadow-lg"><Milk size={24} /></div>
              <span className="text-3xl font-black text-gray-900 tracking-tighter uppercase">Rewa Milk Supply</span>
            </div>
            <p className="text-gray-500 max-w-xs font-semibold leading-relaxed">Rewa ki sabse digital dairy service. Shuddhata, Vishwas, aur Speed ka sangam.</p>
          </div>
          <div className="flex flex-col gap-4 font-black text-gray-500 text-left">
             <p className="flex items-center gap-2"><MapPin size={18} className="text-blue-600"/> Rewa City, MP</p>
             <p className="flex items-center gap-2"><Phone size={18} className="text-blue-600"/> {appConfig.contactNumber}</p>
             <p className="flex items-center gap-2 text-green-600 italic"><MessageCircle size={18} /> WhatsApp for Orders</p>
          </div>
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', sans-serif; background-color: #f8fafc; overflow-x: hidden; }
        @keyframes fade-in { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .font-black { font-weight: 900 !important; }
      `}} />
    </div>
  );
};

export default App;
