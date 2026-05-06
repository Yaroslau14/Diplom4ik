import React, { useState } from 'react';

export default function Configurator() {
  // Стан (state) нашої збірки. Спочатку всі слоти порожні (null)
  const [selectedParts, setSelectedParts] = useState({
    cpu: null,
    motherboard: null,
    ram: null,
    gpu: null,
    storage: null,
    psu: null,
    case: null,
  });

  // Список категорій для відмальовки слотів
  const categories = [
    { id: 'cpu', name: 'Процесор', icon: '🧠' },
    { id: 'motherboard', name: 'Материнська плата', icon: '🎛️' },
    { id: 'ram', name: 'Оперативна пам\'ять', icon: '🪚' },
    { id: 'gpu', name: 'Відеокарта', icon: '🎮' },
    { id: 'storage', name: 'Накопичувач', icon: '💾' },
    { id: 'psu', name: 'Блок живлення', icon: '⚡' },
    { id: 'case', name: 'Корпус', icon: '📦' },
  ];

  // ТИМЧАСОВА функція: імітує вибір деталі з бази даних
  const handleSelectMockPart = (categoryId) => {
    const mockDb = {
      cpu: { name: 'AMD Ryzen 5 5600', price: 135 },
      motherboard: { name: 'MSI B550 TOMAHAWK', price: 150 },
      ram: { name: '16GB DDR4', price: 45 },
      gpu: { name: 'Nvidia GeForce GTX 1650 4GB', price: 160 },
      storage: { name: '1TB SATA SSD', price: 55 },
      psu: { name: '600W 80+ Bronze', price: 60 },
      case: { name: 'ArchiPC Neon Base', price: 80 },
    };

    setSelectedParts(prev => ({
      ...prev,
      [categoryId]: mockDb[categoryId]
    }));
  };

  // Функція для видалення деталі зі збірки
  const handleRemovePart = (categoryId) => {
    setSelectedParts(prev => ({
      ...prev,
      [categoryId]: null
    }));
  };

  // Автоматично рахуємо загальну вартість
  const totalPrice = Object.values(selectedParts).reduce((sum, part) => {
    return sum + (part ? part.price : 0);
  }, 0);

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24">
      <h1 className="text-5xl font-black mb-12 text-[#ffffff] drop-shadow-[0_0_15px_#ffffff] text-center">
        Конфігуратор <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">ПК</span>
      </h1>

      <div className="flex flex-col xl:flex-row gap-10">
        
        {/* ЛІВА ЧАСТИНА: Слоти під комплектуючі */}
        <div className="flex-1 flex flex-col gap-4">
          {categories.map((cat) => {
            const part = selectedParts[cat.id]; // Перевіряємо, чи є щось у цьому слоті

            return (
              <div key={cat.id} className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:border-[#00ff00]/80 hover:shadow-[0_0_15px_rgba(0,255,0,0.1)]">
                
                {/* Назва категорії та іконка */}
                <div className="flex items-center gap-4 w-full md:w-1/3">
                  <div className="text-3xl">{cat.icon}</div>
                  <span className="text-[#e4e4e7] font-bold text-lg">{cat.name}</span>
                </div>

                {/* Блок з обраною деталлю АБО кнопкою "Додати" */}
                <div className="flex-1 flex items-center justify-end">
                  {part ? (
                    // Якщо деталь обрана
                    <div className="flex items-center justify-between w-full bg-[#0a0a0a] border border-[#00ff00]/50 rounded-lg p-3">
                      <span className="text-[#ffffff] font-bold">{part.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-[#00ff00] font-black">${part.price}</span>
                        <button 
                          onClick={() => handleRemovePart(cat.id)}
                          className="text-red-500 hover:text-red-400 hover:drop-shadow-[0_0_5px_red] transition-all font-black"
                          title="Видалити"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Якщо слот порожній
                    <button 
                      onClick={() => handleSelectMockPart(cat.id)}
                      className="bg-transparent text-[#ffffff] border-2 border-[#00ff00] shadow-[0_0_10px_rgba(0,255,0,0.2)] px-6 py-2 rounded font-bold transition-all hover:bg-[#00ff00] hover:text-[#050505] hover:shadow-[0_0_20px_#00ff00] w-full md:w-auto"
                    >
                      + Обрати {cat.name.toLowerCase()}
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>

        {/* ПРАВА ЧАСТИНА: Підсумки (Чек) */}
        <aside className="w-full xl:w-[26rem] bg-[#050505] border-2 border-[#00ff00] rounded-xl p-8 shadow-[0_0_20px_rgba(0,255,0,0.15)] sticky top-24 shrink-0 h-fit flex flex-col gap-6">
          <h2 className="text-3xl font-black text-[#ffffff] drop-shadow-[0_0_5px_#ffffff] border-b border-[#00ff00]/30 pb-4">
            Підсумок збірки
          </h2>

          {/* Список обраних деталей у чеку */}
          <div className="flex flex-col gap-3 min-h-[150px]">
            {Object.entries(selectedParts).filter(([_, part]) => part !== null).length === 0 ? (
              <p className="text-[#e4e4e7] italic text-center mt-10">Твоя збірка поки порожня...</p>
            ) : (
              Object.entries(selectedParts).map(([key, part]) => {
                if (!part) return null;
                return (
                  <div key={key} className="flex justify-between text-sm">
                    <span className="text-[#e4e4e7] truncate pr-4">{part.name}</span>
                    <span className="text-[#00ff00] font-bold whitespace-nowrap">${part.price}</span>
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-[#00ff00]/30 pt-6 mt-auto">
            <div className="flex justify-between items-end mb-6">
              <span className="text-xl text-[#ffffff] font-bold">Разом:</span>
              <span className="text-4xl font-black text-[#00ff00] drop-shadow-[0_0_10px_#00ff00]">
                ${totalPrice}
              </span>
            </div>

            <button 
              className={`w-full py-4 rounded-lg font-black text-lg transition-all ${
                totalPrice > 0 
                  ? 'bg-[#00ff00] text-[#050505] shadow-[0_0_20px_#00ff00] hover:bg-transparent hover:text-[#00ff00] hover:border-2 hover:border-[#00ff00]' 
                  : 'bg-gray-800 text-gray-500 cursor-not-allowed'
              }`}
              disabled={totalPrice === 0}
            >
              ЗБЕРЕГТИ КОНФІГУРАЦІЮ
            </button>
          </div>
        </aside>

      </div>
    </main>
  );
}