import React, { useEffect, useMemo, useState } from 'react';
import BuildCard from '../components/BuildCard';
import { api } from '../api';

export default function Catalog() {
  const [buildsData, setBuildsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Стейт для фільтрів
  const [sortBy, setSortBy] = useState('top'); 
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(200000); // Збільшив ліміт під грн
  const [cpuFilter, setCpuFilter] = useState('all');
  const [gpuFilter, setGpuFilter] = useState('all');
  const [ramFilter] = useState('all');

  useEffect(() => {
    const loadBuilds = async () => {
      try {
        const data = await api.getBuilds();
        setBuildsData(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    loadBuilds();
  }, []);

  // Логіка фільтрації
  const filteredBuilds = useMemo(() => {
    const list = buildsData.filter((build) => build.price >= minPrice && build.price <= maxPrice);

    let result = [...list];
    if (cpuFilter !== 'all') {
      result = result.filter((build) => build.cpu?.toLowerCase().includes(cpuFilter));
    }
    if (gpuFilter !== 'all') {
      result = result.filter((build) => build.gpu?.toLowerCase().includes(gpuFilter));
    }
    if (ramFilter !== 'all') {
      result = result.filter((build) => build.ram?.includes(ramFilter));
    }

    if (sortBy === 'top') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'price_asc') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => b.price - a.price);
    }
    return result;
  }, [buildsData, minPrice, maxPrice, cpuFilter, gpuFilter, ramFilter, sortBy]);

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 text-white">
      <h1 className="text-5xl font-black mb-12 text-center">
        Каталог <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">Збірок</span>
      </h1>
      
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        
        {/* ЛІВА ЧАСТИНА: Сітка карток */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 justify-center">
          {loading ? (
            <p className="text-xl text-gray-300">Завантаження каталогу...</p>
          ) : error ? (
            <p className="text-xl text-red-400">{error}</p>
          ) : filteredBuilds.length > 0 ? (
            filteredBuilds.map((build) => (
              <BuildCard key={build.id} build={build} />
            ))
          ) : (
            <p className="text-2xl font-bold text-gray-400 mt-10 text-center w-full">
              Збірок не знайдено 😢
            </p>
          )}
        </div>

        {/* ПРАВА ЧАСТИНА: Панель фільтрів */}
        <aside className="w-full lg:w-[24rem] bg-[#050505] border-2 border-[#00ff00]/30 rounded-xl p-6 shadow-[0_0_15px_rgba(0,255,0,0.1)] sticky top-24">
          <h2 className="text-2xl font-black mb-5 text-[#00ff00] flex items-center gap-2">
            ⚙️ Фільтри
          </h2>

          <div className="mb-5">
            <label className="block mb-2 font-bold">Сортування</label>
            <select 
              className="w-full bg-[#0a0a0a] border border-[#00ff00]/50 rounded p-2 text-white focus:border-[#00ff00] outline-none"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="top">🔥 Топ (за рейтингом)</option>
              <option value="price_asc">💵 Від найдешевших</option>
              <option value="price_desc">💎 Від найдорожчих</option>
            </select>
          </div>

          <div className="mb-5">
            <label className="block mb-2 font-bold">Ціна (грн)</label>
            <div className="flex gap-2">
              <input 
                type="number" value={minPrice} onChange={(e) => setMinPrice(Number(e.target.value))}
                className="w-full bg-[#0a0a0a] border border-[#00ff00]/50 rounded p-2 text-white"
                placeholder="Від"
              />
              <input 
                type="number" value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full bg-[#0a0a0a] border border-[#00ff00]/50 rounded p-2 text-white"
                placeholder="До"
              />
            </div>
          </div>

          <div className="mb-5">
            <label className="block mb-3 font-bold">Виробник CPU</label>
            <div className="grid grid-cols-2 gap-3">
              {['all', 'amd', 'intel'].map((brand) => (
                <label key={brand} className="flex items-center gap-2 cursor-pointer capitalize">
                  <input type="radio" name="cpu" value={brand} checked={cpuFilter === brand} onChange={(e) => setCpuFilter(e.target.value)} className="accent-[#00ff00]" />
                  <span>{brand === 'all' ? 'Всі' : brand}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mb-5">
            <label className="block mb-3 font-bold">Відеокарта (GPU)</label>
            <div className="grid grid-cols-2 gap-3">
              {['all', 'nvidia', 'amd'].map((gpu) => (
                <label key={gpu} className="flex items-center gap-2 cursor-pointer capitalize">
                  <input type="radio" name="gpu" value={gpu} checked={gpuFilter === gpu} onChange={(e) => setGpuFilter(e.target.value)} className="accent-[#00ff00]" />
                  <span>{gpu === 'all' ? 'Всі' : gpu}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}