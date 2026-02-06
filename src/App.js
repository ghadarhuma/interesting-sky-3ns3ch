import React, { useState, useEffect, useMemo } from "react";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  doc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import {
  LayoutDashboard,
  ShoppingBag,
  Calculator,
  Plus,
  Trash2,
  Loader2,
  Search,
  Phone,
  CheckCircle2,
  XCircle,
  Truck,
  Package,
  Calendar,
  ShoppingCart,
  X,
  Printer,
  FileSpreadsheet,
  Filter,
  ArrowRight,
  Coins,
  Upload,
  AlertTriangle,
  RefreshCw,
  MoreVertical,
  MapPin,
  Globe,
  Edit,
  RotateCcw,
  Percent,
  Tag,
  Lock,
  Key,
  Save,
} from "lucide-react";

// --- إعدادات كلمة المرور ---
const APP_PASSWORD = "1234";

// --- Firebase Setup ---
const firebaseConfig = {
  apiKey: "AIzaSyCZ3iGQ35G1u7GFv1VxeRap3n1eT0UmB14",
  authDomain: "tasha-store-app.firebaseapp.com",
  projectId: "tasha-store-app",
  storageBucket: "tasha-store-app.firebasestorage.app",
  messagingSenderId: "236958117420",
  appId: "1:236958117420:web:8aefa57ae84ca6ec0a2b89",
  measurementId: "G-HNSB2QZ7KS",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "libya-store-live-v1";

// --- Constants ---
const CITIES = [
  "الكل",
  "طرابلس",
  "بنغازي",
  "مصراتة",
  "الزاوية",
  "سبها",
  "طبرق",
  "البيضاء",
  "درنة",
  "سرت",
  "غريان",
  "اجدابيا",
  "الخمس",
  "زليتن",
  "صبراتة",
  "زوارة",
  "الكفرة",
  "نالوت",
  "بني وليد",
  "ترهونة",
  "مرزق",
  "غات",
  "هون",
  "أوباري",
  "أخرى",
];
const PLATFORMS = [
  "فيسبوك",
  "انستقرام",
  "تيك توك",
  "سناب شات",
  "واتساب",
  "محل",
];
const ORDER_STATUS = {
  pending: {
    label: "انتظار",
    bg: "bg-gray-100",
    text: "text-gray-600",
    border: "border-gray-200",
  },
  processing: {
    label: "تجهيز",
    bg: "bg-blue-50",
    text: "text-blue-600",
    border: "border-blue-200",
  },
  shipping: {
    label: "توصيل",
    bg: "bg-yellow-50",
    text: "text-yellow-600",
    border: "border-yellow-200",
  },
  delivered: {
    label: "تمت",
    bg: "bg-green-50",
    text: "text-green-600",
    border: "border-green-200",
  },
  returned: {
    label: "راجع",
    bg: "bg-red-50",
    text: "text-red-600",
    border: "border-red-200",
  },
};

export default function App() {
  const [isLocked, setIsLocked] = useState(true);
  const [inputPin, setInputPin] = useState("");
  const [loginError, setLoginError] = useState(false);

  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("inventory");
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  const [inventory, setInventory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("الكل");

  // Forms
  const [newItem, setNewItem] = useState({
    sku: "",
    name: "",
    size: "",
    quantity: "",
    price: "",
    costPrice: "",
  });
  const [editingId, setEditingId] = useState(null); // للمخزون

  // Order State
  const [cart, setCart] = useState([]);
  const [cartItem, setCartItem] = useState({
    itemId: "",
    quantity: 1,
    price: "",
  });
  const [discount, setDiscount] = useState("");
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    phone1: "",
    phone2: "",
    city: "طرابلس",
    addressNotes: "",
    platform: "فيسبوك",
  });
  const [editingOrderId, setEditingOrderId] = useState(null); // لتعديل الطلب
  const [originalOrderItems, setOriginalOrderItems] = useState([]); // لحفظ العناصر القديمة عند التعديل

  const [newExpense, setNewExpense] = useState({
    item: "",
    amount: "",
    currency: "LYD",
    exchangeRate: "",
    date: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [printOrder, setPrintOrder] = useState(null);

  // --- Styles ---
  useEffect(() => {
    if (!document.getElementById("tailwind-css")) {
      const link = document.createElement("link");
      link.id = "tailwind-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/tailwindcss@2.2.19/dist/tailwind.min.css";
      document.head.appendChild(link);
    }
    if (!document.getElementById("cairo-font")) {
      const link = document.createElement("link");
      link.id = "cairo-font";
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  // --- Init ---
  useEffect(() => {
    const init = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    init();
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = (col) =>
      query(
        collection(db, "artifacts", appId, "public", "data", col),
        orderBy("createdAt", "desc")
      );
    const unsubInv = onSnapshot(q("inventory"), (s) =>
      setInventory(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const unsubOrd = onSnapshot(q("orders"), (s) =>
      setOrders(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const unsubExp = onSnapshot(q("expenses"), (s) => {
      setExpenses(s.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => {
      unsubInv();
      unsubOrd();
      unsubExp();
    };
  }, [user]);

  const handleLogin = (e) => {
    e.preventDefault();
    inputPin === APP_PASSWORD ? setIsLocked(false) : setLoginError(true);
  };

  // --- Inventory Actions ---
  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newItem.name || !newItem.quantity) return alert("البيانات ناقصة");
    try {
      const data = {
        ...newItem,
        quantity: parseInt(newItem.quantity),
        price: parseFloat(newItem.price),
        costPrice: parseFloat(newItem.costPrice) || 0,
      };
      if (editingId) {
        await updateDoc(
          doc(db, "artifacts", appId, "public", "data", "inventory", editingId),
          data
        );
        setEditingId(null);
      } else {
        await addDoc(
          collection(db, "artifacts", appId, "public", "data", "inventory"),
          { ...data, createdAt: serverTimestamp() }
        );
      }
      setNewItem({
        sku: "",
        name: "",
        size: "",
        quantity: "",
        price: "",
        costPrice: "",
      });
    } catch (err) {
      alert("حدث خطأ");
    }
  };

  const startEditInventory = (item) => {
    setNewItem({
      sku: item.sku || "",
      name: item.name,
      size: item.size || "",
      quantity: item.quantity,
      price: item.price,
      costPrice: item.costPrice || "",
    });
    setEditingId(item.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Order Actions (Create & Edit) ---
  const addToCart = (e) => {
    e.preventDefault();
    const item = inventory.find((i) => i.id === cartItem.itemId);
    if (!item) return;

    // Check stock logic is complex during edit, simple check for now
    const inCart = cart.find((x) => x.itemId === item.id)?.quantity || 0;
    // Note: We skip strict stock check during edit to avoid blocking if stock is low but user is just swapping

    const finalPrice =
      cartItem.price !== "" ? parseFloat(cartItem.price) : item.price;
    if (cart.some((x) => x.itemId === item.id)) {
      setCart(
        cart.map((x) =>
          x.itemId === item.id
            ? {
                ...x,
                quantity: x.quantity + parseInt(cartItem.quantity),
                price: finalPrice,
              }
            : x
        )
      );
    } else {
      setCart([
        ...cart,
        {
          itemId: item.id,
          name: item.name,
          size: item.size,
          sku: item.sku,
          price: finalPrice,
          quantity: parseInt(cartItem.quantity),
        },
      ]);
    }
    setCartItem({ itemId: "", quantity: 1, price: "" });
  };

  const cartTotal = useMemo(
    () => cart.reduce((s, i) => s + i.price * i.quantity, 0),
    [cart]
  );

  const saveOrder = async () => {
    if (cart.length === 0 || !customerInfo.name) return alert("البيانات ناقصة");
    const discountValue = parseFloat(discount) || 0;
    const finalTotal = cartTotal - discountValue;
    const orderData = {
      customer: customerInfo,
      items: cart,
      subTotal: cartTotal,
      discount: discountValue,
      totalPrice: finalTotal,
      status: "pending",
      returnReason: "",
    };

    if (editingOrderId) {
      // --- UPDATE EXISTING ORDER (Exchange/Partial Return Logic) ---
      // 1. Revert stock for original items
      for (const oldItem of originalOrderItems) {
        const invItem = inventory.find((i) => i.id === oldItem.itemId);
        if (invItem)
          await updateDoc(
            doc(
              db,
              "artifacts",
              appId,
              "public",
              "data",
              "inventory",
              oldItem.itemId
            ),
            { quantity: invItem.quantity + oldItem.quantity }
          );
      }
      // 2. Deduct stock for NEW cart items
      for (const newItem of cart) {
        // Fetch fresh quantity to ensure accuracy after revert
        const invSnap = await getDoc(
          doc(
            db,
            "artifacts",
            appId,
            "public",
            "data",
            "inventory",
            newItem.itemId
          )
        );
        if (invSnap.exists()) {
          await updateDoc(
            doc(
              db,
              "artifacts",
              appId,
              "public",
              "data",
              "inventory",
              newItem.itemId
            ),
            { quantity: invSnap.data().quantity - newItem.quantity }
          );
        }
      }
      // 3. Update Order Doc
      await updateDoc(
        doc(db, "artifacts", appId, "public", "data", "orders", editingOrderId),
        orderData
      );
      alert("تم تحديث الطلب والمخزون بنجاح ✅");
      setEditingOrderId(null);
      setOriginalOrderItems([]);
    } else {
      // --- CREATE NEW ORDER ---
      await addDoc(
        collection(db, "artifacts", appId, "public", "data", "orders"),
        {
          ...orderData,
          orderNumber: Math.floor(100000 + Math.random() * 900000),
          createdAt: serverTimestamp(),
        }
      );
      for (const i of cart) {
        const curr = inventory.find((x) => x.id === i.itemId);
        if (curr)
          updateDoc(
            doc(
              db,
              "artifacts",
              appId,
              "public",
              "data",
              "inventory",
              i.itemId
            ),
            { quantity: curr.quantity - i.quantity }
          );
      }
      alert("تم حفظ الطلب ✅");
    }

    // Reset
    setCart([]);
    setDiscount("");
    setCustomerInfo({
      name: "",
      phone1: "",
      phone2: "",
      city: "طرابلس",
      addressNotes: "",
      platform: "فيسبوك",
    });
  };

  const startEditOrder = (order) => {
    setCustomerInfo(order.customer);
    setCart(order.items);
    setDiscount(order.discount || "");
    setEditingOrderId(order.id);
    setOriginalOrderItems(order.items); // Keep track to revert stock
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditOrder = () => {
    setEditingOrderId(null);
    setOriginalOrderItems([]);
    setCart([]);
    setCustomerInfo({
      name: "",
      phone1: "",
      phone2: "",
      city: "طرابلس",
      addressNotes: "",
      platform: "فيسبوك",
    });
    setDiscount("");
  };

  // --- Other Actions ---
  const updateOrderStatus = async (
    orderId,
    newStatus,
    currentStatus,
    orderItems
  ) => {
    const orderRef = doc(
      db,
      "artifacts",
      appId,
      "public",
      "data",
      "orders",
      orderId
    );
    if (newStatus === "returned" && currentStatus !== "returned") {
      const reason = prompt("سبب الإرجاع؟");
      if (!reason) return;
      await updateDoc(orderRef, { status: newStatus, returnReason: reason });
      for (const item of orderItems) {
        const inv = inventory.find((i) => i.id === item.itemId);
        if (inv)
          updateDoc(
            doc(
              db,
              "artifacts",
              appId,
              "public",
              "data",
              "inventory",
              item.itemId
            ),
            { quantity: inv.quantity + item.quantity }
          );
      }
    } else if (currentStatus === "returned" && newStatus !== "returned") {
      await updateDoc(orderRef, { status: newStatus, returnReason: "" });
      for (const item of orderItems) {
        const inv = inventory.find((i) => i.id === item.itemId);
        if (inv)
          updateDoc(
            doc(
              db,
              "artifacts",
              appId,
              "public",
              "data",
              "inventory",
              item.itemId
            ),
            { quantity: inv.quantity - item.quantity }
          );
      }
    } else {
      await updateDoc(orderRef, { status: newStatus });
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const amt =
      newExpense.currency === "USD"
        ? parseFloat(newExpense.amount) * parseFloat(newExpense.exchangeRate)
        : parseFloat(newExpense.amount);
    await addDoc(
      collection(db, "artifacts", appId, "public", "data", "expenses"),
      { ...newExpense, amountLYD: amt, createdAt: serverTimestamp() }
    );
    setNewExpense({ ...newExpense, item: "", amount: "", notes: "" });
  };

  const exportCSV = (data, name) => {
    if (!data.length) return;
    const csv = [
      Object.keys(data[0]).join(","),
      ...data.map((row) =>
        Object.values(row)
          .map((v) => `"${v}"`)
          .join(",")
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([`\uFEFF${csv}`], { type: "text/csv" })
    );
    link.download = `${name}.csv`;
    link.click();
  };

  // Stats & Filters
  const stats = useMemo(() => {
    const income = orders
      .filter((o) => o.status === "delivered")
      .reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const pending = orders
      .filter((o) => ["pending", "processing", "shipping"].includes(o.status))
      .reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const outcome = expenses.reduce((sum, e) => sum + (e.amountLYD || 0), 0);
    const invVal = inventory.reduce(
      (sum, i) => sum + i.quantity * (i.costPrice || 0),
      0
    );
    return { income, pending, outcome, net: income - outcome, invVal };
  }, [orders, expenses, inventory]);

  const filteredOrders = orders.filter(
    (o) =>
      (o.customer.name.includes(searchTerm) ||
        o.customer.phone1.includes(searchTerm) ||
        o.orderNumber?.toString().includes(searchTerm)) &&
      (statusFilter === "all" || o.status === statusFilter) &&
      (cityFilter === "الكل" || o.customer.city === cityFilter)
  );

  if (isLocked)
    return (
      <LoginScreen
        onLogin={() => setIsLocked(false)}
        error={loginError}
        setError={setLoginError}
        pin={inputPin}
        setPin={setInputPin}
        pass={APP_PASSWORD}
      />
    );
  if (loading)
    return (
      <div
        className="h-screen flex items-center justify-center bg-gray-50 text-indigo-600 font-sans"
        dir="rtl"
      >
        <Loader2 className="animate-spin w-12 h-12" />
        <p className="mr-3 font-bold">جاري تحميل المنظومة...</p>
      </div>
    );
  if (printOrder)
    return <PrintView order={printOrder} onClose={() => setPrintOrder(null)} />;

  return (
    <div
      className="min-h-screen bg-gray-100 font-sans text-gray-800 text-right pb-10"
      dir="rtl"
      style={{ fontFamily: "Cairo, sans-serif" }}
    >
      <Header stats={stats} activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {activeTab === "inventory" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in">
            <div className="lg:col-span-4 space-y-4">
              <InventoryForm
                newItem={newItem}
                setNewItem={setNewItem}
                onSubmit={handleAddItem}
                editingId={editingId}
                onCancel={() => setEditingId(null)}
              />
              <ImportExport
                inventory={inventory}
                importing={importing}
                setImporting={setImporting}
                db={db}
                appId={appId}
              />
            </div>
            <div className="lg:col-span-8">
              <InventoryTable
                inventory={inventory}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onDelete={(id) =>
                  deleteDoc(
                    doc(
                      db,
                      "artifacts",
                      appId,
                      "public",
                      "data",
                      "inventory",
                      id
                    )
                  )
                }
                onEdit={startEditInventory}
                editingId={editingId}
              />
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <div className="space-y-6 animate-in fade-in">
            <div
              className={`rounded-2xl shadow-sm border overflow-hidden ${
                editingOrderId
                  ? "bg-yellow-50 border-yellow-200"
                  : "bg-white border-gray-100"
              }`}
            >
              <div
                className={`p-4 border-b font-bold flex items-center gap-2 ${
                  editingOrderId
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-gray-50 text-gray-700"
                }`}
              >
                {editingOrderId ? (
                  <>
                    <Edit size={18} /> تعديل طلبية (تبديل / إرجاع جزء)
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} /> إنشاء طلب جديد
                  </>
                )}
              </div>
              <OrderForm
                customerInfo={customerInfo}
                setCustomerInfo={setCustomerInfo}
                cart={cart}
                setCart={setCart}
                cartItem={cartItem}
                setCartItem={setCartItem}
                inventory={inventory}
                addToCart={addToCart}
                discount={discount}
                setDiscount={setDiscount}
                cartTotal={cartTotal}
                onSave={saveOrder}
                isEditing={!!editingOrderId}
                onCancel={cancelEditOrder}
              />
            </div>
            <OrdersTable
              orders={filteredOrders}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              cityFilter={cityFilter}
              setCityFilter={setCityFilter}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              onStatusUpdate={updateOrderStatus}
              onPrint={setPrintOrder}
              onDelete={(id) =>
                deleteDoc(
                  doc(db, "artifacts", appId, "public", "data", "orders", id)
                )
              }
              onEdit={startEditOrder}
              exportCSV={() =>
                exportCSV(
                  orders.map((o) => ({
                    Date: o.createdAt?.seconds,
                    No: o.orderNumber,
                    Name: o.customer.name,
                  })),
                  "Orders"
                )
              }
            />
          </div>
        )}

        {activeTab === "expenses" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
            <ExpenseForm
              newExpense={newExpense}
              setNewExpense={setNewExpense}
              onSubmit={handleAddExpense}
            />
            <ExpenseTable
              expenses={expenses}
              onDelete={(id) =>
                deleteDoc(
                  doc(db, "artifacts", appId, "public", "data", "expenses", id)
                )
              }
            />
          </div>
        )}
      </main>
      <style>{`.animate-in { animation: fadeIn 0.5s ease-out; } @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
}

// --- Sub-Components (Clean Code) ---
const Header = ({ stats, activeTab, setActiveTab }) => (
  <div className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center h-16">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <ShoppingBag size={20} />
          </div>
          <h1 className="text-xl font-bold text-gray-900 hidden sm:block">
            إدارة المتجر برو
          </h1>
        </div>
        <div className="flex gap-2">
          <NavBtn
            active={activeTab === "inventory"}
            onClick={() => setActiveTab("inventory")}
            icon={<Package />}
            label="المخزون"
          />
          <NavBtn
            active={activeTab === "orders"}
            onClick={() => setActiveTab("orders")}
            icon={<ShoppingCart />}
            label="الطلبات"
          />
          <NavBtn
            active={activeTab === "expenses"}
            onClick={() => setActiveTab("expenses")}
            icon={<Calculator />}
            label="المصاريف"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 py-4 border-t border-gray-100">
        <StatCard
          label="رأس مال بضاعة"
          value={stats.invVal}
          icon={<Coins size={16} />}
          color="text-indigo-600"
          bg="bg-indigo-50"
        />
        <StatCard
          label="مبيعات واصلة"
          value={stats.income}
          icon={<CheckCircle2 size={16} />}
          color="text-green-600"
          bg="bg-green-50"
        />
        <StatCard
          label="مبيعات معلقة"
          value={stats.pending}
          icon={<Truck size={16} />}
          color="text-yellow-600"
          bg="bg-yellow-50"
        />
        <StatCard
          label="المصروفات"
          value={stats.outcome}
          icon={<ArrowRight size={16} />}
          color="text-red-600"
          bg="bg-red-50"
        />
        <StatCard
          label="الصافي الفعلي"
          value={stats.net}
          icon={<LayoutDashboard size={16} />}
          color="text-gray-900"
          bg="bg-gray-200"
          bold
        />
      </div>
    </div>
  </div>
);

const InventoryForm = ({
  newItem,
  setNewItem,
  onSubmit,
  editingId,
  onCancel,
}) => (
  <div
    className={`p-6 rounded-2xl shadow-sm border ${
      editingId ? "bg-yellow-50 border-yellow-200" : "bg-white border-gray-100"
    }`}
  >
    <h3
      className={`font-bold text-lg mb-4 flex items-center gap-2 ${
        editingId ? "text-yellow-700" : "text-indigo-600"
      }`}
    >
      {editingId ? (
        <>
          <Edit size={18} /> تحديث بيانات صنف
        </>
      ) : (
        <>
          <Plus size={18} /> إضافة صنف جديد
        </>
      )}
    </h3>
    <form onSubmit={onSubmit} className="space-y-4">
      <Input
        label="كود الصنف (SKU)"
        val={newItem.sku}
        setVal={(v) => setNewItem({ ...newItem, sku: v })}
      />
      <Input
        label="اسم المنتج"
        val={newItem.name}
        setVal={(v) => setNewItem({ ...newItem, name: v })}
        required
      />
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="المقاس"
          val={newItem.size}
          setVal={(v) => setNewItem({ ...newItem, size: v })}
        />
        <Input
          label="العدد"
          type="number"
          val={newItem.quantity}
          setVal={(v) => setNewItem({ ...newItem, quantity: v })}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="سعر التكلفة"
          type="number"
          val={newItem.costPrice}
          setVal={(v) => setNewItem({ ...newItem, costPrice: v })}
        />
        <Input
          label="سعر البيع"
          type="number"
          val={newItem.price}
          setVal={(v) => setNewItem({ ...newItem, price: v })}
          required
        />
      </div>
      {editingId ? (
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 rounded-xl transition-all shadow-md"
          >
            حفظ التعديلات
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="bg-gray-200 text-gray-600 px-4 py-3 rounded-xl hover:bg-gray-300 font-bold"
          >
            <RotateCcw size={20} />
          </button>
        </div>
      ) : (
        <button
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-indigo-100"
        >
          حفظ في المخزن
        </button>
      )}
    </form>
  </div>
);

const OrderForm = ({
  customerInfo,
  setCustomerInfo,
  cart,
  setCart,
  cartItem,
  setCartItem,
  inventory,
  addToCart,
  discount,
  setDiscount,
  cartTotal,
  onSave,
  isEditing,
  onCancel,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-gray-100">
    <div className="p-6 space-y-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
        1. بيانات الزبون
      </h4>
      <Input
        label="اسم الزبون"
        val={customerInfo.name}
        setVal={(v) => setCustomerInfo({ ...customerInfo, name: v })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="رقم الهاتف"
          val={customerInfo.phone1}
          setVal={(v) => setCustomerInfo({ ...customerInfo, phone1: v })}
        />
        <Input
          label="رقم بديل"
          val={customerInfo.phone2}
          setVal={(v) => setCustomerInfo({ ...customerInfo, phone2: v })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">
            المدينة
          </label>
          <select
            className="w-full bg-gray-50 border-gray-200 rounded-xl text-sm p-2.5 focus:ring-2 focus:ring-indigo-500 outline-none"
            value={customerInfo.city}
            onChange={(e) =>
              setCustomerInfo({ ...customerInfo, city: e.target.value })
            }
          >
            {CITIES.slice(1).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 mb-1">
            المنصة
          </label>
          <select
            className="w-full bg-gray-50 border-gray-200 rounded-xl text-sm p-2.5 focus:ring-2 focus:ring-indigo-500 outline-none"
            value={customerInfo.platform}
            onChange={(e) =>
              setCustomerInfo({ ...customerInfo, platform: e.target.value })
            }
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>
      <textarea
        className="w-full bg-gray-50 border-gray-200 rounded-xl text-sm p-3 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
        rows="2"
        placeholder="ملاحظات العنوان..."
        value={customerInfo.addressNotes}
        onChange={(e) =>
          setCustomerInfo({ ...customerInfo, addressNotes: e.target.value })
        }
      />
    </div>
    <div className="p-6 col-span-2 flex flex-col h-full">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
        2. سلة المشتريات
      </h4>
      <div className="flex gap-2 mb-4 items-end">
        <div className="flex-1">
          <label className="block text-xs font-bold text-gray-500 mb-1">
            اختر المنتج
          </label>
          <select
            className="w-full bg-gray-50 border-gray-200 rounded-xl text-sm p-3 focus:ring-2 focus:ring-indigo-500 outline-none"
            value={cartItem.itemId}
            onChange={(e) => {
              const i = inventory.find((x) => x.id === e.target.value);
              setCartItem({
                ...cartItem,
                itemId: e.target.value,
                price: i ? i.price : "",
              });
            }}
          >
            <option value="">...</option>
            {inventory.map((i) => (
              <option key={i.id} value={i.id} disabled={i.quantity <= 0}>
                {i.sku} | {i.name} ({i.size})
              </option>
            ))}
          </select>
        </div>
        <div className="w-20">
          <label className="block text-xs font-bold text-gray-500 mb-1">
            الكمية
          </label>
          <input
            type="number"
            min="1"
            className="w-full bg-gray-50 border-gray-200 rounded-xl text-sm p-3 text-center focus:ring-2 focus:ring-indigo-500 outline-none"
            value={cartItem.quantity}
            onChange={(e) =>
              setCartItem({ ...cartItem, quantity: e.target.value })
            }
          />
        </div>
        <div className="w-24">
          <label className="block text-xs font-bold text-gray-500 mb-1">
            السعر
          </label>
          <input
            type="number"
            className="w-full bg-blue-50 border-blue-200 border rounded-xl text-sm p-3 text-center font-bold text-blue-700 focus:ring-2 focus:ring-indigo-500 outline-none"
            placeholder="تعديل؟"
            value={cartItem.price}
            onChange={(e) =>
              setCartItem({ ...cartItem, price: e.target.value })
            }
          />
        </div>
        <button
          onClick={addToCart}
          className="bg-indigo-600 text-white px-5 py-3 rounded-xl hover:bg-indigo-700 transition-colors h-[46px]"
        >
          <Plus />
        </button>
      </div>
      <div className="flex-1 bg-gray-50 rounded-xl p-4 mb-4 overflow-y-auto max-h-48 border border-gray-100">
        {cart.length === 0 ? (
          <div className="text-center text-gray-400 py-4 text-sm">
            السلة فارغة
          </div>
        ) : (
          <div className="space-y-2">
            {cart.map((item) => (
              <div
                key={item.itemId}
                className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm border border-gray-100"
              >
                <div>
                  <span className="font-bold text-gray-800">{item.name}</span>{" "}
                  <span className="text-xs text-gray-500">({item.size})</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm bg-gray-100 px-2 py-0.5 rounded">
                    x{item.quantity}
                  </span>
                  <span className="font-bold text-indigo-600">
                    {item.price} د.ل
                  </span>
                  <button
                    onClick={() =>
                      setCart(cart.filter((x) => x.itemId !== item.itemId))
                    }
                    className="text-red-400 hover:text-red-600"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-gray-100 pt-4 space-y-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500">المجموع الفرعي:</span>
          <span className="font-bold">{cartTotal} د.ل</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500 flex items-center gap-1">
            <Percent size={14} /> تخفيض كلي:
          </span>
          <input
            type="number"
            className="w-24 bg-red-50 border border-red-100 rounded-lg p-1 text-center text-red-600 font-bold outline-none focus:ring-1 focus:ring-red-300"
            placeholder="0"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
        </div>
        <div className="flex justify-between items-center pt-2 border-t border-gray-100">
          <div className="text-gray-600 font-bold flex flex-col">
            <span className="text-xs font-normal">الصافي المستلم:</span>
            <span className="text-xl font-black text-gray-900">
              {cartTotal - (parseFloat(discount) || 0)} د.ل
            </span>
          </div>
          {isEditing ? (
            <div className="flex gap-2">
              <button
                onClick={onSave}
                className="bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-yellow-100 transition-all flex items-center gap-2"
              >
                <RefreshCw size={18} /> تحديث الطلب
              </button>
              <button
                onClick={onCancel}
                className="bg-gray-200 text-gray-600 px-4 py-3 rounded-xl font-bold hover:bg-gray-300"
              >
                <RotateCcw size={20} />
              </button>
            </div>
          ) : (
            <button
              onClick={onSave}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-green-100 transition-all flex items-center gap-2"
            >
              <CheckCircle2 size={18} /> حفظ الطلب
            </button>
          )}
        </div>
      </div>
    </div>
  </div>
);

const OrdersTable = ({
  orders,
  statusFilter,
  setStatusFilter,
  cityFilter,
  setCityFilter,
  searchTerm,
  setSearchTerm,
  onStatusUpdate,
  onPrint,
  onDelete,
  onEdit,
  exportCSV,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-wrap gap-4 items-center justify-between">
      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 w-full md:w-64">
        <Search size={16} className="text-gray-400" />
        <input
          className="outline-none text-sm w-full"
          placeholder="بحث..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <select
          className="bg-white border border-gray-200 rounded-xl text-xs px-3 py-2 outline-none cursor-pointer"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">كل الحالات</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <select
          className="bg-white border border-gray-200 rounded-xl text-xs px-3 py-2 outline-none cursor-pointer"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
        >
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          onClick={exportCSV}
          className="bg-green-50 text-green-700 px-3 py-2 rounded-xl text-xs font-bold hover:bg-green-100"
        >
          <FileSpreadsheet size={16} />
        </button>
      </div>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-500">
          <tr>
            <th className="p-4 text-right">الطلب</th>
            <th className="p-4 text-right">الزبون</th>
            <th className="p-4 text-center">الموقع</th>
            <th className="p-4 text-center">الحالة</th>
            <th className="p-4 text-center">القيمة</th>
            <th className="p-4 text-left"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-gray-50 transition-colors">
              <td className="p-4">
                <span className="font-mono font-bold text-indigo-600">
                  #{order.orderNumber}
                </span>
                <div className="text-xs text-gray-400 mt-1">
                  {order.createdAt?.seconds
                    ? new Date(
                        order.createdAt.seconds * 1000
                      ).toLocaleDateString("ar-LY")
                    : "-"}
                </div>
              </td>
              <td className="p-4">
                <div className="font-bold text-gray-900">
                  {order.customer.name}
                </div>
                <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                  <Phone size={10} /> {order.customer.phone1}
                </div>
              </td>
              <td className="p-4 text-center">
                <div className="inline-flex flex-col items-center">
                  <span className="font-bold text-xs">
                    {order.customer.city}
                  </span>
                  <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 rounded mt-1">
                    {order.customer.platform}
                  </span>
                </div>
              </td>
              <td className="p-4 text-center">
                <select
                  value={order.status}
                  onChange={(e) =>
                    onStatusUpdate(
                      order.id,
                      e.target.value,
                      order.status,
                      order.items
                    )
                  }
                  className={`text-xs font-bold py-1.5 px-3 rounded-lg border-2 outline-none cursor-pointer ${
                    ORDER_STATUS[order.status].bg
                  } ${ORDER_STATUS[order.status].text} ${
                    ORDER_STATUS[order.status].border
                  }`}
                >
                  {Object.entries(ORDER_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </td>
              <td className="p-4 text-center">
                <span className="font-black text-gray-800 block">
                  {order.totalPrice} د.ل
                </span>
                {order.discount > 0 && (
                  <span className="text-[10px] text-red-500 bg-red-50 px-1 rounded">
                    خصم {order.discount}
                  </span>
                )}
              </td>
              <td className="p-4 text-left flex justify-end gap-2">
                <button
                  onClick={() => onEdit(order)}
                  className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                  title="تعديل / تبديل"
                >
                  <Edit size={18} />
                </button>
                <button
                  onClick={() => onPrint(order)}
                  className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Printer size={18} />
                </button>
                <button
                  onClick={() => onDelete(order.id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

// --- Helpers ---
const Input = ({ label, val, setVal, type = "text", required = false }) => (
  <div>
    <label className="block text-xs font-bold text-gray-500 mb-1 mr-1">
      {label}
    </label>
    <input
      required={required}
      type={type}
      className="w-full bg-gray-50 border-gray-200 border rounded-xl text-sm p-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
      value={val}
      onChange={(e) => setVal(e.target.value)}
    />
  </div>
);
const NavBtn = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all font-bold text-sm ${
      active
        ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200"
        : "text-gray-500 hover:bg-gray-100"
    }`}
  >
    {icon} <span>{label}</span>
  </button>
);
const StatCard = ({ label, value, icon, color, bg, bold }) => (
  <div
    className={`p-3 rounded-2xl border border-gray-100 flex flex-col justify-between h-24 ${bg}`}
  >
    <div
      className={`flex items-center gap-2 ${color} opacity-80 text-xs font-bold`}
    >
      {icon} {label}
    </div>
    <div className={`text-xl ${color} ${bold ? "font-black" : "font-bold"}`}>
      {value.toLocaleString()}{" "}
      <span className="text-[10px] opacity-60">د.ل</span>
    </div>
  </div>
);
const ImportExport = ({ inventory, importing, setImporting, db, appId }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
    <h3 className="font-bold text-sm text-gray-500 mb-3">استيراد وتصدير</h3>
    <div className="flex gap-2">
      <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 bg-blue-50 text-blue-700 font-bold py-3 rounded-xl hover:bg-blue-100 transition-colors">
        {importing ? (
          <Loader2 className="animate-spin" />
        ) : (
          <Upload size={18} />
        )}{" "}
        استيراد CSV
        <input
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files[0];
            if (!file) return;
            setImporting(true);
            const r = new FileReader();
            r.onload = async (ev) => {
              const rows = ev.target.result.split("\n");
              let c = 0;
              for (let i = 1; i < rows.length; i++) {
                const cols = rows[i].split(",");
                if (cols.length < 2) continue;
                await addDoc(
                  collection(
                    db,
                    "artifacts",
                    appId,
                    "public",
                    "data",
                    "inventory"
                  ),
                  {
                    sku: cols[0] || "",
                    name: cols[1] || "",
                    size: cols[2] || "",
                    quantity: parseInt(cols[3]) || 0,
                    costPrice: parseFloat(cols[4]) || 0,
                    price: parseFloat(cols[5]) || 0,
                    createdAt: serverTimestamp(),
                  }
                );
                c++;
              }
              setImporting(false);
              alert(`تم: ${c}`);
            };
            r.readAsText(file);
          }}
        />
      </label>
      <button
        onClick={() => {
          if (!inventory.length) return;
          const csv = [
            Object.keys(inventory[0]).join(","),
            ...inventory.map((row) =>
              Object.values(row)
                .map((v) => `"${v}"`)
                .join(",")
            ),
          ].join("\n");
          const link = document.createElement("a");
          link.href = URL.createObjectURL(
            new Blob([`\uFEFF${csv}`], { type: "text/csv" })
          );
          link.download = "Inventory.csv";
          link.click();
        }}
        className="flex-1 flex items-center justify-center gap-2 bg-green-50 text-green-700 font-bold py-3 rounded-xl hover:bg-green-100 transition-colors"
      >
        <FileSpreadsheet size={18} /> إكسل
      </button>
    </div>
  </div>
);
const InventoryTable = ({
  inventory,
  searchTerm,
  setSearchTerm,
  onDelete,
  onEdit,
  editingId,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full">
    <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
      <Search className="text-gray-400" size={20} />
      <input
        className="bg-transparent w-full outline-none text-gray-700 font-medium"
        placeholder="بحث باسم المنتج أو الكود..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
    </div>
    <div className="overflow-x-auto flex-1">
      <table className="w-full text-right">
        <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
          <tr>
            <th className="p-4">المنتج</th>
            <th className="p-4 text-center">الكمية</th>
            <th className="p-4 text-center">التكلفة</th>
            <th className="p-4 text-center">البيع</th>
            <th className="p-4"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {inventory
            .filter(
              (i) => i.name.includes(searchTerm) || i.sku.includes(searchTerm)
            )
            .map((item) => (
              <tr
                key={item.id}
                className={`transition-colors group ${
                  editingId === item.id ? "bg-yellow-50" : "hover:bg-gray-50"
                }`}
              >
                <td className="p-4">
                  <div className="font-bold text-gray-900">{item.name}</div>
                  <div className="text-xs text-gray-400 font-mono mt-0.5">
                    {item.sku} {item.size && `• ${item.size}`}
                  </div>
                </td>
                <td className="p-4 text-center">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      item.quantity < 3
                        ? "bg-red-100 text-red-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {item.quantity}
                  </span>
                </td>
                <td className="p-4 text-center text-gray-400 text-sm">
                  {item.costPrice}
                </td>
                <td className="p-4 text-center font-bold text-gray-900">
                  {item.price}
                </td>
                <td className="p-4 text-left flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onEdit(item)}
                    className="text-blue-400 hover:text-blue-600 p-2 bg-blue-50 rounded-lg"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => onDelete(item.id)}
                    className="text-red-400 hover:text-red-600 p-2 bg-red-50 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  </div>
);
const ExpenseForm = ({ newExpense, setNewExpense, onSubmit }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
    <h3 className="font-bold mb-6 text-red-600 flex items-center gap-2">
      <Calculator size={20} /> تسجيل مصروف
    </h3>
    <form onSubmit={onSubmit} className="space-y-4">
      <Input
        label="بيان المصروف"
        val={newExpense.item}
        setVal={(v) => setNewExpense({ ...newExpense, item: v })}
        required
      />
      <Input
        label="التاريخ"
        type="date"
        val={newExpense.date}
        setVal={(v) => setNewExpense({ ...newExpense, date: v })}
        required
      />
      <div className="p-3 bg-gray-50 rounded-xl space-y-3 border border-gray-100">
        <div className="flex gap-2">
          {["LYD", "USD"].map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setNewExpense({ ...newExpense, currency: c })}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                newExpense.currency === c
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-400"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <Input
          label="القيمة"
          type="number"
          val={newExpense.amount}
          setVal={(v) => setNewExpense({ ...newExpense, amount: v })}
          required
        />
        {newExpense.currency === "USD" && (
          <Input
            label="سعر الصرف"
            type="number"
            val={newExpense.exchangeRate}
            setVal={(v) => setNewExpense({ ...newExpense, exchangeRate: v })}
          />
        )}
      </div>
      <Input
        label="ملاحظات"
        val={newExpense.notes}
        setVal={(v) => setNewExpense({ ...newExpense, notes: v })}
      />
      <button className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-red-100 transition-all">
        تسجيل
      </button>
    </form>
  </div>
);
const ExpenseTable = ({ expenses, onDelete }) => (
  <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden h-fit">
    <table className="w-full text-sm">
      <thead className="bg-gray-50 text-gray-500">
        <tr>
          <th className="p-4 text-right">التاريخ</th>
          <th className="p-4 text-right">البيان</th>
          <th className="p-4 text-center">القيمة</th>
          <th className="p-4 text-center">بالدينار</th>
          <th className="p-4"></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {expenses.map((exp) => (
          <tr key={exp.id} className="hover:bg-gray-50">
            <td className="p-4 font-mono text-gray-500">{exp.date}</td>
            <td className="p-4">
              <div className="font-bold text-gray-800">{exp.item}</div>
              <div className="text-xs text-gray-400">{exp.notes}</div>
            </td>
            <td className="p-4 text-center" dir="ltr">
              {exp.amount} {exp.currency}
            </td>
            <td className="p-4 text-center font-bold text-red-600">
              {exp.amountLYD.toFixed(2)}
            </td>
            <td className="p-4 text-left">
              <button
                onClick={() => onDelete(exp.id)}
                className="text-gray-300 hover:text-red-500"
              >
                <Trash2 size={16} />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
const LoginScreen = ({ onLogin, error, setError, pin, setPin }) => (
  <div
    className="h-screen flex items-center justify-center bg-gray-900 text-white font-sans"
    dir="rtl"
    style={{ fontFamily: "Cairo, sans-serif" }}
  >
    <div className="w-full max-w-sm p-8 bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 text-center">
      <div className="bg-indigo-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-500/30">
        <Lock size={32} className="text-white" />
      </div>
      <h2 className="text-2xl font-bold mb-2">تسجيل الدخول</h2>
      <p className="text-gray-400 text-sm mb-6">
        أدخل الرمز السري للوصول للمنظومة
      </p>
      <form onSubmit={onLogin} className="space-y-4">
        <div className="relative">
          <Key className="absolute right-3 top-3 text-gray-500" size={20} />
          <input
            type="password"
            inputMode="numeric"
            className="w-full bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 pr-10 text-center text-lg tracking-widest focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-gray-500"
            placeholder="****"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            autoFocus
          />
        </div>
        {error && (
          <p className="text-red-400 text-sm font-bold animate-pulse">
            🚫 الرمز غير صحيح!
          </p>
        )}
        <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-indigo-900/50">
          دخول
        </button>
      </form>
      <div className="mt-8 text-xs text-gray-600">
        نظام إدارة المتجر برو v3.0
      </div>
    </div>
  </div>
);
const PrintView = ({ order, onClose }) => (
  <div
    className="min-h-screen bg-white text-black p-8 font-sans"
    dir="rtl"
    style={{ fontFamily: "Cairo, sans-serif" }}
  >
    <div className="max-w-2xl mx-auto border-2 border-black p-8 rounded-lg">
      <div className="flex justify-between items-center mb-8 border-b-2 border-black pb-4">
        <div>
          <h1 className="text-3xl font-bold">متجر ليبيا</h1>
          <p className="text-sm">هاتف: 0910000000</p>
        </div>
        <div className="text-left">
          <h2 className="text-xl font-bold">فاتورة #{order.orderNumber}</h2>
          <p>{new Date().toLocaleDateString("ar-LY")}</p>
        </div>
      </div>
      <div className="mb-8 p-4 bg-gray-50 rounded border border-gray-200 text-sm grid grid-cols-2 gap-4">
        <p>
          <span className="font-bold">الاسم:</span> {order.customer.name}
        </p>
        <p>
          <span className="font-bold">المدينة:</span> {order.customer.city}
        </p>
        <p>
          <span className="font-bold">الهاتف:</span> {order.customer.phone1}
        </p>
        <p>
          <span className="font-bold">ملاحظات:</span>{" "}
          {order.customer.addressNotes || "-"}
        </p>
      </div>
      <table className="w-full mb-8 text-sm border-collapse">
        <thead className="bg-gray-100 border-y-2 border-black">
          <tr>
            <th className="p-2 text-right">المنتج</th>
            <th className="p-2 text-center">الكمية</th>
            <th className="p-2 text-center">السعر</th>
            <th className="p-2 text-center">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i, x) => (
            <tr key={x} className="border-b border-gray-300">
              <td className="p-2">
                {i.name} ({i.size})
              </td>
              <td className="p-2 text-center">{i.quantity}</td>
              <td className="p-2 text-center">{i.price}</td>
              <td className="p-2 text-center font-bold">
                {i.price * i.quantity}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="text-2xl font-bold border-t-2 border-black pt-4 flex flex-col gap-2">
        <div className="flex justify-between text-base font-normal">
          <span>المجموع:</span> <span>{order.subTotal} د.ل</span>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between text-base text-red-600">
            <span>تخفيض:</span> <span>- {order.discount} د.ل</span>
          </div>
        )}
        <div className="flex justify-between pt-2 border-t border-dashed border-gray-400">
          <span>الصافي:</span> <span>{order.totalPrice} د.ل</span>
        </div>
      </div>
    </div>
    <div className="fixed top-4 left-4 flex gap-2 print:hidden">
      <button
        onClick={() => window.print()}
        className="bg-blue-600 text-white p-3 rounded-full shadow-lg"
      >
        <Printer />
      </button>
      <button
        onClick={onClose}
        className="bg-red-600 text-white p-3 rounded-full shadow-lg"
      >
        <ArrowRight />
      </button>
    </div>
    <style>{`@media print { .print\\:hidden { display: none; } }`}</style>
  </div>
);
