import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AddressRecord,
  AppView,
  AuditLogRecord,
  CartItem,
  ContactMessageRecord,
  DeliveryZone,
  DishOption,
  MenuItem,
  OrderMode,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  Promotion,
  RestaurantSettings,
  ReviewRecord,
  ScheduleType,
  StaffRoleRecord,
  UserProfile,
  UserRole,
} from './types';
import {
  INITIAL_DELIVERY_ZONES,
  INITIAL_MENU_ITEMS,
  INITIAL_PROMOTIONS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from './data/seedData';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  makeId,
  makeOrderNumber,
  playNewOrderAlert,
  timestampToMs,
} from './lib/format';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HomeAndMenu } from './components/HomeAndMenu';
import { DishModal } from './components/DishModal';
import { CartDrawer } from './components/CartDrawer';
import { TrackingView } from './components/TrackingView';
import { AccountView } from './components/AccountView';
import { HelpAndLegalView } from './components/HelpAndLegalView';
import { ProDashboard } from './components/ProDashboard';
import { PrintableTicket } from './components/PrintableTicket';

const CART_STORAGE_KEY = 'maison_solaire_cart_v1';
const GUEST_ORDERS_KEY = 'maison_solaire_guest_orders_v1';
const COOKIE_CONSENT_KEY = 'maison_solaire_cookies_v1';

