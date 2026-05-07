import React from 'react';
import BuildCard from '../components/BuildCard';
import { Link } from 'react-router-dom';

export default function Home() {
  const previewBuilds = [
    { id: 1, name: 'Starter Build', price: 18500, image: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=500&q=80' },
    { id: 2, name: 'Cyber Ninja', price: 35000, image: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=500&q=80' },
    { id: 3, name: 'Red Matrix', price: 45000, image: 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=500&q=80' },
  ];

  return (
    <main className="max-w-7xl mx-auto p-6 mt-12 flex flex-col gap-24">
      
      {/* 1. Головний екран (Hero Section) */}
      <section className="text-center flex flex-col items-center gap-6 mt-10">
        <h1 className="text-5xl md:text-7xl font-black text-[#ffffff] drop-shadow-[0_0_15px_#ffffff] leading-tight">
          ТВІЙ ІДЕАЛЬНИЙ <span className="text-[#00ff00] drop-shadow-[0_0_20px_#00ff00]">ПК</span> <br /> ПОЧИНАЄТЬСЯ ТУТ
        </h1>
        <p className="text-[#e4e4e7] text-xl md:text-2xl font-semibold max-w-3xl mt-4">
          ArchiPC — це не просто магазин. Це платформа, де ти можеш зібрати власну конфігурацію з нуля, оцінити готові рішення та обговорити їх із ком'юніті.
        </p>
        
        {/* Кнопки заклику до дії */}
        <div className="flex gap-6 mt-8 flex-wrap justify-center">
          <Link to="/configurator" className="bg-[#00ff00] text-[#050505] font-extrabold px-8 py-4 rounded shadow-[0_0_20px_#00ff00] transition-all duration-500 ease-in-out hover:bg-transparent hover:text-[#00ff00] hover:border-[#00ff00] hover:shadow-[0_0_35px_#00ff00] border-2 border-[#00ff00]">
            Створити збірку
          </Link>
          <Link to="/catalog" className="bg-transparent text-[#ffffff] font-extrabold border-2 border-[#ffffff] px-8 py-4 rounded shadow-[0_0_10px_rgba(255,255,255,0.2)] transition-all duration-500 ease-in-out hover:border-[#00ff00] hover:text-[#00ff00] hover:shadow-[0_0_25px_#00ff00]">
            Готові рішення
          </Link>
        </div>
      </section>

      {/* 2. Блок з фічами сайту */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
        <FeatureCard 
          title="Конфігуратор ПК" 
          desc="Збери комп'ютер своєї мрії деталь за деталлю. Зручний інтерфейс та повний контроль над залізом."
          icon="⚙️"
          to="/configurator"
        />
        <FeatureCard 
          title="Каталог збірок" 
          desc="Не хочеш заморочуватись? Обирай з сотень готових оптимізованих збірок від експертів."
          icon="🛒"
          to="/catalog"
        />
        <FeatureCard 
          title="Живий Форум" 
          desc="Ділися своїми конфігураціями, пиши гайди та отримуй поради від спільноти ентузіастів."
          icon="💬"
          to="/forum"
        />
      </section>

      {/* 3. Прев'ю карток (щоб сторінка не була пустою) */}
      <section className="flex flex-col items-center mb-24">
        <h2 className="text-4xl font-black mb-12 text-[#ffffff] drop-shadow-[0_0_10px_#ffffff]">
          Популярні <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">збірки</span>
        </h2>
        <div className="flex flex-wrap gap-10 justify-center">
          {previewBuilds.map((build) => (
            <BuildCard key={build.id} build={build} />
          ))}
        </div>
      </section>

    </main>
  );
}

// Допоміжний компонент для карток фіч (щоб не дублювати код)
function FeatureCard({ title, desc, icon, to }) {
  const classes =
    'bg-[#050505] border-2 border-[#00ff00]/30 shadow-[0_0_10px_rgba(0,255,0,0.1)] rounded-xl p-8 flex flex-col items-center text-center gap-4 transition-all duration-500 ease-in-out hover:border-[#00ff00] hover:shadow-[0_0_25px_#00ff00] hover:-translate-y-2';
  return (
    <Link to={to} className={`${classes} cursor-pointer`}>
      <div className="text-5xl drop-shadow-[0_0_10px_#00ff00]">{icon}</div>
      <h3 className="text-2xl font-black text-[#ffffff]">{title}</h3>
      <p className="text-[#e4e4e7] font-semibold">{desc}</p>
    </Link>
  );
}