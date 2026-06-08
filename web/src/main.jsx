import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BadgeDollarSign,
  Boxes,
  ChefHat,
  ChevronsDown,
  ClipboardList,
  Edit3,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { api } from "./api";
import "./styles.css";

const roleLabels = {
  garcom: "Garcom",
  caixa: "Caixa",
  gerente: "Gerente",
  admin: "Admin",
};

const paymentLabels = {
  pix: "Pix",
  credit_card: "Cartao de credito",
  debit_card: "Cartao de debito",
  cash: "Dinheiro",
  meal_voucher: "Vale-refeicao",
};

const demoLogins = [
  ["admin@vivamassa.com", "admin123", "Admin"],
  ["gerente@vivamassa.com", "gerente123", "Gerente"],
  ["garcom@vivamassa.com", "garcom123", "Garcom"],
  ["caixa@vivamassa.com", "caixa123", "Caixa"],
];

const FALLBACK_MENU_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80";

function money(value) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);
}

function formatCurrencyBRLNumber(value) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatCurrencyBRLInput(rawValue = "") {
  const digits = String(rawValue).replace(/\D/g, "");
  if (!digits) return "";
  const numeric = Number(digits) / 100;
  return formatCurrencyBRLNumber(numeric);
}

function parseCurrencyBRLInput(maskedValue = "") {
  const normalized = String(maskedValue)
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.]/g, "");
  return Number(normalized || 0);
}

function parseDecimalInput(value = "") {
  if (typeof value === "number") return value;
  const text = String(value).trim();
  if (!text) return 0;
  if (text.includes(",") && text.includes(".")) {
    return Number(text.replace(/\./g, "").replace(",", "."));
  }
  return Number(text.replace(",", "."));
}

function buildInitials(text = "") {
  return String(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0]?.toLowerCase() || "")
    .join("");
}

function normalizeText(text = "") {
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function matchesWordPrefix(name = "", query = "") {
  const q = normalizeText(query);
  if (!q) return true;
  return normalizeText(name).startsWith(q);
}

function getImageCrop(crop = {}) {
  return {
    x: Number(crop.x ?? 50),
    y: Number(crop.y ?? 50),
    zoom: Number(crop.zoom ?? 1),
  };
}

function ProductPhoto({ src, alt, crop, className = "" }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={`product-photo-frame product-photo-placeholder ${className}`} aria-label={`${alt || "Produto"} sem foto`}>
        <span>🍽️</span>
      </span>
    );
  }
  const safeCrop = getImageCrop(crop);
  return (
    <span className={`product-photo-frame ${className}`}>
      <img
        src={src}
        alt={alt}
        style={{
          objectPosition: `${safeCrop.x}% ${safeCrop.y}%`,
          transform: `scale(${safeCrop.zoom})`,
        }}
        onError={() => setFailed(true)}
      />
    </span>
  );
}

function App() {
  const path = window.location.pathname;
  const isCustomerRoute = path.startsWith("/cliente");
  const isTeamRoute = path.startsWith("/equipe");
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));

  function handleLogin(auth) {
    localStorage.setItem("token", auth.access_token);
    localStorage.setItem("user", JSON.stringify(auth.user));
    setToken(auth.access_token);
    setUser(auth.user);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  }

  if (isCustomerRoute) return <CustomerMenu />;
  if (!isTeamRoute) return <QrLanding />;

  if (!token || !user) return <Login onLogin={handleLogin} />;

  return <Workspace token={token} user={user} onLogout={logout} />;
}

function QrLanding() {
  const [tableId, setTableId] = useState("mesa_2");
  const appHost = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
  const customerUrl = `http://${appHost}:5173/cliente?mesa=${tableId}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(customerUrl)}`;

  return (
    <main className="qr-shell">
      <section className="qr-card">
        <h1>Viva Massa Cantina</h1>
        <p>Escaneie o QR Code da mesa para abrir o cardapio, preencher seus dados e fazer o pedido.</p>
        <label className="qr-label">
          Mesa demo
          <select value={tableId} onChange={(event) => setTableId(event.target.value)}>
            <option value="mesa_1">Mesa 1</option>
            <option value="mesa_2">Mesa 2</option>
            <option value="mesa_3">Mesa 3</option>
            <option value="mesa_4">Mesa 4</option>
            <option value="mesa_5">Mesa 5</option>
            <option value="mesa_6">Mesa 6</option>
            <option value="mesa_7">Mesa 7</option>
            <option value="mesa_8">Mesa 8</option>
            <option value="mesa_9">Mesa 9</option>
          </select>
        </label>
        <img className="qr-image" src={qrUrl} alt={`QR Code ${tableId}`} />
        <a className="primary" href={customerUrl}>Abrir cardapio desta mesa</a>
        <a className="qr-team-link" href="/equipe">Acesso da equipe</a>
      </section>
    </main>
  );
}

