import React from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearCart, decreaseQuantity, increaseQuantity, removeFromCart } from '../store/cartSlice';
import { api } from '../api';

export default function Cart() {
  const dispatch = useDispatch();
  const items = useSelector((state) => state.cart.items);
  const totalAmount = useSelector((state) => state.cart.totalAmount);
  const [message, setMessage] = React.useState('');
  const [isOrdering, setIsOrdering] = React.useState(false);
  const [checkoutForm, setCheckoutForm] = React.useState({
    customerName: '',
    customerPhone: '',
    customerCity: '',
    customerAddress: '',
    customerComment: '',
  });

  const handleCheckout = async () => {
    try {
      setIsOrdering(true);
      setMessage('');

      const token = localStorage.getItem('token');
      if (!token) {
        setMessage('Щоб оформити замовлення, спочатку увійди в акаунт.');
        return;
      }

      const payload = {
        items,
        totalAmount,
        ...checkoutForm,
      };
      await api.createOrder(payload, token);
      dispatch(clearCart());
      setCheckoutForm({
        customerName: '',
        customerPhone: '',
        customerCity: '',
        customerAddress: '',
        customerComment: '',
      });
      setMessage('Замовлення оформлено. Перевір розділ "Мої замовлення".');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 w-full text-white">
      <h1 className="text-5xl font-black mb-10 text-center">
        Твій <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">Кошик</span>
      </h1>

      {items.length === 0 ? (
        <div className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-8 text-center">
          <p className="text-xl text-[#e4e4e7] mb-6">Кошик поки порожній.</p>
          <Link
            to="/catalog"
            className="inline-block bg-[#00ff00] text-[#050505] font-bold px-6 py-3 rounded-lg"
          >
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
          <section className="flex flex-col gap-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-4 flex flex-col md:flex-row gap-4"
              >
                <img
                  src={item.image || 'https://via.placeholder.com/300x200?text=ArchiPC'}
                  alt={item.name}
                  className="w-full md:w-48 h-32 object-cover rounded-lg"
                />

                <div className="flex-1 flex flex-col gap-3">
                  <h2 className="text-xl font-black">{item.name}</h2>
                  <p className="text-[#00ff00] font-bold">{item.price} грн</p>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => dispatch(decreaseQuantity(item.id))}
                      className="w-9 h-9 rounded border border-[#00ff00]/60 hover:bg-[#00ff00]/10"
                    >
                      -
                    </button>
                    <span className="font-bold min-w-8 text-center">{item.quantity}</span>
                    <button
                      onClick={() => dispatch(increaseQuantity(item.id))}
                      className="w-9 h-9 rounded border border-[#00ff00]/60 hover:bg-[#00ff00]/10"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="md:self-end text-right">
                  <p className="font-bold mb-3">{item.price * item.quantity} грн</p>
                  <button
                    onClick={() => dispatch(removeFromCart(item.id))}
                    className="text-red-400 hover:text-red-300 font-bold"
                  >
                    Видалити
                  </button>
                </div>
              </article>
            ))}
          </section>

          <aside className="bg-[#050505] border-2 border-[#00ff00] rounded-xl p-6 sticky top-24">
            <h3 className="text-2xl font-black mb-5">Підсумок</h3>
            <div className="flex justify-between text-lg mb-4">
              <span>Товарів:</span>
              <span>{items.reduce((sum, item) => sum + item.quantity, 0)}</span>
            </div>
            <div className="flex justify-between text-2xl font-black mb-6">
              <span>Разом:</span>
              <span className="text-[#00ff00]">{totalAmount} грн</span>
            </div>

            <div className="flex flex-col gap-2 mb-4">
              <input
                value={checkoutForm.customerName}
                onChange={(e) => setCheckoutForm((prev) => ({ ...prev, customerName: e.target.value }))}
                placeholder="Ім'я отримувача"
                className="bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-2 text-white"
              />
              <input
                value={checkoutForm.customerPhone}
                onChange={(e) => setCheckoutForm((prev) => ({ ...prev, customerPhone: e.target.value }))}
                placeholder="Телефон"
                className="bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-2 text-white"
              />
              <input
                value={checkoutForm.customerCity}
                onChange={(e) => setCheckoutForm((prev) => ({ ...prev, customerCity: e.target.value }))}
                placeholder="Місто"
                className="bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-2 text-white"
              />
              <input
                value={checkoutForm.customerAddress}
                onChange={(e) => setCheckoutForm((prev) => ({ ...prev, customerAddress: e.target.value }))}
                placeholder="Адреса доставки"
                className="bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-2 text-white"
              />
              <textarea
                value={checkoutForm.customerComment}
                onChange={(e) => setCheckoutForm((prev) => ({ ...prev, customerComment: e.target.value }))}
                placeholder="Коментар (необов'язково)"
                className="bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-2 text-white min-h-20"
              />
            </div>

            <button
              onClick={handleCheckout}
              disabled={isOrdering}
              className={`w-full text-[#050505] font-black py-3 rounded-lg mb-3 ${
                isOrdering ? 'bg-[#86c886]' : 'bg-[#00ff00]'
              }`}
            >
              {isOrdering ? 'Оформлення...' : 'Оформити замовлення'}
            </button>
            <button
              onClick={() => dispatch(clearCart())}
              className="w-full border border-red-500 text-red-400 font-bold py-3 rounded-lg hover:bg-red-500/10"
            >
              Очистити кошик
            </button>
            <Link
              to="/orders"
              className="block mt-3 text-center border border-[#00ff00]/50 text-[#e4e4e7] font-bold py-3 rounded-lg hover:bg-[#00ff00]/10"
            >
              Мої замовлення
            </Link>
            {message && <p className="mt-3 text-sm text-center text-[#e4e4e7]">{message}</p>}
          </aside>
        </div>
      )}
    </main>
  );
}
