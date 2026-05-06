import React, { useState } from 'react';
import BuildCard from '../components/BuildCard';

export default function Catalog() {
  // Дані збірок (я залишив розширений список для тестів фільтрів)
  const buildsData = [
    {
      id: 1, name: "Starter Build", price: 18500, rating: 4.5,
      cpu: "AMD Ryzen 5 5600", gpu: "Nvidia GTX 1650", ram: "16GB DDR4", storage: "1TB SATA SSD",
      image: "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 2, name: "Cyber Ninja", price: 35000, rating: 4.8,
      cpu: "Intel Core i5-12400F", gpu: "Nvidia RTX 4060", ram: "16GB DDR5", storage: "1TB M.2 NVMe",
      image: "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 3, name: "Red Matrix", price: 45000, rating: 4.7,
      cpu: "AMD Ryzen 7 5800X", gpu: "AMD RX 6700 XT", ram: "32GB DDR4", storage: "2TB M.2 NVMe",
      image: "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 4, name: "Pro Creator", price: 62000, rating: 4.9,
      cpu: "Intel Core i7-13700K", gpu: "Nvidia RTX 4070 Ti", ram: "64GB DDR5", storage: "2TB M.2 Gen4",
      image: "https://images.unsplash.com/photo-1624704764835-26612df3d8fa?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 5, name: "Neon Beast", price: 85000, rating: 5.0,
      cpu: "AMD Ryzen 9 7900X", gpu: "Nvidia RTX 4080", ram: "32GB DDR5", storage: "4TB M.2 NVMe",
      image: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=500&q=80"
    },
    {
      id: 6, name: "ArchiPC Ultra", price: 130000, rating: 4.9,
      cpu: "Intel Core i9-14900K", gpu: "Nvidia RTX 4090", ram: "64GB DDR5", storage: "4TB M.2 Gen5",
      image: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=500&q=80"
    }
  ];

  // Стейт для фільтрів
  const [sortBy, setSortBy] = useState('top'); 
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(200000); // Збільшив ліміт під грн
  const [cpuFilter, setCpuFilter] = useState('all');
  const [gpuFilter, setGpuFilter] = useState('all');
  const [ramFilter, setRamFilter] = useState('all');

  // Логіка фільтрації
  let filteredBuilds = buildsData.filter(build => build.price >= minPrice && build.price <= maxPrice);

  if (cpuFilter !== 'all') {
    filteredBuilds = filteredBuilds.filter(build => build.cpu.toLowerCase().includes(cpuFilter));
  }
  if (gpuFilter !== 'all') {
    filteredBuilds = filteredBuilds.filter(build => build.gpu.toLowerCase().includes(gpuFilter));
  }
  if (ramFilter !== 'all') {
    filteredBuilds = filteredBuilds.filter(build => build.ram.includes(ramFilter));
  }

  // Сортування
  if (sortBy === 'top') {
    filteredBuilds.sort((a, b) => b.rating - a.rating);
  } else if (sortBy === 'price_asc') {
    filteredBuilds.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price_desc') {
    filteredBuilds.sort((a, b) => b.price - a.price);
  }

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 text-white">
      <h1 className="text-5xl font-black mb-12 text-center">
        Каталог <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">Збірок</span>
      </h1>
      
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        
        {/* ЛІВА ЧАСТИНА: Сітка карток */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 justify-center">
          {filteredBuilds.length > 0 ? (
            filteredBuilds.map((build) => (
              // ПЕРЕДАЄМО ВЕСЬ ОБ'ЄКТ build В ОДНОМУ ПРОПСІ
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