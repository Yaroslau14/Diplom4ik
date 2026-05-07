import React from 'react';
import { Link } from 'react-router-dom'; // Обов'язковий імпорт для роботи посилань
import { useSelector } from 'react-redux';

export default function Header() {
  const username = localStorage.getItem('username');
  const cartItemsCount = useSelector((state) => state.cart.items.length);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.reload();
  };

  return (
    <header className="border-b border-[#00ff00] shadow-[0_4px_10px_rgba(0,255,0,0.2)] p-4 sticky top-0 bg-[#050505] z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        
        {/* Логотип (клік по ньому повертає на головну) */}
        <Link to="/" className="text-4xl font-black tracking-widest text-[#ffffff] drop-shadow-[0_0_8px_#ffffff]">
          Archi<span className="text-[#00ff00] drop-shadow-[0_0_8px_#00ff00]">PC</span>
        </Link>

        {/* Навігація */}
        <nav className="flex gap-8">
          <Link to="/catalog" className="text-lg font-bold text-[#ffffff] transition-all duration-500 ease-in-out hover:text-[#00ff00] hover:drop-shadow-[0_0_10px_#00ff00]">
            Каталог
          </Link>
          <Link to="/configurator" className="text-lg font-bold text-[#ffffff] transition-all duration-500 ease-in-out hover:text-[#00ff00] hover:drop-shadow-[0_0_10px_#00ff00]">
            Конфігуратор
          </Link>
          <Link to="/forum" className="text-lg font-bold text-[#ffffff] transition-all duration-500 ease-in-out hover:text-[#00ff00] hover:drop-shadow-[0_0_10px_#00ff00]">
            Форум
          </Link>
          <Link to="/orders" className="text-lg font-bold text-[#ffffff] transition-all duration-500 ease-in-out hover:text-[#00ff00] hover:drop-shadow-[0_0_10px_#00ff00]">
            Замовлення
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/cart" className="border border-[#00ff00]/70 font-bold text-[#ffffff] px-4 py-2 rounded">
            Кошик ({cartItemsCount})
          </Link>
          {username ? (
            <>
              <span className="text-[#e4e4e7] font-bold">{username}</span>
              <button onClick={handleLogout} className="border-2 border-[#00ff00] font-bold text-[#ffffff] px-4 py-2 rounded shadow-[0_0_10px_#00ff00] transition-all duration-500 ease-in-out hover:bg-[#00ff00] hover:text-[#050505] hover:shadow-[0_0_25px_#00ff00] inline-block">
                Вийти
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              <Link to="/login" className="border border-[#ffffff] text-[#ffffff] px-4 py-2 rounded">Вхід</Link>
              <Link to="/register" className="border-2 border-[#00ff00] font-bold text-[#ffffff] px-4 py-2 rounded shadow-[0_0_10px_#00ff00] transition-all duration-500 ease-in-out hover:bg-[#00ff00] hover:text-[#050505] hover:shadow-[0_0_25px_#00ff00] inline-block">
                Реєстрація
              </Link>
            </div>
          )}
        </div>
        
      </div>
    </header>
  );
}