function CustomerMenu() {
  const categoryStyles = {
    Entradas: "cat-entradas",
    Acompanhamentos: "cat-acompanhamentos",
    "Pratos Principais": "cat-principais",
    Bebidas: "cat-bebidas",
    Sobremesas: "cat-sobremesas",
  };
  const tableId = new URLSearchParams(window.location.search).get("mesa") || "mesa_2";
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customer, setCustomer] = useState(() => JSON.parse(sessionStorage.getItem("customer") || "null"));
  const [lead, setLead] = useState({ name: "", whatsapp: "" });
  const [cart, setCart] = useState({});
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [notice, setNotice] = useState("");
  const [recentlyAdded, setRecentlyAdded] = useState("");
  const [isSendingOrder, setIsSendingOrder] = useState(false);
  const [isCallingWaiter, setIsCallingWaiter] = useState(false);
  const [lastCustomerAction, setLastCustomerAction] = useState("");
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [activeWaiterCallEventId, setActiveWaiterCallEventId] = useState(null);
  const [hasPendingWaiterCall, setHasPendingWaiterCall] = useState(false);
  const [cartCleared, setCartCleared] = useState(false);
  const [orderSent, setOrderSent] = useState(false);
  const [cartMinimized, setCartMinimized] = useState(false);

  function logoutCustomer() {
    sessionStorage.removeItem("customer");
    window.location.href = "/";
  }

  async function loadCustomerData() {
    const [restaurantData, menuData, orderData, waiterCallStatus] = await Promise.all([
      api("/public/restaurant"),
      api("/public/menu"),
      api(`/public/tables/${tableId}/orders`),
      api(`/public/tables/${tableId}/waiter-call-status`).catch(() => null),
    ]);
    setRestaurant(restaurantData);
    setMenu(menuData);
    setOrders(orderData);
    if (
      waiterCallStatus &&
      hasPendingWaiterCall &&
      activeWaiterCallEventId &&
      waiterCallStatus.last_acknowledged_event_id === activeWaiterCallEventId
    ) {
      setNotice("Garcom a caminho da sua mesa.");
      setLastCustomerAction("Garcom a caminho da sua mesa.");
      setHasPendingWaiterCall(false);
    }
  }

  useEffect(() => {
    loadCustomerData();
    const timer = setInterval(loadCustomerData, 3500);
    return () => clearInterval(timer);
  }, [tableId, activeWaiterCallEventId, hasPendingWaiterCall]);

  async function registerLead(event) {
    event.preventDefault();
    const created = await api("/crm/leads", {
      method: "POST",
      body: JSON.stringify({ name: lead.name, whatsapp: lead.whatsapp, table_id: tableId, loyalty_opt_in: true }),
    });
    sessionStorage.setItem("customer", JSON.stringify(created));
    setCustomer(created);
    setNotice("Cadastro concluido. Seu desconto de 5% foi ativado.");
  }

  function addToCart(item) {
    setCart({
      ...cart,
      [item.id]: {
        menu_item_id: item.id,
        name: item.name,
        price: item.price,
        quantity: (cart[item.id]?.quantity || 0) + 1,
      },
    });
    setRecentlyAdded(item.id);
    setTimeout(() => setRecentlyAdded(""), 320);
    setCartCleared(false);
    setOrderSent(false);
  }

  function removeFromCart(itemId) {
    const next = { ...cart };
    delete next[itemId];
    setCart(next);
    setCartCleared(false);
  }

  function changeQuantity(item, delta) {
    const current = cart[item.id];
    const currentQuantity = current?.quantity || 0;
    const nextQuantity = currentQuantity + delta;

    if (nextQuantity <= 0) {
      removeFromCart(item.id);
      return;
    }

    setCart({
      ...cart,
      [item.id]: {
        menu_item_id: item.id,
        name: item.name,
        price: item.price,
        quantity: nextQuantity,
      },
    });
  }

  function clearCart() {
    setCart({});
    setCartCleared(true);
    setNotice("Carrinho limpo com sucesso.");
    setLastCustomerAction("Itens removidos do carrinho.");
  }

  function updateCartNotes(itemId, notes) {
    setCart({
      ...cart,
      [itemId]: {
        ...cart[itemId],
        notes,
      },
    });
  }

  async function submitOrder() {
    const items = Object.values(cart).map(({ menu_item_id, quantity, notes }) => ({ menu_item_id, quantity, notes: notes || null }));
    if (!items.length) {
      setNotice("Escolha pelo menos um produto.");
      return;
    }
    try {
      setIsSendingOrder(true);
      await api("/public/orders", {
        method: "POST",
        body: JSON.stringify({ table_id: tableId, customer_id: customer.id, items }),
      });
      setCart({});
      setOrderSent(true);
      setNotice("Pedido enviado para a cozinha com sucesso.");
      setLastCustomerAction("Pedido enviado para a cozinha. A equipe ja esta preparando.");
      await loadCustomerData();
    } catch (error) {
      const message = error.message || "Nao foi possivel enviar o pedido.";
      setNotice(message);
      setLastCustomerAction(message);
    } finally {
      setIsSendingOrder(false);
    }
  }

  async function callWaiter() {
    if (!customer?.id) {
      setNotice("Identifique-se para chamar o garcom.");
      return;
    }
    try {
      setIsCallingWaiter(true);
      const callResult = await api("/public/waiter-call", {
        method: "POST",
        body: JSON.stringify({ table_id: tableId, customer_id: customer.id, reason: "chamado_mesa" }),
      });
      setActiveWaiterCallEventId(callResult?.event?.id || null);
      setHasPendingWaiterCall(true);
      setWaiterCalled(true);
      setNotice("Garcom chamado. Em instantes ele ira ate sua mesa.");
      setLastCustomerAction("Garcom notificado com sucesso. Ele logo aparecera na sua mesa.");
    } catch (error) {
      setNotice(error.message || "Nao foi possivel chamar o garcom.");
    } finally {
      setIsCallingWaiter(false);
    }
  }

  const categories = ["Todas", ...new Set(menu.map((item) => item.category))];
  const filteredMenu = menu.filter((item) => {
    const byName = matchesWordPrefix(item.name, query);
    const byCategory = category === "Todas" || item.category === category;
    return byName && byCategory;
  });
  const categoryOrder = ["Entradas", "Acompanhamentos", "Pratos Principais", "Bebidas", "Sobremesas"];
  const knownGroups = categoryOrder
    .map((categoryName) => ({
      categoryName,
      items: filteredMenu.filter((item) => item.category === categoryName),
    }))
    .filter((group) => group.items.length > 0);
  const extraCategories = [...new Set(filteredMenu.map((item) => item.category))]
    .filter((categoryName) => !categoryOrder.includes(categoryName))
    .map((categoryName) => ({
      categoryName,
      items: filteredMenu.filter((item) => item.category === categoryName),
    }));
  const groupedMenu = [...knownGroups, ...extraCategories];
  const subtotal = Object.values(cart).reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal * 0.05;
  const cartItemsCount = Object.values(cart).reduce((sum, item) => sum + item.quantity, 0);
  const canSendOrder = cartItemsCount > 0 && !orderSent;

  return (
    <main className="customer-shell">
      <header className="customer-header">
        <div className="sidebar-header">
          <span>Mesa {tableId.replace("mesa_", "")}</span>
          <h1>{restaurant?.name || "Cardapio digital"}</h1>
        </div>
        <button type="button" className="customer-header-exit" onClick={logoutCustomer}>
          Sair
        </button>
      </header>

      {notice && <div className="notice">{notice}</div>}

      {!customer ? (
        <section className="customer-offer">
          <h2>Ganhe 5% de desconto hoje</h2>
          <p>{restaurant?.loyalty_offer}</p>
          <form onSubmit={registerLead} className="form-stack">
            <input required placeholder="Seu nome" value={lead.name} onChange={(event) => setLead({ ...lead, name: event.target.value })} />
            <input required placeholder="WhatsApp com DDD" value={lead.whatsapp} onChange={(event) => setLead({ ...lead, whatsapp: event.target.value })} />
            <button className="primary" type="submit">Ativar desconto e ver cardapio</button>
          </form>
        </section>
      ) : (
        <div className="customer-grid">
          <section className="customer-discount-banner">
            <strong>Ola, {customer?.name || "cliente"}.</strong>
            <span>Seu cupom de 5% sera aplicado no valor total ao finalizar o pedido.</span>
          </section>

          <section className="panel">
            <div className="customer-menu-hero">
              <div>
                <span>Cardapio digital</span>
                <h3>Escolha seus pratos favoritos</h3>
                <p>Itens separados por categoria com imagens, descricao e personalizacao do pedido.</p>
              </div>
            </div>
            <div className="customer-menu-toolbar">
              <input placeholder="Buscar prato, bebida ou sobremesa" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <div className="category-pills" role="tablist" aria-label="Categorias do cardapio">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`category-pill ${category === item ? "active" : ""}`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="menu-groups">
              {groupedMenu.map((group) => (
                <section className={`menu-group ${categoryStyles[group.categoryName] || ""}`} key={group.categoryName}>
                  <div className="menu-group-header">
                    <h4>{group.categoryName}</h4>
                    <span>{group.items.length} opcoes</span>
                  </div>
                  <div className="menu-list">
                    {group.items.map((item) => (
                      <article className="menu-item" key={item.id}>
                        <ProductPhoto src={item.image_url} alt={item.name} crop={item.image_crop} className="menu-photo" />
                          <div className="menu-item-content">
                            <strong>{item.name}</strong>
                            <p>{item.description || "Prato preparado na casa com ingredientes frescos."}</p>
                            <div className="menu-item-footer">
                            <span className="menu-price">{money(item.price)}</span>
                            <div className="menu-actions">
                              {cart[item.id] ? (
                                <>
                                  <div className="qty-control">
                                    <button className="qty-btn" onClick={() => changeQuantity(item, -1)}>-</button>
                                    <span>{cart[item.id].quantity}</span>
                                    <button className="qty-btn" onClick={() => changeQuantity(item, 1)}>+</button>
                                  </div>
                                  <button className="danger-btn" onClick={() => removeFromCart(item.id)}>
                                    Remover
                                  </button>
                                </>
                              ) : (
                                <button
                                  className={`secondary add-btn ${recentlyAdded === item.id ? "added" : ""}`}
                                  onClick={() => addToCart(item)}
                                >
                                  {recentlyAdded === item.id ? "Adicionado" : "Adicionar"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
              {!groupedMenu.length && <p className="empty">Nenhum item encontrado com esse filtro.</p>}
            </div>
          </section>

          <section className="panel">
            <h3>Seu pedido</h3>
            <div className="list slim">
              {Object.values(cart).map((item) => (
                <article className="list-card" key={item.menu_item_id}>
                  <div className="cart-line">
                    <strong>{item.quantity}x {item.name}</strong>
                    <p>{money(item.price * item.quantity)}</p>
                    <textarea
                      placeholder="Observacoes deste item (sem cebola, ponto da carne, etc.)"
                      value={item.notes || ""}
                      onChange={(event) => updateCartNotes(item.menu_item_id, event.target.value)}
                    />
                  </div>
                </article>
              ))}
              {!Object.keys(cart).length && <p className="empty">Nenhum item selecionado.</p>}
            </div>
            <div className="customer-total">
              <span>Subtotal {money(subtotal)}</span>
              <span>Cupom fidelidade (5%) {money(discount)}</span>
              <strong>Total com cupom {money(subtotal - discount)}</strong>
            </div>
            {canSendOrder && (
              <button className="primary inline-send-order-btn" onClick={submitOrder} disabled={isSendingOrder}>
                {isSendingOrder ? "Enviando..." : "Enviar para cozinha"}
              </button>
            )}
            {lastCustomerAction && <p className="customer-action-status">{lastCustomerAction}</p>}

            <h3>Pedidos da mesa</h3>
            <div className="list slim">
              {orders.map((order) => (
                <article className="list-card" key={order.id}>
                  <div>
                    <strong>{order.id} - {order.status}</strong>
                    <p>{order.items.map((item) => `${item.quantity}x ${item.name}`).join(", ")}</p>
                  </div>
                  <span>{money(order.total)}</span>
                </article>
              ))}
              {!orders.length && <p className="empty">Nenhum pedido enviado ainda.</p>}
            </div>
          </section>
        </div>
      )}

      {customer && (
        <aside className={`customer-cart-sticky ${cartMinimized ? "is-minimized" : ""}`}>
          <button
            className="cart-drag-handle"
            type="button"
            aria-label={cartMinimized ? "Expandir carrinho" : "Minimizar carrinho"}
            onClick={() => setCartMinimized((prev) => !prev)}
          />
          <div className="customer-cart-sticky-head">
            <div className="customer-cart-sticky-info">
              <strong>Carrinho</strong>
              <span>{cartItemsCount} item(ns) - Total {money(subtotal - discount)}</span>
            </div>
          </div>
          {!cartMinimized && (
            <>
              {!orderSent ? (
                <div className="customer-cart-sticky-actions">
                  <div className="waiter-call-slot">
                    {waiterCalled && <div className="status-pill">Garcom notificado</div>}
                    <button
                      className={`secondary action-btn ${isCallingWaiter ? "is-loading" : ""} ${waiterCalled ? "is-called" : ""}`}
                      onClick={callWaiter}
                      disabled={isCallingWaiter}
                    >
                      {isCallingWaiter ? "Chamando..." : waiterCalled ? "Chamar novamente" : "Chamar garcom"}
                    </button>
                  </div>
                  <button className="secondary" onClick={clearCart} disabled={!cartItemsCount}>Remover</button>
                  <button className="primary send-btn" onClick={submitOrder} disabled={!cartItemsCount || isSendingOrder}>
                    {isSendingOrder ? "Enviando..." : "Enviar para cozinha"}
                  </button>
                </div>
              ) : (
                <div className="customer-action-result">
                  <strong>Status</strong>
                  <span>Pedido enviado para a cozinha. A equipe ja esta preparando.</span>
                </div>
              )}
              {cartCleared && !cartItemsCount && !orderSent && <div className="status-pill neutral">Carrinho limpo</div>}
            </>
          )}
        </aside>
      )}
    </main>
  );
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("admin@vivamassa.com");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const auth = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onLogin(auth);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div className="brand-mark">
          <Utensils size={26} />
        </div>
        <h1>Restaurantos</h1>
        <p>Operacao SaaS multi-perfil para restaurante demo.</p>

        <form onSubmit={submit} className="form-stack">
          <label>
            Login
            <input value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Senha
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="primary" type="submit">
            <ShieldCheck size={17} /> Entrar
          </button>
        </form>

        <div className="demo-grid">
          {demoLogins.map(([demoEmail, demoPassword, label]) => (
            <button
              key={demoEmail}
              type="button"
              onClick={() => {
                setEmail(demoEmail);
                setPassword(demoPassword);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

function Workspace({ token, user, onLogout }) {
  const [state, setState] = useState({
    tenant: null,
    tables: [],
    menu: [],
    orders: [],
    inventory: [],
    critical: [],
    customers: [],
    events: [],
    users: [],
    payments: [],
    waiterCalls: [],
    suppliers: [],
  });
  const [active, setActive] = useState(user.role === "admin" ? "gestao" : "operacao");
  const [notice, setNotice] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const canManage = ["admin", "gerente"].includes(user.role);
  const canReadInventory = ["admin", "gerente", "garcom"].includes(user.role);
  const canCheckout = ["admin", "gerente", "caixa"].includes(user.role);
  const canKitchen = ["admin", "gerente", "garcom"].includes(user.role);
  const readyOrdersForWaiter = user.role === "garcom" ? state.orders.filter((order) => order.status === "ready") : [];
  const waiterAlertCount = user.role === "garcom" ? state.waiterCalls.length + readyOrdersForWaiter.length : 0;
  const [isWaiterAlertsOpen, setIsWaiterAlertsOpen] = useState(false);
  const waiterCallsInitializedRef = useRef(false);
  const previousWaiterCallsRef = useRef([]);
  const readyOrdersInitializedRef = useRef(false);
  const previousReadyOrdersRef = useRef([]);
  const noticeTimerRef = useRef(null);

  function showNotice(message) {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    setNotice(message);
    if (message) {
      noticeTimerRef.current = setTimeout(() => {
        setNotice("");
        noticeTimerRef.current = null;
      }, 4000);
    }
  }

  async function load(silent = false) {
    if (!silent) setIsRefreshing(true);
    try {
      const common = [
        api("/tenants/me", {}, token),
        api("/tables", {}, token),
        api("/menu", {}, token),
        api("/orders", {}, token),
      ];
      const inventoryReq = canReadInventory ? [api("/inventory", {}, token).catch(() => [])] : [];
      const criticalReq = canManage ? [api("/inventory/critical", {}, token).catch(() => [])] : [];
      const crmCustomersReq = canManage ? [api("/crm/customers", {}, token).catch(() => [])] : [];
      const crmEventsReq = canManage ? [api("/crm/events", {}, token).catch(() => [])] : [];
      const usersReq = canManage ? [api("/users", {}, token).catch(() => [])] : [];
      const suppliersReq = canManage ? [api("/inventory/suppliers", {}, token).catch(() => [])] : [];
      const paymentsReq = [api("/orders/payments", {}, token).catch(() => [])];
      const waiterCallsReq = user.role === "garcom" ? [api("/public/waiter-calls").catch(() => [])] : [];

      const result = await Promise.all([
        ...common,
        ...inventoryReq,
        ...criticalReq,
        ...crmCustomersReq,
        ...crmEventsReq,
        ...usersReq,
        ...suppliersReq,
        ...paymentsReq,
        ...waiterCallsReq,
      ]);

      let idx = common.length;
      const inventoryData = canReadInventory ? (result[idx++] || []) : [];
      const criticalData = canManage ? (result[idx++] || []) : [];
      const customersData = canManage ? (result[idx++] || []) : [];
      const eventsData = canManage ? (result[idx++] || []) : [];
      const usersData = canManage ? (result[idx++] || []) : [];
      const suppliersData = canManage ? (result[idx++] || []) : [];
      const paymentsData = result[idx++] || [];
      const waiterCallsData = user.role === "garcom" ? (result[idx++] || []) : [];

      setState({
        tenant: result[0],
        tables: result[1],
        menu: result[2],
        orders: result[3],
        inventory: inventoryData,
        critical: criticalData,
        customers: customersData,
        events: eventsData,
        users: usersData,
        payments: paymentsData,
        waiterCalls: waiterCallsData,
        suppliers: suppliersData,
      });
    } catch (err) {
      if (err?.status === 401) {
        onLogout();
        return;
      }
      showNotice(err?.message || "Falha ao carregar dados da operacao.");
    } finally {
      if (!silent) {
        setTimeout(() => setIsRefreshing(false), 450);
      }
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 3500);
    return () => {
      clearInterval(timer);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [token, user.role]);

  useEffect(() => {
    if (user.role !== "garcom") return;

    const currentCalls = state.waiterCalls || [];
    if (currentCalls.length > 0) {
      setIsWaiterAlertsOpen(true);
      setActive("operacao");
    }
    if (!waiterCallsInitializedRef.current) {
      waiterCallsInitializedRef.current = true;
      previousWaiterCallsRef.current = currentCalls;
      if (currentCalls.length > 0) {
        const latestExisting = currentCalls[0];
        const tableNumber = latestExisting?.payload?.table_id?.replace("mesa_", "") || "?";
        showNotice(`Solicitacao pendente: Mesa ${tableNumber} chamou o garcom.`);
      }
      return;
    }

    const previousIds = new Set((previousWaiterCallsRef.current || []).map((call) => call.id));
    const newCalls = currentCalls.filter((call) => !previousIds.has(call.id));
    if (newCalls.length > 0) {
      const latest = newCalls[0];
      const tableNumber = latest?.payload?.table_id?.replace("mesa_", "") || "?";
      showNotice(`Nova solicitacao: Mesa ${tableNumber} chamou o garcom.`);
      setIsWaiterAlertsOpen(true);
      setActive("operacao");
    }
    previousWaiterCallsRef.current = currentCalls;
  }, [state.waiterCalls, user.role]);

  useEffect(() => {
    if (user.role !== "garcom") return;

    const readyOrders = (state.orders || []).filter((order) => order.status === "ready");
    if (!readyOrdersInitializedRef.current) {
      readyOrdersInitializedRef.current = true;
      previousReadyOrdersRef.current = readyOrders;
      return;
    }

    const previousIds = new Set((previousReadyOrdersRef.current || []).map((order) => order.id));
    const newReadyOrders = readyOrders.filter((order) => !previousIds.has(order.id));
    if (newReadyOrders.length > 0) {
      const latest = newReadyOrders[0];
      const tableNumber = latest?.table_id?.replace("mesa_", "") || "?";
      showNotice(`Pedido da Mesa ${tableNumber} esta pronto para recolher e entregar.`);
      setActive("operacao");
    }
    previousReadyOrdersRef.current = readyOrders;
  }, [state.orders, user.role]);

  async function runAction(action, success) {
    try {
      await action();
      showNotice(success);
      await load();
      return true;
    } catch (err) {
      showNotice(err.message);
      return false;
    }
  }

  function acknowledgeWaiterCall(eventId) {
    setState((prev) => ({
      ...prev,
      waiterCalls: prev.waiterCalls.filter((call) => call.id !== eventId),
    }));
    return runAction(
      () => api(`/public/waiter-calls/${eventId}/ack`, { method: "POST" }, token),
      "Chamado da mesa marcado como atendido.",
    );
  }

  function markReadyOrderDelivered(orderId) {
    return runAction(
      () => api(`/orders/${orderId}/status?status=delivered`, { method: "POST" }, token),
      "Pedido marcado como entregue ao cliente.",
    );
  }

  const tabs = useMemo(() => {
    if (user.role === "admin") {
      return [
        { id: "gestao", label: "Gestao", icon: Boxes },
        { id: "produtos", label: "Produtos", icon: ShoppingBag },
        { id: "fornecedores", label: "Fornecedores", icon: Boxes },
        { id: "clientes", label: "Clientes CRM", icon: MessageCircle },
        { id: "usuarios", label: "Usuarios", icon: Users },
      ];
    }
    const base = [{ id: "operacao", label: "Operacao", icon: ClipboardList }];
    if (canKitchen) base.push({ id: "cozinha", label: "Cozinha", icon: ChefHat });
    if (canCheckout) base.push({ id: "caixa", label: "Caixa", icon: BadgeDollarSign });
    if (canManage) {
      base.push({ id: "gestao", label: "Gestao", icon: Boxes });
      base.push({ id: "cadastros", label: "Cadastros", icon: Users });
    }
    return base;
  }, [canManage, canCheckout, canKitchen, user.role]);

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === active)) {
      setActive(tabs[0]?.id || "gestao");
    }
  }, [tabs, active]);

  return (
    <main className={`app-shell role-${user.role} ${isSidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <aside className="sidebar">
        <div>
          <div className="sidebar-title">
            <div className="sidebar-brand-main">
              <Utensils size={22} />
              <span>Restaurantos</span>
            </div>
            {user.role === "admin" && (
              <button
                className="sidebar-collapse-btn"
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                aria-label={isSidebarCollapsed ? "Expandir menu lateral" : "Minimizar menu lateral"}
                title={isSidebarCollapsed ? "Expandir menu" : "Minimizar menu"}
              >
                {isSidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </button>
            )}
          </div>
          <p>{state.tenant?.name || "Carregando restaurante"}</p>
          {user.role === "admin" && (
            <div className="sidebar-user-card">
              <span>Logado como</span>
              <strong>{user.name}</strong>
              <small>{roleLabels[user.role]} - {user.email}</small>
            </div>
          )}
          {user.role === "garcom" && (
            <div className="waiter-alert-box sidebar-alert-box">
              <button
                className={`waiter-alert-emoji-btn ${waiterAlertCount > 0 ? "is-active" : ""}`}
                onClick={() => setIsWaiterAlertsOpen((prev) => !prev)}
                aria-label="Notificacoes de chamado"
              >
                🔔
              </button>
              {isWaiterAlertsOpen && (
                <div className="waiter-alert-popover sidebar-alert-popover">
                  <h4>Notificacoes da equipe</h4>
                  <div className="list">
                    {state.waiterCalls.map((call) => (
                      <article key={call.id} className="list-card">
                        <div>
                          <strong>Mesa {call.payload.table_id.replace("mesa_", "")}</strong>
                          <p>Cliente chamou o garcom</p>
                        </div>
                        <button className="secondary" onClick={() => acknowledgeWaiterCall(call.id)}>
                          Atender
                        </button>
                      </article>
                    ))}
                    {readyOrdersForWaiter.map((order) => (
                      <article key={`ready-alert-${order.id}`} className="list-card">
                        <div>
                          <strong>Mesa {order.table_id.replace("mesa_", "")}</strong>
                          <p>Pedido pronto para entrega</p>
                        </div>
                        <button className="secondary" onClick={() => markReadyOrderDelivered(order.id)}>
                          Entregue
                        </button>
                      </article>
                    ))}
                    {!state.waiterCalls.length && !readyOrdersForWaiter.length && (
                      <p className="empty">Nenhuma notificacao pendente no momento.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <nav>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} className={active === tab.id ? "active" : ""} onClick={() => setActive(tab.id)}>
                <span className="nav-tab-content">
                  <span className="nav-tab-left">
                    <Icon size={18} /> <span className="nav-label">{tab.label}</span>
                  </span>
                  {tab.id === "operacao" && waiterAlertCount > 0 && (
                    <span className="nav-alert-emoji" title={`${waiterAlertCount} chamado(s) pendente(s)`}>
                      🔔 {waiterAlertCount}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>
        <button className="ghost header-refresh-btn" onClick={onLogout}>
          <LogOut size={17} /> <span className="refresh-label">Sair</span>
        </button>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <h2>{state.tenant?.name}</h2>
            <span>
              {user.name} - {roleLabels[user.role]}
            </span>
          </div>
          <div className="permission-strip">
            <span className="pill">Perfil: {roleLabels[user.role]}</span>
            {canManage && <span className="pill">Gestao liberada</span>}
            {canCheckout && <span className="pill">Caixa liberado</span>}
          </div>
          {user.role !== "garcom" && (
          <div className="topbar-actions">
            {user.role === "garcom" && (
              <div className="waiter-alert-box legacy-hidden">
                <button className="secondary waiter-alert-btn" onClick={() => setIsWaiterAlertsOpen((prev) => !prev)}>
                  🔔 {waiterAlertCount}
                </button>
                
              </div>
            )}
            <button className="secondary" onClick={() => load()}>
              <RefreshCw size={16} /> Atualizar
            </button>
          </div>
          )}
        </header>

        {notice && <div className="notice">{notice}</div>}

        {active === "operacao" && (
          <Operation
            state={state}
            token={token}
            user={user}
            runAction={runAction}
            refresh={load}
            notify={showNotice}
          />
        )}
        {active === "cozinha" && <KitchenTvScreen state={state} token={token} runAction={runAction} />}
        {active === "caixa" && <Cashier state={state} token={token} runAction={runAction} />}
        {active === "gestao" && <Management state={state} />}
        {active === "cadastros" && <Registrations state={state} token={token} runAction={runAction} section="cadastros" />}
        {["produtos", "fornecedores", "clientes", "usuarios"].includes(active) && (
          <Registrations state={state} token={token} runAction={runAction} section={active} />
        )}
      </section>
    </main>
  );
}

function Operation({ state, token, runAction, refresh, notify }) {
  const [tableId, setTableId] = useState("mesa_2");
  const [itemId, setItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [comandaNotes, setComandaNotes] = useState("");
  const [customItemName, setCustomItemName] = useState("");
  const [customItemPrice, setCustomItemPrice] = useState("");
  const [draftItems, setDraftItems] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("todas");
  const [checkoutTableId, setCheckoutTableId] = useState("mesa_1");
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("pix");
  const [receivedAmount, setReceivedAmount] = useState("");
  const [checkoutDiscountEnabled, setCheckoutDiscountEnabled] = useState(false);
  const [checkoutDiscountPercent, setCheckoutDiscountPercent] = useState(0);
  const [checkoutServiceEnabled, setCheckoutServiceEnabled] = useState(false);
  const [checkoutServicePercent, setCheckoutServicePercent] = useState(10);
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitPayers, setSplitPayers] = useState([]);
  const [selectedSplitPayerId, setSelectedSplitPayerId] = useState(null);
  const [splitCustomAmount, setSplitCustomAmount] = useState("");
  const [splitInlineStatus, setSplitInlineStatus] = useState("");
  const [paymentReviewMode, setPaymentReviewMode] = useState(false);
  const [creditInstallments, setCreditInstallments] = useState(1);
  const [pixReferenceCode, setPixReferenceCode] = useState("");
  const [tableActionTarget, setTableActionTarget] = useState(null);
  const [isComandaOpen, setIsComandaOpen] = useState(false);
  const [isComandaCollapsed, setIsComandaCollapsed] = useState(false);
  const [isPaymentCollapsed, setIsPaymentCollapsed] = useState(false);
  const [draftByTable, setDraftByTable] = useState({});
  const [minimizedTables, setMinimizedTables] = useState({});
  const [stockConflictMessage, setStockConflictMessage] = useState("");
  const [stockConflictCanProceed, setStockConflictCanProceed] = useState(false);
  const [isForcingOrder, setIsForcingOrder] = useState(false);
  const [stockConflictIgnored, setStockConflictIgnored] = useState(false);
  const [cancelConfirmArmed, setCancelConfirmArmed] = useState(false);
  const stockConflictOverrideRef = useRef(false);
  const categories = ["todas", ...new Set(state.menu.map((item) => item.category))];
  const currentTableOpenOrders = state.orders.filter(
    (order) => order.table_id === tableId && !["paid", "cancelled"].includes(order.status),
  );
  const selectedTableOpenOrders = state.orders.filter((order) => order.table_id === checkoutTableId && !["paid", "cancelled"].includes(order.status));
  const hasOpenOrderForSelectedTable = state.orders.some(
    (order) => order.table_id === tableId && !["paid", "cancelled"].includes(order.status),
  );
  const openOrderTableIds = useMemo(
    () => new Set(state.orders.filter((order) => !["paid", "cancelled"].includes(order.status)).map((order) => order.table_id)),
    [state.orders],
  );
  const pendingWaiterCallTableIds = useMemo(
    () => new Set((state.waiterCalls || []).map((call) => call?.payload?.table_id).filter(Boolean)),
    [state.waiterCalls],
  );
  const readyOrderTableIds = useMemo(
    () => new Set((state.orders || []).filter((order) => order.status === "ready").map((order) => order.table_id)),
    [state.orders],
  );
  function resolveTableStatus(table) {
    return openOrderTableIds.has(table.id) ? "occupied" : "available";
  }
  function getTableVisualClass(table) {
    if (pendingWaiterCallTableIds.has(table.id)) return "is-calling";
    if (readyOrderTableIds.has(table.id)) return "is-ready";
    if (minimizedTables[table.id]) return "is-minimized";
    return resolveTableStatus(table) === "available" ? "available" : "busy";
  }
  const selectedTableItems = selectedTableOpenOrders.flatMap((order) => order.items || []);
  const selectedTableSubtotal = selectedTableOpenOrders.reduce(
    (sum, order) => sum + (order.subtotal ?? order.total ?? 0),
    0,
  );
  const selectedTableDiscount = selectedTableOpenOrders.reduce(
    (sum, order) => sum + (order.discount ?? 0),
    0,
  );
  const selectedTableTotal = selectedTableOpenOrders.reduce((sum, order) => sum + order.total, 0);
  const checkoutDiscountValue = checkoutDiscountEnabled ? (selectedTableTotal * (Number(checkoutDiscountPercent) || 0)) / 100 : 0;
  const checkoutServiceValue = checkoutServiceEnabled ? (selectedTableTotal * (Number(checkoutServicePercent) || 0)) / 100 : 0;
  const checkoutFinalTotal = Math.max(0, selectedTableTotal - checkoutDiscountValue + checkoutServiceValue);
  const splitPeopleCount = Math.max(splitPayers.length, 1);
  const splitPerPerson = splitEnabled ? checkoutFinalTotal / splitPeopleCount : 0;
  const splitPaidTotal = splitPayers.reduce((sum, payer) => sum + (payer.status === "paid" ? Number(payer.paidAmount || 0) : 0), 0);
  const splitRemainingTotal = Math.max(checkoutFinalTotal - splitPaidTotal, 0);
  const splitAllPaid = splitEnabled && splitPayers.length > 0 && splitRemainingTotal <= 0.009;
  const reviewPaymentAmount = paymentMethod === "cash" ? parseCurrencyBRLInput(receivedAmount) : checkoutFinalTotal;
  const reviewPaidTotal = splitEnabled ? splitPaidTotal : Math.min(reviewPaymentAmount, checkoutFinalTotal);
  const reviewRemainingTotal = splitEnabled ? splitRemainingTotal : Math.max(checkoutFinalTotal - reviewPaidTotal, 0);
  const reviewChangeTotal = !splitEnabled && paymentMethod === "cash" ? Math.max(reviewPaymentAmount - checkoutFinalTotal, 0) : 0;
  const hasSubtotalDiff = Math.abs(Number(selectedTableSubtotal || 0) - Number(selectedTableTotal || 0)) > 0.009;
  const draftTotal = draftItems.reduce((sum, item) => {
    const unitPrice = item.custom_unit_price
      ? Number(item.custom_unit_price)
      : Number(state.menu.find((menuItem) => menuItem.id === item.menu_item_id)?.price || 0);
    return sum + unitPrice * Number(item.quantity || 0);
  }, 0);
  const existingSubtotal = currentTableOpenOrders.reduce((sum, order) => sum + (order.subtotal ?? order.total ?? 0), 0);
  const effectiveSubtotal = existingSubtotal + draftTotal;
  const filteredMenu = state.menu.filter((item) => {
    const matchesText = matchesWordPrefix(item.name, query);
    const matchesCategory = category === "todas" || item.category === category;
    return matchesText && matchesCategory;
  });
  const normalizedQuery = normalizeText(query);
  const isSearchingOutro = normalizedQuery.startsWith("outro");
  const shouldShowQuickProductList = query.trim().length > 0 || category !== "todas";
  const favoriteMenuItems = state.menu.filter((item) => item.active !== false).slice(0, 12);

  useEffect(() => {
    if (!splitEnabled) return;
    if (!selectedSplitPayerId || !splitPayers.some((payer) => payer.id === selectedSplitPayerId)) {
      const nextPending = splitPayers.find((payer) => payer.status === "pending");
      setSelectedSplitPayerId(nextPending?.id || splitPayers[0]?.id || null);
    }
  }, [splitEnabled, splitPayers, selectedSplitPayerId]);

  useEffect(() => {
    if (paymentMethod !== "pix" || !checkoutReady) return;
    setPixReferenceCode(`PIX-${checkoutTableId.replace("mesa_", "")}-${Date.now().toString().slice(-6)}`);
  }, [paymentMethod, checkoutTableId, checkoutReady]);

  async function removeExistingItem(orderId, lineIdOrIdx) {
    const success = await runAction(
      () => api(`/orders/${orderId}/items/${lineIdOrIdx}`, { method: "DELETE" }, token),
      "Item removido da comanda.",
    );
    if (success) refresh();
  }

  async function updateExistingItem(orderId, lineIdOrIdx, { notes, quantity }) {
    const payload = {};
    if (notes !== undefined) payload.notes = notes;
    if (quantity !== undefined) payload.quantity = quantity;
    const success = await runAction(
      () =>
        api(
          `/orders/${orderId}/items/${lineIdOrIdx}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          },
          token,
        ),
      "Comanda atualizada.",
    );
    if (success) refresh();
  }

  useEffect(() => {
    if (!state.tables.length) return;
    if (!state.tables.some((table) => table.id === tableId)) {
      setTableId(state.tables[0].id);
    }
  }, [state.tables, tableId]);

  useEffect(() => {
    const saved = draftByTable[tableId];
    if (!saved) {
      setDraftItems([]);
      setComandaNotes("");
      setQuantity(1);
      setQuery("");
      setCategory("todas");
      setStockConflictMessage("");
      setStockConflictCanProceed(false);
      setStockConflictIgnored(false);
      stockConflictOverrideRef.current = false;
      return;
    }
    setDraftItems(saved.draftItems || []);
    setComandaNotes(saved.comandaNotes || "");
    setQuantity(saved.quantity || 1);
    setQuery(saved.query || "");
    setCategory(saved.category || "todas");
  }, [tableId, draftByTable]);

  useEffect(() => {
    if (!state.tables.length) return;
    if (!state.tables.some((table) => table.id === checkoutTableId)) {
      setCheckoutTableId(state.tables[0].id);
      setCheckoutReady(false);
    }
  }, [state.tables, checkoutTableId]);

  function getMaxAllowedQuantity(menuItemId) {
    const menuItem = state.menu.find((item) => item.id === menuItemId);
    if (!menuItem || !menuItem.recipe?.length) return null;

    const limits = menuItem.recipe
      .map((recipeItem) => {
        const ingredient = state.inventory.find((ing) => ing.id === recipeItem.ingredient_id);
        if (!ingredient || recipeItem.quantity <= 0) return null;
        return Math.floor(ingredient.stock / recipeItem.quantity);
      })
      .filter((value) => value !== null);

    if (!limits.length) return null;
    return Math.max(Math.min(...limits), 0);
  }

  useEffect(() => {
    if (!filteredMenu.length) {
      setItemId("");
      return;
    }
    if (itemId && !filteredMenu.some((item) => item.id === itemId)) {
      setItemId("");
    }
  }, [filteredMenu, itemId]);

  function snapshotCurrentDraft() {
    return {
      draftItems: draftItems || [],
      comandaNotes: comandaNotes || "",
      quantity: Number(quantity) || 1,
      query: query || "",
      category: category || "todas",
    };
  }

  function openComandaForTable(nextTableId) {
    if (isComandaOpen && tableId) {
      setDraftByTable((prev) => ({ ...prev, [tableId]: snapshotCurrentDraft() }));
    }
    setTableId(nextTableId);
    setMinimizedTables((prev) => ({ ...prev, [nextTableId]: false }));
    setCancelConfirmArmed(false);
    setIsComandaCollapsed(false);
    setIsComandaOpen(true);
  }

  function minimizeComanda() {
    if (tableId) {
      setDraftByTable((prev) => ({ ...prev, [tableId]: snapshotCurrentDraft() }));
      const hasPendingDraft =
        draftItems.length > 0 ||
        String(comandaNotes || "").trim().length > 0;
      setMinimizedTables((prev) => ({ ...prev, [tableId]: hasPendingDraft }));
    }
    setCancelConfirmArmed(false);
    setIsComandaCollapsed(false);
    setIsComandaOpen(false);
  }

  function addDraftItem(targetItemId = itemId) {
    if (!targetItemId || Number(quantity) <= 0) return;
    const maxAllowed = getMaxAllowedQuantity(targetItemId);
    let hasLowStockWarning = false;
    if (maxAllowed !== null && Number(quantity) > maxAllowed) {
      hasLowStockWarning = true;
      setStockConflictMessage(
        `Estoque baixo para este item. Disponivel agora: ${maxAllowed}. A comanda pode continuar normalmente.`,
      );
      // Nao bloquear fechamento: apenas aviso operacional.
      setStockConflictCanProceed(false);
      setStockConflictIgnored(true);
      stockConflictOverrideRef.current = true;
    }
    const selected = state.menu.find((item) => item.id === targetItemId);
    if (!selected) return;
    setDraftItems((prev) => [
      ...prev,
      {
        menu_item_id: targetItemId,
        name: selected.name,
        quantity: Number(quantity),
      },
    ]);
    if (!hasLowStockWarning) {
      setStockConflictMessage("");
      setStockConflictCanProceed(false);
      setStockConflictIgnored(false);
      stockConflictOverrideRef.current = false;
    }
    setQuantity(1);
    setItemId("");
  }

  function addCustomDraftItem() {
    const name = customItemName.trim();
    const price = Number(customItemPrice);
    if (!name || !price || price <= 0 || Number(quantity) <= 0) {
      notify("Informe nome, valor e quantidade validos para o item 'Outro'.");
      return;
    }
    setDraftItems((prev) => [
      ...prev,
      {
        menu_item_id: "item_outro",
        name,
        quantity: Number(quantity),
        custom_name: name,
        custom_unit_price: price,
      },
    ]);
    setCustomItemName("");
    setCustomItemPrice("");
    setQuantity(1);
  }

  function removeDraftItem(index) {
    setDraftItems((prev) => prev.filter((_, idx) => idx !== index));
    setStockConflictIgnored(false);
  }

  async function createOrder(ignoreStockConflict = false) {
    const shouldIgnoreStockConflict = ignoreStockConflict === true || stockConflictIgnored || stockConflictOverrideRef.current;
    if (!draftItems.length) {
      if (hasOpenOrderForSelectedTable) {
        setMinimizedTables((prev) => ({ ...prev, [tableId]: false }));
        setIsComandaOpen(false);
        notify("Comanda sem novas alteracoes. Painel fechado.");
        return true;
      }
      return runAction(() => Promise.reject(new Error("Adicione pelo menos um item na comanda.")), "");
    }
    try {
      if (shouldIgnoreStockConflict) {
        setIsForcingOrder(true);
      }
      await api(
        "/orders",
        {
          method: "POST",
          body: JSON.stringify({
            table_id: tableId,
            ignore_stock_conflict: shouldIgnoreStockConflict,
            items: draftItems.map((item) => ({
              menu_item_id: item.menu_item_id,
              quantity: Number(item.quantity),
              notes: comandaNotes || null,
              custom_name: item.custom_name || null,
              custom_unit_price: item.custom_unit_price || null,
            })),
          }),
        },
        token,
      );
      setStockConflictMessage("");
      setStockConflictCanProceed(false);
      setStockConflictIgnored(false);
      stockConflictOverrideRef.current = false;
      setDraftItems([]);
      setQuantity(1);
      setComandaNotes("");
      setQuery("");
      setCategory("todas");
      setDraftByTable((prev) => ({ ...prev, [tableId]: { draftItems: [], comandaNotes: "", quantity: 1, query: "", category: "todas" } }));
      setMinimizedTables((prev) => ({ ...prev, [tableId]: false }));
      setIsComandaOpen(false);
      notify("Comanda fechada e enviada para a cozinha.");
      return refresh();
    } catch (error) {
      if (error?.status === 409 && String(error?.detail || "").toLowerCase().includes("estoque insuficiente")) {
        setStockConflictMessage(error.detail);
        setStockConflictCanProceed(true);
        if (!shouldIgnoreStockConflict) {
          setStockConflictIgnored(false);
          stockConflictOverrideRef.current = false;
        }
        return false;
      }
      notify(error.message || "Falha ao fechar comanda.");
      return false;
    } finally {
      setIsForcingOrder(false);
    }
  }

  async function cancelComanda() {
    if (!cancelConfirmArmed) {
      setCancelConfirmArmed(true);
      notify("Clique novamente em 'Cancelar comanda' para confirmar.");
      return;
    }

    if (hasOpenOrderForSelectedTable) {
      const success = await runAction(
        () => api(`/orders/tables/${tableId}/cancel`, { method: "POST" }, token),
        "Comanda cancelada e mesa liberada.",
      );
      if (success) {
        setDraftItems([]);
        setStockConflictMessage("");
        setStockConflictCanProceed(false);
        setStockConflictIgnored(false);
        stockConflictOverrideRef.current = false;
        setQuery("");
        setCategory("todas");
        setDraftByTable((prev) => ({ ...prev, [tableId]: { draftItems: [], comandaNotes: "", quantity: 1, query: "", category: "todas" } }));
        setMinimizedTables((prev) => ({ ...prev, [tableId]: false }));
        setCancelConfirmArmed(false);
        setIsComandaOpen(false);
        refresh();
      }
      return;
    }

    setDraftItems([]);
    setStockConflictMessage("");
    setStockConflictCanProceed(false);
    setStockConflictIgnored(false);
    stockConflictOverrideRef.current = false;
    setQuery("");
    setCategory("todas");
    setDraftByTable((prev) => ({ ...prev, [tableId]: { draftItems: [], comandaNotes: "", quantity: 1, query: "", category: "todas" } }));
    setMinimizedTables((prev) => ({ ...prev, [tableId]: false }));
    setCancelConfirmArmed(false);
    setIsComandaOpen(false);
    notify("Comanda em edicao cancelada.");
  }

  function setStatus(orderId, status) {
    return runAction(
      () => api(`/orders/${orderId}/status?status=${status}`, { method: "POST" }, token),
      "Status atualizado.",
    );
  }

  async function closePaymentAtWaiter() {
    const tableOrders = state.orders.filter((order) => order.table_id === checkoutTableId && !["paid", "cancelled"].includes(order.status));
    const total = tableOrders.reduce((sum, order) => sum + order.total, 0);
    if (!total) {
      if (splitEnabled) {
        setSplitInlineStatus("Nao ha comanda aberta nesta mesa.");
        return false;
      }
      return runAction(() => Promise.reject(new Error("Nao ha comanda aberta nesta mesa.")), "");
    }
    const finalTotal = Math.max(0, total - (checkoutDiscountEnabled ? (total * (Number(checkoutDiscountPercent) || 0)) / 100 : 0) + (checkoutServiceEnabled ? (total * (Number(checkoutServicePercent) || 0)) / 100 : 0));
    const parsedSplitAmount = parseCurrencyBRLInput(splitCustomAmount);
    if (splitEnabled && !selectedSplitPayerId) {
      setSplitInlineStatus("Selecione uma pessoa para receber.");
      return false;
    }
    const targetAmount = splitEnabled ? Math.max(0, parsedSplitAmount || splitPerPerson) : finalTotal;
    if (targetAmount <= 0) {
      if (splitEnabled) {
        setSplitInlineStatus("Informe um valor maior que zero para receber.");
        return false;
      }
      return runAction(() => Promise.reject(new Error("Informe um valor maior que zero para receber.")), "");
    }
    const paidAmount = paymentMethod === "cash" ? parseCurrencyBRLInput(receivedAmount) : targetAmount;
    if (paymentMethod === "cash" && paidAmount <= 0) {
      if (splitEnabled) {
        setSplitInlineStatus("Informe um valor recebido valido.");
        return false;
      }
      return runAction(() => Promise.reject(new Error("Informe um valor recebido valido.")), "");
    }

    try {
      const result = await api(
        `/orders/tables/${checkoutTableId}/checkout`,
        {
          method: "POST",
          body: JSON.stringify({
            payment_method: paymentMethod,
            paid_amount: paymentMethod === "cash" ? paidAmount : targetAmount,
            discount_percent: checkoutDiscountEnabled ? Number(checkoutDiscountPercent || 0) : 0,
            service_fee_percent: checkoutServiceEnabled ? Number(checkoutServicePercent || 0) : 0,
            allow_partial: splitEnabled || splitPayers.length > 1,
            split_people: splitEnabled ? splitPeopleCount : null,
            external_reference:
              paymentMethod === "credit_card"
                ? `waiter-credit-${creditInstallments}x-${Date.now()}`
                : `waiter-${paymentMethod}-${Date.now()}`,
          }),
        },
        token,
      );

      const paidPayerId = selectedSplitPayerId;
      setReceivedAmount("");
      setIsComandaOpen(false);
      const isPartial = result?.status === "partial";
      if (!splitEnabled) {
        setCheckoutReady(false);
      }
      if (!splitEnabled) {
        setCheckoutDiscountEnabled(false);
        setCheckoutDiscountPercent(0);
        setCheckoutServiceEnabled(false);
        setCheckoutServicePercent(10);
      }
      if (!splitEnabled) {
        setSplitEnabled(false);
        setSplitCustomAmount("");
        setSplitInlineStatus("");
      }
      if (splitEnabled && paidPayerId) {
        const remainingFromApi = Number(result?.remaining ?? 0);
        const accountSettled = remainingFromApi <= 0.009;
        const updatedPayers = splitPayers.map((payer) => {
          if (payer.id === paidPayerId) {
            return { ...payer, status: "paid", paidAmount };
          }
          if (accountSettled && payer.status !== "paid") {
            return { ...payer, status: "paid", paidAmount: Number(payer.paidAmount || 0) };
          }
          return payer;
        });
        setSplitPayers(updatedPayers);
        const paidPayerLabel = updatedPayers.find((payer) => payer.id === paidPayerId)?.label || "Pessoa";
        const paidSum = updatedPayers.reduce(
          (sum, payer) => sum + (payer.status === "paid" ? Number(payer.paidAmount || 0) : 0),
          0,
        );
        const nextRemaining = Math.max(checkoutFinalTotal - paidSum, 0);
        const pending = updatedPayers.filter((payer) => payer.status === "pending");
        const nextPendingCount = pending.length;
        const nextSelectedId = pending[0]?.id || null;

        setSplitInlineStatus(`${paidPayerLabel} pagou ${money(paidAmount)}. Restante: ${money(remainingFromApi || nextRemaining)}.`);
        setSelectedSplitPayerId(nextSelectedId);
        if (nextSelectedId) {
          const nextSuggested = nextPendingCount > 0 ? nextRemaining / nextPendingCount : nextRemaining;
          setSplitCustomAmount(formatCurrencyBRLNumber(nextSuggested > 0 ? nextSuggested : 0));
        } else {
          setSplitCustomAmount("");
          if (accountSettled) {
            setSplitInlineStatus("Todas as pessoas ja pagaram. Toque em finalizar.");
          }
        }
      }
      await refresh();
      if (!splitEnabled) {
        notify("Pagamento recebido pelo garcom e informado no caixa.");
      } else {
        setSplitInlineStatus(
          isPartial
            ? `Pagamento registrado. Restante: ${money(Number(result?.remaining || 0))}.`
            : "Todos os pagamentos foram registrados. Toque em Revisar.",
        );
      }
      return true;
    } catch (err) {
      if (splitEnabled) {
        setSplitInlineStatus(err?.message || "Nao foi possivel registrar o pagamento.");
      } else {
        notify(err?.message || "Nao foi possivel registrar o pagamento.");
      }
      return false;
    }
  }

  async function confirmSplitReview() {
    setSplitInlineStatus("Comanda fechada e mesa liberada.");
    setPaymentReviewMode(false);
    setCheckoutReady(false);
    setSplitEnabled(false);
    setSplitPayers([]);
    setSelectedSplitPayerId(null);
    setSplitCustomAmount("");
    setCheckoutDiscountEnabled(false);
    setCheckoutDiscountPercent(0);
    setCheckoutServiceEnabled(false);
    setCheckoutServicePercent(10);
    await refresh();
    return true;
  }

  function openPaymentReview() {
    if (!selectedTableOpenOrders.length || checkoutFinalTotal <= 0) {
      notify("Nao ha comanda aberta nesta mesa.");
      return false;
    }
    if (paymentMethod === "cash" && reviewPaymentAmount < checkoutFinalTotal) {
      notify("Valor recebido menor que o total da conta.");
      return false;
    }
    setPaymentReviewMode(true);
    return true;
  }

  async function handlePaymentPrimaryAction() {
    if (paymentReviewMode) {
      if (splitEnabled && splitAllPaid) {
        return confirmSplitReview();
      }
      return closePaymentAtWaiter();
    }
    if (splitEnabled && splitAllPaid && !paymentReviewMode) {
      setPaymentReviewMode(true);
      setSplitInlineStatus("Revise os pagamentos e finalize a conta.");
      return true;
    }
    if (!splitEnabled) {
      return openPaymentReview();
    }
    return closePaymentAtWaiter();
  }

  function addSplitPayer() {
    setSplitPayers((prev) => {
      const next = [...prev, { id: `p${Date.now()}`, label: `Pessoa ${prev.length + 1}`, status: "pending" }];
      setSplitInlineStatus(`Divisao atualizada: ${next.length} pessoas.`);
      return next;
    });
  }

  function toggleSplitMode(enabled) {
    setSplitEnabled(enabled);
    setPaymentReviewMode(false);
    if (!enabled) {
      setSplitPayers([]);
      setSelectedSplitPayerId(null);
      setSplitCustomAmount("");
      setSplitInlineStatus("");
      return;
    }
    const initial = [
      { id: "p1", label: "Pessoa 1", status: "pending" },
      { id: "p2", label: "Pessoa 2", status: "pending" },
    ];
    setSplitPayers(initial);
    setSelectedSplitPayerId("p1");
    const suggested = checkoutFinalTotal > 0 ? checkoutFinalTotal / initial.length : 0;
    setSplitCustomAmount(suggested > 0 ? formatCurrencyBRLNumber(suggested) : "");
    setSplitInlineStatus(`Divisao iniciada em ${initial.length} pessoas.`);
  }

  function selectSplitPayer(payerId) {
    const payer = splitPayers.find((item) => item.id === payerId);
    setSelectedSplitPayerId(payerId);
    if (payer?.status === "paid") {
      setSplitInlineStatus(`${payer.label} ja pagou ${money(Number(payer.paidAmount || 0))}.`);
    }
    const fallback = splitPerPerson > 0 ? formatCurrencyBRLNumber(splitPerPerson) : "";
    setSplitCustomAmount(payer?.paidAmount ? formatCurrencyBRLNumber(payer.paidAmount) : fallback);
  }

  function onTablePress(table) {
    const hasOpenOrder = openOrderTableIds.has(table.id);
    if (hasOpenOrder) {
      setTableActionTarget(table.id);
      return;
    }
    openComandaForTable(table.id);
  }

  return (
    <div className="grid two operation-screen">
      <section className="panel">
        {!state.tables.length && (
          <p className="empty">Nao foi possivel carregar mesas. Atualize a tela e refaca o login da equipe.</p>
        )}
        <h3>Mesas</h3>
        <div className="tile-grid waiter-table-grid">
          {state.tables.map((table) => (
            <div className="tile table-tile-round" key={table.id}>
              <button
                type="button"
                onClick={() => onTablePress(table)}
                className={`table-round ${getTableVisualClass(table)} ${tableId === table.id ? "is-selected" : ""}`}
                aria-label={
                  pendingWaiterCallTableIds.has(table.id)
                    ? "Mesa chamando garcom"
                    : readyOrderTableIds.has(table.id)
                      ? "Pedido pronto para entregar"
                    : minimizedTables[table.id]
                      ? "Comanda minimizada"
                    : resolveTableStatus(table) === "available"
                      ? "Mesa disponivel"
                      : "Mesa ocupada"
                }
              >
                <span className="table-icon-drawing" aria-hidden="true">
                  <span className="table-top" />
                  <span className="table-leg leg-left" />
                  <span className="table-leg leg-right" />
                </span>
                <strong>{table.number}</strong>
              </button>
            </div>
          ))}
        </div>
      </section>

      {tableActionTarget && (
        <div className="modal-backdrop" onClick={() => setTableActionTarget(null)}>
          <div className="modal-panel table-action-modal" onClick={(event) => event.stopPropagation()}>
            <h4>Mesa {tableActionTarget.replace("mesa_", "")} ocupada</h4>
            <p>Escolha como deseja continuar.</p>
            {state.waiterCalls.filter((call) => call?.payload?.table_id === tableActionTarget).map((call) => (
              <button
                key={`table-call-${call.id}`}
                className="primary compact"
                type="button"
                onClick={async () => {
                  const success = await runAction(
                    () => api(`/public/waiter-calls/${call.id}/ack`, { method: "POST" }, token),
                    "Chamado da mesa marcado como atendido.",
                  );
                  if (success) setTableActionTarget(null);
                }}
              >
                Atender chamado
              </button>
            ))}
            {state.orders.filter((order) => order.table_id === tableActionTarget && order.status === "ready").length > 0 && (
              <button
                className="primary compact"
                type="button"
                onClick={async () => {
                  const readyOrders = state.orders.filter((order) => order.table_id === tableActionTarget && order.status === "ready");
                  const success = await runAction(
                    () => Promise.all(readyOrders.map((order) => api(`/orders/${order.id}/status?status=delivered`, { method: "POST" }, token))),
                    "Pedido marcado como entregue ao cliente.",
                  );
                  if (success) setTableActionTarget(null);
                }}
              >
                Marcar pedido entregue
              </button>
            )}
            <button
              className="primary compact"
              type="button"
              onClick={() => {
                const target = tableActionTarget;
                setTableActionTarget(null);
                openComandaForTable(target);
              }}
            >
              Editar comanda
            </button>
            <button
              className="secondary compact"
              type="button"
              onClick={() => {
                setCheckoutTableId(tableActionTarget);
                setCheckoutReady(true);
                setIsPaymentCollapsed(false);
                setPaymentReviewMode(false);
                setTableActionTarget(null);
              }}
            >
              Ir para pagamento
            </button>
          </div>
        </div>
      )}

      {isComandaOpen && (
        <div className="modal-backdrop" onClick={minimizeComanda}>
          <div className="modal-panel comanda-modal-panel" onClick={(event) => event.stopPropagation()}>
            <div className="comanda-modal-header">
              <strong>Comanda - Mesa {tableId.replace("mesa_", "")}</strong>
              <button
                type="button"
                className="secondary compact comanda-collapse-btn"
                onClick={() => setIsComandaOpen(false)}
                aria-label="Fechar popup da comanda"
              >
                <ChevronsDown size={15} />
              </button>
            </div>
            {!isComandaCollapsed && currentTableOpenOrders.length > 0 && (
              <div className="existing-order-panel">
                <h4>Itens ja lancados na mesa {tableId.replace("mesa_", "")}</h4>
                <div className="list">
                  {currentTableOpenOrders.map((order) => (
                    <article key={order.id} className="list-card existing-order-card">
                      <div className="existing-order-head">
                        <strong>{order.id}</strong>
                        <span>{order.created_channel === "customer_qr" ? "Cardapio digital" : "Comanda garcom"}</span>
                      </div>
                      <div className="existing-order-items">
                        {(order.items || []).map((item, idx) => {
                          const lineRef = item.line_id || `idx-${idx}`;
                          return (
                            <div className="existing-order-item" key={`${order.id}-${lineRef}`}>
                              <div className="existing-order-item-top">
                                <strong>{item.quantity}x {item.name}</strong>
                                <span>{money(item.subtotal ?? (item.quantity * (item.unit_price ?? 0)))}</span>
                              </div>
                              <div className="existing-order-item-actions">
                                <label>
                                  Qtd
                                  <input
                                    type="number"
                                    min="1"
                                    defaultValue={item.quantity}
                                    onBlur={(event) => {
                                      const nextQty = Number(event.target.value || item.quantity);
                                      if (nextQty > 0 && nextQty !== item.quantity) {
                                        updateExistingItem(order.id, lineRef, { quantity: nextQty });
                                      }
                                    }}
                                  />
                                </label>
                                <button className="secondary" onClick={() => removeExistingItem(order.id, lineRef)}>
                                  Remover item
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
            {!isComandaCollapsed && <div className="filter-bar">
              <input placeholder="Buscar produto no cardapio" value={query} onChange={(event) => setQuery(event.target.value)} />
              <div className="qty-stepper">
                <button
                  type="button"
                  className="qty-step-btn qty-minus"
                  onClick={() => setQuantity((prev) => Math.max(1, Number(prev || 1) - 1))}
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(event) => setQuantity(Math.max(1, Number(event.target.value || 1)))}
                  placeholder="Qtd"
                />
                <button
                  type="button"
                  className="qty-step-btn qty-plus"
                  onClick={() => setQuantity((prev) => Number(prev || 1) + 1)}
                >
                  +
                </button>
              </div>
            </div>}
            {!isComandaCollapsed && <div className="form-row stacked">
              <div className="quick-product-picker">
                <span className="quick-picker-label">Produtos encontrados (toque para adicionar)</span>
                <div className="quick-product-list">
                  {isSearchingOutro && (
                    <button type="button" className="secondary quick-product-item">
                      <span>Outro</span>
                      <strong>Manual</strong>
                    </button>
                  )}
                  {!shouldShowQuickProductList && (
                    <div className="favorite-products-row" aria-label="Produtos favoritos">
                      {favoriteMenuItems.map((item) => (
                        <button
                          key={`fav-${item.id}`}
                          type="button"
                          className="favorite-product-card"
                          onClick={() => addDraftItem(item.id)}
                        >
                          <ProductPhoto src={item.image_url} alt={item.name} crop={item.image_crop} className="favorite-photo" />
                          <span>{item.name}</span>
                          <small>{money(item.price)}</small>
                        </button>
                      ))}
                    </div>
                  )}
                  {shouldShowQuickProductList && filteredMenu.slice(0, 8).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="secondary quick-product-item"
                      onClick={() => addDraftItem(item.id)}
                    >
                      <span>{item.name}</span>
                      <strong>{money(item.price)}</strong>
                    </button>
                  ))}
                  {shouldShowQuickProductList && !filteredMenu.length && <p className="empty">Nenhum produto encontrado.</p>}
                </div>
                {isSearchingOutro && (
                  <div className="quick-custom-item">
                    <strong>Outro</strong>
                    <div className="quick-custom-grid">
                      <input
                        placeholder="Nome do produto"
                        value={customItemName}
                        onChange={(event) => setCustomItemName(event.target.value)}
                      />
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Valor"
                        value={customItemPrice}
                        onChange={(event) => setCustomItemPrice(event.target.value)}
                      />
                    </div>
                    <button type="button" className="secondary quick-product-item" onClick={addCustomDraftItem}>
                      Adicionar Outro
                    </button>
                  </div>
                )}
              </div>
            </div>}
            {!isComandaCollapsed && <label>
              Observacoes da comanda
              <textarea
                placeholder="Ex.: retirar ingredientes, carne ao ponto, sem pimenta..."
                value={comandaNotes}
                onChange={(event) => setComandaNotes(event.target.value)}
              />
            </label>}
            {!isComandaCollapsed && <div className="list">
              {draftItems.map((item, idx) => (
                <article className="list-card" key={`${item.menu_item_id}-${idx}`}>
                  <div>
                    <strong>{item.quantity}x {item.name}</strong>
                    <p>
                      {money(
                        (item.custom_unit_price
                          ? Number(item.custom_unit_price)
                          : Number(state.menu.find((menuItem) => menuItem.id === item.menu_item_id)?.price || 0)) *
                          Number(item.quantity || 0),
                      )}
                    </p>
                    <p>{item.notes || "Sem observacoes"}</p>
                  </div>
                  <button className="secondary" onClick={() => removeDraftItem(idx)}>Remover</button>
                </article>
              ))}
              {!draftItems.length && <p className="empty">Nenhum item adicionado na comanda.</p>}
            </div>}
            {!isComandaCollapsed && draftItems.length > 0 && (
              <div className="comanda-total-breakdown">
                <p className="comanda-total-discreet">Subtotal: {money(effectiveSubtotal)}</p>
                <p className="comanda-total-discreet comanda-total-final">Total parcial: {money(effectiveSubtotal)}</p>
              </div>
            )}
            <button className="primary compact" onClick={() => createOrder(false)}>
              <Plus size={16} /> Fechar comanda
            </button>
            <button className={`secondary compact ${cancelConfirmArmed ? "danger-btn" : ""}`} onClick={cancelComanda}>
              {cancelConfirmArmed ? "Confirmar cancelamento" : "Cancelar comanda"}
            </button>
            {stockConflictMessage && (
              <div className="stock-conflict-box">
                <p>{stockConflictMessage}</p>
                {stockConflictCanProceed && (
                  <div className="stock-conflict-actions">
                    <button
                      className="primary compact"
                      type="button"
                      onClick={() => {
                        setStockConflictMessage("");
                        setStockConflictCanProceed(false);
                        setStockConflictIgnored(true);
                        stockConflictOverrideRef.current = true;
                      }}
                      disabled={isForcingOrder}
                    >
                      {isForcingOrder ? "Processando..." : "Ignorar aviso"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {checkoutReady && (
        <div className="modal-backdrop" onClick={() => { setCheckoutReady(false); setIsPaymentCollapsed(false); setPaymentReviewMode(false); }}>
          <div className="modal-panel comanda-modal-panel payment-modal-panel" onClick={(event) => event.stopPropagation()}>
            <div className="comanda-modal-header">
              <strong>Fechar conta - Mesa {checkoutTableId.replace("mesa_", "")}</strong>
              <button
                type="button"
                className="secondary compact comanda-collapse-btn"
                onClick={() => setIsPaymentCollapsed((prev) => !prev)}
              >
                <ChevronsDown size={15} />
              </button>
            </div>

            {!isPaymentCollapsed && !paymentReviewMode && (
              <>
                <div className="waiter-payment-selected-table">
                  <span>Mesa selecionada</span>
                  <strong>Mesa {checkoutTableId.replace("mesa_", "")}</strong>
                </div>
                <label>
                  Forma de pagamento
                  <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                    <option value="pix">Pix</option>
                    <option value="credit_card">Cartao de credito</option>
                    <option value="debit_card">Cartao de debito</option>
                    <option value="cash">Dinheiro</option>
                    <option value="meal_voucher">Vale-refeicao</option>
                  </select>
                </label>
                {paymentMethod === "credit_card" && (
                  <label>
                    Parcelamento
                    <select value={creditInstallments} onChange={(event) => setCreditInstallments(Math.max(1, Number(event.target.value || 1)))}>
                      {Array.from({ length: 12 }, (_, idx) => idx + 1).map((n) => (
                        <option key={`inst-${n}`} value={n}>{n}x</option>
                      ))}
                    </select>
                  </label>
                )}
                {paymentMethod === "cash" && (
                  <label>
                    Valor recebido
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="0,00"
                      value={receivedAmount}
                      onChange={(event) => setReceivedAmount(formatCurrencyBRLInput(event.target.value))}
                    />
                  </label>
                )}
                <div className="waiter-adjustments">
                  <label className="waiter-adjustment-row">
                    <input
                      type="checkbox"
                      checked={splitEnabled}
                      onChange={(event) => toggleSplitMode(event.target.checked)}
                    />
                    <span>Dividir conta</span>
                    <span />
                  </label>
                  {splitEnabled && (
                    <div className="split-payers-wrap">
                      <div className="split-payers-row">
                        {splitPayers.map((payer) => (
                          <button
                            key={payer.id}
                            type="button"
                            className={`split-payer-btn ${selectedSplitPayerId === payer.id ? "is-selected" : ""} ${payer.status === "paid" ? "is-paid" : ""}`}
                            onClick={() => selectSplitPayer(payer.id)}
                          >
                            <User size={14} />
                            <span>{payer.label}</span>
                            {payer.status === "paid" && <small>Pago</small>}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="split-add-btn"
                        aria-label="Adicionar pessoa"
                        onClick={addSplitPayer}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  )}
                  {splitEnabled && (
                    <label>
                      Valor desta pessoa
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0,00"
                        value={splitCustomAmount}
                        onChange={(event) => setSplitCustomAmount(formatCurrencyBRLInput(event.target.value))}
                      />
                    </label>
                  )}
                  {splitEnabled && splitInlineStatus && (
                    <p className="split-inline-status">{splitInlineStatus}</p>
                  )}
                  <label className="waiter-adjustment-row">
                    <input
                      type="checkbox"
                      checked={checkoutDiscountEnabled}
                      onChange={(event) => setCheckoutDiscountEnabled(event.target.checked)}
                    />
                    <span>Aplicar desconto (%)</span>
                    <div className={`qty-stepper qty-stepper-inline ${!checkoutDiscountEnabled ? "is-disabled" : ""}`}>
                      <button
                        type="button"
                        className="qty-step-btn qty-minus"
                        disabled={!checkoutDiscountEnabled}
                        onClick={() => setCheckoutDiscountPercent((prev) => Math.max(0, Number(prev || 0) - 1))}
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        disabled={!checkoutDiscountEnabled}
                        value={checkoutDiscountPercent}
                        onChange={(event) => setCheckoutDiscountPercent(Math.max(0, Math.min(100, Number(event.target.value || 0))))}
                      />
                      <button
                        type="button"
                        className="qty-step-btn qty-plus"
                        disabled={!checkoutDiscountEnabled}
                        onClick={() => setCheckoutDiscountPercent((prev) => Math.min(100, Number(prev || 0) + 1))}
                      >
                        +
                      </button>
                    </div>
                  </label>
                  <label className="waiter-adjustment-row">
                    <input
                      type="checkbox"
                      checked={checkoutServiceEnabled}
                      onChange={(event) => setCheckoutServiceEnabled(event.target.checked)}
                    />
                    <span>Taxa de servico (%)</span>
                    <div className={`qty-stepper qty-stepper-inline ${!checkoutServiceEnabled ? "is-disabled" : ""}`}>
                      <button
                        type="button"
                        className="qty-step-btn qty-minus"
                        disabled={!checkoutServiceEnabled}
                        onClick={() => setCheckoutServicePercent((prev) => Math.max(0, Number(prev || 0) - 1))}
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        disabled={!checkoutServiceEnabled}
                        value={checkoutServicePercent}
                        onChange={(event) => setCheckoutServicePercent(Math.max(0, Math.min(100, Number(event.target.value || 0))))}
                      />
                      <button
                        type="button"
                        className="qty-step-btn qty-plus"
                        disabled={!checkoutServiceEnabled}
                        onClick={() => setCheckoutServicePercent((prev) => Math.min(100, Number(prev || 0) + 1))}
                      >
                        +
                      </button>
                    </div>
                  </label>
                </div>
                <div className="waiter-payment-summary">
                  <strong>Consumo da mesa</strong>
                  <div className="list slim">
                    {selectedTableOpenOrders.map((order) => {
                      const origin = order.created_channel === "customer_qr" || order.created_by === "customer_qr"
                        ? "Cardapio digital (cupom 5%)"
                        : "Comanda garcom (sem desconto)";
                      const orderSubtotal = order.subtotal ?? order.total ?? 0;
                      const orderDiscount = order.discount ?? 0;
                      const orderTotal = order.total ?? orderSubtotal - orderDiscount;

                      return (
                        <article key={order.id} className="list-card order-summary-card">
                          <div>
                            <div className="order-summary-head">
                              <strong>{order.id}</strong>
                              <span className="order-origin-badge">{origin}</span>
                            </div>
                            <p>
                              {(order.items || [])
                                .map((item) => `${item.quantity}x ${item.name}${item.notes ? ` (${item.notes})` : ""}`)
                                .join(", ")}
                            </p>
                            <div className="order-financial-lines">
                              <span>Subtotal: {money(orderSubtotal)}</span>
                              {orderDiscount > 0 && <span>Desconto: -{money(orderDiscount)}</span>}
                              <strong>Total: {money(orderTotal)}</strong>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    {!selectedTableOpenOrders.length && <p className="empty">Nenhum consumo em aberto nesta mesa.</p>}
                  </div>
                  <div className="waiter-payment-total">
                    <span>{hasSubtotalDiff ? "Subtotal da conta" : "Total base da conta"}</span>
                    <strong>{money(selectedTableSubtotal)}</strong>
                  </div>
                  {selectedTableDiscount > 0 && (
                    <div className="waiter-payment-total waiter-payment-discount">
                      <span>Desconto total</span>
                      <strong>-{money(selectedTableDiscount)}</strong>
                    </div>
                  )}
                  {hasSubtotalDiff && (
                    <div className="waiter-payment-total">
                      <span>Total da conta</span>
                      <strong>{money(selectedTableTotal)}</strong>
                    </div>
                  )}
                  {checkoutDiscountEnabled && (
                    <div className="waiter-payment-total waiter-payment-discount">
                      <span>Desconto adicional</span>
                      <strong>-{money(checkoutDiscountValue)}</strong>
                    </div>
                  )}
                  {checkoutServiceEnabled && (
                    <div className="waiter-payment-total">
                      <span>Taxa de servico</span>
                      <strong>+{money(checkoutServiceValue)}</strong>
                    </div>
                  )}
                  <div className="waiter-payment-total waiter-payment-final">
                    <span>Total final para pagamento</span>
                    <strong>{money(checkoutFinalTotal)}</strong>
                  </div>
                  {splitEnabled && (
                    <div className="waiter-payment-total">
                      <span>Sugerido por pessoa ({splitPeopleCount}x)</span>
                      <strong>{money(splitPerPerson)}</strong>
                    </div>
                  )}
                  {splitEnabled && (
                    <div className="waiter-payment-total">
                      <span>Ja recebido</span>
                      <strong>{money(splitPaidTotal)}</strong>
                    </div>
                  )}
                  {splitEnabled && (
                    <div className="waiter-payment-total waiter-payment-final">
                      <span>Restante a receber</span>
                      <strong>{money(splitRemainingTotal)}</strong>
                    </div>
                  )}
                </div>
                {paymentMethod === "pix" && (
                  <div className="pix-preview-card">
                    <strong>Pix pronto para cobrar</strong>
                    <p>Chave: pix@{(state.tenant?.id || "restaurante").replace(/[^a-zA-Z0-9]/g, "")}.com</p>
                    <p className="pix-code">Ref: {pixReferenceCode || `PIX-${checkoutTableId.replace("mesa_", "")}`}</p>
                  </div>
                )}
              </>
            )}
            {!isPaymentCollapsed && paymentReviewMode && (
              <div className="waiter-payment-summary">
                <strong>Resumo de pagamento</strong>
                <div className="list slim">
                  {splitEnabled ? splitPayers.map((payer) => (
                    <article className="list-card" key={`review-${payer.id}`}>
                      <div>
                        <strong>{payer.label}</strong>
                        <p>{payer.status === "paid" ? "Pago" : "Pendente"}</p>
                      </div>
                      <span>{money(Number(payer.paidAmount || 0))}</span>
                    </article>
                  )) : (
                    <article className="list-card">
                      <div>
                        <strong>Pagamento unico</strong>
                        <p>A confirmar</p>
                      </div>
                      <span>{money(checkoutFinalTotal)}</span>
                    </article>
                  )}
                </div>
                <div className="waiter-payment-total">
                  <span>Forma de pagamento</span>
                  <strong>{paymentLabels[paymentMethod] || paymentMethod}</strong>
                </div>
                {paymentMethod === "credit_card" && (
                  <div className="waiter-payment-total">
                    <span>Parcelamento</span>
                    <strong>{creditInstallments}x</strong>
                  </div>
                )}
                {!splitEnabled && paymentMethod === "cash" && (
                  <div className="waiter-payment-total">
                    <span>Valor recebido</span>
                    <strong>{money(reviewPaymentAmount)}</strong>
                  </div>
                )}
                {!splitEnabled && paymentMethod === "cash" && (
                  <div className="waiter-payment-total">
                    <span>Troco</span>
                    <strong>{money(reviewChangeTotal)}</strong>
                  </div>
                )}
                <div className="waiter-payment-total">
                  <span>Valor da comanda</span>
                  <strong>{money(checkoutFinalTotal)}</strong>
                </div>
                <div className="waiter-payment-total">
                  <span>Total pago</span>
                  <strong>{money(reviewPaidTotal)}</strong>
                </div>
                <div className="waiter-payment-total waiter-payment-final">
                  <span>Restante</span>
                  <strong>{money(reviewRemainingTotal)}</strong>
                </div>
              </div>
            )}
              <button className="primary" onClick={handlePaymentPrimaryAction}>
                {paymentReviewMode ? "Confirmar fechamento" : (splitEnabled ? (splitAllPaid ? "Revisar" : "Receber") : "Revisar")}
              </button>
          </div>
        </div>
      )}

      <section className="panel">
        <h3>
          <ChefHat size={18} /> Cozinha KDS
        </h3>
        <div className="waiter-kds-board">
          {[
            { status: "pending", title: "Enviado para cozinha", empty: "Nenhum pedido enviado.", action: "Preparar", next: "preparing" },
            { status: "preparing", title: "Em preparo", empty: "Nenhum pedido em preparo.", action: "Pronto", next: "ready" },
            { status: "ready", title: "Pronto para recolher", empty: "Nenhum pedido pronto.", action: "Entregue", next: "delivered" },
          ].map((column) => {
            const orders = state.orders.filter((order) => order.status === column.status);
            return (
              <section className={`waiter-kds-column ${column.status}`} key={column.status}>
                <header>
                  <span>{column.title}</span>
                  <strong>{orders.length}</strong>
                </header>
                <div className="waiter-kds-list">
                  {orders.map((order) => (
                    <article key={order.id} className="waiter-kds-card">
                      <div>
                        <strong>{order.id}</strong>
                        <span>Mesa {order.table_id.replace("mesa_", "")}</span>
                      </div>
                      <p>
                        {order.items
                          .map((item) => `${item.quantity}x ${item.name}${item.notes ? ` (${item.notes})` : ""}`)
                          .join(", ")}
                      </p>
                      <button className="secondary" onClick={() => setStatus(order.id, column.next)}>
                        {column.action}
                      </button>
                    </article>
                  ))}
                  {!orders.length && <p className="empty">{column.empty}</p>}
                </div>
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
function Cashier({ state, token, runAction }) {
  const [payments, setPayments] = useState({});
  const openByTable = state.tables
    .map((table) => ({
      ...table,
      orders: state.orders.filter((order) => order.table_id === table.id && order.status !== "paid"),
    }))
    .filter((table) => table.orders.length);

  return (
    <section className="panel">
      <h3>Fechamento de contas</h3>
      <div className="list">
        {openByTable.map((table) => {
          const total = table.orders.reduce((sum, order) => sum + order.total, 0);
          return (
            <article key={table.id} className="list-card">
              <div>
                <strong>Mesa {table.number}</strong>
                <p>{table.orders.length} pedido(s) em aberto</p>
                <span>{money(total)}</span>
              </div>
              <div className="payment-box">
                <select
                  value={payments[table.id]?.method || ""}
                  onChange={(event) =>
                    setPayments({
                      ...payments,
                      [table.id]: { ...(payments[table.id] || {}), method: event.target.value },
                    })
                  }
                >
                  <option value="">Forma de pagamento</option>
                  <option value="pix">Pix</option>
                  <option value="credit_card">Cartao de credito</option>
                  <option value="debit_card">Cartao de debito</option>
                  <option value="cash">Dinheiro</option>
                  <option value="meal_voucher">Vale-refeicao</option>
                </select>
                {payments[table.id]?.method === "cash" && (
                  <input
                    type="number"
                    min={total}
                    step="0.01"
                    placeholder="Valor recebido"
                    value={payments[table.id]?.paidAmount || ""}
                    onChange={(event) =>
                      setPayments({
                        ...payments,
                        [table.id]: { ...(payments[table.id] || {}), paidAmount: event.target.value },
                      })
                    }
                  />
                )}
                {payments[table.id]?.method === "cash" && (
                  <div className="change-preview">
                    Troco: {money(Math.max(Number(payments[table.id]?.paidAmount || 0) - total, 0))}
                  </div>
                )}
                <button
                  className="primary compact"
                  onClick={() => {
                    const payment = payments[table.id] || {};
                    if (!payment.method) {
                      return runAction(() => Promise.reject(new Error("Informe uma forma de pagamento valida.")), "");
                    }
                    return runAction(
                      () =>
                        api(
                          `/orders/tables/${table.id}/checkout`,
                          {
                            method: "POST",
                            body: JSON.stringify({
                              payment_method: payment.method,
                              paid_amount: payment.method === "cash" && payment.paidAmount ? Number(payment.paidAmount) : total,
                              external_reference: `${payment.method}-${Date.now()}`,
                            }),
                          },
                          token,
                        ),
                      "Pagamento aprovado, conta fechada e evento fiscal criado.",
                    );
                  }}
                >
                  <BadgeDollarSign size={16} /> Confirmar
                </button>
              </div>
            </article>
          );
        })}
        {!openByTable.length && <p className="empty">Nenhuma mesa com consumo em aberto.</p>}
      </div>

      <h3>Historico do caixa</h3>
      <div className="list slim">
        {state.payments.map((payment) => (
          <article key={payment.id} className="payment-history-card">
            <div>
              <strong>{payment.id} - {paymentLabels[payment.method]}</strong>
              <p>Mesa: {payment.table_id} - Pedidos: {payment.order_ids.join(", ")}</p>
              <p>Referencia: {payment.external_reference || "PDV manual"} - Processador: {payment.processor}</p>
            </div>
            <div className="payment-values">
              <span>Total {money(payment.amount)}</span>
              <span>Recebido {money(payment.paid_amount)}</span>
              <span>Troco {money(payment.change)}</span>
              <span className="pill">{payment.status}</span>
            </div>
          </article>
        ))}
        {!state.payments.length && <p className="empty">Nenhum pagamento registrado ainda.</p>}
      </div>
    </section>
  );
}

function KitchenScreen({ state, token, runAction }) {
  const queue = state.orders.filter((order) => ["pending", "preparing"].includes(order.status));

  function setStatus(orderId, status) {
    return runAction(
      () => api(`/orders/${orderId}/status?status=${status}`, { method: "POST" }, token),
      "Status da cozinha atualizado.",
    );
  }

  return (
    <section className="panel">
      <h3>
        <ChefHat size={18} /> Tela da Cozinha (TV)
      </h3>
      <div className="kitchen-grid">
        {queue.map((order) => (
          <article key={order.id} className={`kitchen-card ${order.status}`}>
            <div className="kitchen-card-head">
              <strong>{order.id}</strong>
              <span>Mesa {order.table_id.replace("mesa_", "")}</span>
            </div>
            <div className="kitchen-items">
              {order.items.map((item, idx) => (
                <p key={`${order.id}-${idx}`}>
                  {item.quantity}x {item.name}
                  {item.notes ? ` · Obs: ${item.notes}` : ""}
                </p>
              ))}
            </div>
            <button
              className="primary"
              onClick={() => setStatus(order.id, order.status === "pending" ? "preparing" : "ready")}
            >
              {order.status === "pending" ? "Iniciar preparo" : "Marcar pronto"}
            </button>
          </article>
        ))}
        {!queue.length && <p className="empty">Nenhum pedido pendente na cozinha.</p>}
      </div>
    </section>
  );
}

function KitchenTvScreen({ state, token, runAction }) {
  const incoming = state.orders.filter((order) => order.status === "pending");
  const preparing = state.orders.filter((order) => order.status === "preparing");
  const outgoing = state.orders.filter((order) => order.status === "ready").slice(-12).reverse();

  function setStatus(orderId, status) {
    return runAction(
      () => api(`/orders/${orderId}/status?status=${status}`, { method: "POST" }, token),
      "Status da cozinha atualizado.",
    );
  }

  return (
    <section className="panel kitchen-tv">
      <h3>
        <ChefHat size={18} /> Cozinha - Painel TV
      </h3>
      <div className="kitchen-tv-metrics">
        <div><span>Fila de chegada</span><strong>{incoming.length}</strong></div>
        <div><span>Em preparo</span><strong>{preparing.length}</strong></div>
        <div><span>Prontos para sair</span><strong>{outgoing.length}</strong></div>
      </div>

      <div className="kitchen-tv-grid">
        <section className="kitchen-tv-column">
          <header>Chegada de pedidos</header>
          <div className="kitchen-tv-list">
            {incoming.map((order) => (
              <article key={order.id} className="kitchen-tv-card pending">
                <div className="kitchen-tv-head">
                  <strong>#{order.id}</strong>
                  <span>Mesa {order.table_id.replace("mesa_", "")}</span>
                </div>
                <div className="kitchen-tv-items">
                  {order.items.map((item, idx) => (
                    <p key={`${order.id}-pending-${idx}`}>
                      {item.quantity}x {item.name}
                      {item.notes ? ` - Obs: ${item.notes}` : ""}
                    </p>
                  ))}
                </div>
                <button className="primary" onClick={() => setStatus(order.id, "preparing")}>Iniciar preparo</button>
              </article>
            ))}
            {!incoming.length && <p className="empty">Sem novos pedidos no momento.</p>}
          </div>
        </section>

        <section className="kitchen-tv-column">
          <header>Saida de pedidos</header>
          <div className="kitchen-tv-list">
            {preparing.map((order) => (
              <article key={order.id} className="kitchen-tv-card preparing">
                <div className="kitchen-tv-head">
                  <strong>#{order.id}</strong>
                  <span>Mesa {order.table_id.replace("mesa_", "")}</span>
                </div>
                <div className="kitchen-tv-items">
                  {order.items.map((item, idx) => (
                    <p key={`${order.id}-preparing-${idx}`}>
                      {item.quantity}x {item.name}
                      {item.notes ? ` - Obs: ${item.notes}` : ""}
                    </p>
                  ))}
                </div>
                <button className="primary" onClick={() => setStatus(order.id, "ready")}>Marcar pronto</button>
              </article>
            ))}
            {!preparing.length && <p className="empty">Nenhum pedido em preparo.</p>}
          </div>
        </section>
      </div>

      <section className="kitchen-tv-outgoing">
        <header>Ultimos prontos para retirada</header>
        <div className="kitchen-tv-outgoing-list">
          {outgoing.map((order) => (
            <article key={`ready-${order.id}`} className="kitchen-tv-chip">
              <strong>#{order.id}</strong>
              <span>Mesa {order.table_id.replace("mesa_", "")}</span>
            </article>
          ))}
          {!outgoing.length && <p className="empty">Sem pedidos prontos ainda.</p>}
        </div>
      </section>
    </section>
  );
}

function Management({ state }) {
  const [period, setPeriod] = useState("mes");
  const now = new Date();
  const periodLabels = { dia: "Hoje", semana: "Semana", mes: "Mes", ano: "Ano" };
  const periodStart = {
    dia: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    semana: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6),
    mes: new Date(now.getFullYear(), now.getMonth(), 1),
    ano: new Date(now.getFullYear(), 0, 1),
  }[period];
  const toDate = (value) => (value ? new Date(value) : null);
  const inPeriod = (value) => {
    const date = toDate(value);
    return !date || Number.isNaN(date.getTime()) ? true : date >= periodStart && date <= now;
  };
  const periodOrders = state.orders.filter((order) => inPeriod(order.paid_at || order.created_at));
  const paidOrders = periodOrders.filter((order) => order.status === "paid");
  const periodPayments = state.payments.filter((payment) => inPeriod(payment.approved_at));
  const revenue = paidOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const cashIn = periodPayments.reduce((sum, payment) => sum + Number(payment.paid_amount || 0), 0);
  const discounts = periodPayments.reduce((sum, payment) => sum + Number(payment.discount_amount || 0), 0);
  const serviceFees = periodPayments.reduce((sum, payment) => sum + Number(payment.service_fee_amount || 0), 0);
  const estimatedOut = Math.round((revenue * 0.34 + state.critical.length * 38) * 100) / 100;
  const net = cashIn - estimatedOut;
  const waiters = state.users.filter((user) => user.role === "garcom");
  const waiterRevenue = [
    ...waiters.map((waiter) => ({
      label: waiter.name,
      value: paidOrders
        .filter((order) => order.created_by === waiter.id)
        .reduce((sum, order) => sum + Number(order.total || 0), 0),
    })),
    {
      label: "Cardapio digital",
      value: paidOrders
        .filter((order) => order.created_channel === "customer_qr" || order.created_by === "customer_qr")
        .reduce((sum, order) => sum + Number(order.total || 0), 0),
    },
  ].filter((item) => item.value > 0);
  const channelTotals = [
    {
      label: "Garcom",
      value: paidOrders
        .filter((order) => order.created_channel !== "customer_qr" && order.created_by !== "customer_qr")
        .reduce((sum, order) => sum + Number(order.total || 0), 0),
      color: "#38bdf8",
    },
    {
      label: "QR Code",
      value: paidOrders
        .filter((order) => order.created_channel === "customer_qr" || order.created_by === "customer_qr")
        .reduce((sum, order) => sum + Number(order.total || 0), 0),
      color: "#34d399",
    },
  ];
  const totalChannel = Math.max(channelTotals.reduce((sum, item) => sum + item.value, 0), 1);
  let pieCursor = 0;
  const pieGradient = channelTotals
    .map((item) => {
      const start = pieCursor;
      const end = pieCursor + (item.value / totalChannel) * 100;
      pieCursor = end;
      return `${item.color} ${start}% ${end}%`;
    })
    .join(", ");
  const statusCounts = ["pending", "preparing", "ready", "delivered", "paid"].map((status) => ({
    label: status,
    value: periodOrders.filter((order) => order.status === status).length,
  }));
  const topItemsMap = new Map();
  periodOrders.forEach((order) => {
    (order.items || []).forEach((item) => {
      const current = topItemsMap.get(item.name) || { label: item.name, qty: 0, value: 0 };
      current.qty += Number(item.quantity || 0);
      current.value += Number(item.subtotal || 0);
      topItemsMap.set(item.name, current);
    });
  });
  const topItems = Array.from(topItemsMap.values()).sort((a, b) => b.value - a.value).slice(0, 6);
  const itemDemand = Array.from(topItemsMap.values()).sort((a, b) => b.qty - a.qty);
  const mostOrderedItems = itemDemand.slice(0, 5);
  const leastOrderedItems = itemDemand.filter((item) => item.qty > 0).slice(-5).reverse();
  const chartColors = ["#38bdf8", "#34d399", "#a78bfa", "#f59e0b", "#fb7185"];
  function buildDemandPie(items) {
    const total = Math.max(items.reduce((sum, item) => sum + Number(item.qty || 0), 0), 1);
    let cursor = 0;
    return items
      .map((item, idx) => {
        const start = cursor;
        const end = cursor + (Number(item.qty || 0) / total) * 100;
        cursor = end;
        return `${chartColors[idx % chartColors.length]} ${start}% ${end}%`;
      })
      .join(", ");
  }
  const maxWaiter = Math.max(...waiterRevenue.map((item) => item.value), 1);
  const maxItem = Math.max(...topItems.map((item) => item.value), 1);
  const columnCount = period === "dia" ? 6 : period === "semana" ? 7 : period === "mes" ? 5 : 6;
  const columns = Array.from({ length: columnCount }, (_, idx) => {
    const label = period === "dia"
      ? `${idx * 4}h`
      : period === "semana"
        ? ["D", "S", "T", "Q", "Q", "S", "S"][idx]
        : period === "mes"
          ? `S${idx + 1}`
          : `${now.getFullYear() - (columnCount - 1 - idx)}`;
    const seed = Math.max(revenue, 1) * (0.35 + ((idx + paidOrders.length) % 5) * 0.16);
    return { label, value: Math.min(seed, Math.max(revenue, 1)) };
  });
  const maxColumn = Math.max(...columns.map((item) => item.value), 1);
  return (
    <div className="admin-dashboard">
      <section className="admin-hero">
        <div>
          <span className="admin-eyebrow">Restaurantos Intelligence</span>
          <h2>Dashboard executivo</h2>
          <p>Faturamento, equipe, fluxo de caixa, operacao e CRM em uma visao unica.</p>
        </div>
        <div className="period-toggle" aria-label="Filtro de periodo">
          {["dia", "semana", "mes", "ano"].map((item) => (
            <button key={item} className={period === item ? "active" : ""} onClick={() => setPeriod(item)}>
              {periodLabels[item]}
            </button>
          ))}
        </div>
      </section>

      <section className="admin-kpi-grid">
        <article className="admin-kpi primary"><span>Faturamento</span><strong>{money(revenue)}</strong><small>{paidOrders.length} pedidos pagos</small></article>
        <article className="admin-kpi"><span>Entradas</span><strong>{money(cashIn)}</strong><small>Recebido no periodo</small></article>
        <article className="admin-kpi danger"><span>Saidas estimadas</span><strong>{money(estimatedOut)}</strong><small>Insumos + alertas demo</small></article>
        <article className="admin-kpi success"><span>Saldo operacional</span><strong>{money(net)}</strong><small>Entradas menos saidas</small></article>
      </section>

      <section className="admin-chart-grid">
        <article className="admin-panel">
          <header><h3>Receita por canal</h3><span>{periodLabels[period]}</span></header>
          <div className="donut-wrap">
            <div className="donut-chart" style={{ background: `conic-gradient(${pieGradient || "#e2e8f0 0% 100%"})` }}>
              <span>{money(revenue)}</span>
            </div>
            <div className="chart-legend">
              {channelTotals.map((item) => (
                <p key={item.label}><i style={{ background: item.color }} /> {item.label} <strong>{money(item.value)}</strong></p>
              ))}
            </div>
          </div>
        </article>

        <article className="admin-panel wide">
          <header><h3>Faturamento no tempo</h3><span>{periodLabels[period]}</span></header>
          <div className="column-chart">
            {columns.map((item) => (
              <div className="column-item" key={item.label} title={`${item.label}: ${money(item.value)}`} tabIndex={0}>
                <span style={{ height: `${Math.max(12, (item.value / maxColumn) * 100)}%` }} />
                <em>{money(item.value)}</em>
                <small>{item.label}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="admin-panel">
          <header><h3>Faturamento por garcom</h3><span>Ranking</span></header>
          <div className="bar-list">
            {(waiterRevenue.length ? waiterRevenue : [{ label: "Sem vendas pagas", value: 0 }]).map((item) => (
              <div className="bar-row" key={item.label}>
                <div><span>{item.label}</span><strong>{money(item.value)}</strong></div>
                <i><b style={{ width: `${Math.max(3, (item.value / maxWaiter) * 100)}%` }} /></i>
              </div>
            ))}
          </div>
        </article>

        <article className="admin-panel">
          <header><h3>Status da operacao</h3><span>Pedidos</span></header>
          <div className="status-grid">
            {statusCounts.map((item) => <div key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}
          </div>
        </article>

        <article className="admin-panel">
          <header><h3>Produtos mais vendidos</h3><span>Top 6</span></header>
          <div className="bar-list compact">
            {(topItems.length ? topItems : [{ label: "Sem itens no periodo", qty: 0, value: 0 }]).map((item) => (
              <div className="bar-row" key={item.label}>
                <div><span>{item.label}</span><strong>{item.qty} un. - {money(item.value)}</strong></div>
                <i><b style={{ width: `${Math.max(3, (item.value / maxItem) * 100)}%` }} /></i>
              </div>
            ))}
          </div>
        </article>

        <article className="admin-panel">
          <header><h3>Pratos mais pedidos</h3><span>Pizza</span></header>
          <div className="donut-wrap compact">
            <div className="donut-chart small" style={{ background: `conic-gradient(${buildDemandPie(mostOrderedItems) || "#e2e8f0 0% 100%"})` }}>
              <span>{mostOrderedItems.reduce((sum, item) => sum + item.qty, 0)} pedidos</span>
            </div>
            <div className="chart-legend">
              {(mostOrderedItems.length ? mostOrderedItems : [{ label: "Sem pedidos", qty: 0 }]).map((item, idx) => (
                <p key={`most-${item.label}`}><i style={{ background: chartColors[idx % chartColors.length] }} /> {item.label} <strong>{item.qty}x</strong></p>
              ))}
            </div>
          </div>
        </article>

        <article className="admin-panel">
          <header><h3>Pratos menos pedidos</h3><span>Pizza</span></header>
          <div className="donut-wrap compact">
            <div className="donut-chart small" style={{ background: `conic-gradient(${buildDemandPie(leastOrderedItems) || "#e2e8f0 0% 100%"})` }}>
              <span>{leastOrderedItems.reduce((sum, item) => sum + item.qty, 0)} pedidos</span>
            </div>
            <div className="chart-legend">
              {(leastOrderedItems.length ? leastOrderedItems : [{ label: "Sem pedidos", qty: 0 }]).map((item, idx) => (
                <p key={`least-${item.label}`}><i style={{ background: chartColors[idx % chartColors.length] }} /> {item.label} <strong>{item.qty}x</strong></p>
              ))}
            </div>
          </div>
        </article>

        <article className="admin-panel">
          <header><h3>Fluxo financeiro</h3><span>Entrou x saiu</span></header>
          <div className="cashflow">
            <div><span>Entrou</span><strong>{money(cashIn)}</strong></div>
            <div><span>Saiu</span><strong>{money(estimatedOut)}</strong></div>
            <div><span>Descontos</span><strong>{money(discounts)}</strong></div>
            <div><span>Servico</span><strong>{money(serviceFees)}</strong></div>
          </div>
        </article>
      </section>

      <section className="admin-bottom-grid">
        <article className="admin-panel">
          <header><h3>Estoque critico</h3><span>{state.critical.length} alertas</span></header>
          <div className="list slim">
            {state.inventory.slice(0, 8).map((item) => (
              <article key={item.id} className="list-card">
                <div><strong>{item.name}</strong><p>{item.stock} {item.unit} - minimo {item.critical_level}</p></div>
                <span className={item.stock <= item.critical_level ? "pill danger" : "pill"}>{item.expires_at}</span>
              </article>
            ))}
          </div>
        </article>
        <article className="admin-panel">
          <header><h3>Automacoes recentes</h3><span>CRM e fiscal</span></header>
          <div className="list slim">
            {state.events.slice(0, 8).map((event) => (
              <article key={event.id} className="list-card">
                <div><strong>{event.type}</strong><p>{event.created_at}</p></div>
              </article>
            ))}
            {!state.events.length && <p className="empty">Nenhuma automacao disparada ainda.</p>}
          </div>
        </article>
      </section>
    </div>
  );
}

function Registrations({ state, token, runAction, section = "produtos" }) {
  const defaultProduct = {
    name: "",
    category: "Pratos Principais",
    description: "",
    image_url: "",
    image_crop: { x: 50, y: 50, zoom: 1 },
    price: "",
    recipe: [],
  };
  const [tab, setTab] = useState(section);
  const [employee, setEmployee] = useState({ name: "", email: "", password: "", role: "garcom" });
  const [editingUserId, setEditingUserId] = useState(null);
  const [supplier, setSupplier] = useState({ name: "", email: "", whatsapp: "" });
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [ingredient, setIngredient] = useState({
    name: "",
    unit: "kg",
    stock: "",
    critical_level: "",
    expires_at: "",
    supplier_id: "",
  });
  const [editingIngredientId, setEditingIngredientId] = useState(null);
  const [recipeDraft, setRecipeDraft] = useState({ ingredient_id: "", quantity: "" });
  const [product, setProduct] = useState(defaultProduct);
  const [editingProductId, setEditingProductId] = useState(null);
  const [isImageCropOpen, setIsImageCropOpen] = useState(false);
  const productFileInputRef = useRef(null);

  useEffect(() => {
    setTab(section);
  }, [section]);

  const productCategories = [
    "Entradas",
    "Acompanhamentos",
    "Pratos Principais",
    "Bebidas",
    "Sobremesas",
    "Outros",
  ];

  const customerInsights = state.customers.map((customer) => {
    const orders = state.orders.filter((order) => order.customer_id === customer.id);
    const itemMap = new Map();
    orders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const current = itemMap.get(item.name) || { name: item.name, qty: 0, value: 0 };
        current.qty += Number(item.quantity || 0);
        current.value += Number(item.subtotal || 0);
        itemMap.set(item.name, current);
      });
    });
    const paidOrders = orders.filter((order) => order.status === "paid");
    const totalSpent = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const favorite = Array.from(itemMap.values()).sort((a, b) => b.qty - a.qty)[0];
    const lastOrder = orders
      .slice()
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0];
    return {
      ...customer,
      orders,
      totalSpent,
      paidCount: paidOrders.length,
      averageTicket: orders.length ? totalSpent / orders.length : 0,
      favorite,
      lastOrder,
      items: Array.from(itemMap.values()).sort((a, b) => b.qty - a.qty),
    };
  });

  function resetProductForm() {
    setEditingProductId(null);
    setProduct(defaultProduct);
    setIsImageCropOpen(false);
    clearProductFileInput();
  }

  function clearProductFileInput() {
    if (productFileInputRef.current) {
      productFileInputRef.current.value = "";
    }
  }

  function editProduct(item) {
    setTab("produtos");
    setEditingProductId(item.id);
    setProduct({
      name: item.name || "",
      category: item.category || "Pratos Principais",
      description: item.description || "",
      image_url: item.image_url || "",
      image_crop: getImageCrop(item.image_crop),
      price: item.price || "",
      recipe: item.recipe || [],
    });
    setIsImageCropOpen(Boolean(item.image_url));
  }

  function handleProductImageFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      clearProductFileInput();
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProduct((current) => ({
        ...current,
        image_url: String(reader.result || ""),
        image_crop: getImageCrop(current.image_crop),
      }));
      setIsImageCropOpen(true);
      clearProductFileInput();
    };
    reader.readAsDataURL(file);
  }

  function removeProductImage() {
    setProduct((current) => ({
      ...current,
      image_url: "",
      image_crop: { x: 50, y: 50, zoom: 1 },
    }));
    setIsImageCropOpen(false);
    clearProductFileInput();
  }

  function cancelProductImageChange() {
    const original = state.menu.find((item) => item.id === editingProductId);
    setProduct((current) => ({
      ...current,
      image_url: original?.image_url || "",
      image_crop: getImageCrop(original?.image_crop),
    }));
    setIsImageCropOpen(Boolean(original?.image_url));
    clearProductFileInput();
  }

  function updateProductCrop(field, value) {
    setProduct((current) => ({
      ...current,
      image_crop: {
        ...getImageCrop(current.image_crop),
        [field]: Number(value),
      },
    }));
  }

  async function saveProduct() {
    const payload = {
      ...product,
      price: parseDecimalInput(product.price),
      recipe: (product.recipe || []).map((item) => ({
        ingredient_id: item.ingredient_id,
        quantity: parseDecimalInput(item.quantity),
      })),
    };
    const ok = await runAction(
      () =>
        editingProductId
          ? api(`/menu/${editingProductId}`, { method: "PATCH", body: JSON.stringify(payload) }, token)
          : api("/menu", { method: "POST", body: JSON.stringify(payload) }, token),
      editingProductId ? "Produto atualizado no cardapio." : "Produto criado no cardapio.",
    );
    if (ok) resetProductForm();
  }

  function buildWhatsAppLink(customer) {
    const phone = String(customer.whatsapp || "").replace(/\D/g, "");
    const favorite = customer.favorite?.name || "seu prato favorito";
    const message = `Ola ${customer.name}, aqui e do Viva Massa Cantina. Preparamos uma promocao exclusiva para voce voltar e aproveitar ${favorite}.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  const pageCopy = {
    produtos: {
      eyebrow: "Cardapio digital",
      title: "Produtos",
      text: "Adicione, edite, remova produtos e mantenha imagens, precos e descricoes do cardapio.",
    },
    fornecedores: {
      eyebrow: "Suprimentos",
      title: "Fornecedores",
      text: "Consulte parceiros, contatos e insumos vinculados para compras e reposicao.",
    },
    clientes: {
      eyebrow: "CRM e fidelizacao",
      title: "Clientes CRM",
      text: "Veja quem acessou o cardapio digital, historico de pedidos e preferencia de consumo.",
    },
    usuarios: {
      eyebrow: "Permissoes",
      title: "Usuarios",
      text: "Cadastre, edite e remova funcionarios com permissoes por perfil.",
    },
    cadastros: {
      eyebrow: "Central administrativa",
      title: "Cadastros e relacionamento",
      text: "Gerencie cardapio, imagens, fornecedores, equipe e clientes capturados pelo cardapio digital.",
    },
  };
  const currentCopy = pageCopy[tab] || pageCopy.cadastros;
  const isDeviceProductImage = String(product.image_url || "").startsWith("data:image");

  function resetEmployeeForm() {
    setEditingUserId(null);
    setEmployee({ name: "", email: "", password: "", role: "garcom" });
  }

  function editUser(item) {
    setTab("usuarios");
    setEditingUserId(item.id);
    setEmployee({ name: item.name || "", email: item.email || "", password: "", role: item.role || "garcom" });
  }

  async function saveUser() {
    const payload = {
      name: employee.name,
      email: employee.email,
      role: employee.role,
      ...(employee.password ? { password: employee.password } : {}),
    };
    const ok = await runAction(
      () =>
        editingUserId
          ? api(`/users/${editingUserId}`, { method: "PATCH", body: JSON.stringify(payload) }, token)
          : api("/users", { method: "POST", body: JSON.stringify({ ...payload, password: employee.password }) }, token),
      editingUserId ? "Usuario atualizado com sucesso." : "Usuario criado com permissoes aplicadas.",
    );
    if (ok) resetEmployeeForm();
  }

  function resetSupplierForm() {
    setEditingSupplierId(null);
    setSupplier({ name: "", email: "", whatsapp: "" });
  }

  function editSupplier(item) {
    setTab("fornecedores");
    setEditingSupplierId(item.id);
    setSupplier({
      name: item.name || "",
      email: item.email || "",
      whatsapp: item.whatsapp || "",
    });
  }

  async function saveSupplier() {
    const ok = await runAction(
      () =>
        editingSupplierId
          ? api(`/inventory/suppliers/${editingSupplierId}`, { method: "PATCH", body: JSON.stringify(supplier) }, token)
          : api("/inventory/suppliers", { method: "POST", body: JSON.stringify(supplier) }, token),
      editingSupplierId ? "Fornecedor atualizado." : "Fornecedor cadastrado.",
    );
    if (ok) resetSupplierForm();
  }

  function addRecipeIngredient() {
    const parsedQuantity = parseDecimalInput(recipeDraft.quantity);
    if (!recipeDraft.ingredient_id || parsedQuantity <= 0) return;
    setProduct((current) => {
      const nextRecipe = [...(current.recipe || [])];
      const existingIndex = nextRecipe.findIndex((item) => item.ingredient_id === recipeDraft.ingredient_id);
      const nextItem = { ingredient_id: recipeDraft.ingredient_id, quantity: parsedQuantity };
      if (existingIndex >= 0) nextRecipe[existingIndex] = nextItem;
      else nextRecipe.push(nextItem);
      return { ...current, recipe: nextRecipe };
    });
    setRecipeDraft({ ingredient_id: "", quantity: "" });
  }

  function removeRecipeIngredient(ingredientId) {
    setProduct((current) => ({
      ...current,
      recipe: (current.recipe || []).filter((item) => item.ingredient_id !== ingredientId),
    }));
  }

  function resetIngredientForm() {
    setEditingIngredientId(null);
    setIngredient({ name: "", unit: "kg", stock: "", critical_level: "", expires_at: "", supplier_id: "" });
  }

  function editIngredient(item) {
    setEditingIngredientId(item.id);
    setIngredient({
      name: item.name || "",
      unit: item.unit || "kg",
      stock: item.stock ?? "",
      critical_level: item.critical_level ?? "",
      expires_at: item.expires_at || "",
      supplier_id: item.supplier_id || "",
    });
  }

  async function saveIngredient() {
    const payload = {
      ...ingredient,
      stock: parseDecimalInput(ingredient.stock),
      critical_level: parseDecimalInput(ingredient.critical_level),
      supplier_id: ingredient.supplier_id || null,
    };
    const ok = await runAction(
      () =>
        editingIngredientId
          ? api(`/inventory/ingredients/${editingIngredientId}`, { method: "PATCH", body: JSON.stringify(payload) }, token)
          : api("/inventory/ingredients", { method: "POST", body: JSON.stringify(payload) }, token),
      editingIngredientId ? "Insumo atualizado no estoque." : "Insumo cadastrado no estoque.",
    );
    if (ok) resetIngredientForm();
  }

  return (
    <div className="admin-registers">
      <section className="admin-hero compact">
        <div>
          <span className="admin-eyebrow">{currentCopy.eyebrow}</span>
          <h2>{currentCopy.title}</h2>
          <p>{currentCopy.text}</p>
        </div>
        {section === "cadastros" && (
          <div className="period-toggle registers-tabs">
            {[
              ["produtos", "Produtos"],
              ["fornecedores", "Fornecedores"],
              ["clientes", "Clientes CRM"],
              ["usuarios", "Usuarios"],
            ].map(([id, label]) => (
              <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </section>

      {tab === "produtos" && (
        <div className="register-grid">
          <section className="admin-panel product-editor">
            <header>
              <h3>{editingProductId ? "Editar produto" : "Novo produto"}</h3>
              {editingProductId && (
                <button className="secondary compact" onClick={resetProductForm}>
                  <X size={15} /> Cancelar edicao
                </button>
              )}
            </header>
            <div className="product-editor-scroll">
              <div className="product-preview-card">
                <ProductPhoto src={product.image_url} alt="Previa do produto" crop={product.image_crop} className="preview-photo" />
                <div>
                  <span>{product.category || "Categoria"}</span>
                  <strong>{product.name || "Nome do produto"}</strong>
                  <p>{product.description || "Descricao do prato, bebida ou sobremesa."}</p>
                  <b>{money(Number(product.price || 0))}</b>
                </div>
              </div>
              <div className="form-row stacked">
              <input placeholder="Nome do produto" value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value })} />
              <select value={product.category} onChange={(e) => setProduct({ ...product, category: e.target.value })}>
                {productCategories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <input placeholder="Preco" type="number" min="0" step="0.01" value={product.price} onChange={(e) => setProduct({ ...product, price: e.target.value })} />
              <div className="product-image-source">
                <label>
                  <span>Imagem por URL</span>
                  <input
                    placeholder={isDeviceProductImage ? "Imagem carregada do dispositivo" : "https://..."}
                    value={isDeviceProductImage ? "" : product.image_url}
                    onChange={(e) => {
                      setProduct({ ...product, image_url: e.target.value, image_crop: getImageCrop(product.image_crop) });
                      setIsImageCropOpen(Boolean(e.target.value));
                    }}
                  />
                </label>
                <label className="product-file-picker">
                  <ImageIcon size={16} />
                  <span>Adicionar do dispositivo</span>
                  <input ref={productFileInputRef} type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={handleProductImageFile} />
                </label>
                {product.image_url && (
                  <div className="image-actions-row">
                    <button type="button" className="primary compact" onClick={() => setIsImageCropOpen(false)}>
                      Usar imagem
                    </button>
                    <button type="button" className="secondary compact" onClick={() => setIsImageCropOpen((prev) => !prev)}>
                      {isImageCropOpen ? "Ocultar corte" : "Ajustar corte"}
                    </button>
                    <button type="button" className="danger-button compact" onClick={removeProductImage}>
                      Remover imagem
                    </button>
                    <button type="button" className="secondary compact" onClick={cancelProductImageChange}>
                      Cancelar imagem
                    </button>
                  </div>
                )}
                {product.image_url && isImageCropOpen && (
                  <div className="image-crop-controls">
                    <div className="crop-preview">
                      <ProductPhoto src={product.image_url} alt="Previa de corte" crop={product.image_crop} className="crop-photo" />
                    </div>
                    <label>
                      <span>Zoom</span>
                      <input type="range" min="1" max="2" step="0.01" value={getImageCrop(product.image_crop).zoom} onChange={(e) => updateProductCrop("zoom", e.target.value)} />
                    </label>
                    <label>
                      <span>Horizontal</span>
                      <input type="range" min="0" max="100" step="1" value={getImageCrop(product.image_crop).x} onChange={(e) => updateProductCrop("x", e.target.value)} />
                    </label>
                    <label>
                      <span>Vertical</span>
                      <input type="range" min="0" max="100" step="1" value={getImageCrop(product.image_crop).y} onChange={(e) => updateProductCrop("y", e.target.value)} />
                    </label>
                  </div>
                )}
              </div>
              <div className="recipe-editor">
                <div className="recipe-editor-head">
                  <strong>Ficha tecnica do produto</strong>
                  <span>Quantidade usada em 1 unidade do prato/bebida</span>
                </div>
                <div className="recipe-add-row">
                  <select value={recipeDraft.ingredient_id} onChange={(e) => setRecipeDraft({ ...recipeDraft, ingredient_id: e.target.value })}>
                    <option value="">Selecionar ingrediente</option>
                    {state.inventory.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.001"
                    placeholder="Qtd usada"
                    value={recipeDraft.quantity}
                    onChange={(e) => setRecipeDraft({ ...recipeDraft, quantity: e.target.value })}
                  />
                  <button type="button" className="secondary compact" onClick={addRecipeIngredient}>
                    <Plus size={15} /> Vincular
                  </button>
                </div>
                <div className="recipe-list">
                  {(product.recipe || []).map((recipeItem) => {
                    const ingredientItem = state.inventory.find((item) => item.id === recipeItem.ingredient_id);
                    return (
                      <article key={recipeItem.ingredient_id} className="recipe-chip">
                        <div>
                          <strong>{ingredientItem?.name || "Ingrediente removido"}</strong>
                          <span>{recipeItem.quantity} {ingredientItem?.unit || "un"} por unidade</span>
                        </div>
                        <button type="button" className="danger-button compact" onClick={() => removeRecipeIngredient(recipeItem.ingredient_id)}>
                          Remover
                        </button>
                      </article>
                    );
                  })}
                  {!(product.recipe || []).length && (
                    <p className="empty">Sem ficha tecnica. Este produto nao baixara estoque automaticamente.</p>
                  )}
                </div>
              </div>
              <textarea placeholder="Descricao do produto" value={product.description} onChange={(e) => setProduct({ ...product, description: e.target.value })} />
              <button className="primary compact" onClick={saveProduct}>
                {editingProductId ? <Save size={16} /> : <Plus size={16} />}
                {editingProductId ? "Salvar alteracoes" : "Adicionar produto"}
              </button>
              </div>
            </div>
          </section>

          <section className="admin-panel product-catalog-panel">
            <header><h3>Produtos cadastrados</h3><span>{state.menu.length} ativos</span></header>
            <div className="admin-product-grid">
              {state.menu.map((item) => (
                <article className="admin-product-card" key={item.id}>
                  <ProductPhoto src={item.image_url} alt={item.name} crop={item.image_crop} className="admin-photo" />
                  <div>
                    <span>{item.category}</span>
                    <strong>{item.name}</strong>
                    <p>{item.description || "Sem descricao cadastrada."}</p>
                    <b>{money(item.price)}</b>
                  </div>
                  <div className="product-card-actions">
                    <button className="secondary compact" onClick={() => editProduct(item)}>
                      <Edit3 size={14} /> Editar
                    </button>
                    <button
                      className="danger-button compact"
                      onClick={() =>
                        runAction(
                          () => api(`/menu/${item.id}`, { method: "DELETE" }, token),
                          "Produto removido do cardapio.",
                        )
                      }
                    >
                      <Trash2 size={14} /> Remover
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="admin-panel inventory-editor-panel">
            <header>
              <h3>{editingIngredientId ? "Editar insumo" : "Estoque geral de insumos"}</h3>
              <span>{state.inventory.length} itens</span>
            </header>
            <div className="form-row stacked inventory-form">
              <input placeholder="Ingrediente / insumo" value={ingredient.name} onChange={(e) => setIngredient({ ...ingredient, name: e.target.value })} />
              <select value={ingredient.unit} onChange={(e) => setIngredient({ ...ingredient, unit: e.target.value })}>
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="l">l</option>
                <option value="ml">ml</option>
                <option value="un">un</option>
              </select>
              <input type="number" min="0" step="0.001" placeholder="Estoque atual" value={ingredient.stock} onChange={(e) => setIngredient({ ...ingredient, stock: e.target.value })} />
              <input type="number" min="0" step="0.001" placeholder="Nivel critico" value={ingredient.critical_level} onChange={(e) => setIngredient({ ...ingredient, critical_level: e.target.value })} />
              <input type="date" value={ingredient.expires_at} onChange={(e) => setIngredient({ ...ingredient, expires_at: e.target.value })} />
              <select value={ingredient.supplier_id} onChange={(e) => setIngredient({ ...ingredient, supplier_id: e.target.value })}>
                <option value="">Sem fornecedor</option>
                {state.suppliers.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
              <button className="primary compact" onClick={saveIngredient}>
                {editingIngredientId ? <Save size={16} /> : <Plus size={16} />}
                {editingIngredientId ? "Salvar insumo" : "Adicionar insumo"}
              </button>
              {editingIngredientId && (
                <button className="secondary compact" onClick={resetIngredientForm}>
                  <X size={16} /> Cancelar
                </button>
              )}
            </div>
            <div className="inventory-stock-grid">
              {state.inventory.map((item) => {
                const supplierItem = state.suppliers.find((supplierItem) => supplierItem.id === item.supplier_id);
                const isCritical = Number(item.stock) <= Number(item.critical_level);
                return (
                  <article className={`inventory-stock-card ${isCritical ? "is-critical" : ""}`} key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.stock} {item.unit} em estoque - minimo {item.critical_level} {item.unit}</p>
                      <span>{supplierItem?.name || "Sem fornecedor"} | vence {item.expires_at}</span>
                    </div>
                    <div className="inventory-actions">
                      <button className="secondary compact" onClick={() => editIngredient(item)}>
                        <Edit3 size={14} /> Editar
                      </button>
                      <button
                        className="danger-button compact"
                        onClick={() =>
                          runAction(
                            () => api(`/inventory/ingredients/${item.id}`, { method: "DELETE" }, token),
                            "Insumo removido.",
                          )
                        }
                      >
                        <Trash2 size={14} /> Excluir
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {tab === "fornecedores" && (
        <section className="admin-panel">
          <header>
            <h3>{editingSupplierId ? "Editar fornecedor" : "Fornecedores e contatos"}</h3>
            <span>{state.suppliers.length} parceiros</span>
          </header>
          <div className="form-row stacked supplier-form">
            <input placeholder="Nome do fornecedor" value={supplier.name} onChange={(e) => setSupplier({ ...supplier, name: e.target.value })} />
            <input placeholder="E-mail comercial" value={supplier.email} onChange={(e) => setSupplier({ ...supplier, email: e.target.value })} />
            <input placeholder="WhatsApp com DDD" value={supplier.whatsapp} onChange={(e) => setSupplier({ ...supplier, whatsapp: e.target.value })} />
            <button className="primary compact" onClick={saveSupplier}>
              {editingSupplierId ? <Save size={16} /> : <Plus size={16} />}
              {editingSupplierId ? "Salvar fornecedor" : "Adicionar fornecedor"}
            </button>
            {editingSupplierId && (
              <button className="secondary compact" onClick={resetSupplierForm}>
                <X size={16} /> Cancelar
              </button>
            )}
          </div>
          <div className="supplier-grid">
            {state.suppliers.map((supplier) => {
              const suppliedItems = state.inventory.filter((item) => item.supplier_id === supplier.id);
              return (
                <article className="supplier-card" key={supplier.id}>
                  <div className="supplier-icon"><ShoppingBag size={22} /></div>
                  <div>
                    <strong>{supplier.name}</strong>
                    <p>{supplier.email}</p>
                    <p>{supplier.whatsapp}</p>
                  </div>
                  <div className="supplier-items">
                    {suppliedItems.map((item) => (
                      <span key={item.id}>{item.name}: {item.stock} {item.unit}</span>
                    ))}
                  </div>
                  <a className="secondary compact" href={`https://wa.me/${String(supplier.whatsapp).replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
                    <MessageCircle size={15} /> WhatsApp
                  </a>
                  <div className="supplier-actions">
                    <button className="secondary compact" onClick={() => editSupplier(supplier)}>
                      <Edit3 size={14} /> Editar
                    </button>
                    <button
                      className="danger-button compact"
                      onClick={() =>
                        runAction(
                          () => api(`/inventory/suppliers/${supplier.id}`, { method: "DELETE" }, token),
                          "Fornecedor removido.",
                        )
                      }
                    >
                      <Trash2 size={14} /> Excluir
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {tab === "clientes" && (
        <section className="admin-panel crm-panel">
          <header><h3>Clientes do cardapio digital</h3><span>{customerInsights.length} leads</span></header>
          <div className="crm-grid">
            {customerInsights.map((customer) => (
              <article className="crm-customer-card" key={customer.id}>
                <div className="crm-customer-head">
                  <div>
                    <strong>{customer.name}</strong>
                    <p>{customer.whatsapp}</p>
                  </div>
                  <span className="pill">{customer.orders.length} pedido(s)</span>
                </div>
                <div className="crm-metrics">
                  <span><b>{money(customer.totalSpent)}</b><small>consumo total</small></span>
                  <span><b>{money(customer.averageTicket)}</b><small>ticket medio</small></span>
                  <span><b>{customer.favorite?.name || "Sem favorito"}</b><small>mais consumido</small></span>
                </div>
                <div className="crm-orders-list">
                  {(customer.orders.length ? customer.orders : []).slice(0, 4).map((order) => (
                    <div key={order.id}>
                      <strong>{order.id} - {money(order.total)}</strong>
                      <p>{(order.items || []).map((item) => `${item.quantity}x ${item.name}`).join(", ")}</p>
                    </div>
                  ))}
                  {!customer.orders.length && <p className="empty">Cliente ainda nao enviou pedido pelo cardapio.</p>}
                </div>
                <div className="crm-favorites">
                  {customer.items.slice(0, 4).map((item) => (
                    <span key={item.name}>{item.qty}x {item.name}</span>
                  ))}
                </div>
                <a className="primary compact" href={buildWhatsAppLink(customer)} target="_blank" rel="noreferrer">
                  <MessageCircle size={15} /> Promocao no WhatsApp
                </a>
              </article>
            ))}
            {!customerInsights.length && <p className="empty">Nenhum cliente capturado ainda pelo cardapio digital.</p>}
          </div>
        </section>
      )}

      {tab === "usuarios" && (
        <section className="admin-panel">
          <header>
            <h3>{editingUserId ? "Editar funcionario" : "Funcionarios e permissoes"}</h3>
            <span>{state.users.length} usuarios</span>
          </header>
          <div className="form-row stacked admin-user-form">
            <input placeholder="Nome" value={employee.name} onChange={(e) => setEmployee({ ...employee, name: e.target.value })} />
            <input placeholder="Login/e-mail" value={employee.email} onChange={(e) => setEmployee({ ...employee, email: e.target.value })} />
            <input
              placeholder={editingUserId ? "Nova senha (opcional)" : "Senha"}
              value={employee.password}
              onChange={(e) => setEmployee({ ...employee, password: e.target.value })}
            />
            <select value={employee.role} onChange={(e) => setEmployee({ ...employee, role: e.target.value })}>
              <option value="garcom">Garcom</option>
              <option value="caixa">Caixa</option>
              <option value="gerente">Gerente</option>
              <option value="admin">Admin</option>
            </select>
            <button className="primary compact" onClick={saveUser}>
              {editingUserId ? <Save size={16} /> : <Plus size={16} />}
              {editingUserId ? "Salvar usuario" : "Criar usuario"}
            </button>
            {editingUserId && (
              <button className="secondary compact" onClick={resetEmployeeForm}>
                <X size={16} /> Cancelar
              </button>
            )}
          </div>
          <div className="list slim">
            {state.users.map((item) => (
              <article className="list-card" key={item.id}>
                <div><strong>{item.name}</strong><p>{item.email}</p></div>
                <div className="user-card-actions">
                  <span className="pill">{roleLabels[item.role]}</span>
                  <button className="secondary compact" onClick={() => editUser(item)}>
                    <Edit3 size={14} /> Editar
                  </button>
                  <button
                    className="danger-button compact"
                    onClick={() =>
                      runAction(
                        () => api(`/users/${item.id}`, { method: "DELETE" }, token),
                        "Usuario removido.",
                      )
                    }
                  >
                    <Trash2 size={14} /> Remover
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

