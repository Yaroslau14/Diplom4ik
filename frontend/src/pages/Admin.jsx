import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';

const STATUS_OPTIONS = [
  { value: 'new', label: 'Нове' },
  { value: 'paid', label: 'Оплачено' },
  { value: 'shipped', label: 'Відправлено' },
  { value: 'done', label: 'Завершено' },
  { value: 'cancelled', label: 'Скасовано' },
];

const EMPTY_BUILD = {
  id: null,
  name: '',
  description: '',
  price: '',
  rating: '',
  cpu: '',
  gpu: '',
  ram: '',
  storage: '',
  image: '',
  parts: {
    motherboard: '',
    psu: '',
    case: '',
    cooler: '',
  },
};

export default function Admin() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  const [activeTab, setActiveTab] = useState('builds');
  const [message, setMessage] = useState('');

  const [builds, setBuilds] = useState([]);
  const [buildsLoading, setBuildsLoading] = useState(false);
  const [editingBuild, setEditingBuild] = useState(null);

  const [topics, setTopics] = useState([]);
  const [topicsLoading, setTopicsLoading] = useState(false);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    if (!token || role !== 'admin') {
      navigate('/login');
    }
  }, [token, role, navigate]);

  const loadBuilds = async () => {
    try {
      setBuildsLoading(true);
      const data = await api.getBuilds();
      setBuilds(data);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBuildsLoading(false);
    }
  };

  const loadTopics = async () => {
    try {
      setTopicsLoading(true);
      const data = await api.admin.getForumTopics(token);
      setTopics(data);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setTopicsLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      setOrdersLoading(true);
      const data = await api.admin.getOrders(token);
      setOrders(data);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    setMessage('');
    if (activeTab === 'builds') loadBuilds();
    if (activeTab === 'forum') loadTopics();
    if (activeTab === 'orders') loadOrders();
  }, [activeTab]);

  const handleDeleteBuild = async (id) => {
    if (!window.confirm('Видалити збірку?')) return;
    try {
      await api.admin.deleteBuild(id, token);
      setBuilds((prev) => prev.filter((b) => b.id !== id));
    } catch (e) {
      setMessage(e.message);
    }
  };

  const handleDeleteTopic = async (id) => {
    if (!window.confirm('Видалити тему форуму?')) return;
    try {
      await api.admin.deleteForumTopic(id, token);
      setTopics((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      setMessage(e.message);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      await api.admin.updateOrderStatus(orderId, status, token);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    } catch (e) {
      setMessage(e.message);
    }
  };

  const handleSavedBuild = (saved, mode) => {
    if (mode === 'create') {
      setBuilds((prev) => [saved, ...prev]);
    } else {
      setBuilds((prev) => prev.map((b) => (b.id === saved.id ? saved : b)));
    }
    setEditingBuild(null);
  };

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 text-white">
      <h1 className="text-5xl font-black mb-8 text-center">
        Панель <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">адміністратора</span>
      </h1>

      <div className="flex flex-wrap gap-3 mb-8 justify-center">
        {[
          { id: 'builds', label: 'Каталог' },
          { id: 'forum', label: 'Форум' },
          { id: 'orders', label: 'Замовлення' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-3 rounded-lg font-bold border-2 transition-all ${
              activeTab === tab.id
                ? 'bg-[#00ff00] text-[#050505] border-[#00ff00]'
                : 'border-[#00ff00]/40 text-white hover:border-[#00ff00]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {message && (
        <div className="mb-6 p-3 rounded border border-red-500 text-red-300 bg-red-900/30">
          {message}
        </div>
      )}

      {activeTab === 'builds' && (
        <BuildsTab
          builds={builds}
          loading={buildsLoading}
          onCreate={() => setEditingBuild({ ...EMPTY_BUILD })}
          onEdit={(build) => setEditingBuild(build)}
          onDelete={handleDeleteBuild}
        />
      )}

      {activeTab === 'forum' && (
        <ForumTab topics={topics} loading={topicsLoading} onDelete={handleDeleteTopic} />
      )}

      {activeTab === 'orders' && (
        <OrdersTab orders={orders} loading={ordersLoading} onStatusChange={handleStatusChange} />
      )}

      {editingBuild && (
        <BuildModal
          initial={editingBuild}
          token={token}
          onClose={() => setEditingBuild(null)}
          onSaved={handleSavedBuild}
        />
      )}
    </main>
  );
}

function BuildsTab({ builds, loading, onCreate, onEdit, onDelete }) {
  return (
    <section>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-black">Збірки каталогу ({builds.length})</h2>
        <button
          onClick={onCreate}
          className="bg-[#00ff00] text-[#050505] font-black px-5 py-3 rounded-lg shadow-[0_0_15px_#00ff00]"
        >
          + Додати збірку
        </button>
      </div>

      {loading ? (
        <p className="text-[#e4e4e7]">Завантаження...</p>
      ) : builds.length === 0 ? (
        <p className="text-[#a1a1aa]">У каталозі поки немає збірок.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {builds.map((build) => (
            <article
              key={build.id}
              className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-4 flex flex-col gap-3"
            >
              <img
                src={build.image || 'https://placehold.co/600x300/050505/00ff00?text=ArchiPC'}
                alt={build.name}
                className="w-full h-40 object-cover rounded-lg"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://placehold.co/600x300/050505/00ff00?text=ArchiPC';
                }}
              />
              <h3 className="text-xl font-black">{build.name}</h3>
              <p className="text-[#00ff00] font-bold">{build.price} грн</p>
              <p className="text-sm text-[#a1a1aa] line-clamp-2">{build.description || '—'}</p>
              <div className="flex gap-2 mt-auto">
                <Link
                  to={`/catalog/${build.id}`}
                  className="flex-1 text-center border border-[#00ff00]/50 px-3 py-2 rounded text-[#e4e4e7] font-bold hover:bg-[#00ff00]/10"
                >
                  Деталі
                </Link>
                <button
                  onClick={() => onEdit(build)}
                  className="flex-1 border border-[#00ff00] text-[#00ff00] px-3 py-2 rounded font-bold hover:bg-[#00ff00]/10"
                >
                  Редагувати
                </button>
                <button
                  onClick={() => onDelete(build.id)}
                  className="flex-1 border border-red-500 text-red-400 px-3 py-2 rounded font-bold hover:bg-red-500/10"
                >
                  Видалити
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ForumTab({ topics, loading, onDelete }) {
  return (
    <section>
      <h2 className="text-2xl font-black mb-6">Теми форуму ({topics.length})</h2>
      {loading ? (
        <p className="text-[#e4e4e7]">Завантаження...</p>
      ) : topics.length === 0 ? (
        <p className="text-[#a1a1aa]">Тем поки немає.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {topics.map((topic) => (
            <article
              key={topic.id}
              className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-5 flex flex-col md:flex-row md:items-center gap-3"
            >
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <span className="text-[#00ff00] bg-[#00ff00]/10 border border-[#00ff00]/30 px-2 py-1 rounded text-xs font-bold">
                    {topic.tag}
                  </span>
                  <span className="text-[#a1a1aa] text-sm">
                    {topic.date} · автор {topic.author}
                  </span>
                </div>
                <h3 className="text-lg font-black">{topic.title}</h3>
                <p className="text-sm text-[#a1a1aa] mt-1">
                  💬 {topic.replies_count} · 👀 {topic.views}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  to={`/forum/${topic.id}`}
                  className="border border-[#00ff00]/50 px-4 py-2 rounded text-[#e4e4e7] font-bold hover:bg-[#00ff00]/10"
                >
                  Відкрити
                </Link>
                <button
                  onClick={() => onDelete(topic.id)}
                  className="border border-red-500 text-red-400 px-4 py-2 rounded font-bold hover:bg-red-500/10"
                >
                  Видалити
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function OrdersTab({ orders, loading, onStatusChange }) {
  const totalSum = useMemo(
    () => orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    [orders]
  );

  return (
    <section>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <h2 className="text-2xl font-black">Замовлення клієнтів ({orders.length})</h2>
        <span className="text-[#00ff00] font-bold text-lg">
          Загалом: {totalSum.toLocaleString('uk-UA')} грн
        </span>
      </div>

      {loading ? (
        <p className="text-[#e4e4e7]">Завантаження...</p>
      ) : orders.length === 0 ? (
        <p className="text-[#a1a1aa]">Замовлень ще немає.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-5"
            >
              <div className="flex flex-wrap justify-between gap-3 mb-3">
                <div>
                  <h3 className="font-black text-xl">Замовлення #{order.id}</h3>
                  <p className="text-sm text-[#a1a1aa]">
                    {new Date(order.createdAt).toLocaleString('uk-UA')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-sm text-[#a1a1aa]">Статус:</label>
                  <select
                    value={order.status}
                    onChange={(e) => onStatusChange(order.id, e.target.value)}
                    className="bg-[#0a0a0a] border border-[#00ff00]/50 rounded p-2 text-white font-bold"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#0a0a0a] border border-[#00ff00]/20 rounded-lg p-3 mb-4 text-sm">
                <p>
                  <span className="text-[#a1a1aa]">Акаунт:</span>{' '}
                  {order.userUsername || '—'}{' '}
                  {order.userEmail && (
                    <span className="text-[#a1a1aa]">({order.userEmail})</span>
                  )}
                </p>
                <p>
                  <span className="text-[#a1a1aa]">Отримувач:</span> {order.customerName}
                </p>
                <p>
                  <span className="text-[#a1a1aa]">Телефон:</span> {order.customerPhone}
                </p>
                <p>
                  <span className="text-[#a1a1aa]">Місто:</span> {order.customerCity}
                </p>
                <p className="md:col-span-2">
                  <span className="text-[#a1a1aa]">Адреса:</span> {order.customerAddress}
                </p>
                {order.customerComment && (
                  <p className="md:col-span-2">
                    <span className="text-[#a1a1aa]">Коментар:</span> {order.customerComment}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 mb-3 text-sm">
                {(order.items || []).map((item, idx) => (
                  <div key={`${order.id}-${item.id || idx}`} className="flex justify-between">
                    <span>
                      {item.name} x{item.quantity}
                    </span>
                    <span>{item.price * item.quantity} грн</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#00ff00]/30 pt-3 flex justify-between font-black">
                <span>Разом:</span>
                <span className="text-[#00ff00]">{order.totalAmount} грн</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function BuildModal({ initial, token, onClose, onSaved }) {
  const isCreate = !initial.id;
  const [form, setForm] = useState(() => ({
    ...EMPTY_BUILD,
    ...initial,
    price: initial.price ?? '',
    rating: initial.rating ?? '',
    parts: {
      ...EMPTY_BUILD.parts,
      ...(initial.parts || {}),
    },
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const updatePart = (key) => (e) =>
    setForm((prev) => ({ ...prev, parts: { ...prev.parts, [key]: e.target.value } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        rating: form.rating === '' ? 0 : Number(form.rating),
        cpu: form.cpu.trim() || null,
        gpu: form.gpu.trim() || null,
        ram: form.ram.trim() || null,
        storage: form.storage.trim() || null,
        image: form.image.trim() || null,
        parts: {
          cpu: form.cpu.trim() || undefined,
          gpu: form.gpu.trim() || undefined,
          ram: form.ram.trim() || undefined,
          storage: form.storage.trim() || undefined,
          motherboard: form.parts.motherboard?.trim() || undefined,
          psu: form.parts.psu?.trim() || undefined,
          case: form.parts.case?.trim() || undefined,
          cooler: form.parts.cooler?.trim() || undefined,
        },
      };

      const saved = isCreate
        ? await api.admin.createBuild(payload, token)
        : await api.admin.updateBuild(initial.id, payload, token);
      onSaved(saved, isCreate ? 'create' : 'edit');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[100]"
      onClick={onClose}
    >
      <div
        className="bg-[#050505] border-2 border-[#00ff00] rounded-2xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-[0_0_30px_rgba(0,255,0,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-2xl font-black">
            {isCreate ? 'Нова збірка' : `Редагування #${initial.id}`}
          </h3>
          <button onClick={onClose} className="text-2xl text-[#a1a1aa] hover:text-white">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Назва *" value={form.name} onChange={updateField('name')} required />
          <Field label="Ціна (грн) *" type="number" value={form.price} onChange={updateField('price')} required />
          <Field label="Рейтинг (0-5)" type="number" step="0.1" value={form.rating} onChange={updateField('rating')} />
          <Field label="URL зображення" value={form.image} onChange={updateField('image')} />
          <Field label="Процесор" value={form.cpu} onChange={updateField('cpu')} />
          <Field label="Відеокарта" value={form.gpu} onChange={updateField('gpu')} />
          <Field label="ОЗП" value={form.ram} onChange={updateField('ram')} />
          <Field label="Накопичувач" value={form.storage} onChange={updateField('storage')} />
          <Field label="Материнська плата" value={form.parts.motherboard} onChange={updatePart('motherboard')} />
          <Field label="Блок живлення" value={form.parts.psu} onChange={updatePart('psu')} />
          <Field label="Корпус" value={form.parts.case} onChange={updatePart('case')} />
          <Field label="Охолодження" value={form.parts.cooler} onChange={updatePart('cooler')} />

          <div className="md:col-span-2">
            <label className="block mb-1 text-sm font-bold text-[#e4e4e7]">Опис</label>
            <textarea
              value={form.description}
              onChange={updateField('description')}
              className="w-full bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-3 text-white min-h-24"
            />
          </div>

          {error && (
            <div className="md:col-span-2 p-3 rounded border border-red-500 text-red-300 bg-red-900/30">
              {error}
            </div>
          )}

          <div className="md:col-span-2 flex gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#00ff00]/50 text-white font-bold px-5 py-3 rounded hover:bg-[#00ff00]/10"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-[#00ff00] text-[#050505] font-black px-6 py-3 rounded shadow-[0_0_15px_#00ff00] disabled:opacity-60"
            >
              {saving ? 'Збереження...' : isCreate ? 'Створити' : 'Зберегти'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', step, required }) {
  return (
    <div>
      <label className="block mb-1 text-sm font-bold text-[#e4e4e7]">{label}</label>
      <input
        type={type}
        step={step}
        required={required}
        value={value ?? ''}
        onChange={onChange}
        className="w-full bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-3 text-white outline-none focus:border-[#00ff00] focus:shadow-[0_0_10px_#00ff00]"
      />
    </div>
  );
}
