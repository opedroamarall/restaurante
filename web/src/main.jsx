import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BadgeDollarSign,
  Boxes,
  ChefHat,
  ClipboardList,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Users,
  Utensils,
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

function money(value) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);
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
  const customerUrl = `http://127.0.0.1:5173/cliente?mesa=${tableId}`;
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
  const [cartCleared, setCartCleared] = useState(false);
  const [orderSent, setOrderSent] = useState(false);
  const [cartMinimized, setCartMinimized] = useState(false);

  async function loadCustomerData() {
    const [restaurantData, menuData, orderData] = await Promise.all([
      api("/public/restaurant"),
      api("/public/menu"),
      api(`/public/tables/${tableId}/orders`),
    ]);
    setRestaurant(restaurantData);
    setMenu(menuData);
    setOrders(orderData);
  }

  useEffect(() => {
    loadCustomerData();
    const timer = setInterval(loadCustomerData, 3500);
    return () => clearInterval(timer);
  }, [tableId]);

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
      setNotice(error.message || "Nao foi possivel enviar o pedido.");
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
      await api("/public/waiter-call", {
        method: "POST",
        body: JSON.stringify({ table_id: tableId, customer_id: customer.id, reason: "chamado_mesa" }),
      });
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
    const byName = item.name.toLowerCase().includes(query.toLowerCase());
    const byCategory = category === "Todas" || item.category === category;
    return byName && byCategory;
  });
  const categoryOrder = ["Entradas", "Acompanhamentos", "Pratos Principais", "Bebidas", "Sobremesas"];
  const groupedMenu = categoryOrder
    .map((categoryName) => ({
      categoryName,
      items: filteredMenu.filter((item) => item.category === categoryName),
    }))
    .filter((group) => group.items.length > 0);
  const subtotal = Object.values(cart).reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal * 0.05;
  const cartItemsCount = Object.values(cart).reduce((sum, item) => sum + item.quantity, 0);

  return (
    <main className="customer-shell">
      <header className="customer-header">
        <div>
          <span>Mesa {tableId.replace("mesa_", "")}</span>
          <h1>{restaurant?.name || "Cardapio digital"}</h1>
        </div>
        <a href="/equipe">Equipe</a>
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
                        <img
                          src={item.image_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80"}
                          alt={item.name}
                        />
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
                    <button className={`secondary action-btn ${isCallingWaiter ? "is-loading" : ""}`} onClick={callWaiter} disabled={isCallingWaiter}>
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
        <h1>RestoControl</h1>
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
  });
  const [active, setActive] = useState("operacao");
  const [notice, setNotice] = useState("");

  const canManage = ["admin", "gerente"].includes(user.role);
  const canCheckout = ["admin", "gerente", "caixa"].includes(user.role);
  const canKitchen = ["admin", "gerente", "garcom"].includes(user.role);

  async function load() {
    const common = [
      api("/tenants/me", {}, token),
      api("/tables", {}, token),
      api("/menu", {}, token),
      api("/orders", {}, token),
    ];
    const management = canManage
      ? [
          api("/inventory", {}, token),
          api("/inventory/critical", {}, token),
          api("/crm/customers", {}, token),
          api("/crm/events", {}, token),
          api("/users", {}, token),
        ]
      : [];
    const paymentsReq = [api("/orders/payments", {}, token)];
    const waiterCallsReq = user.role === "garcom" ? [api("/public/waiter-calls")] : [];

    const result = await Promise.all([...common, ...management, ...paymentsReq, ...waiterCallsReq]);
    const paymentsIndex = common.length + management.length;
    const waiterCallsIndex = paymentsIndex + 1;
    setState({
      tenant: result[0],
      tables: result[1],
      menu: result[2],
      orders: result[3],
      inventory: canManage ? result[4] : [],
      critical: canManage ? result[5] : [],
      customers: canManage ? result[6] : [],
      events: canManage ? result[7] : [],
      users: canManage ? result[8] : [],
      payments: result[paymentsIndex] || [],
      waiterCalls: user.role === "garcom" ? (result[waiterCallsIndex] || []) : [],
    });
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 3500);
    return () => clearInterval(timer);
  }, [token, user.role]);

  async function runAction(action, success) {
    try {
      await action();
      setNotice(success);
      await load();
      setTimeout(() => setNotice(""), 2500);
    } catch (err) {
      setNotice(err.message);
    }
  }

  const tabs = useMemo(() => {
    const base = [{ id: "operacao", label: "Operacao", icon: ClipboardList }];
    if (canKitchen) base.push({ id: "cozinha", label: "Cozinha", icon: ChefHat });
    if (canCheckout) base.push({ id: "caixa", label: "Caixa", icon: BadgeDollarSign });
    if (canManage) {
      base.push({ id: "gestao", label: "Gestao", icon: Boxes });
      base.push({ id: "cadastros", label: "Cadastros", icon: Users });
    }
    return base;
  }, [canManage, canCheckout, canKitchen]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="sidebar-title">
            <Utensils size={22} />
            <span>RestoControl</span>
          </div>
          <p>{state.tenant?.name || "Carregando restaurante"}</p>
        </div>
        <nav>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} className={active === tab.id ? "active" : ""} onClick={() => setActive(tab.id)}>
                <Icon size={18} /> {tab.label}
              </button>
            );
          })}
        </nav>
        <button className="ghost" onClick={onLogout}>
          <LogOut size={17} /> Sair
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
          <button className="secondary" onClick={load}>
            <RefreshCw size={16} /> Atualizar
          </button>
        </header>

        {notice && <div className="notice">{notice}</div>}

        {active === "operacao" && <Operation state={state} token={token} user={user} runAction={runAction} />}
        {active === "cozinha" && <KitchenTvScreen state={state} token={token} runAction={runAction} />}
        {active === "caixa" && <Cashier state={state} token={token} runAction={runAction} />}
        {active === "gestao" && <Management state={state} />}
        {active === "cadastros" && <Registrations state={state} token={token} runAction={runAction} />}
      </section>
    </main>
  );
}

