import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const statusLabels = {
  new: 'Нове',
  paid: 'Оплачено',
  shipped: 'Відправлено',
  done: 'Завершено',
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setError('Спочатку увійди в акаунт, щоб бачити замовлення.');
          return;
        }
        const data = await api.getMyOrders(token);
        setOrders(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 w-full text-white">
      <h1 className="text-5xl font-black mb-10 text-center">
        Мої <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">Замовлення</span>
      </h1>

      {loading ? (
        <p className="text-center text-xl">Завантаження...</p>
      ) : error ? (
        <div className="text-center">
          <p className="text-red-400 mb-5">{error}</p>
          <Link to="/login" className="inline-block border border-[#00ff00] px-5 py-3 rounded">
            Перейти до входу
          </Link>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center">
          <p className="text-[#e4e4e7] text-xl mb-5">У тебе ще немає замовлень.</p>
          <Link to="/catalog" className="inline-block bg-[#00ff00] text-[#050505] font-bold px-5 py-3 rounded">
            Обрати збірку
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {orders.map((order, index) => (
            <article key={order.id} className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-6">
              <div className="flex flex-wrap justify-between gap-3 mb-4">
                <h2 className="font-black text-xl">Замовлення #{orders.length - index}</h2>
                <div className="text-right">
                  <p className="text-[#e4e4e7]">{new Date(order.createdAt).toLocaleString('uk-UA')}</p>
                  <p className="text-[#00ff00] font-bold">{statusLabels[order.status] || order.status}</p>
                </div>
              </div>

              <div className="bg-[#0a0a0a] border border-[#00ff00]/20 rounded-lg p-3 mb-4 text-sm">
                <p><span className="text-[#a1a1aa]">Отримувач:</span> {order.customerName}</p>
                <p><span className="text-[#a1a1aa]">Телефон:</span> {order.customerPhone}</p>
                <p><span className="text-[#a1a1aa]">Місто:</span> {order.customerCity}</p>
                <p><span className="text-[#a1a1aa]">Адреса:</span> {order.customerAddress}</p>
                {order.customerComment && (
                  <p><span className="text-[#a1a1aa]">Коментар:</span> {order.customerComment}</p>
                )}
              </div>

              <div className="flex flex-col gap-2 mb-4">
                {order.items.map((item) => (
                  <div key={`${order.id}-${item.id}`} className="flex justify-between">
                    <span>{item.name} x{item.quantity}</span>
                    <span>{item.price * item.quantity} грн</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#00ff00]/30 pt-4 flex justify-between font-black text-lg">
                <span>Разом:</span>
                <span className="text-[#00ff00]">{order.totalAmount} грн</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
