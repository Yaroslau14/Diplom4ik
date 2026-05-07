import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useDispatch } from 'react-redux';
import { addToCart } from '../store/cartSlice';

export default function Configurator() {
  const dispatch = useDispatch();
  const hasToken = Boolean(localStorage.getItem('token'));
  const [activeTab, setActiveTab] = useState('builder');
  const [selectedParts, setSelectedParts] = useState({
    cpu: null,
    motherboard: null,
    ram: null,
    gpu: null,
    storage: null,
    psu: null,
    case: null,
  });
  const [componentsMap, setComponentsMap] = useState({});
  const [searchByCategory, setSearchByCategory] = useState({});
  const [configs, setConfigs] = useState([]);
  const [loadingConfigs, setLoadingConfigs] = useState(false);
  const [fpsGameName, setFpsGameName] = useState('');
  const [fpsResultsByConfigId, setFpsResultsByConfigId] = useState({});
  const [fpsLoadingByConfigId, setFpsLoadingByConfigId] = useState({});
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const categories = [
    { id: 'cpu', name: 'Процесор', icon: '🧠' },
    { id: 'motherboard', name: 'Материнська плата', icon: '🎛️' },
    { id: 'ram', name: 'Оперативна пам\'ять', icon: '🪚' },
    { id: 'gpu', name: 'Відеокарта', icon: '🎮' },
    { id: 'storage', name: 'Накопичувач', icon: '💾' },
    { id: 'psu', name: 'Блок живлення', icon: '⚡' },
    { id: 'case', name: 'Корпус', icon: '📦' },
  ];

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const entries = await Promise.all(
          categories.map(async (category) => [
            category.id,
            await api.getComponentsByCategory(category.id),
          ])
        );
        setComponentsMap(Object.fromEntries(entries));
      } catch (e) {
        setMessage(e.message);
      }
    };
    loadOptions();
  }, []);

  const totalPrice = useMemo(
    () =>
      Object.values(selectedParts).reduce((sum, part) => {
        return sum + (part ? part.price : 0);
      }, 0),
    [selectedParts]
  );

  const loadConfigs = async () => {
    try {
      setLoadingConfigs(true);
      setMessage('');
      const token = localStorage.getItem('token');
      if (!token) {
        setConfigs([]);
        return;
      }
      const data = await api.getMyConfigs(token);
      setConfigs(data);
    } catch (e) {
      const text = String(e?.message || '');
      if (text.includes('HTTP 401')) {
        setConfigs([]);
        setMessage('Сесія завершилась. Увійди в акаунт знову.');
      } else {
        setMessage(e.message);
      }
    } finally {
      setLoadingConfigs(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'saved') {
      loadConfigs();
    }
  }, [activeTab]);

  useEffect(() => {
    setMessage('');
  }, [activeTab]);

  const handleSelectPart = (categoryId, value) => {
    const options = componentsMap[categoryId] || [];
    const exact = options.find((item) => item.name === value);
    if (!exact) return;

    setSelectedParts((prev) => ({
      ...prev,
      [categoryId]: { id: exact.id, name: exact.name, price: exact.price },
    }));
  };

  const handleRemovePart = (categoryId) => {
    setSelectedParts((prev) => ({
      ...prev,
      [categoryId]: null,
    }));
  };

  const handleSaveConfig = async () => {
    try {
      setIsSaving(true);
      setMessage('');
      const token = localStorage.getItem('token');
      if (!token) {
        setMessage('Щоб зберігати конфігурації, увійди в акаунт.');
        return;
      }
      const payload = {
        title: `Конфігурація від ${new Date().toLocaleString('uk-UA')}`,
        parts: selectedParts,
        totalPrice,
      };
      await api.saveConfig(payload, token);
      setMessage('Конфігурацію успішно збережено.');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAnalyzeFps = async (config) => {
    if (!fpsGameName.trim()) {
      setMessage('Введи назву гри для аналізу FPS.');
      return;
    }
    try {
      setFpsLoadingByConfigId((prev) => ({ ...prev, [config.id]: true }));
      const estimate = await api.analyzeConfigFps({
        game: fpsGameName.trim(),
        parts: config.parts,
      });
      setFpsResultsByConfigId((prev) => ({ ...prev, [config.id]: estimate }));
      setMessage('');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setFpsLoadingByConfigId((prev) => ({ ...prev, [config.id]: false }));
    }
  };

  const handleOrderConfig = (config) => {
    dispatch(
      addToCart({
        id: `saved-config-${config.id}`,
        name: config.title,
        price: config.totalPrice,
        image: 'https://via.placeholder.com/300x200?text=Saved+Build',
      })
    );
    setMessage(`"${config.title}" додано в кошик. Оформи замовлення у вкладці "Кошик".`);
  };

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24">
      <h1 className="text-5xl font-black mb-12 text-[#ffffff] drop-shadow-[0_0_15px_#ffffff] text-center">
        Конфігуратор <span className="text-[#00ff00] drop-shadow-[0_0_15px_#00ff00]">ПК</span>
      </h1>

      <div className="flex gap-3 mb-8">
        <button
          onClick={() => setActiveTab('builder')}
          className={`px-5 py-2 rounded-lg font-bold border ${activeTab === 'builder' ? 'bg-[#00ff00] text-[#050505] border-[#00ff00]' : 'border-[#00ff00]/50 text-white'}`}
        >
          Конфігуратор
        </button>
        <button
          onClick={() => setActiveTab('saved')}
          className={`px-5 py-2 rounded-lg font-bold border ${activeTab === 'saved' ? 'bg-[#00ff00] text-[#050505] border-[#00ff00]' : 'border-[#00ff00]/50 text-white'}`}
        >
          Збережені конфігурації
        </button>
      </div>

      {activeTab === 'builder' ? (
        <div className="flex flex-col xl:flex-row gap-10">
          <div className="flex-1 flex flex-col gap-4">
            {categories.map((cat) => {
              const part = selectedParts[cat.id];
              const options = componentsMap[cat.id] || [];
              const searchValue = searchByCategory[cat.id] || '';

              return (
                <div key={cat.id} className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-5 flex flex-col gap-4 transition-all hover:border-[#00ff00]/80 hover:shadow-[0_0_15px_rgba(0,255,0,0.1)]">
                  <div className="flex items-center gap-4">
                    <div className="text-3xl">{cat.icon}</div>
                    <span className="text-[#e4e4e7] font-bold text-lg">{cat.name}</span>
                  </div>
                  <input
                    list={`parts-${cat.id}`}
                    value={searchValue}
                    onChange={(e) => {
                      const value = e.target.value;
                      setSearchByCategory((prev) => ({ ...prev, [cat.id]: value }));
                      handleSelectPart(cat.id, value);
                    }}
                    placeholder={`Пошук ${cat.name.toLowerCase()}...`}
                    className="bg-[#0a0a0a] border border-[#00ff00]/50 rounded p-3 text-white outline-none"
                  />
                  <datalist id={`parts-${cat.id}`}>
                    {options.slice(0, 10).map((option) => (
                      <option key={option.id} value={option.name}>
                        {option.price} грн
                      </option>
                    ))}
                  </datalist>
                  <div className="flex items-center justify-between">
                    {part ? (
                      <>
                        <span className="text-[#ffffff] font-bold">{part.name}</span>
                        <div className="flex items-center gap-4">
                          <span className="text-[#00ff00] font-black">{part.price} грн</span>
                          <button
                            onClick={() => {
                              handleRemovePart(cat.id);
                              setSearchByCategory((prev) => ({ ...prev, [cat.id]: '' }));
                            }}
                            className="text-red-500 hover:text-red-400 font-black"
                          >
                            ✕
                          </button>
                        </div>
                      </>
                    ) : (
                      <span className="text-sm text-[#a1a1aa]">Обери деталь зі списку вище</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <aside className="w-full xl:w-[26rem] bg-[#050505] border-2 border-[#00ff00] rounded-xl p-8 shadow-[0_0_20px_rgba(0,255,0,0.15)] sticky top-24 shrink-0 h-fit flex flex-col gap-6">
            <h2 className="text-3xl font-black text-[#ffffff] border-b border-[#00ff00]/30 pb-4">Підсумок збірки</h2>
            <div className="flex flex-col gap-3 min-h-[150px]">
              {Object.entries(selectedParts).every(([, part]) => !part) ? (
                <p className="text-[#e4e4e7] italic text-center mt-10">Твоя збірка поки порожня...</p>
              ) : (
                Object.entries(selectedParts).map(([key, part]) =>
                  part ? (
                    <div key={key} className="flex justify-between text-sm">
                      <span className="text-[#e4e4e7] truncate pr-4">{part.name}</span>
                      <span className="text-[#00ff00] font-bold whitespace-nowrap">{part.price} грн</span>
                    </div>
                  ) : null
                )
              )}
            </div>
            <div className="border-t border-[#00ff00]/30 pt-6 mt-auto">
              <div className="flex justify-between items-end mb-6">
                <span className="text-xl text-[#ffffff] font-bold">Разом:</span>
                <span className="text-4xl font-black text-[#00ff00]">{totalPrice} грн</span>
              </div>

              <button
                onClick={handleSaveConfig}
                className={`w-full py-4 rounded-lg font-black text-lg transition-all ${
                  totalPrice > 0 && !isSaving ? 'bg-[#00ff00] text-[#050505]' : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                }`}
                disabled={totalPrice === 0 || isSaving}
              >
                {isSaving ? 'ЗБЕРЕЖЕННЯ...' : 'ЗБЕРЕГТИ КОНФІГУРАЦІЮ'}
              </button>
              <button
                onClick={() =>
                  dispatch(
                    addToCart({
                      id: `custom-${Date.now()}`,
                      name: 'Кастомна конфігурація',
                      price: totalPrice,
                      image: 'https://via.placeholder.com/300x200?text=Custom+Build',
                    })
                  )
                }
                disabled={totalPrice === 0}
                className={`mt-3 w-full py-3 rounded-lg font-bold border ${totalPrice > 0 ? 'border-[#00ff00] text-white hover:bg-[#00ff00]/10' : 'border-gray-700 text-gray-500 cursor-not-allowed'}`}
              >
                ДОДАТИ В КОШИК
              </button>
              {message && <p className="mt-3 text-sm text-center text-[#e4e4e7]">{message}</p>}
            </div>
          </aside>
        </div>
      ) : (
        <section className="flex flex-col gap-5 w-full max-w-5xl mx-auto">
          <div className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-4 w-full">
            <label className="text-sm text-[#a1a1aa]">Назва гри для аналізу FPS</label>
            <input
              value={fpsGameName}
              onChange={(e) => setFpsGameName(e.target.value)}
              placeholder="Наприклад: Cyberpunk 2077"
              className="mt-2 w-full bg-[#0a0a0a] border border-[#00ff00]/40 rounded p-3 text-white"
            />
          </div>
          {loadingConfigs ? (
            <p className="text-[#e4e4e7]">Завантаження конфігурацій...</p>
          ) : !hasToken ? (
            <p className="text-[#e4e4e7]">Увійди в акаунт, щоб бачити збережені конфігурації.</p>
          ) : configs.length === 0 ? (
            <p className="text-[#e4e4e7]">Немає збережених конфігурацій.</p>
          ) : (
            configs.map((config) => {
              const fps = fpsResultsByConfigId[config.id];
              return (
                <article key={config.id} className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-5 w-full overflow-hidden">
                  <div className="flex flex-wrap justify-between gap-3 mb-3">
                    <h3 className="text-2xl font-black">{config.title}</h3>
                    <span className="text-[#00ff00] font-bold text-xl">{config.totalPrice} грн</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4 text-base">
                    {Object.entries(config.parts || {}).map(([key, value]) =>
                      value ? (
                        <div key={key} className="flex justify-between gap-3 bg-[#0a0a0a] rounded p-2 min-w-0">
                          <span className="text-[#a1a1aa] shrink-0 font-semibold">{key}</span>
                          <span className="break-words text-right min-w-0">{value.name || value}</span>
                        </div>
                      ) : null
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => handleAnalyzeFps(config)}
                      disabled={fpsLoadingByConfigId[config.id]}
                      className="px-5 py-3 rounded text-lg font-bold border border-[#00ff00] hover:bg-[#00ff00]/10"
                    >
                      {fpsLoadingByConfigId[config.id] ? 'Аналіз...' : 'Перевірити FPS'}
                    </button>
                    <button
                      onClick={() => handleOrderConfig(config)}
                      className="px-5 py-3 rounded text-lg font-bold bg-[#00ff00] text-[#050505]"
                    >
                      Додати в кошик
                    </button>
                  </div>
                  {fps && (
                    <div className="mt-4 bg-[#0a0a0a] border border-[#00ff00]/20 rounded-lg p-4 text-base w-full overflow-hidden">
                      <p className="font-bold text-lg mb-2">Оцінка FPS для {fps.game}:</p>
                      <p>1080p: <span className="text-[#00ff00] font-bold text-lg">{fps.fps1080p} FPS</span></p>
                      <p>1440p: <span className="text-[#00ff00] font-bold text-lg">{fps.fps1440p} FPS</span></p>
                      <p>4K: <span className="text-[#00ff00] font-bold text-lg">{fps.fps4k} FPS</span></p>
                      <p className="text-[#a1a1aa] text-lg mt-1 break-words whitespace-normal">{fps.note}</p>
                    </div>
                  )}
                </article>
              );
            })
          )}
          {message && <p className="text-lg text-center text-[#e4e4e7]">{message}</p>}
        </section>
      )}
    </main>
  );
}