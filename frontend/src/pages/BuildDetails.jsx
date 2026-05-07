import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addToCart } from '../store/cartSlice';
import { api } from '../api';

const FALLBACK_BUILD_IMAGE = 'https://via.placeholder.com/1200x800?text=ArchiPC+Build';

export default function BuildDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [build, setBuild] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fps = useMemo(() => {
    if (!build) return [];
    const perfText = `${build.cpu || ''} ${build.gpu || ''} ${build.ram || ''}`.toLowerCase();

    let gpuScore = 55;
    if (perfText.includes('rtx 4090')) gpuScore = 200;
    else if (perfText.includes('rtx 4080')) gpuScore = 180;
    else if (perfText.includes('rtx 4070 ti')) gpuScore = 160;
    else if (perfText.includes('rtx 4070')) gpuScore = 145;
    else if (perfText.includes('rtx 4060')) gpuScore = 120;
    else if (perfText.includes('rtx 3060')) gpuScore = 95;
    else if (perfText.includes('rx 6700 xt')) gpuScore = 115;
    else if (perfText.includes('rx 6600')) gpuScore = 90;
    else if (perfText.includes('gtx 1650')) gpuScore = 58;

    let cpuScore = 45;
    if (perfText.includes('ryzen 9') || perfText.includes('i9')) cpuScore = 95;
    else if (perfText.includes('ryzen 7') || perfText.includes('i7')) cpuScore = 80;
    else if (perfText.includes('ryzen 5') || perfText.includes('i5')) cpuScore = 65;

    const base = Math.max(30, Math.round(gpuScore * 0.72 + cpuScore * 0.4));
    const profile = [
      { game: 'Cyberpunk 2077', weight: 0.58 },
      { game: 'Call of Duty: Warzone', weight: 0.74 },
      { game: 'Red Dead Redemption 2', weight: 0.82 },
      { game: 'CS2', weight: 1.5 },
      { game: 'Dota 2', weight: 1.35 },
    ];

    return profile.map((entry) => ({
      game: entry.game,
      score: Math.max(20, Math.round(base * entry.weight)),
    }));
  }, [build]);
  const partsList = useMemo(() => {
    if (!build) return [];
    const isIntel = String(build.cpu || '').toLowerCase().includes('intel');
    const isDdr5 = String(build.ram || '').toLowerCase().includes('ddr5');
    const fallbackParts = {
      motherboard: isIntel
        ? (isDdr5 ? 'ASUS PRIME B760M-A DDR5' : 'ASUS PRIME B660M-K DDR4')
        : (isDdr5 ? 'MSI PRO B650M-P' : 'MSI B550M PRO-VDH'),
      psu: 'Chieftec Proton 750W 80+ Bronze',
      case: 'DeepCool CC560',
      cooler: String(build.cpu || '').toLowerCase().includes('ryzen 9') || String(build.cpu || '').toLowerCase().includes('i7')
        ? 'DeepCool AK620'
        : 'DeepCool AG400',
    };
    const parts = { ...fallbackParts, ...(build.parts || {}) };
    const labels = {
      cpu: 'Процесор',
      gpu: 'Відеокарта',
      ram: 'ОЗП',
      storage: 'Накопичувач',
      motherboard: 'Материнська плата',
      psu: 'Блок живлення',
      case: 'Корпус',
      cooler: 'Охолодження',
    };

    return Object.entries(labels)
      .map(([key, label]) => ({
        key,
        label,
        value: parts[key] || build[key] || null,
      }))
      .filter((item) => item.value);
  }, [build]);

  useEffect(() => {
    const loadBuild = async () => {
      try {
        const data = await api.getBuildById(id);
        setBuild(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    loadBuild();
  }, [id]);

  const handleAddToCart = () => {
    if (!build) return;
    dispatch(addToCart({
      id: build.id,
      name: build.name,
      price: build.price,
      image: build.image,
    }));
  };

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24">
      {/* Кнопка назад */}
      <Link to="/catalog" className="text-[#00ff00] font-bold hover:underline mb-8 inline-block">
        ← Повернутися до каталогу
      </Link>

      {loading ? (
        <p className="text-white text-xl">Завантаження...</p>
      ) : error || !build ? (
        <p className="text-red-400 text-xl">{error || 'Збірку не знайдено'}</p>
      ) : (
        <div className="bg-[#050505] border-2 border-[#00ff00]/50 shadow-[0_0_20px_rgba(0,255,0,0.1)] rounded-2xl p-8 lg:p-12">
        
        <div className="flex flex-col lg:flex-row gap-12">
          {/* Фото */}
          <div className="w-full lg:w-1/2">
            <div className="rounded-xl overflow-hidden border-2 border-[#00ff00]/30 relative group">
              <img
                src={build.image || FALLBACK_BUILD_IMAGE}
                alt={build.name}
                className="w-full h-auto object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_BUILD_IMAGE;
                }}
              />
              <div className="absolute inset-0 bg-[#00ff00]/10 mix-blend-overlay"></div>
            </div>
          </div>

          {/* Інфа */}
          <div className="w-full lg:w-1/2 flex flex-col gap-6">
            <h1 className="text-5xl font-black text-[#ffffff] drop-shadow-[0_0_10px_#ffffff]">
              {build.name}
            </h1>
            <p className="text-4xl font-black text-[#00ff00] drop-shadow-[0_0_10px_#00ff00]">
              ${build.price}
            </p>
            
            <p className="text-[#e4e4e7] text-lg leading-relaxed">
              {build.description || 'Опис поки не доданий.'}
            </p>

            <div className="bg-[#0a0a0a] border border-[#00ff00]/30 rounded-lg p-6 mt-4">
              <h3 className="text-xl font-bold text-[#00ff00] mb-4">Характеристики:</h3>
              <ul className="flex flex-col gap-3 text-[#ffffff]">
                {partsList.map((part, index) => (
                  <li
                    key={part.key}
                    className={`flex justify-between ${index !== partsList.length - 1 ? 'border-b border-[#ffffff]/10 pb-2' : ''}`}
                  >
                    <span className="text-[#e4e4e7]">{part.label}</span>
                    <span className="font-bold text-right pl-4">{part.value}</span>
                  </li>
                ))}
              </ul>
            </div>
            
            <button onClick={handleAddToCart} className="bg-[#00ff00] text-[#050505] font-black py-4 rounded-lg mt-auto hover:shadow-[0_0_20px_#00ff00] transition-all">
              ДОДАТИ В КОШИК
            </button>
          </div>
        </div>

        {/* Блок з ФПС */}
        <div className="mt-16 pt-10 border-t-2 border-[#00ff00]/20">
          <h2 className="text-3xl font-black text-[#ffffff] mb-8 text-center">
            Очікуваний <span className="text-[#00ff00]">FPS</span> (1080p)
          </h2>
          <div className="flex flex-col gap-6 max-w-3xl mx-auto">
            {fps.map((item, index) => (
              <div key={index} className="w-full">
                <div className="flex justify-between text-[#ffffff] font-bold mb-2">
                  <span>{item.game}</span>
                  <span className="text-[#00ff00]">{item.score} FPS</span>
                </div>
                {/* Смужка прогресу */}
                <div className="w-full bg-[#1a1a1a] rounded-full h-4 overflow-hidden border border-[#00ff00]/20">
                  <div 
                    className="bg-[#00ff00] h-4 rounded-full shadow-[0_0_10px_#00ff00]" 
                    style={{ width: `${Math.min(item.score, 200) / 2}%` }} // Проста математика для малювання довжини смужки
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}
    </main>
  );
}