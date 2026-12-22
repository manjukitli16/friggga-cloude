const STORAGE = {
  users: 'smartsave_users',
  session: 'smartsave_session',
  data: 'smartsave_data',
  preferences: 'smartsave_preferences'
};

const categories = {
  expense: ['Food & dining', 'Transport', 'Housing', 'Shopping', 'Bills', 'Health', 'Education', 'Entertainment', 'Other'],
  income: ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other']
};

const colorMap = {
  'Food & dining': '#16a36a', Transport: '#4f46e5', Housing: '#14213d', Shopping: '#f59e0b',
  Bills: '#38bdf8', Health: '#ef4444', Education: '#8b5cf6', Entertainment: '#ec4899', Other: '#94a3b8'
};

let state = {
  transactions: [],
  budgets: [],
  goals: []
};
let currentUser = null;
let authMode = 'login';
let activePage = 'dashboard';
let selectedMonth = new Date();

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function money(value) {
  const prefs = read(STORAGE.preferences, { currency: 'INR' });
  const currency = prefs.currency || 'INR';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  })[char]);
}

function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('show');
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => el.classList.remove('show'), 2600);
}

function seedData() {
  const now = new Date();
  const month = value => {
    const date = new Date(now.getFullYear(), now.getMonth(), value);
    return date.toISOString().slice(0, 10);
  };
  return {
    transactions: [
      { id: uid(), type: 'income', amount: 72000, category: 'Salary', description: 'Monthly salary', date: month(1) },
      { id: uid(), type: 'expense', amount: 18500, category: 'Housing', description: 'Apartment rent', date: month(2) },
      { id: uid(), type: 'expense', amount: 4200, category: 'Food & dining', description: 'Groceries', date: month(5) },
      { id: uid(), type: 'expense', amount: 2400, category: 'Transport', description: 'Metro and cab', date: month(7) },
      { id: uid(), type: 'income', amount: 12000, category: 'Freelance', description: 'Design project', date: month(10) },
      { id: uid(), type: 'expense', amount: 3600, category: 'Bills', description: 'Utilities', date: month(12) },
      { id: uid(), type: 'expense', amount: 6800, category: 'Shopping', description: 'Home essentials', date: month(15) },
      { id: uid(), type: 'expense', amount: 1400, category: 'Entertainment', description: 'Movies and dinner', date: month(18) }
    ],
    budgets: [
      { id: uid(), category: 'Food & dining', limit: 12000 },
      { id: uid(), category: 'Transport', limit: 6000 },
      { id: uid(), category: 'Housing', limit: 22000 },
      { id: uid(), category: 'Shopping', limit: 8000 }
    ],
    goals: [
      { id: uid(), name: 'Family vacation', target: 100000, saved: 72000, date: '2026-12-31' },
      { id: uid(), name: 'Emergency fund', target: 150000, saved: 51000, date: '2027-06-30' }
    ]
  };
}

function loadState() {
  state = read(STORAGE.data, null);
  if (!state || !Array.isArray(state.transactions)) {
    state = seedData();
    write(STORAGE.data, state);
  }
}

function saveState() {
  write(STORAGE.data, state);
}

function showView(view) {
  document.querySelector('#landing-view').classList.toggle('hidden', view !== 'landing');
  document.querySelector('#auth-view').classList.toggle('hidden', view !== 'auth');
  document.querySelector('#app-view').classList.toggle('hidden', view !== 'app');
  document.body.classList.toggle('app-body', view === 'app');
}

function setAuthMode(mode) {
  authMode = mode;
  const register = mode === 'register';
  document.querySelector('#auth-eyebrow').textContent = register ? 'START YOUR JOURNEY' : 'WELCOME BACK';
  document.querySelector('#auth-title').textContent = register ? 'Create your SmartSave account' : 'Log in to SmartSave';
  document.querySelector('#auth-subtitle').textContent = register ? 'Set up your profile and take control of every rupee.' : 'Enter your details to continue to your dashboard.';
  document.querySelector('#name-field').classList.toggle('hidden', !register);
  document.querySelector('#auth-options').classList.toggle('hidden', register);
  document.querySelector('#auth-submit').textContent = register ? 'Create account' : 'Log in';
  document.querySelector('.auth-switch').innerHTML = register
    ? 'Already have an account? <button id="auth-switch" type="button">Log in</button>'
    : 'New to SmartSave? <button id="auth-switch" type="button">Create an account</button>';
  document.querySelector('#auth-switch').addEventListener('click', () => setAuthMode(register ? 'login' : 'register'));
  document.querySelector('#auth-message').textContent = '';
}

