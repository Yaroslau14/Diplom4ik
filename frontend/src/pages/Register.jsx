import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Register() {
  // Стан для збереження того, що юзер вводить у форму
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  
  // Стан для повідомлень (успіх або помилка)
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  // Оновлюємо стан, коли юзер щось друкує
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Відправка форми на наш бекенд
  const handleSubmit = async (e) => {
    e.preventDefault(); // Зупиняємо перезавантаження сторінки
    setMessage('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData), // Перетворюємо дані в JSON
      });

      const data = await response.json();

      if (response.ok) {
        setIsError(false);
        setMessage('✅ ' + data.message); // "Користувач успішно зареєстрований!"
        setFormData({ username: '', email: '', password: '' }); // Очищаємо форму
      } else {
        setIsError(true);
        setMessage('❌ ' + data.error); // Показуємо помилку від сервера
      }
    } catch {
      setIsError(true);
      setMessage('❌ Помилка з\'єднання з сервером. Перевір, чи запущений бекенд!');
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center p-6 mt-10 mb-24">
      <div className="bg-[#050505] border-2 border-[#00ff00]/50 shadow-[0_0_20px_rgba(0,255,0,0.15)] rounded-2xl p-10 w-full max-w-md relative overflow-hidden">
        
        {/* Декоративне світіння на фоні картки */}
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#00ff00] rounded-full mix-blend-multiply filter blur-[80px] opacity-20"></div>

        <h1 className="text-4xl font-black mb-8 text-[#ffffff] text-center drop-shadow-[0_0_10px_#ffffff]">
          Створити <span className="text-[#00ff00]">Акаунт</span>
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6 relative z-10">
          
          <div>
            <label className="block text-[#e4e4e7] font-bold mb-2">Нікнейм</label>
            <input 
              type="text" 
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              className="w-full bg-[#0a0a0a] text-[#ffffff] border border-[#00ff00]/50 rounded-lg p-3 focus:outline-none focus:border-[#00ff00] focus:shadow-[0_0_15px_#00ff00] transition-all"
              placeholder="КіберСамурай"
            />
          </div>

          <div>
            <label className="block text-[#e4e4e7] font-bold mb-2">Email</label>
            <input 
              type="email" 
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full bg-[#0a0a0a] text-[#ffffff] border border-[#00ff00]/50 rounded-lg p-3 focus:outline-none focus:border-[#00ff00] focus:shadow-[0_0_15px_#00ff00] transition-all"
              placeholder="samurai@archipc.com"
            />
          </div>

          <div>
            <label className="block text-[#e4e4e7] font-bold mb-2">Пароль</label>
            <input 
              type="password" 
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              className="w-full bg-[#0a0a0a] text-[#ffffff] border border-[#00ff00]/50 rounded-lg p-3 focus:outline-none focus:border-[#00ff00] focus:shadow-[0_0_15px_#00ff00] transition-all"
              placeholder="••••••••"
            />
          </div>

          {/* Вивід повідомлення про успіх або помилку */}
          {message && (
            <div className={`p-3 rounded font-bold text-center ${isError ? 'bg-red-900/50 text-red-400 border border-red-500' : 'bg-[#00ff00]/20 text-[#00ff00] border border-[#00ff00]'}`}>
              {message}
            </div>
          )}

          <button 
            type="submit" 
            className="w-full bg-[#00ff00] text-[#050505] font-black py-4 rounded-lg mt-2 shadow-[0_0_15px_#00ff00] hover:bg-transparent hover:text-[#00ff00] hover:border-2 hover:border-[#00ff00] hover:shadow-[0_0_25px_#00ff00] border-2 border-transparent transition-all"
          >
            ЗАРЕЄСТРУВАТИСЯ
          </button>
        </form>

        <p className="text-center text-[#a1a1aa] mt-6 relative z-10">
          Вже маєш акаунт? <Link to="/login" className="text-[#00ff00] font-bold hover:underline drop-shadow-[0_0_5px_#00ff00]">Увійти</Link>
        </p>

      </div>
    </main>
  );
}