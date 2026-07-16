import React, { useEffect, useMemo, useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const TOKEN_KEY = 'shop_access_token';
const EMPTY_PRODUCT = {
  title: '',
  description: '',
  price: '',
  category: '',
  stock: '',
  image: null,
};
const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const USER_ROLES = ['user', 'seller', 'admin'];

function decodeToken(token) {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

function money(value) {
  return `Rs. ${Number(value || 0).toLocaleString('en-IN')}`;
}

function App() {
  const [mode, setMode] = useState('login');
  const [activeTab, setActiveTab] = useState('shop');
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingProductId, setEditingProductId] = useState('');
  const [cartQuantities, setCartQuantities] = useState({});
  const [addQuantities, setAddQuantities] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(null);
  const [cartTotal, setCartTotal] = useState(0);
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [users, setUsers] = useState([]);

  const currentUser = useMemo(() => decodeToken(accessToken), [accessToken]);
  const role = currentUser?.role || 'user';
  const isLoggedIn = Boolean(accessToken);
  const canManageProducts = role === 'seller' || role === 'admin';
  const isAdmin = role === 'admin';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const googleToken = params.get('accessToken');
    const oauthError = params.get('oauthError');

    if (googleToken) {
      setAccessToken(googleToken);
      setActiveTab('shop');
      showSuccess('Signed in with Google.');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (oauthError) {
      showError(new Error('Google sign-in failed. Please try again.'));
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    localStorage.setItem(TOKEN_KEY, accessToken);
    loadInitialData(accessToken, role);
  }, [accessToken, role]);

  async function request(path, options = {}) {
    const { token, headers = {}, ...fetchOptions } = options;
    const isFormData = fetchOptions.body instanceof FormData;
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      credentials: 'include',
      headers: {
        ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.error || 'Request failed');
    }
    return data;
  }

  function authHeaders(token = accessToken) {
    return { token };
  }

  function showSuccess(message) {
    setStatus({ type: 'success', message });
  }

  function showError(error) {
    setStatus({ type: 'error', message: error.message || String(error) });
  }

  function updateAuthField(event) {
    const { name, value } = event.target;
    setAuthForm((current) => ({ ...current, [name]: value }));
  }

  function updateProductField(event) {
    const { files, name, type, value } = event.target;
    const nextValue = type === 'file' ? files?.[0] || null : value;
    setProductForm((current) => ({ ...current, [name]: nextValue }));
  }

  function startGoogleLogin() {
    window.location.href = `${API_BASE_URL}/api/auth/google/login`;
  }

  async function loadInitialData(token, userRole) {
    setIsLoading(true);
    setStatus({ type: '', message: '' });
    try {
      await Promise.all([
        loadProducts(token),
        loadCart(token),
        loadOrders(token),
        userRole === 'admin' ? loadUsers(token) : Promise.resolve(),
        userRole === 'admin' ? loadAdminOrders(token) : Promise.resolve(),
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadProducts(token = accessToken) {
    try {
      const data = await request('/api/products/getAll', { method: 'GET', ...authHeaders(token) });
      setProducts(data.products || []);
    } catch (error) {
      showError(error);
    }
  }

  async function loadCart(token = accessToken) {
    try {
      const data = await request('/api/carts', { method: 'GET', ...authHeaders(token) });
      setCart(data.cart);
      setCartQuantities(
        Object.fromEntries((data.cart?.items || []).map((item) => [item.product?._id || item.product, item.quantity]))
      );
      await loadCartTotal(token);
    } catch (error) {
      if (/cart not found/i.test(error.message)) {
        setCart(null);
        setCartTotal(0);
        setCartQuantities({});
        return;
      }
      showError(error);
    }
  }

  async function loadCartTotal(token = accessToken) {
    try {
      const data = await request('/api/carts/getTotal', { method: 'GET', ...authHeaders(token) });
      setCartTotal(data.totalBill || 0);
    } catch (error) {
      if (!/cart not found/i.test(error.message)) showError(error);
    }
  }

  async function loadOrders(token = accessToken) {
    try {
      const data = await request('/api/orders', { method: 'GET', ...authHeaders(token) });
      setOrders(data.orders || []);
    } catch (error) {
      showError(error);
    }
  }

  async function loadUsers(token = accessToken) {
    try {
      const data = await request('/api/users/getAll', { method: 'GET', ...authHeaders(token) });
      setUsers(data.users || []);
    } catch (error) {
      showError(error);
    }
  }

  async function loadAdminOrders(token = accessToken) {
    try {
      const data = await request('/api/orders/all', { method: 'GET', ...authHeaders(token) });
      setAdminOrders(data.orders || []);
    } catch (error) {
      showError(error);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      await request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(authForm),
      });
      setMode('login');
      setAuthForm((current) => ({ ...current, password: '' }));
      showSuccess('Registration successful. Sign in to continue.');
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const data = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: authForm.email, password: authForm.password }),
      });
      setAccessToken(data.accessToken);
      setAuthForm({ name: '', email: '', password: '' });
      setActiveTab('shop');
      showSuccess('Signed in successfully.');
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function refreshSession() {
    try {
      const data = await request('/api/auth/refresh', { method: 'POST' });
      setAccessToken(data.accessToken);
      showSuccess('Session refreshed.');
    } catch (error) {
      clearSession();
      showError(error);
    }
  }

  async function handleLogout() {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } catch {
      // Local logout should still happen even if the API is unavailable.
    } finally {
      clearSession();
      showSuccess('Logged out successfully.');
    }
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    setAccessToken('');
    setActiveTab('shop');
    setProducts([]);
    setCart(null);
    setCartTotal(0);
    setOrders([]);
    setAdminOrders([]);
    setUsers([]);
    setMode('login');
  }

  async function addToCart(productId) {
    const quantity = Number(addQuantities[productId] || 1);
    try {
      await request('/api/carts/addToCart', {
        method: 'POST',
        ...authHeaders(),
        body: JSON.stringify({ productId, quantity }),
      });
      await loadCart();
      showSuccess('Product added to cart.');
    } catch (error) {
      showError(error);
    }
  }

  async function updateCartItem(productId) {
    const quantity = Number(cartQuantities[productId] || 1);
    try {
      await request('/api/carts', {
        method: 'PATCH',
        ...authHeaders(),
        body: JSON.stringify({ productId, quantity }),
      });
      await loadCart();
      showSuccess('Cart updated.');
    } catch (error) {
      showError(error);
    }
  }

  async function removeCartItem(productId) {
    try {
      await request(`/api/carts/${productId}`, { method: 'DELETE', ...authHeaders() });
      await loadCart();
      showSuccess('Product removed from cart.');
    } catch (error) {
      showError(error);
    }
  }

  async function placeOrder() {
    try {
      await request('/api/orders', { method: 'POST', ...authHeaders() });
      await Promise.all([loadCart(), loadOrders(), loadProducts()]);
      showSuccess('Order placed successfully.');
    } catch (error) {
      showError(error);
    }
  }

  async function saveProduct(event) {
    event.preventDefault();
    const payload = new FormData();
    payload.append('title', productForm.title);
    payload.append('description', productForm.description);
    payload.append('price', Number(productForm.price));
    payload.append('category', productForm.category);
    payload.append('stock', Number(productForm.stock));
    if (productForm.image) payload.append('image', productForm.image);

    const jsonPayload = {
      title: productForm.title,
      description: productForm.description,
      price: Number(productForm.price),
      category: productForm.category,
      stock: Number(productForm.stock),
    };
    try {
      if (editingProductId) {
        await request(`/api/products/${editingProductId}`, {
          method: 'PATCH',
          ...authHeaders(),
          body: JSON.stringify(jsonPayload),
        });
        showSuccess('Product updated.');
      } else {
        await request('/api/products/create', {
          method: 'POST',
          ...authHeaders(),
          body: payload,
        });
        showSuccess('Product created.');
      }
      setProductForm(EMPTY_PRODUCT);
      setEditingProductId('');
      await loadProducts();
    } catch (error) {
      showError(error);
    }
  }

  function startEditProduct(product) {
    setEditingProductId(product._id);
    setProductForm({
      title: product.title || '',
      description: product.description || '',
      price: product.price ?? '',
      category: product.category || '',
      stock: product.stock ?? '',
      image: null,
    });
    setActiveTab('products');
  }

  async function deleteProduct(productId) {
    try {
      await request(`/api/products/${productId}`, { method: 'DELETE', ...authHeaders() });
      await loadProducts();
      showSuccess('Product deleted.');
    } catch (error) {
      showError(error);
    }
  }

  async function updateUserRole(userId, nextRole) {
    try {
      await request(`/api/users/update/${userId}`, {
        method: 'PATCH',
        ...authHeaders(),
        body: JSON.stringify({ role: nextRole }),
      });
      await loadUsers();
      showSuccess('User role updated.');
    } catch (error) {
      showError(error);
    }
  }

  async function updateOrderStatus(orderId, nextStatus) {
    try {
      await request(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        ...authHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadAdminOrders();
      showSuccess('Order status updated.');
    } catch (error) {
      showError(error);
    }
  }

  if (!isLoggedIn) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="brand-block">
            <p className="eyebrow">E-Commerce</p>
            <h1>{mode === 'login' ? 'Login' : 'Register'}</h1>
            <p>{mode === 'login' ? 'Sign in to access your store account.' : 'Create a user account, then sign in.'}</p>
          </div>

          <div className="tabs auth-tabs" role="tablist" aria-label="Authentication mode">
            <button className={mode === 'login' ? 'active' : ''} type="button" onClick={() => setMode('login')}>
              Login
            </button>
            <button className={mode === 'register' ? 'active' : ''} type="button" onClick={() => setMode('register')}>
              Register
            </button>
          </div>

          <form className="auth-form" onSubmit={mode === 'login' ? handleLogin : handleRegister}>
            {mode === 'register' && (
              <label>
                Name
                <input autoComplete="name" name="name" onChange={updateAuthField} required type="text" value={authForm.name} />
              </label>
            )}
            <label>
              Email
              <input autoComplete="email" name="email" onChange={updateAuthField} required type="email" value={authForm.email} />
            </label>
            <label>
              Password
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                name="password"
                onChange={updateAuthField}
                required
                type="password"
                value={authForm.password}
              />
            </label>
            {status.message && <p className={`notice ${status.type}`}>{status.message}</p>}
            <button className="primary-button" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
            {mode === 'login' && (
              <>
                <div className="divider"><span>or</span></div>
                <button className="google-button" type="button" onClick={startGoogleLogin}>
                  Sign in with Google
                </button>
              </>
            )}
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="dashboard">
        <header className="topbar">
          <div>
            <p className="eyebrow">Signed in as {role}</p>
            <h1>Store Dashboard</h1>
          </div>
          <div className="button-row">
            <button className="ghost-button dark" type="button" onClick={refreshSession}>
              Refresh session
            </button>
            <button className="secondary-button" type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <nav className="tabs app-tabs" aria-label="Dashboard sections">
          <button className={activeTab === 'shop' ? 'active' : ''} type="button" onClick={() => setActiveTab('shop')}>
            Shop
          </button>
          <button className={activeTab === 'cart' ? 'active' : ''} type="button" onClick={() => setActiveTab('cart')}>
            Cart
          </button>
          <button className={activeTab === 'orders' ? 'active' : ''} type="button" onClick={() => setActiveTab('orders')}>
            My Orders
          </button>
          {canManageProducts && (
            <button className={activeTab === 'products' ? 'active' : ''} type="button" onClick={() => setActiveTab('products')}>
              Products
            </button>
          )}
          {isAdmin && (
            <button className={activeTab === 'users' ? 'active' : ''} type="button" onClick={() => setActiveTab('users')}>
              Users
            </button>
          )}
          {isAdmin && (
            <button className={activeTab === 'adminOrders' ? 'active' : ''} type="button" onClick={() => setActiveTab('adminOrders')}>
              All Orders
            </button>
          )}
        </nav>

        {status.message && <p className={`notice page-notice ${status.type}`}>{status.message}</p>}
        {isLoading && <p className="muted page-loading">Loading account data...</p>}

        {activeTab === 'shop' && (
          <section className="content-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Catalog</p>
                <h2>Products</h2>
              </div>
              <button className="primary-button compact" type="button" onClick={() => loadProducts()}>
                Reload
              </button>
            </div>
            <div className="product-grid">
              {products.map((product) => (
                <article className="product-card" key={product._id}>
                  {product.image?.url && <img className="product-image" src={product.image.url} alt={product.title} />}
                  <div>
                    <p className="product-category">{product.category}</p>
                    <h3>{product.title}</h3>
                    <p>{product.description}</p>
                  </div>
                  <div className="product-meta">
                    <span>{money(product.price)}</span>
                    <span>{product.stock} in stock</span>
                  </div>
                  <div className="inline-actions">
                    <input
                      min="1"
                      type="number"
                      value={addQuantities[product._id] || 1}
                      onChange={(event) => setAddQuantities((current) => ({ ...current, [product._id]: event.target.value }))}
                    />
                    <button className="primary-button compact" type="button" onClick={() => addToCart(product._id)}>
                      Add to cart
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {!products.length && <p className="muted">No products found.</p>}
          </section>
        )}

        {activeTab === 'cart' && (
          <section className="content-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Checkout</p>
                <h2>Your Cart</h2>
              </div>
              <strong className="total-pill">{money(cartTotal)}</strong>
            </div>
            {cart?.items?.length ? (
              <>
                <div className="table-list">
                  {cart.items.map((item) => {
                    const product = item.product || {};
                    return (
                      <div className="row-card" key={product._id || item._id}>
                        <div>
                          <h3>{product.title}</h3>
                          <p>{money(product.price)} each</p>
                        </div>
                        <div className="inline-actions">
                          <input
                            min="1"
                            type="number"
                            value={cartQuantities[product._id] || item.quantity}
                            onChange={(event) => setCartQuantities((current) => ({ ...current, [product._id]: event.target.value }))}
                          />
                          <button className="ghost-button" type="button" onClick={() => updateCartItem(product._id)}>
                            Update
                          </button>
                          <button className="danger-button" type="button" onClick={() => removeCartItem(product._id)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button className="primary-button checkout-button" type="button" onClick={placeOrder}>
                  Place order
                </button>
              </>
            ) : (
              <p className="muted">Your cart is empty.</p>
            )}
          </section>
        )}

        {activeTab === 'orders' && <OrderList title="My Orders" orders={orders} />}

        {activeTab === 'products' && canManageProducts && (
          <section className="content-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Seller/Admin</p>
                <h2>{editingProductId ? 'Edit Product' : 'Create Product'}</h2>
              </div>
            </div>
            <form className="grid-form" onSubmit={saveProduct}>
              <input name="title" onChange={updateProductField} placeholder="Title" required value={productForm.title} />
              <input name="category" onChange={updateProductField} placeholder="Category" required value={productForm.category} />
              <input min="0" name="price" onChange={updateProductField} placeholder="Price" required type="number" value={productForm.price} />
              <input min="0" name="stock" onChange={updateProductField} placeholder="Stock" required type="number" value={productForm.stock} />
              <textarea
                name="description"
                onChange={updateProductField}
                placeholder="Description"
                required
                rows="3"
                value={productForm.description}
              />
              {!editingProductId && (
                <label className="file-field">
                  Product image
                  <input accept="image/*" name="image" onChange={updateProductField} type="file" />
                </label>
              )}
              <div className="button-row form-actions">
                <button className="primary-button compact" type="submit">
                  {editingProductId ? 'Update product' : 'Create product'}
                </button>
                {editingProductId && (
                  <button
                    className="ghost-button"
                    type="button"
                    onClick={() => {
                      setEditingProductId('');
                      setProductForm(EMPTY_PRODUCT);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="table-list spaced">
              {products.map((product) => (
                <div className="row-card" key={product._id}>
                  <div>
                    <h3>{product.title}</h3>
                    <p>{product.category} | {money(product.price)} | {product.stock} stock</p>
                  </div>
                  <div className="button-row">
                    <button className="ghost-button" type="button" onClick={() => startEditProduct(product)}>
                      Edit
                    </button>
                    <button className="danger-button" type="button" onClick={() => deleteProduct(product._id)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'users' && isAdmin && (
          <section className="content-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Admin</p>
                <h2>Users</h2>
              </div>
              <button className="primary-button compact" type="button" onClick={() => loadUsers()}>
                Reload users
              </button>
            </div>
            <div className="table-list">
              {users.map((user) => (
                <div className="row-card" key={user._id}>
                  <div>
                    <h3>{user.name}</h3>
                    <p>{user.email}</p>
                  </div>
                  <select value={user.role} onChange={(event) => updateUserRole(user._id, event.target.value)}>
                    {USER_ROLES.map((nextRole) => (
                      <option key={nextRole} value={nextRole}>
                        {nextRole}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'adminOrders' && isAdmin && (
          <OrderList title="All Orders" orders={adminOrders} onStatusChange={updateOrderStatus} />
        )}
      </section>
    </main>
  );
}

function OrderList({ title, orders, onStatusChange }) {
  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Orders</p>
          <h2>{title}</h2>
        </div>
      </div>
      {orders.length ? (
        <div className="table-list">
          {orders.map((order) => (
            <article className="row-card order-card" key={order._id}>
              <div>
                <h3>Order {order._id}</h3>
                <p>{money(order.totalAmount)} | {order.items?.length || 0} item(s)</p>
                <p>{order.items?.map((item) => `${item.title} x ${item.quantity}`).join(', ')}</p>
              </div>
              {onStatusChange ? (
                <select value={order.status} onChange={(event) => onStatusChange(order._id, event.target.value)}>
                  {ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="status-pill">{order.status}</span>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">No orders found.</p>
      )}
    </section>
  );
}

export default App;