function Operation({ state, token, runAction }) {
  const [tableId, setTableId] = useState("mesa_2");
  const [itemId, setItemId] = useState("item_lasanha");
  const [quantity, setQuantity] = useState(1);
  const [itemNotes, setItemNotes] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("todas");
  const [paymentMethod, setPaymentMethod] = useState("pix");
  const [receivedAmount, setReceivedAmount] = useState("");
  const categories = ["todas", ...new Set(state.menu.map((item) => item.category))];
  const filteredMenu = state.menu.filter((item) => {
    const matchesText = item.name.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === "todas" || item.category === category;
    return matchesText && matchesCategory;
  });

  function createOrder() {
    return runAction(
      () =>
        api(
          "/orders",
          {
            method: "POST",
            body: JSON.stringify({
              table_id: tableId,
              items: [{ menu_item_id: itemId, quantity: Number(quantity), notes: itemNotes || null }],
            }),
          },
          token,
        ),
      "Comanda fechada e enviada para a cozinha.",
    );
  }

  function setStatus(orderId, status) {
    return runAction(
      () => api(`/orders/${orderId}/status?status=${status}`, { method: "POST" }, token),
      "Status atualizado.",
    );
  }

  function acknowledgeWaiterCall(eventId) {
    return runAction(
      () => api(`/public/waiter-calls/${eventId}/ack`, { method: "POST" }, token),
      "Chamado da mesa marcado como atendido.",
    );
  }

  function closePaymentAtWaiter() {
    const tableOrders = state.orders.filter((order) => order.table_id === tableId && !["paid", "cancelled"].includes(order.status));
    const total = tableOrders.reduce((sum, order) => sum + order.total, 0);
    if (!total) {
      return runAction(() => Promise.reject(new Error("Nao ha comanda aberta nesta mesa.")), "");
    }
    const paidAmount = paymentMethod === "cash" ? Number(receivedAmount || 0) : total;
    return runAction(
      () =>
        api(
          `/orders/tables/${tableId}/checkout`,
          {
            method: "POST",
            body: JSON.stringify({
              payment_method: paymentMethod,
              paid_amount: paymentMethod === "cash" ? paidAmount : total,
              external_reference: `waiter-${paymentMethod}-${Date.now()}`,
            }),
          },
          token,
        ),
      "Pagamento recebido pelo garcom e informado no caixa.",
    );
  }

  return (
    <div className="grid two">
      <section className="panel">
        <h3>Nova comanda</h3>
        <div className="filter-bar">
          <input placeholder="Buscar produto no cardapio" value={query} onChange={(event) => setQuery(event.target.value)} />
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item === "todas" ? "Todas as categorias" : item}
              </option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>
            Mesa
            <select value={tableId} onChange={(event) => setTableId(event.target.value)}>
              {state.tables.map((table) => (
                <option key={table.id} value={table.id}>
                  Mesa {table.number} · {table.status}
                </option>
              ))}
            </select>
          </label>
          <label>
            Produto
            <select value={itemId} onChange={(event) => setItemId(event.target.value)}>
              {filteredMenu.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {money(item.price)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Qtd
            <input type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          </label>
          <button className="primary compact" onClick={createOrder}>
            <Plus size={16} /> Fechar comanda
          </button>
        </div>
        <label>
          Observacoes do pedido
          <textarea
            placeholder="Ex.: retirar ingredientes, carne ao ponto, sem pimenta..."
            value={itemNotes}
            onChange={(event) => setItemNotes(event.target.value)}
          />
        </label>

        <h3>Mesas</h3>
        <div className="tile-grid">
          {state.tables.map((table) => (
            <div className="tile" key={table.id}>
              <strong>Mesa {table.number}</strong>
              <span>{table.status}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>Chamados do Garcom</h3>
        <div className="list">
          {state.waiterCalls.map((call) => (
            <article key={call.id} className="list-card">
              <div>
                <strong>Mesa {call.payload.table_id.replace("mesa_", "")} chamou</strong>
                <p>{call.payload.customer_name} · {call.payload.reason}</p>
              </div>
              <button className="secondary" onClick={() => acknowledgeWaiterCall(call.id)}>
                Atender
              </button>
            </article>
          ))}
          {!state.waiterCalls.length && <p className="empty">Nenhum chamado pendente no momento.</p>}
        </div>

        <h3>Pagamento no Garcom</h3>
        <div className="waiter-payment">
          <label>
            Mesa
            <select value={tableId} onChange={(event) => setTableId(event.target.value)}>
              {state.tables.map((table) => (
                <option key={table.id} value={table.id}>Mesa {table.number}</option>
              ))}
            </select>
          </label>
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
          {paymentMethod === "cash" && (
            <label>
              Valor recebido
              <input type="number" min="0" step="0.01" value={receivedAmount} onChange={(event) => setReceivedAmount(event.target.value)} />
            </label>
          )}
          <button className="primary" onClick={closePaymentAtWaiter}>Finalizar pagamento</button>
        </div>

        <h3>
          <ChefHat size={18} /> Cozinha KDS
        </h3>
        <div className="list">
          {state.orders
            .filter((order) => ["pending", "preparing"].includes(order.status))
            .map((order) => (
              <article key={order.id} className="list-card">
                <div>
                  <strong>{order.id} · {order.table_id}</strong>
                  <p>
                    {order.items
                      .map((item) => `${item.quantity}x ${item.name}${item.notes ? ` (${item.notes})` : ""}`)
                      .join(", ")}
                  </p>
                  <span>{order.status}</span>
                </div>
                <button className="secondary" onClick={() => setStatus(order.id, order.status === "pending" ? "preparing" : "ready")}>
                  {order.status === "pending" ? "Preparar" : "Pronto"}
                </button>
              </article>
            ))}
          {!state.orders.some((order) => ["pending", "preparing"].includes(order.status)) && <p className="empty">Nenhum pedido na fila.</p>}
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
  const revenue = state.orders.filter((order) => order.status === "paid").reduce((sum, order) => sum + order.total, 0);
  return (
    <div className="grid two">
      <section className="metric-row">
        <div className="metric"><span>Faturamento pago</span><strong>{money(revenue)}</strong></div>
        <div className="metric"><span>Clientes CRM</span><strong>{state.customers.length}</strong></div>
        <div className="metric"><span>Alertas estoque</span><strong>{state.critical.length}</strong></div>
      </section>
      <section className="panel">
        <h3>Estoque e suprimentos</h3>
        <div className="list slim">
          {state.inventory.map((item) => (
            <article key={item.id} className="list-card">
              <div>
                <strong>{item.name}</strong>
                <p>{item.stock} {item.unit} - minimo {item.critical_level}</p>
              </div>
              <span className={item.stock <= item.critical_level ? "pill danger" : "pill"}>{item.expires_at}</span>
            </article>
          ))}
        </div>
      </section>
      <section className="panel">
        <h3>CRM e automacoes</h3>
        <div className="list slim">
          {state.events.map((event) => (
            <article key={event.id} className="list-card">
              <div>
                <strong>{event.type}</strong>
                <p>{event.created_at}</p>
              </div>
            </article>
          ))}
          {!state.events.length && <p className="empty">Nenhuma automacao disparada ainda.</p>}
        </div>
      </section>
      <section className="panel">
        <h3>Acessos de gerente/admin</h3>
        <div className="access-grid">
          <span>Usuarios e permissoes</span>
          <span>Produtos e cardapio</span>
          <span>Estoque e fornecedores</span>
          <span>CRM e campanhas</span>
          <span>Historico financeiro</span>
          <span>Eventos fiscais</span>
        </div>
      </section>
    </div>
  );
}

function Registrations({ state, token, runAction }) {
  const [employee, setEmployee] = useState({ name: "", email: "", password: "", role: "garcom" });
  const [product, setProduct] = useState({ name: "", category: "Massas", price: "" });

  return (
    <div className="grid two">
      <section className="panel">
        <h3>
          <Users size={18} /> Funcionarios e permissoes
        </h3>
        <div className="form-row stacked">
          <input placeholder="Nome" value={employee.name} onChange={(e) => setEmployee({ ...employee, name: e.target.value })} />
          <input placeholder="Login/e-mail" value={employee.email} onChange={(e) => setEmployee({ ...employee, email: e.target.value })} />
          <input placeholder="Senha" value={employee.password} onChange={(e) => setEmployee({ ...employee, password: e.target.value })} />
          <select value={employee.role} onChange={(e) => setEmployee({ ...employee, role: e.target.value })}>
            <option value="garcom">Garcom</option>
            <option value="caixa">Caixa</option>
            <option value="gerente">Gerente</option>
            <option value="admin">Admin</option>
          </select>
          <button
            className="primary compact"
            onClick={() =>
              runAction(
                () => api("/users", { method: "POST", body: JSON.stringify(employee) }, token),
                "Usuario criado com permissoes aplicadas.",
              )
            }
          >
            <Plus size={16} /> Criar usuario
          </button>
        </div>
        <div className="list slim">
          {state.users.map((item) => (
            <article className="list-card" key={item.id}>
              <div><strong>{item.name}</strong><p>{item.email}</p></div>
              <span className="pill">{roleLabels[item.role]}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>
          <ShoppingBag size={18} /> Produtos e cardapio
        </h3>
        <div className="form-row stacked">
          <input placeholder="Produto" value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value })} />
          <input placeholder="Categoria" value={product.category} onChange={(e) => setProduct({ ...product, category: e.target.value })} />
          <input placeholder="Preco" type="number" value={product.price} onChange={(e) => setProduct({ ...product, price: e.target.value })} />
          <button
            className="primary compact"
            onClick={() =>
              runAction(
                () => api("/menu", { method: "POST", body: JSON.stringify({ ...product, price: Number(product.price), recipe: [] }) }, token),
                "Produto criado no cardapio.",
              )
            }
          >
            <Plus size={16} /> Criar produto
          </button>
        </div>
        <div className="list slim">
          {state.menu.map((item) => (
            <article className="list-card" key={item.id}>
              <div><strong>{item.name}</strong><p>{item.category}</p></div>
              <span className="pill">{money(item.price)}</span>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);

