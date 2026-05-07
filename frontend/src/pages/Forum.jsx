import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Forum() {
  const topicTags = ['Обговорення', 'Допомога', 'Оцінка збірки', 'Гайди', 'Новини'];
  const currentUsername = localStorage.getItem('username') || '';
  const [searchTerm, setSearchTerm] = useState('');
  const [topics, setTopics] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTopic, setNewTopic] = useState({ title: '', content: '', tag: 'Обговорення' });
  const [error, setError] = useState('');
  const [myTopicsOnly, setMyTopicsOnly] = useState(false);

  useEffect(() => {
    let isMounted = true;
    api
      .getForumTopics()
      .then((data) => {
        if (!isMounted) return;
        setTopics(data);
        setError('');
      })
      .catch((e) => {
        if (!isMounted) return;
        setError(e.message);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredTopics = useMemo(
    () =>
      topics
        .filter((topic) => topic.title.toLowerCase().includes(searchTerm.toLowerCase()))
        .filter((topic) => (myTopicsOnly ? topic.author === currentUsername : true)),
    [topics, searchTerm, myTopicsOnly, currentUsername]
  );

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    try {
      const author = localStorage.getItem('username') || 'Гість';
      await api.createForumTopic({ ...newTopic, author });
      setNewTopic({ title: '', content: '', tag: 'Обговорення' });
      setShowCreateForm(false);
      const data = await api.getForumTopics(searchTerm);
      setTopics(data);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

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
        <div className="w-full md:w-auto flex flex-col md:flex-row gap-3">
          <button
            onClick={() => setMyTopicsOnly((prev) => !prev)}
            className={`w-full md:w-auto px-6 py-4 rounded-lg font-black border-2 transition-all ${
              myTopicsOnly
                ? 'bg-[#00ff00] text-[#050505] border-[#00ff00]'
                : 'bg-transparent text-[#ffffff] border-[#00ff00]/50 hover:border-[#00ff00] hover:text-[#00ff00]'
            }`}
          >
            {myTopicsOnly ? 'Мої теми: Увімкнено' : 'Мої теми'}
          </button>
          <button onClick={() => setShowCreateForm((prev) => !prev)} className="w-full md:w-auto bg-[#00ff00] text-[#050505] font-black px-8 py-4 rounded-lg shadow-[0_0_15px_#00ff00] transition-all hover:bg-transparent hover:text-[#00ff00] hover:border-2 hover:border-[#00ff00] hover:shadow-[0_0_25px_#00ff00] border-2 border-transparent">
            + СТВОРИТИ ТЕМУ
          </button>
        </div>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreateTopic} className="mb-8 bg-[#050505] border border-[#00ff00]/30 rounded-xl p-6 flex flex-col gap-4">
          <input
            value={newTopic.title}
            onChange={(e) => setNewTopic((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Заголовок теми"
            className="bg-[#0a0a0a] border border-[#00ff00]/30 p-3 rounded text-white"
            required
          />
          <textarea
            value={newTopic.content}
            onChange={(e) => setNewTopic((prev) => ({ ...prev, content: e.target.value }))}
            placeholder="Опис проблеми або питання"
            className="bg-[#0a0a0a] border border-[#00ff00]/30 p-3 rounded text-white min-h-24"
            required
          />
          <select
            value={newTopic.tag}
            onChange={(e) => setNewTopic((prev) => ({ ...prev, tag: e.target.value }))}
            className="bg-[#0a0a0a] border border-[#00ff00]/30 p-3 rounded text-white"
          >
            {topicTags.map((tag) => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
          <button type="submit" className="self-start bg-[#00ff00] text-[#050505] font-bold px-5 py-2 rounded">
            Опублікувати
          </button>
        </form>
      )}

      {error && <p className="text-red-400 mb-5">{error}</p>}

      {/* Список тем */}
      <div className="flex flex-col gap-4">
        {filteredTopics.length > 0 ? (
          filteredTopics.map((topic) => (
            <Link 
              key={topic.id} 
              to={`/forum/${topic.id}`}
              onClick={() => {
                api.getForumTopicById(topic.id, true).catch(() => {});
              }}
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
                  <span className="text-sm">{topic.replies_count || 0}</span>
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