function openAuth(mode) {
  setAuthMode(mode);
  showView('auth');
}

function hashPassword(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  return `hash-${Math.abs(hash)}-${value.length}`;
}

function authenticate(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  const message = document.querySelector('#auth-message');
  message.className = 'form-message';
  const email = String(data.email || '').trim().toLowerCase();
  const password = String(data.password || '');
  const name = String(data.name || '').trim();
  if (!email || !password) {
    message.textContent = 'Please enter your email and password.';
    message.classList.add('error');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    message.textContent = 'Enter a valid email address.';
    message.classList.add('error');
    return;
  }
  if (password.length < 6) {
    message.textContent = 'Password must be at least 6 characters.';
    message.classList.add('error');
    return;
  }
  const users = read(STORAGE.users, []);
  if (authMode === 'register') {
    if (!name) {
      message.textContent = 'Please enter your full name.';
      message.classList.add('error');
      return;
    }
    if (users.some(user => user.email === email)) {
      message.textContent = 'An account with this email already exists.';
      message.classList.add('error');
      return;
    }
    const user = { id: uid(), name, email, password: hashPassword(password) };
    users.push(user);
    write(STORAGE.users, users);
    currentUser = user;
    message.textContent = 'Account created successfully. Opening your dashboard...';
    message.classList.add('success');
  } else {
    const user = users.find(item => item.email === email && item.password === hashPassword(password));
    if (!user) {
      message.textContent = 'Email or password is incorrect.';
      message.classList.add('error');
      return;
    }
    currentUser = user;
    message.textContent = 'Login successful. Opening your dashboard...';
    message.classList.add('success');
  }
  sessionStorage.setItem(STORAGE.session, currentUser.id);
  window.setTimeout(() => {
    showApp();
    form.reset();
  }, 550);
}

function getSessionUser() {
  const id = sessionStorage.getItem(STORAGE.session);
  return read(STORAGE.users, []).find(user => user.id === id);
}

function showApp() {
  currentUser = currentUser || getSessionUser();
  if (!currentUser) {
    openAuth('login');
    return;
  }
  loadState();
  document.querySelector('#user-name').textContent = currentUser.name;
  document.querySelector('#user-email').textContent = currentUser.email;
  document.querySelector('#welcome-name').textContent = currentUser.name.split(' ')[0];
  document.querySelector('#user-avatar').textContent = currentUser.name[0].toUpperCase();
  document.querySelector('#header-avatar').textContent = currentUser.name[0].toUpperCase();
  document.querySelector('#profile-form').elements.name.value = currentUser.name;
  document.querySelector('#profile-form').elements.email.value = currentUser.email;
  showView('app');
  navigate('dashboard');
}

function logout() {
  sessionStorage.removeItem(STORAGE.session);
  currentUser = null;
  showView('landing');
  toast('You have been logged out.');
}

function navigate(page) {
  activePage = page;
  document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.nav === page));
  document.querySelectorAll('.page').forEach(section => section.classList.toggle('active', section.id === `${page}-page`));
  document.querySelector('#page-title').textContent = page.charAt(0).toUpperCase() + page.slice(1);
  document.querySelector('#sidebar').classList.remove('open');
  if (page === 'dashboard') renderDashboard();
  if (page === 'transactions') renderTransactions();
  if (page === 'budgets') renderBudgets();
  if (page === 'goals') renderGoals();
  if (page === 'analytics') renderAnalytics();
}

function isSelectedMonth(date) {
  const d = new Date(`${date}T00:00:00`);
  return d.getMonth() === selectedMonth.getMonth() && d.getFullYear() === selectedMonth.getFullYear();
}

function monthTransactions() {
  return state.transactions.filter(item => isSelectedMonth(item.date));
}

