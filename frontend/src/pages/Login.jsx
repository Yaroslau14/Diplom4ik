import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setIsError(false);
        setMessage('✅ ' + data.message);
        
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.username);
        if (data.role) {
          localStorage.setItem('role', data.role);
        } else {
          localStorage.removeItem('role');
        }

        setTimeout(() => {
          navigate(data.role === 'admin' ? '/admin' : '/');
          window.location.reload();
        }, 1000);

      } else {
        setIsError(true);
        setMessage('❌ ' + data.error);
      }
    } catch {
      setIsError(true);
      setMessage('❌ Помилка з\'єднання з сервером.');
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center p-6 mt-10 mb-24">
      <div className="bg-[#050505] border-2 border-[#00ff00]/50 shadow-[0_0_20px_rgba(0,255,0,0.15)] rounded-2xl p-10 w-full max-w-md relative overflow-hidden">
        
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-[#00ff00] rounded-full mix-blend-multiply filter blur-[80px] opacity-20"></div>

        <h1 className="text-4xl font-black mb-8 text-[#ffffff] text-center drop-shadow-[0_0_10px_#ffffff]">
          Вхід у <span className="text-[#00ff00]">ArchiPC</span>
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6 relative z-10">
          <div>
            <label className="block text-[#e4e4e7] font-bold mb-2">Email або логін</label>
            <input 
              type="text" name="email" value={formData.email} onChange={handleChange} required
              autoComplete="username"
              placeholder="admin або samurai@archipc.com"
              className="w-full bg-[#0a0a0a] text-[#ffffff] border border-[#00ff00]/50 rounded-lg p-3 focus:outline-none focus:border-[#00ff00] focus:shadow-[0_0_15px_#00ff00] transition-all"
            />
          </div>

          <div>
            <label className="block text-[#e4e4e7] font-bold mb-2">Пароль</label>
            <input 
              type="password" name="password" value={formData.password} onChange={handleChange} required
              className="w-full bg-[#0a0a0a] text-[#ffffff] border border-[#00ff00]/50 rounded-lg p-3 focus:outline-none focus:border-[#00ff00] focus:shadow-[0_0_15px_#00ff00] transition-all"
            />
          </div>

          {message && (
            <div className={`p-3 rounded font-bold text-center ${isError ? 'bg-red-900/50 text-red-400 border border-red-500' : 'bg-[#00ff00]/20 text-[#00ff00] border border-[#00ff00]'}`}>
              {message}
            </div>
          )}

          <button type="submit" className="w-full bg-[#00ff00] text-[#050505] font-black py-4 rounded-lg mt-2 shadow-[0_0_15px_#00ff00] hover:bg-transparent hover:text-[#00ff00] hover:border-2 hover:border-[#00ff00] hover:shadow-[0_0_25px_#00ff00] border-2 border-transparent transition-all">
            УВІЙТИ
          </button>
        </form>

        <p className="text-center text-[#a1a1aa] mt-6 relative z-10">
          Немає акаунта? <Link to="/register" className="text-[#00ff00] font-bold hover:underline drop-shadow-[0_0_5px_#00ff00]">Зареєструватися</Link>
        </p>

      </div>
    </main>
  );
}
