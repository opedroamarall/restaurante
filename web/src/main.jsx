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
  const isCustomerRoute = window.location.pathname.startsWith("/cliente");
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

  if (!token || !user) return <Login onLogin={handleLogin} />;

  return <Workspace token={token} user={user} onLogout={logout} />;
}

function CustomerMenu() {
  const tableId = new URLSearchParams(window.location.search).get("mesa") || "mesa_2";
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customer, setCustomer] = useState(() => JSON.parse(sessionStorage.getItem("customer") || "null"));
  const [lead, setLead] = useState({ name: "", whatsapp: "" });
  const [cart, setCart] = useState({});
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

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
  }

  async function submitOrder() {
    const items = Object.values(cart).map(({ menu_item_id, quantity }) => ({ menu_item_id, quantity }));
    if (!items.length) {
      setNotice("Escolha pelo menos um produto.");
      return;
    }
    await api("/public/orders", {
      method: "POST",
      body: JSON.stringify({ table_id: tableId, customer_id: customer.id, items }),
    });
    setCart({});
    setNotice("Pedido enviado para a cozinha.");
    await loadCustomerData();
  }

  const filteredMenu = menu.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  const subtotal = Object.values(cart).reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal * 0.05;

  return (
    <main className="customer-shell">
      <header className="customer-header">
        <div>
          <span>Mesa {tableId.replace("mesa_", "")}</span>
          <h1>{restaurant?.name || "Cardapio digital"}</h1>
        </div>
        <a href="/">Equipe</a>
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
          <section className="panel">
            <h3>Cardapio</h3>
            <input placeholder="Buscar prato ou bebida" value={query} onChange={(event) => setQuery(event.target.value)} />
            <div className="menu-list">
              {filteredMenu.map((item) => (
                <article className="menu-item" key={item.id}>
                  <div>
                    <span>{item.category}</span>
                    <strong>{item.name}</strong>
                    <p>{money(item.price)}</p>
                  </div>
                  <button className="secondary" onClick={() => addToCart(item)}>Adicionar</button>
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
            <h3>Seu pedido</h3>
            <div className="list slim">
              {Object.values(cart).map((item) => (
                <article className="list-card" key={item.menu_item_id}>
                  <div><strong>{item.quantity}x {item.name}</strong><p>{money(item.price * item.quantity)}</p></div>
                </article>
              ))}
              {!Object.keys(cart).length && <p className="empty">Nenhum item selecionado.</p>}
            </div>
            <div className="customer-total">
              <span>Subtotal {money(subtotal)}</span>
              <span>Desconto clube {money(discount)}</span>
              <strong>Total {money(subtotal - discount)}</strong>
            </div>
            <button className="primary" onClick={submitOrder}>Enviar para cozinha</button>

            <h3>Pedidos da mesa</h3>
            <div className="list slim">
              {orders.map((order) => (
                <article className="list-card" key={order.id}>
                  <div>
                    <strong>{order.id} · {order.status}</strong>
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
  });
  const [active, setActive] = useState("operacao");
  const [notice, setNotice] = useState("");

  const canManage = ["admin", "gerente"].includes(user.role);
  const canCheckout = ["admin", "gerente", "caixa"].includes(user.role);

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
    const cashier = canCheckout ? [api("/orders/payments", {}, token)] : [];

    const result = await Promise.all([...common, ...management, ...cashier]);
    const paymentsIndex = common.length + management.length;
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
      payments: canCheckout ? result[paymentsIndex] : [],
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
    if (canCheckout) base.push({ id: "caixa", label: "Caixa", icon: BadgeDollarSign });
    if (canManage) {
      base.push({ id: "gestao", label: "Gestao", icon: Boxes });
      base.push({ id: "cadastros", label: "Cadastros", icon: Users });
    }
    return base;
  }, [canManage, canCheckout]);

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
              {user.name} · {roleLabels[user.role]}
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
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("todas");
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
            body: JSON.stringify({ table_id: tableId, items: [{ menu_item_id: itemId, quantity: Number(quantity) }] }),
          },
          token,
        ),
      "Pedido enviado para a cozinha.",
    );
  }

  function setStatus(orderId, status) {
    return runAction(
      () => api(`/orders/${orderId}/status?status=${status}`, { method: "POST" }, token),
      "Status atualizado.",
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
            <Plus size={16} /> Lançar
          </button>
        </div>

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
                  <p>{order.items.map((item) => `${item.quantity}x ${item.name}`).join(", ")}</p>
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
              <strong>{payment.id} · {paymentLabels[payment.method]}</strong>
              <p>Mesa: {payment.table_id} · Pedidos: {payment.order_ids.join(", ")}</p>
              <p>Referencia: {payment.external_reference || "PDV manual"} · Processador: {payment.processor}</p>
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
                <p>{item.stock} {item.unit} · minimo {item.critical_level}</p>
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