function AppInner() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('client');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);

  // Public catalog data (seeded defaults until Firestore is initialized)
  const [settings, setSettings] = useState<RestaurantSettings>(INITIAL_SETTINGS);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [zones, setZones] = useState<DeliveryZone[]>(INITIAL_DELIVERY_ZONES);
  const [promotions, setPromotions] = useState<Promotion[]>(INITIAL_PROMOTIONS);
  const [reviews, setReviews] = useState<ReviewRecord[]>(INITIAL_REVIEWS);

  // Live orders & back-office collections
  const [cloudOrders, setCloudOrders] = useState<OrderRecord[]>([]);
  const [guestOrders, setGuestOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_ORDERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [staffRoles, setStaffRoles] = useState<StaffRoleRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);

  // Cart & UI overlays
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [printTarget, setPrintTarget] = useState<{
    order: OrderRecord;
    mode: 'kitchen' | 'customer';
  } | null>(null);
  const [toast, setToast] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cookieAccepted, setCookieAccepted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COOKIE_CONSENT_KEY) === 'accepted';
    } catch {
      return false;
    }
  });

  const prevReceivedCountRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3200);
  }, []);

  // Persist cart & guest orders locally
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // storage unavailable
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(guestOrders));
    } catch {
      // storage unavailable
    }
  }, [guestOrders]);

  // Startup connection validation
  useEffect(() => {
    testConnection();
  }, []);

  // Load public catalog once (with graceful seed fallback)
  const loadPublicData = useCallback(async () => {
    try {
      const [settingsSnap, menuSnap, zonesSnap, reviewsSnap] = await Promise.all([
        getDoc(doc(db, 'settings', 'general')),
        getDocs(query(collection(db, 'menuItems'), limit(60))),
        getDocs(query(collection(db, 'deliveryZones'), limit(25))),
        getDocs(query(collection(db, 'reviews'), limit(20))),
      ]);

      if (settingsSnap.exists()) {
        setSettings({ ...INITIAL_SETTINGS, ...(settingsSnap.data() as RestaurantSettings) });
      }
      if (!menuSnap.empty) {
        setMenuItems(menuSnap.docs.map((d) => d.data() as MenuItem));
      }
      if (!zonesSnap.empty) {
        setZones(zonesSnap.docs.map((d) => d.data() as DeliveryZone));
      }
      if (!reviewsSnap.empty) {
        setReviews(reviewsSnap.docs.map((d) => d.data() as ReviewRecord));
      }
    } catch {
      // Keep bundled defaults visible for unauthenticated / unseeded preview
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Auth listener & profile/role bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
        setUserRole('client');
        setAddresses([]);
        setCloudOrders([]);
        setStaffRoles([]);
        setAuditLogs([]);
        setContactMessages([]);
        setAuthReady(true);
        return;
      }

      try {
        // Resolve role
        const isBootstrapAdmin =
          firebaseUser.emailVerified && firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL;
        let resolvedRole: UserRole = isBootstrapAdmin ? 'admin' : 'client';

        if (!isBootstrapAdmin) {
          try {
            const roleSnap = await getDoc(doc(db, 'staffRoles', firebaseUser.uid));
            if (roleSnap.exists()) {
              const r = roleSnap.data() as StaffRoleRecord;
              if (r.active) resolvedRole = r.role;
            }
          } catch {
            // standard client user
          }
        }
        setUserRole(resolvedRole);

        // Load or create private user profile
        const userRef = doc(db, 'users', firebaseUser.uid);
        const profileSnap = await getDoc(userRef);
        if (profileSnap.exists()) {
          setUserProfile(profileSnap.data() as UserProfile);
        } else if (firebaseUser.emailVerified) {
          const refCode = `SOL-${firebaseUser.uid.slice(0, 5).toUpperCase()}`;
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || 'Client').slice(0, 120),
            email: (firebaseUser.email || '').slice(0, 200),
            phone: '',
            loyaltyPoints: 0,
            referralCode: refCode,
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserProfile(newProfile);
        }

        // Load addresses
        const addrSnap = await getDocs(
          query(collection(db, 'users', firebaseUser.uid, 'addresses'), limit(20))
        );
        setAddresses(addrSnap.docs.map((d) => d.data() as AddressRecord));
      } catch (err) {
        console.error('Auth bootstrap error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const isStaff = ['admin', 'gerant', 'employe', 'livreur'].includes(userRole);
  const isManager = userRole === 'admin' || userRole === 'gerant';
  const isAdmin = userRole === 'admin';

  // Live orders listener (strictly auth-gated & bounded)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const ordersPath = 'orders';
    const q = isStaff
      ? query(collection(db, ordersPath), limit(100))
      : query(collection(db, ordersPath), where('userId', '==', user.uid), limit(50));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as OrderRecord)
          .sort(
            (a, b) =>
              timestampToMs(b.createdAt, b.createdAtMs) -
              timestampToMs(a.createdAt, a.createdAtMs)
          );
        setCloudOrders(list);

        if (isStaff && soundEnabled) {
          const receivedCount = list.filter((o) => o.status === 'received').length;
          if (receivedCount > prevReceivedCountRef.current) {
            playNewOrderAlert();
            showToast('Nouvelle commande reçue.');
          }
          prevReceivedCountRef.current = receivedCount;
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, ordersPath);
      }
    );
    return unsub;
  }, [authReady, user, isStaff, soundEnabled, showToast]);

  // Load manager/admin back-office collections once when entering Pro view
  useEffect(() => {
    if (!authReady || !user || !isManager || activeView !== 'pro') return;
    (async () => {
      try {
        const [promosSnap, rolesSnap, msgsSnap] = await Promise.all([
          getDocs(query(collection(db, 'promotions'), limit(30))),
          getDocs(query(collection(db, 'staffRoles'), limit(50))),
          getDocs(query(collection(db, 'contactMessages'), limit(40))),
        ]);
        if (!promosSnap.empty) {
          setPromotions(promosSnap.docs.map((d) => d.data() as Promotion));
        }
        setStaffRoles(rolesSnap.docs.map((d) => d.data() as StaffRoleRecord));
        setContactMessages(msgsSnap.docs.map((d) => d.data() as ContactMessageRecord));

        if (isAdmin) {
          const logsSnap = await getDocs(query(collection(db, 'auditLogs'), limit(50)));
          setAuditLogs(
            logsSnap.docs
              .map((d) => d.data() as AuditLogRecord)
              .sort(
                (a, b) =>
                  timestampToMs(b.createdAt, b.createdAtMs) -
                  timestampToMs(a.createdAt, a.createdAtMs)
              )
          );
        }
      } catch {
        // Ignore if collections are empty/restricted
      }
    })();
  }, [authReady, user, isManager, isAdmin, activeView]);

  const allOrders = useMemo(() => {
    const merged = [...cloudOrders, ...guestOrders];
    return merged.sort(
      (a, b) =>
        timestampToMs(b.createdAt, b.createdAtMs) -
        timestampToMs(a.createdAt, a.createdAtMs)
    );
  }, [cloudOrders, guestOrders]);

  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.quantity, 0),
    [cart]
  );

  // Audit log writer (best-effort immutable log)
  const logAudit = async (action: string, targetType: string, targetId: string, details: string) => {
    if (!user || !isStaff) return;
    const id = makeId('log');
    try {
      await setDoc(doc(db, 'auditLogs', id), {
        id,
        actorUid: user.uid,
        actorName: (user.displayName || user.email || 'Staff').slice(0, 120),
        action: action.slice(0, 120),
        targetType: targetType.slice(0, 60),
        targetId: targetId.slice(0, 120),
        details: details.slice(0, 400),
        createdAt: serverTimestamp(),
      });
    } catch {
      // non-blocking
    }
  };

  // Cart handlers
  const handleAddCustomized = ({
    item,
    quantity,
    cooking,
    selectedOptions,
    remarks,
  }: {
    item: MenuItem;
    quantity: number;
    cooking?: string;
    selectedOptions: DishOption[];
    remarks: string;
  }) => {
    const optKey = selectedOptions
      .map((o) => o.id)
      .sort()
      .join(',');
    const cartKey = `${item.id}|${cooking || ''}|${optKey}|${remarks}`;
    const unitPrice =
      item.price + selectedOptions.reduce((sum, o) => sum + o.priceDelta, 0);

    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + quantity } : c
        );
      }
      return [
        ...prev,
        {
          cartKey,
          itemId: item.id,
          name: item.name,
          unitPrice,
          quantity,
          cooking,
          selectedOptions,
          remarks,
          imageUrl: item.imageUrl,
        },
      ];
    });
    showToast(`${quantity}× ${item.name} ajouté au panier.`);
  };

  const handleQuickAdd = (item: MenuItem) => {
    handleAddCustomized({
      item,
      quantity: 1,
      selectedOptions: [],
      remarks: '',
    });
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  };

  const handleLookupPromo = async (code: string): Promise<Promotion | null> => {
    try {
      const snap = await getDoc(doc(db, 'promotions', code));
      if (snap.exists()) return snap.data() as Promotion;
    } catch {
      // fall back to local list
    }
    return null;
  };

  // Place order (Firestore if signed in, local guest fallback otherwise)
  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    mode: OrderMode;
    scheduleType: ScheduleType;
    scheduledSlot: string;
    address: string;
    zoneId: string;
    zoneName: string;
    subtotal: number;
    discount: number;
    promoCode: string;
    deliveryFee: number;
    taxRate: number;
    taxAmount: number;
    total: number;
    paymentMethod: PaymentMethod;
    notes: string;
    loyaltyUsed: number;
    loyaltyEarned: number;
  }) => {
    const orderId = makeId('ord');
    const orderNumber = makeOrderNumber();
    const itemsSnapshot = cart.map((c) => ({
      itemId: c.itemId,
      name: c.name,
      quantity: c.quantity,
      unitPrice: Number(c.unitPrice.toFixed(2)),
      totalPrice: Number((c.unitPrice * c.quantity).toFixed(2)),
      ...(c.cooking ? { cooking: c.cooking } : {}),
      ...(c.selectedOptions.length > 0
        ? { optionsLabel: c.selectedOptions.map((o) => o.label).join(', ') }
        : {}),
      ...(c.remarks ? { remarks: c.remarks } : {}),
    }));

    const paymentStatus = payload.paymentMethod === 'cash' ? 'pending' : 'paid';

    if (user && user.emailVerified) {
      const orderDoc = {
        id: orderId,
        orderNumber,
        userId: user.uid,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        customerEmail: payload.customerEmail,
        mode: payload.mode,
        scheduleType: payload.scheduleType,
        scheduledSlot: payload.scheduledSlot,
        address: payload.address,
        zoneId: payload.zoneId,
        zoneName: payload.zoneName,
        items: itemsSnapshot,
        subtotal: payload.subtotal,
        discount: payload.discount,
        promoCode: payload.promoCode,
        deliveryFee: payload.deliveryFee,
        taxRate: payload.taxRate,
        taxAmount: payload.taxAmount,
        total: payload.total,
        paymentMethod: payload.paymentMethod,
        paymentStatus,
        refundAmount: 0,
        status: 'received' as OrderStatus,
        notes: payload.notes,
        loyaltyEarned: payload.loyaltyEarned,
        loyaltyUsed: payload.loyaltyUsed,
        reviewed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'orders', orderId), orderDoc);
        // Update loyalty balance safely within rule delta bounds
        if (userProfile && (payload.loyaltyEarned > 0 || payload.loyaltyUsed > 0)) {
          const cappedEarn = Math.min(250, payload.loyaltyEarned);
          const nextPts = Math.max(
            0,
            userProfile.loyaltyPoints - payload.loyaltyUsed + cappedEarn
          );
          await updateDoc(doc(db, 'users', user.uid), {
            loyaltyPoints: nextPts,
            updatedAt: serverTimestamp(),
          });
          setUserProfile({ ...userProfile, loyaltyPoints: nextPts });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      }
    } else {
      const localOrder: OrderRecord = {
        id: orderId,
        orderNumber,
        userId: 'guest',
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        customerEmail: payload.customerEmail,
        mode: payload.mode,
        scheduleType: payload.scheduleType,
        scheduledSlot: payload.scheduledSlot,
        address: payload.address,
        zoneId: payload.zoneId,
        zoneName: payload.zoneName,
        items: itemsSnapshot,
        subtotal: payload.subtotal,
        discount: payload.discount,
        promoCode: payload.promoCode,
        deliveryFee: payload.deliveryFee,
        taxRate: payload.taxRate,
        taxAmount: payload.taxAmount,
        total: payload.total,
        paymentMethod: payload.paymentMethod,
        paymentStatus,
        refundAmount: 0,
        status: 'received',
        notes: payload.notes,
        loyaltyEarned: 0,
        loyaltyUsed: 0,
        reviewed: false,
        isGuestLocal: true,
        createdAtMs: Date.now(),
      };
      setGuestOrders((prev) => [localOrder, ...prev]);
    }

    setCart([]);
    setActiveView('tracking');
    showToast(`Commande ${orderNumber} confirmée !`);
  };

  const handleReorder = (order: OrderRecord) => {
    const nextCart: CartItem[] = order.items.map((line, i) => ({
      cartKey: `reorder_${line.itemId}_${i}_${Date.now()}`,
      itemId: line.itemId,
      name: line.name,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      cooking: line.cooking,
      selectedOptions: [],
      remarks: line.remarks,
    }));
    setCart(nextCart);
    setCartOpen(true);
    showToast('Panier rechargé avec votre précédente commande.');
  };

  const handleUpdateOrderStatus = async (
    order: OrderRecord,
    status: OrderStatus,
    reason?: string
  ) => {
    if (order.isGuestLocal) {
      setGuestOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, status, cancelReason: reason || o.cancelReason } : o
        )
      );
      showToast('Statut mis à jour.');
      return;
    }
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status,
        ...(reason ? { cancelReason: reason.slice(0, 300) } : {}),
        updatedAt: serverTimestamp(),
      });
      await logAudit('Changement de statut', 'order', order.id, `${order.orderNumber} → ${status}`);
      showToast(`${order.orderNumber} passée au statut demandé.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleAssignCourier = async (
    order: OrderRecord,
    courierId: string,
    courierName: string
  ) => {
    if (order.isGuestLocal) return;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        courierId,
        courierName,
        updatedAt: serverTimestamp(),
      });
      await logAudit('Attribution livreur', 'order', order.id, `${order.orderNumber} → ${courierName}`);
      showToast(`Course attribuée à ${courierName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleRefundOrder = async (order: OrderRecord, amount: number) => {
    if (order.isGuestLocal) return;
    const isFull = amount >= order.total;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        paymentStatus: isFull ? 'refunded' : 'partial_refund',
        refundAmount: Number(Math.min(order.total, amount).toFixed(2)),
        updatedAt: serverTimestamp(),
      });
      await logAudit('Remboursement', 'order', order.id, `${order.orderNumber} : ${amount}`);
      showToast(`Remboursement enregistré pour ${order.orderNumber}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleSubmitReview = async ({
    order,
    foodRating,
    deliveryRating,
    comment,
  }: {
    order: OrderRecord;
    foodRating: number;
    deliveryRating: number;
    comment: string;
  }) => {
    const revId = makeId('rev');
    if (order.isGuestLocal || !user) {
      setReviews((prev) => [
        {
          id: revId,
          orderId: order.id,
          userId: 'guest',
          authorName: order.customerName,
          foodRating,
          deliveryRating,
          comment,
        },
        ...prev,
      ]);
      setGuestOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, reviewed: true } : o))
      );
      return;
    }
    try {
      await setDoc(doc(db, 'reviews', revId), {
        id: revId,
        orderId: order.id,
        userId: user.uid,
        authorName: (user.displayName || order.customerName).slice(0, 120),
        foodRating,
        deliveryRating,
        comment: comment.slice(0, 600),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'orders', order.id), {
        reviewed: true,
        updatedAt: serverTimestamp(),
      });
      setReviews((prev) => [
        {
          id: revId,
          orderId: order.id,
          userId: user.uid,
          authorName: user.displayName || order.customerName,
          foodRating,
          deliveryRating,
          comment,
        },
        ...prev,
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reviews/${revId}`);
    }
  };

  // Menu, zones, promos, settings CRUD
  const handleSaveMenuItem = async (item: MenuItem) => {
    setMenuItems((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      return exists ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev];
    });
    if (!user || !isManager) return;
    try {
      const clean: Record<string, unknown> = {
        id: item.id,
        name: item.name,
        category: item.category,
        description: item.description,
        price: item.price,
        available: item.available,
        featured: item.featured,
        prepMinutes: item.prepMinutes,
        tags: item.tags,
        allergens: item.allergens,
        hasCookingOption: item.hasCookingOption,
        options: item.options,
        updatedAt: serverTimestamp(),
      };
      if (item.imageUrl) clean.imageUrl = item.imageUrl;
      await setDoc(doc(db, 'menuItems', item.id), clean);
      await logAudit('Édition menu', 'menuItem', item.id, item.name);
      showToast(`${item.name} enregistré.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `menuItems/${item.id}`);
    }
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    const nextAvail = !item.available;
    setMenuItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, available: nextAvail } : i))
    );
    if (!user || !isStaff) return;
    try {
      await updateDoc(doc(db, 'menuItems', item.id), {
        available: nextAvail,
        updatedAt: serverTimestamp(),
      });
      await logAudit(
        nextAvail ? 'Remise en disponibilité' : 'Mise en rupture',
        'menuItem',
        item.id,
        item.name
      );
      showToast(`${item.name} : ${nextAvail ? 'disponible' : 'en rupture'}.`);
    } catch {
      // keep local state if unseeded
    }
  };

  const handleDeleteMenuItem = async (id: string) => {
    setMenuItems((prev) => prev.filter((i) => i.id !== id));
    if (!user || !isManager) return;
    try {
      await deleteDoc(doc(db, 'menuItems', id));
      await logAudit('Suppression plat', 'menuItem', id, id);
    } catch {
      // ignore if local only
    }
  };

  const handleSaveZone = async (zone: DeliveryZone) => {
    setZones((prev) => {
      const exists = prev.some((z) => z.id === zone.id);
      return exists ? prev.map((z) => (z.id === zone.id ? zone : z)) : [...prev, zone];
    });
    if (!user || !isManager) return;
    try {
      await setDoc(doc(db, 'deliveryZones', zone.id), {
        ...zone,
        updatedAt: serverTimestamp(),
      });
      await logAudit('Édition zone', 'deliveryZone', zone.id, zone.name);
      showToast(`Zone ${zone.name} enregistrée.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `deliveryZones/${zone.id}`);
    }
  };

  const handleDeleteZone = async (id: string) => {
    setZones((prev) => prev.filter((z) => z.id !== id));
    if (!user || !isManager) return;
    try {
      await deleteDoc(doc(db, 'deliveryZones', id));
    } catch {
      // ignore
    }
  };

  const handleSavePromo = async (promo: Promotion) => {
    setPromotions((prev) => {
      const exists = prev.some((p) => p.code === promo.code);
      return exists ? prev.map((p) => (p.code === promo.code ? promo : p)) : [...prev, promo];
    });
    if (!user || !isManager) return;
    try {
      await setDoc(doc(db, 'promotions', promo.code), {
        ...promo,
        updatedAt: serverTimestamp(),
      });
      await logAudit('Édition promo', 'promotion', promo.code, promo.label);
      showToast(`Code ${promo.code} enregistré.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `promotions/${promo.code}`);
    }
  };

  const handleDeletePromo = async (code: string) => {
    setPromotions((prev) => prev.filter((p) => p.code !== code));
    if (!user || !isManager) return;
    try {
      await deleteDoc(doc(db, 'promotions', code));
    } catch {
      // ignore
    }
  };

  const handleSaveSettings = async (next: RestaurantSettings) => {
    setSettings(next);
    if (!user || !isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'general'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      await logAudit('Paramètres généraux', 'settings', 'general', `Devise ${next.currency}, TVA ${next.taxRate}%`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/general');
    }
  };

  const handleSaveStaffRole = async (record: {
    uid: string;
    displayName: string;
    role: UserRole;
    active: boolean;
  }) => {
    if (!user || !isAdmin) return;
    try {
      await setDoc(doc(db, 'staffRoles', record.uid), {
        ...record,
        updatedAt: serverTimestamp(),
      });
      setStaffRoles((prev) => {
        const exists = prev.some((r) => r.uid === record.uid);
        return exists ? prev.map((r) => (r.uid === record.uid ? record : r)) : [...prev, record];
      });
      await logAudit('Attribution rôle', 'staffRole', record.uid, `${record.displayName} → ${record.role}`);
      showToast(`Rôle mis à jour pour ${record.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `staffRoles/${record.uid}`);
    }
  };

  const handleSeedFirestore = async () => {
    if (!user || !isAdmin) return;
    const batch = writeBatch(db);
    batch.set(doc(db, 'settings', 'general'), {
      ...INITIAL_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    INITIAL_MENU_ITEMS.forEach((item) => {
      const clean: Record<string, unknown> = { ...item, updatedAt: serverTimestamp() };
      if (!item.imageUrl) delete clean.imageUrl;
      batch.set(doc(db, 'menuItems', item.id), clean);
    });
    INITIAL_DELIVERY_ZONES.forEach((z) => {
      batch.set(doc(db, 'deliveryZones', z.id), { ...z, updatedAt: serverTimestamp() });
    });
    INITIAL_PROMOTIONS.forEach((p) => {
      batch.set(doc(db, 'promotions', p.code), { ...p, updatedAt: serverTimestamp() });
    });
    await batch.commit();
    await logAudit('Initialisation catalogue', 'system', 'seed_v1', 'Menu, zones, promos et paramètres créés');
  };

  const handleUpdatePhone = async (phone: string) => {
    if (!user || !userProfile) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        phone: phone.slice(0, 40),
        updatedAt: serverTimestamp(),
      });
      setUserProfile({ ...userProfile, phone });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleAddAddress = async (addr: {
    label: string;
    street: string;
    district: string;
    city: string;
    instructions: string;
    isDefault: boolean;
  }) => {
    if (!user) return;
    const id = makeId('addr');
    try {
      await setDoc(doc(db, 'users', user.uid, 'addresses', id), {
        id,
        userId: user.uid,
        ...addr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAddresses((prev) => [{ id, userId: user.uid, ...addr }, ...prev]);
      showToast('Adresse ajoutée.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/addresses/${id}`);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'addresses', id));
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/addresses/${id}`);
    }
  };

  const handleSendContact = async (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => {
    if (!user || !user.emailVerified) {
      showToast('Message noté localement. Connectez-vous pour un suivi enregistré.');
      return;
    }
    const id = makeId('msg');
    try {
      await setDoc(doc(db, 'contactMessages', id), {
        id,
        userId: user.uid,
        ...payload,
        resolved: false,
        createdAt: serverTimestamp(),
      });
      showToast('Message envoyé à l’équipe.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
    }
  };

  const handleResolveMessage = async (id: string, resolved: boolean) => {
    setContactMessages((prev) => prev.map((m) => (m.id === id ? { ...m, resolved } : m)));
    try {
      await updateDoc(doc(db, 'contactMessages', id), { resolved });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${id}`);
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      showToast('Connexion annulée.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setActiveView('home');
    showToast('Vous êtes déconnecté.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#141416]">
      <Header
        restaurantName={settings.name}
        activeView={activeView}
        onNavigate={setActiveView}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeAndMenu
            settings={settings}
            menuItems={menuItems}
            zones={zones}
            reviews={reviews}
            onSelectDish={setSelectedDish}
            onQuickAdd={handleQuickAdd}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'tracking' && (
          <TrackingView
            orders={allOrders}
            currency={settings.currency}
            isSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
            onReorder={handleReorder}
            onCancelOrder={(order, reason) =>
              handleUpdateOrderStatus(order, 'cancelled', reason)
            }
            onSubmitReview={handleSubmitReview}
            onPrintOrder={(order, mode) => setPrintTarget({ order, mode })}
          />
        )}

        {activeView === 'account' && (
          <AccountView
            isSignedIn={Boolean(user)}
            authReady={authReady}
            profile={userProfile}
            role={userRole}
            addresses={addresses}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onUpdatePhone={handleUpdatePhone}
            onAddAddress={handleAddAddress}
            onDeleteAddress={handleDeleteAddress}
          />
        )}

        {activeView === 'help' && (
          <HelpAndLegalView
            settings={settings}
            isSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
            onSendMessage={handleSendContact}
          />
        )}

        {activeView === 'pro' && (
          <ProDashboard
            isSignedIn={Boolean(user)}
            userRole={userRole}
            userUid={user?.uid || ''}
            userName={user?.displayName || user?.email || 'Équipe'}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((v) => !v)}
            onSignIn={handleSignIn}
            settings={settings}
            orders={allOrders}
            menuItems={menuItems}
            zones={zones}
            promotions={promotions}
            staffRoles={staffRoles}
            auditLogs={auditLogs}
            messages={contactMessages}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onAssignCourier={handleAssignCourier}
            onRefundOrder={handleRefundOrder}
            onPrintOrder={(order, mode) => setPrintTarget({ order, mode })}
            onSaveMenuItem={handleSaveMenuItem}
            onToggleAvailability={handleToggleAvailability}
            onDeleteMenuItem={handleDeleteMenuItem}
            onSaveZone={handleSaveZone}
            onDeleteZone={handleDeleteZone}
            onSavePromo={handleSavePromo}
            onDeletePromo={handleDeletePromo}
            onSaveSettings={handleSaveSettings}
            onSaveStaffRole={handleSaveStaffRole}
            onResolveMessage={handleResolveMessage}
            onSeedFirestore={handleSeedFirestore}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[#E4E4E1] bg-white mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-neutral-500">
          <div>
            <p className="font-display text-base font-semibold text-[#141416]">{settings.name}</p>
            <p className="mt-1">
              {settings.address} · {settings.phone}
            </p>
          </div>
          <div className="flex flex-wrap gap-5">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className="hover:text-[#141416] cursor-pointer"
            >
              Carte
            </button>
            <button
              type="button"
              onClick={() => setActiveView('tracking')}
              className="hover:text-[#141416] cursor-pointer"
            >
              Suivi de commande
            </button>
            <button
              type="button"
              onClick={() => setActiveView('help')}
              className="hover:text-[#141416] cursor-pointer"
            >
              Mentions légales & CGV
            </button>
            <button
              type="button"
              onClick={() => setActiveView('pro')}
              className="hover:text-[#141416] cursor-pointer"
            >
              Espace Pro
            </button>
          </div>
          <p>© {new Date().getFullYear()} {settings.name}</p>
        </div>
      </footer>

      {/* Slim GDPR Cookie Consent Bar (respects 15% mobile sticky cap) */}
      {!cookieAccepted && (
        <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-sm z-40 bg-[#141416] text-white rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs shadow-lg no-print">
          <span>
            Nous utilisons des cookies essentiels pour mémoriser votre panier.
          </span>
          <button
            type="button"
            onClick={() => {
              setCookieAccepted(true);
              try {
                localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted');
              } catch {
                // ignore
              }
            }}
            className="px-3 py-1.5 bg-white text-[#141416] font-medium rounded-md shrink-0 cursor-pointer"
          >
            Accepter
          </button>
        </div>
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#141416] text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg whitespace-nowrap no-print"
        >
          {toast}
        </div>
      )}

      {/* Modals & Drawers */}
      {selectedDish && (
        <DishModal
          item={selectedDish}
          currency={settings.currency}
          onClose={() => setSelectedDish(null)}
          onAdd={handleAddCustomized}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        settings={settings}
        zones={zones}
        promotions={promotions}
        onLookupPromo={handleLookupPromo}
        userProfile={userProfile}
        isSignedIn={Boolean(user)}
        addresses={addresses}
        onSignIn={handleSignIn}
        onPlaceOrder={handlePlaceOrder}
      />

      {printTarget && (
        <PrintableTicket
          order={printTarget.order}
          mode={printTarget.mode}
          restaurantName={settings.name}
          restaurantAddress={settings.address}
          restaurantPhone={settings.phone}
          currency={settings.currency}
          onClose={() => setPrintTarget(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
