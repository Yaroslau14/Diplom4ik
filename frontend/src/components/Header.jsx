import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function Header() {
  const username = localStorage.getItem('username');
  const role = localStorage.getItem('role');
  const isAdmin = role === 'admin';
  const cartItemsCount = useSelector((state) => state.cart.items.length);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    window.location.reload();
  };

  const navLinks = [
    { to: '/catalog', label: 'Каталог' },
    { to: '/configurator', label: 'Конфігуратор' },
    { to: '/forum', label: 'Форум' },
    { to: '/orders', label: 'Замовлення' },
    ...(isAdmin ? [{ to: '/admin', label: 'Адмінка', highlight: true }] : []),
  ];

  return (
    <header className="border-b border-[#00ff00] shadow-[0_4px_10px_rgba(0,255,0,0.2)] sticky top-0 bg-[#050505] z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center gap-3 px-4 sm:px-6 py-3 sm:py-4">
        <Link
          to="/"
          className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-widest text-[#ffffff] drop-shadow-[0_0_8px_#ffffff] shrink-0"
        >
          Archi<span className="text-[#00ff00] drop-shadow-[0_0_8px_#00ff00]">PC</span>
        </Link>

        <nav className="hidden lg:flex gap-6 xl:gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-base xl:text-lg font-bold transition-all duration-500 ease-in-out hover:text-[#00ff00] hover:drop-shadow-[0_0_10px_#00ff00] ${
                link.highlight
                  ? 'text-[#00ff00] drop-shadow-[0_0_8px_#00ff00]'
                  : 'text-[#ffffff]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <Link
            to="/cart"
            className="border border-[#00ff00]/70 font-bold text-[#ffffff] px-3 xl:px-4 py-2 rounded whitespace-nowrap"
          >
            Кошик ({cartItemsCount})
          </Link>
          {username ? (
            <>
              <span className="text-[#e4e4e7] font-bold max-w-[8rem] xl:max-w-none truncate">
                {username}
              </span>
              <button
                onClick={handleLogout}
                className="border-2 border-[#00ff00] font-bold text-[#ffffff] px-3 xl:px-4 py-2 rounded shadow-[0_0_10px_#00ff00] transition-all duration-500 ease-in-out hover:bg-[#00ff00] hover:text-[#050505] hover:shadow-[0_0_25px_#00ff00] whitespace-nowrap"
              >
                Вийти
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              <Link
                to="/login"
                className="border border-[#ffffff] text-[#ffffff] px-3 xl:px-4 py-2 rounded whitespace-nowrap"
              >
                Вхід
              </Link>
              <Link
                to="/register"
                className="border-2 border-[#00ff00] font-bold text-[#ffffff] px-3 xl:px-4 py-2 rounded shadow-[0_0_10px_#00ff00] transition-all duration-500 ease-in-out hover:bg-[#00ff00] hover:text-[#050505] hover:shadow-[0_0_25px_#00ff00] whitespace-nowrap"
              >
                Реєстрація
              </Link>
            </div>
          )}
        </div>

        <div className="flex lg:hidden items-center gap-3">
          <Link
            to="/cart"
            className="border border-[#00ff00]/70 font-bold text-[#ffffff] px-3 py-2 rounded whitespace-nowrap text-sm"
          >
            🛒 {cartItemsCount}
          </Link>
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Меню"
            aria-expanded={menuOpen}
            className="w-11 h-11 flex flex-col justify-center items-center gap-1.5 border border-[#00ff00]/60 rounded"
          >
            <span
              className={`block w-6 h-0.5 bg-[#00ff00] transition-transform duration-300 ${
                menuOpen ? 'translate-y-2 rotate-45' : ''
              }`}
            />
            <span
              className={`block w-6 h-0.5 bg-[#00ff00] transition-opacity duration-300 ${
                menuOpen ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <span
              className={`block w-6 h-0.5 bg-[#00ff00] transition-transform duration-300 ${
                menuOpen ? '-translate-y-2 -rotate-45' : ''
              }`}
            />
          </button>
        </div>
      </div>

      <div
        className={`lg:hidden overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out bg-[#050505] border-t border-[#00ff00]/30 ${
          menuOpen ? 'max-h-[80vh] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <nav className="flex flex-col px-4 py-4 gap-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className={`px-3 py-3 rounded font-bold text-base border border-transparent hover:border-[#00ff00]/40 hover:bg-[#00ff00]/5 ${
                link.highlight ? 'text-[#00ff00] drop-shadow-[0_0_6px_#00ff00]' : 'text-[#ffffff]'
              }`}
            >
              {link.label}
            </Link>
          ))}

          <div className="h-px bg-[#00ff00]/20 my-2" />

          {username ? (
            <div className="flex flex-col gap-2">
              <span className="text-[#e4e4e7] font-bold px-3">Привіт, {username}</span>
              <button
                onClick={handleLogout}
                className="border-2 border-[#00ff00] font-bold text-[#ffffff] px-4 py-3 rounded shadow-[0_0_10px_#00ff00]"
              >
                Вийти
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="text-center border border-[#ffffff] text-[#ffffff] px-4 py-3 rounded font-bold"
              >
                Вхід
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="text-center border-2 border-[#00ff00] font-bold text-[#ffffff] px-4 py-3 rounded shadow-[0_0_10px_#00ff00]"
              >
                Реєстрація
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
