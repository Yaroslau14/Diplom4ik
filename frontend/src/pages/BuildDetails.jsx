import React from 'react';
import { useParams, Link } from 'react-router-dom';

export default function BuildDetails() {
  // Дістаємо ID з URL (наприклад, якщо URL /catalog/1, то id = "1")
  const { id } = useParams();

  // Тимчасові дані конкретної збірки (потім це буде запит до PostgreSQL за цим id)
  const build = {
    title: "Starter Build",
    price: 450,
    description: "Ідеальний вибір для старту. Ця збірка забезпечує чудовий баланс між ціною та продуктивністю. Вона легко впорається з більшістю сучасних онлайн-проєктів на середніх налаштуваннях та стане надійною базою для майбутніх апгрейдів.",
    cpu: "AMD Ryzen 5 5600",
    gpu: "Nvidia GeForce GTX 1650",
    ram: "16GB DDR4",
    storage: "1TB SATA SSD",
    images: [
      "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=800&q=80"
    ],
    // Наші тести ФПС
    fps: [
      { game: "Call of Duty: Warzone", score: 65 },
      { game: "Cyberpunk 2077", score: 40 },
      { game: "CS:GO 2", score: 180 },
      { game: "Dota 2", score: 140 },
      { game: "GTA V", score: 85 }
    ]
  };

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24">
      {/* Кнопка назад */}
      <Link to="/catalog" className="text-[#00ff00] font-bold hover:underline mb-8 inline-block">
        ← Повернутися до каталогу
      </Link>

      <div className="bg-[#050505] border-2 border-[#00ff00]/50 shadow-[0_0_20px_rgba(0,255,0,0.1)] rounded-2xl p-8 lg:p-12">
        
        <div className="flex flex-col lg:flex-row gap-12">
          {/* Фото */}
          <div className="w-full lg:w-1/2">
            <div className="rounded-xl overflow-hidden border-2 border-[#00ff00]/30 relative group">
              <img src={build.images[0]} alt={build.title} className="w-full h-auto object-cover" />
              <div className="absolute inset-0 bg-[#00ff00]/10 mix-blend-overlay"></div>
            </div>
          </div>

          {/* Інфа */}
          <div className="w-full lg:w-1/2 flex flex-col gap-6">
            <h1 className="text-5xl font-black text-[#ffffff] drop-shadow-[0_0_10px_#ffffff]">
              {build.title}
            </h1>
            <p className="text-4xl font-black text-[#00ff00] drop-shadow-[0_0_10px_#00ff00]">
              ${build.price}
            </p>
            
            <p className="text-[#e4e4e7] text-lg leading-relaxed">
              {build.description}
            </p>

            <div className="bg-[#0a0a0a] border border-[#00ff00]/30 rounded-lg p-6 mt-4">
              <h3 className="text-xl font-bold text-[#00ff00] mb-4">Характеристики:</h3>
              <ul className="flex flex-col gap-3 text-[#ffffff]">
                <li className="flex justify-between border-b border-[#ffffff]/10 pb-2">
                  <span className="text-[#e4e4e7]">Процесор</span> <span className="font-bold">{build.cpu}</span>
                </li>
                <li className="flex justify-between border-b border-[#ffffff]/10 pb-2">
                  <span className="text-[#e4e4e7]">Відеокарта</span> <span className="font-bold">{build.gpu}</span>
                </li>
                <li className="flex justify-between border-b border-[#ffffff]/10 pb-2">
                  <span className="text-[#e4e4e7]">ОЗП</span> <span className="font-bold">{build.ram}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-[#e4e4e7]">Накопичувач</span> <span className="font-bold">{build.storage}</span>
                </li>
              </ul>
            </div>
            
            <button className="bg-[#00ff00] text-[#050505] font-black py-4 rounded-lg mt-auto hover:shadow-[0_0_20px_#00ff00] transition-all">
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
            {build.fps.map((item, index) => (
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
    </main>
  );
}