function renderDashboard() {
  const transactions = monthTransactions();
  const income = transactions.filter(item => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
  const expense = transactions.filter(item => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
  const saved = state.goals.reduce((sum, goal) => sum + goal.saved, 0);
  document.querySelector('#income-total').textContent = money(income);
  document.querySelector('#expense-total').textContent = money(expense);
  document.querySelector('#balance-total').textContent = money(income - expense);
  document.querySelector('#savings-total').textContent = money(saved);
  document.querySelector('#current-month').textContent = selectedMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  document.querySelector('#header-date').textContent = selectedMonth.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
  const budgetLimit = state.budgets.reduce((sum, budget) => sum + budget.limit, 0);
  const percent = budgetLimit ? Math.round(expense / budgetLimit * 100) : 0;
  document.querySelector('#budget-percent').textContent = `${percent}%`;
  document.querySelector('#budget-spent').textContent = money(expense);
  document.querySelector('#budget-limit').textContent = money(budgetLimit);
  document.querySelector('.budget-ring').style.setProperty('--percent', `${Math.min(percent, 100) * 3.6}deg`);
  renderRecentTransactions();
  renderDashboardGoals();
  drawCashflowChart(document.querySelector('#cashflow-chart'), 6);
}

function renderRecentTransactions() {
  const list = document.querySelector('#recent-transactions');
  const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  list.innerHTML = recent.length ? recent.map(item => `
    <div class="transaction-row">
      <span class="transaction-icon ${item.type}">${item.type === 'income' ? '&#8599;' : '&#8600;'}</span>
      <div><strong>${escapeHtml(item.description)}</strong><small>${escapeHtml(item.category)} &middot; ${formatDate(item.date)}</small></div>
      <b class="${item.type}">${item.type === 'income' ? '+' : '-'}${money(item.amount)}</b>
    </div>`).join('') : '<div class="empty-mini">No transactions for this month.</div>';
}

function renderDashboardGoals() {
  const list = document.querySelector('#dashboard-goals');
  list.innerHTML = state.goals.slice(0, 3).map(goal => {
    const percent = Math.min(100, Math.round(goal.saved / goal.target * 100));
    return `<div class="mini-goal"><div><strong>${escapeHtml(goal.name)}</strong><span>${percent}%</span></div><div class="progress-track"><span style="width:${percent}%"></span></div><small>${money(goal.saved)} of ${money(goal.target)}</small></div>`;
  }).join('') || '<div class="empty-mini">Create your first savings goal.</div>';
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function renderTransactions() {
  const search = document.querySelector('#transaction-search').value.trim().toLowerCase();
  const type = document.querySelector('#transaction-type').value;
  const category = document.querySelector('#transaction-category').value;
  const filtered = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).filter(item =>
    (!search || `${item.description} ${item.category}`.toLowerCase().includes(search)) &&
    (type === 'all' || item.type === type) &&
    (category === 'all' || item.category === category)
  );
  const table = document.querySelector('#transactions-table');
  table.innerHTML = `<div class="table-head"><span>Transaction</span><span>Category</span><span>Date</span><span>Amount</span><span></span></div>` +
    (filtered.length ? filtered.map(item => `
      <div class="table-row">
        <div class="transaction-name"><span class="transaction-icon ${item.type}">${item.type === 'income' ? '&#8599;' : '&#8600;'}</span><strong>${escapeHtml(item.description)}</strong></div>
        <span>${escapeHtml(item.category)}</span><span>${formatDate(item.date)}</span>
        <b class="${item.type}">${item.type === 'income' ? '+' : '-'}${money(item.amount)}</b>
        <button class="row-delete" data-delete="${item.id}" aria-label="Delete transaction">&times;</button>
      </div>`).join('') : '<div class="empty-table">No transactions match your filters.</div>');
  table.querySelectorAll('[data-delete]').forEach(button => button.addEventListener('click', () => {
    if (!confirm('Delete this transaction?')) return;
    state.transactions = state.transactions.filter(item => item.id !== button.dataset.delete);
    saveState(); renderTransactions(); renderDashboard(); toast('Transaction deleted.');
  }));
}

function renderBudgets() {
  const grid = document.querySelector('#budget-cards');
  const transactions = monthTransactions().filter(item => item.type === 'expense');
  grid.innerHTML = state.budgets.map(budget => {
    const spent = transactions.filter(item => item.category === budget.category).reduce((sum, item) => sum + item.amount, 0);
    const percent = Math.min(100, Math.round(spent / budget.limit * 100));
    return `<article class="budget-card ${percent >= 90 ? 'warning' : ''}">
      <div class="budget-card-head"><span class="category-dot" style="background:${colorMap[budget.category] || '#94a3b8'}"></span><div><h3>${escapeHtml(budget.category)}</h3><small>${percent >= 90 ? 'Near your limit' : 'On track'}</small></div><button class="row-delete" data-budget-delete="${budget.id}" aria-label="Delete budget">&times;</button></div>
      <div class="budget-amount"><strong>${money(spent)}</strong><span>of ${money(budget.limit)}</span></div>
      <div class="progress-track"><span style="width:${percent}%"></span></div>
      <div class="budget-card-foot"><span>${percent}% used</span><span>${money(Math.max(0, budget.limit - spent))} left</span></div>
    </article>`;
  }).join('') || '<div class="empty-panel">Add a budget to start tracking monthly limits.</div>';
  grid.querySelectorAll('[data-budget-delete]').forEach(button => button.addEventListener('click', () => {
    if (!confirm('Delete this budget?')) return;
    state.budgets = state.budgets.filter(item => item.id !== button.dataset.budgetDelete);
    saveState(); renderBudgets(); renderDashboard(); toast('Budget deleted.');
  }));
}

function renderGoals() {
  const grid = document.querySelector('#goals-grid');
  grid.innerHTML = state.goals.map(goal => {
    const percent = Math.min(100, Math.round(goal.saved / goal.target * 100));
    const remaining = Math.max(0, goal.target - goal.saved);
    return `<article class="goal-card">
      <div class="goal-card-top"><span class="goal-symbol">&#9733;</span><button class="row-delete" data-goal-delete="${goal.id}" aria-label="Delete goal">&times;</button></div>
      <h3>${escapeHtml(goal.name)}</h3><p>Target date: ${new Date(`${goal.date}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</p>
      <div class="goal-amount"><strong>${money(goal.saved)}</strong><span>of ${money(goal.target)}</span></div>
      <div class="progress-track"><span style="width:${percent}%"></span></div>
      <div class="goal-card-foot"><span>${percent}% complete</span><span>${money(remaining)} to go</span></div>
      <button class="secondary-button contribute" data-contribute="${goal.id}" ${percent >= 100 ? 'disabled' : ''}>${percent >= 100 ? 'Goal completed' : '+ Add contribution'}</button>
    </article>`;
  }).join('') || '<div class="empty-panel">Create a savings goal to begin planning.</div>';
  grid.querySelectorAll('[data-goal-delete]').forEach(button => button.addEventListener('click', () => {
    if (!confirm('Delete this savings goal?')) return;
    state.goals = state.goals.filter(item => item.id !== button.dataset.goalDelete);
    saveState(); renderGoals(); renderDashboard(); toast('Savings goal deleted.');
  }));
  grid.querySelectorAll('[data-contribute]').forEach(button => button.addEventListener('click', () => {
    document.querySelector('#contribution-form').elements.goalId.value = button.dataset.contribute;
    document.querySelector('#contribution-dialog').showModal();
  }));
}

function renderAnalytics() {
  const expenses = monthTransactions().filter(item => item.type === 'expense');
  const totals = {};
  expenses.forEach(item => { totals[item.category] = (totals[item.category] || 0) + item.amount; });
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, item) => sum + item[1], 0);
  let cursor = 0;
  const stops = entries.map(([category, amount]) => {
    const start = cursor;
    cursor += amount / (total || 1) * 100;
    return `${colorMap[category] || '#94a3b8'} ${start}% ${cursor}%`;
  });
  document.querySelector('#expense-pie').style.background = total ? `conic-gradient(${stops.join(',')})` : '#e8edf3';
  document.querySelector('#pie-legend').innerHTML = entries.length ? entries.map(([category, amount]) =>
    `<div><i style="background:${colorMap[category] || '#94a3b8'}"></i><span>${escapeHtml(category)}</span><b>${money(amount)}</b></div>`
  ).join('') : '<div>No expense data for this month.</div>';
  drawCashflowChart(document.querySelector('#analytics-chart'), Number(document.querySelector('#analytics-period').value));
  const income = monthTransactions().filter(item => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
  const savingsRate = income ? Math.round((income - total) / income * 100) : 0;
  document.querySelector('#insight-cards').innerHTML = `
    <article><small>MONTHLY SAVINGS RATE</small><strong>${savingsRate}%</strong><p>${savingsRate >= 20 ? 'Healthy savings pace.' : 'Try to save at least 20%.'}</p></article>
    <article><small>TOP EXPENSE CATEGORY</small><strong>${entries[0]?.[0] || 'None'}</strong><p>${entries[0] ? money(entries[0][1]) : 'No expenses recorded.'}</p></article>
    <article><small>ACTIVE SAVINGS GOALS</small><strong>${state.goals.length}</strong><p>${state.goals.filter(g => g.saved >= g.target).length} goals completed.</p></article>`;
}

function drawCashflowChart(canvas, months) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  ctx.scale(ratio, ratio);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);
  const data = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const items = state.transactions.filter(item => {
      const d = new Date(`${item.date}T00:00:00`);
      return d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear();
    });
    data.push({
      label: date.toLocaleDateString('en-IN', { month: 'short' }),
      income: items.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      expense: items.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    });
  }
  const max = Math.max(...data.flatMap(d => [d.income, d.expense]), 1000);
  const pad = 35, bottom = 28, chartH = h - pad - bottom, chartW = w - pad * 2;
  ctx.font = '11px DM Sans';
  ctx.fillStyle = '#8a91a3';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i += 1) {
    const y = pad + chartH / 4 * i;
    ctx.strokeStyle = '#edf0f5'; ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
    ctx.fillText(Math.round(max * (1 - i / 4) / 1000) + 'k', pad - 8, y + 4);
  }
  const step = chartW / data.length;
  data.forEach((d, i) => {
    const x = pad + step * i + step / 2;
    const incomeH = d.income / max * chartH;
    const expenseH = d.expense / max * chartH;
    ctx.fillStyle = '#16a36a'; ctx.beginPath(); ctx.roundRect(x - 13, h - bottom - incomeH, 11, incomeH, 4); ctx.fill();
    ctx.fillStyle = '#ef6b66'; ctx.beginPath(); ctx.roundRect(x + 2, h - bottom - expenseH, 11, expenseH, 4); ctx.fill();
    ctx.fillStyle = '#8a91a3'; ctx.textAlign = 'center'; ctx.fillText(d.label, x, h - 8);
  });
}

function populateSelects() {
  const transactionCategory = document.querySelector('#transaction-form').elements.category;
  transactionCategory.innerHTML = categories.expense.map(item => `<option>${item}</option>`).join('');
  const filterCategory = document.querySelector('#transaction-category');
  filterCategory.innerHTML = '<option value="all">All categories</option>' +
    [...new Set([...categories.expense, ...categories.income])].map(item => `<option>${item}</option>`).join('');
  document.querySelector('#budget-form').elements.category.innerHTML = categories.expense.map(item => `<option>${item}</option>`).join('');
  document.querySelector('#transaction-form').elements.type.addEventListener('change', event => {
    const type = event.target.value;
    transactionCategory.innerHTML = categories[type].map(item => `<option>${item}</option>`).join('');
  });
}

function openDialog(id) {
  const dialog = document.querySelector(id);
  if (id === '#transaction-dialog') {
    const form = document.querySelector('#transaction-form');
    form.reset();
    form.elements.date.value = new Date().toISOString().slice(0, 10);
  }
  dialog.showModal();
}

function bindEvents() {
  document.querySelectorAll('[data-auth]').forEach(button => button.addEventListener('click', () => openAuth(button.dataset.auth)));
  document.querySelectorAll('[data-go="landing"]').forEach(button => button.addEventListener('click', () => showView('landing')));
  document.querySelectorAll('[data-scroll]').forEach(button => button.addEventListener('click', () => {
    document.querySelector(`#${button.dataset.scroll}`)?.scrollIntoView({ behavior: 'smooth' });
  }));
  document.querySelector('#auth-form').addEventListener('submit', authenticate);
  document.querySelector('.password-toggle').addEventListener('click', event => {
    const input = event.currentTarget.previousElementSibling;
    input.type = input.type === 'password' ? 'text' : 'password';
  });
  document.querySelector('#forgot-button').addEventListener('click', () => {
    const message = document.querySelector('#auth-message');
    message.textContent = 'Enter your email, then contact support to reset your password.';
    message.className = 'form-message error';
  });
  document.querySelectorAll('[data-nav]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.nav)));
  document.querySelector('#logout-button').addEventListener('click', logout);
  document.querySelector('#menu-button').addEventListener('click', () => document.querySelector('#sidebar').classList.toggle('open'));
  document.querySelector('#quick-add-button').addEventListener('click', () => openDialog('#transaction-dialog'));
  document.querySelector('#add-transaction-button').addEventListener('click', () => openDialog('#transaction-dialog'));
  document.querySelector('#add-budget-button').addEventListener('click', () => openDialog('#budget-dialog'));
  document.querySelector('#add-goal-button').addEventListener('click', () => openDialog('#goal-dialog'));
  document.querySelectorAll('.close-dialog').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  document.querySelector('#transaction-search').addEventListener('input', renderTransactions);
  document.querySelector('#transaction-type').addEventListener('change', renderTransactions);
  document.querySelector('#transaction-category').addEventListener('change', renderTransactions);
  document.querySelector('#clear-filters').addEventListener('click', () => {
    document.querySelector('#transaction-search').value = '';
    document.querySelector('#transaction-type').value = 'all';
    document.querySelector('#transaction-category').value = 'all';
    renderTransactions();
  });
  document.querySelector('#analytics-period').addEventListener('change', renderAnalytics);
  document.querySelector('#prev-month').addEventListener('click', () => {
    selectedMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1); renderDashboard();
  });
  document.querySelector('#next-month').addEventListener('click', () => {
    selectedMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 1); renderDashboard();
  });
  document.querySelector('#notification-button').addEventListener('click', () => toast('You are all caught up.'));
  document.querySelector('#profile-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    currentUser.name = data.name.trim();
    currentUser.email = data.email.trim();
    const users = read(STORAGE.users, []).map(user => user.id === currentUser.id ? currentUser : user);
    write(STORAGE.users, users); showApp(); toast('Profile updated.');
  });
  document.querySelector('#save-preferences').addEventListener('click', () => {
    write(STORAGE.preferences, {
      currency: document.querySelector('#currency-select').value,
      defaultBudget: Number(document.querySelector('#default-budget').value)
    });
    renderDashboard(); toast('Preferences saved.');
  });
  document.querySelector('#reset-data').addEventListener('click', () => {
    if (!confirm('Reset all financial data? This cannot be undone.')) return;
    state = seedData(); saveState(); renderDashboard(); toast('Financial data reset.');
  });
  document.querySelector('#transaction-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    state.transactions.push({ id: uid(), type: data.type, amount: Number(data.amount), category: data.category, date: data.date, description: data.description.trim() });
    saveState(); event.currentTarget.closest('dialog').close(); renderTransactions(); renderDashboard(); toast('Transaction added.');
  });
  document.querySelector('#budget-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const existing = state.budgets.find(item => item.category === data.category);
    if (existing) existing.limit = Number(data.limit);
    else state.budgets.push({ id: uid(), category: data.category, limit: Number(data.limit) });
    saveState(); event.currentTarget.closest('dialog').close(); renderBudgets(); renderDashboard(); toast('Budget saved.');
  });
  document.querySelector('#goal-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    state.goals.push({ id: uid(), name: data.name.trim(), target: Number(data.target), saved: Number(data.saved), date: data.date });
    saveState(); event.currentTarget.closest('dialog').close(); renderGoals(); renderDashboard(); toast('Savings goal created.');
  });
  document.querySelector('#contribution-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const goal = state.goals.find(item => item.id === data.goalId);
    if (goal) goal.saved = Math.min(goal.target, goal.saved + Number(data.amount));
    saveState(); event.currentTarget.closest('dialog').close(); renderGoals(); renderDashboard(); toast('Contribution added.');
  });
  window.addEventListener('resize', () => {
    if (activePage === 'dashboard') drawCashflowChart(document.querySelector('#cashflow-chart'), 6);
    if (activePage === 'analytics') drawCashflowChart(document.querySelector('#analytics-chart'), Number(document.querySelector('#analytics-period').value));
  });
}

function init() {
  loadState();
  populateSelects();
  bindEvents();
  const period = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening';
  document.querySelector('#day-period').textContent = period;
  const prefs = read(STORAGE.preferences, { currency: 'INR', defaultBudget: 0 });
  document.querySelector('#currency-select').value = prefs.currency || 'INR';
  document.querySelector('#default-budget').value = prefs.defaultBudget || '';
  const sessionUser = getSessionUser();
  if (sessionUser) {
    currentUser = sessionUser;
    showApp();
  } else {
    showView('landing');
  }
}

document.addEventListener('DOMContentLoaded', init);
