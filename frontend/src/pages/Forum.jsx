import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Forum() {
  // Фейкові дані для альфа-версії
  const mockTopics = [
    { 
      id: 1, 
      title: "Оцініть мою першу збірку за $1200", 
      author: "CyberNinja", 
      tag: "Оцінка збірки", 
      replies: 24, 
      views: 350, 
      date: "2 год тому" 
    },
    { 
      id: 2, 
      title: "Яку термопасту вибрати для гарячого Ryzen 7 5800X?", 
      author: "ThermalGrizzly", 
      tag: "Допомога", 
      replies: 8, 
      views: 120, 
      date: "5 год тому" 
    },
    { 
      id: 3, 
      title: "Гайд: Як правильно увімкнути XMP профіль оперативки", 
      author: "OverclockerUA", 
      tag: "Гайди", 
      replies: 45, 
      views: 1200, 
      date: "Вчора" 
    },
    { 
      id: 4, 
      title: "Чи варто зараз купувати RTX 3060, чи чекати знижок?", 
      author: "Gamer2026", 
      tag: "Обговорення", 
      replies: 112, 
      views: 890, 
      date: "2 дні тому" 
    }
  ];

  const [searchTerm, setSearchTerm] = useState('');

  // Логіка пошуку для альфа-версії
  const filteredTopics = mockTopics.filter(topic => 
    topic.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 w-full">
      <h1 className="text-5xl font-black mb-4 text-[#ffffff] drop-shadow-[0_0_15px_#ffffff] text-center">
        Живий <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">Форум</span>
      </h1>
      <p className="text-[#e4e4e7] text-center text-lg mb-12">
        Обговорюй залізо, проси поради та ділися досвідом зі спільнотою ArchiPC.
      </p>

      {/* Панель управління (Пошук + Кнопка) */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
        <input 
          type="text" 
          placeholder="Пошук по форуму..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full md:w-1/2 bg-[#050505] text-[#ffffff] border-2 border-[#00ff00]/50 rounded-lg p-4 focus:outline-none focus:border-[#00ff00] focus:shadow-[0_0_15px_#00ff00] transition-all"
        />
        <button className="w-full md:w-auto bg-[#00ff00] text-[#050505] font-black px-8 py-4 rounded-lg shadow-[0_0_15px_#00ff00] transition-all hover:bg-transparent hover:text-[#00ff00] hover:border-2 hover:border-[#00ff00] hover:shadow-[0_0_25px_#00ff00] border-2 border-transparent">
          + СТВОРИТИ ТЕМУ
        </button>
      </div>

      {/* Список тем */}
      <div className="flex flex-col gap-4">
        {filteredTopics.length > 0 ? (
          filteredTopics.map((topic) => (
            // В майбутньому Link буде вести на сторінку конкретної теми, наприклад to={`/forum/${topic.id}`}
            <Link 
              key={topic.id} 
              to="#"
              className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 hover:border-[#00ff00] hover:shadow-[0_0_15px_rgba(0,255,0,0.2)] hover:-translate-y-1 group"
            >
              
              {/* Ліва частина: Тег та Заголовок */}
              <div className="flex-1 flex flex-col gap-2">
                <span className="text-[#00ff00] text-sm font-bold bg-[#00ff00]/10 w-fit px-3 py-1 rounded-full border border-[#00ff00]/30">
                  {topic.tag}
                </span>
                <h2 className="text-xl font-black text-[#ffffff] group-hover:text-[#00ff00] transition-colors">
                  {topic.title}
                </h2>
                <span className="text-[#a1a1aa] text-sm font-medium">
                  Автор: <span className="text-[#ffffff]">{topic.author}</span> • {topic.date}
                </span>
              </div>

              {/* Права частина: Статистика */}
              <div className="flex items-center gap-6 text-[#e4e4e7] font-bold">
                <div className="flex flex-col items-center">
                  <span className="text-2xl">💬</span>
                  <span className="text-sm">{topic.replies}</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-2xl">👀</span>
                  <span className="text-sm">{topic.views}</span>
                </div>
              </div>

            </Link>
          ))
        ) : (
          <div className="text-center py-12 text-[#e4e4e7] text-xl font-bold bg-[#050505] border border-[#00ff00]/30 rounded-xl">
            За твоїм запитом нічого не знайдено 🕵️‍♂️
          </div>
        )}
      </div>
    </main>
  );
}