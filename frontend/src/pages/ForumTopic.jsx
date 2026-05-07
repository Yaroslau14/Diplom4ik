import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

const sortRepliesNewestFirst = (replies = []) =>
  [...replies].sort((a, b) => new Date(b.created_at || b.date).getTime() - new Date(a.created_at || a.date).getTime());

export default function ForumTopic() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', content: '', tag: 'Обговорення' });
  const [isSaving, setIsSaving] = useState(false);
  const currentUsername = localStorage.getItem('username') || 'Гість';
  const isAuthor = topic?.author === currentUsername;

  useEffect(() => {
    const loadTopic = async () => {
      try {
        const data = await api.getForumTopicById(id, false);
        data.replies = sortRepliesNewestFirst(data.replies);
        setTopic(data);
        setEditForm({
          title: data.title || '',
          content: data.content || '',
          tag: data.tag || 'Обговорення',
        });
        setError('');
      } catch (e) {
        setError(e.message);
      }
    };

    loadTopic();
  }, [id]);

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      setIsSending(true);
      const author = localStorage.getItem('username') || 'Гість';
      await api.createForumReply(id, { content: comment, author });
      setComment('');
      const data = await api.getForumTopicById(id, false);
      data.replies = sortRepliesNewestFirst(data.replies);
      setTopic(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setIsSending(false);
    }
  };

  const handleTopicUpdate = async (e) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const updated = await api.updateForumTopic({
        topicId: id,
        title: editForm.title,
        content: editForm.content,
        tag: editForm.tag,
        author: currentUsername,
      });
      setTopic((prev) => ({ ...prev, ...updated }));
      setIsEditing(false);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTopicDelete = async () => {
    const ok = window.confirm('Видалити тему? Цю дію не можна скасувати.');
    if (!ok) return;
    try {
      await api.deleteForumTopic({ topicId: id, author: currentUsername });
      navigate('/forum');
    } catch (e) {
      setError(e.message);
    }
  };

  if (error) {
    return (
      <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 text-white">
        <p className="text-red-400 text-xl mb-6">{error}</p>
        <Link to="/forum" className="text-[#00ff00] underline">Повернутися на форум</Link>
      </main>
    );
  }

  if (!topic) {
    return <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 text-white">Завантаження теми...</main>;
  }

  return (
    <main className="max-w-7xl mx-auto p-6 mt-8 mb-24 text-white">
      <Link to="/forum" className="text-[#00ff00] font-bold hover:underline mb-6 inline-block">
        ← Назад до тем
      </Link>

      <article className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-6 mb-8">
        {isEditing ? (
          <form onSubmit={handleTopicUpdate} className="flex flex-col gap-3">
            <input
              value={editForm.title}
              onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
              className="bg-[#0a0a0a] border border-[#00ff00]/30 p-3 rounded text-white"
              required
            />
            <select
              value={editForm.tag}
              onChange={(e) => setEditForm((prev) => ({ ...prev, tag: e.target.value }))}
              className="bg-[#0a0a0a] border border-[#00ff00]/30 p-3 rounded text-white"
            >
              {['Обговорення', 'Допомога', 'Оцінка збірки', 'Гайди', 'Новини'].map((tag) => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
            <textarea
              value={editForm.content}
              onChange={(e) => setEditForm((prev) => ({ ...prev, content: e.target.value }))}
              className="bg-[#0a0a0a] border border-[#00ff00]/30 p-3 rounded text-white min-h-32"
              required
            />
            <div className="flex gap-3">
              <button type="submit" disabled={isSaving} className="bg-[#00ff00] text-[#050505] font-black px-5 py-2 rounded">
                {isSaving ? 'Збереження...' : 'Зберегти'}
              </button>
              <button type="button" onClick={() => setIsEditing(false)} className="border border-[#00ff00]/50 px-5 py-2 rounded">
                Скасувати
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap justify-between gap-3 mb-4">
              <h1 className="text-3xl font-black">{topic.title}</h1>
              <span className="text-sm text-[#a1a1aa]">👀 {topic.views}</span>
            </div>
            <p className="text-[#00ff00] font-bold mb-3">{topic.tag}</p>
            <p className="text-[#e4e4e7] whitespace-pre-wrap">{topic.content}</p>
            <p className="mt-5 text-sm text-[#a1a1aa]">Автор: {topic.author}</p>
            {isAuthor && (
              <div className="mt-4 flex gap-3">
                <button onClick={() => setIsEditing(true)} className="border border-[#00ff00]/60 px-4 py-2 rounded text-[#00ff00] font-bold">
                  Редагувати тему
                </button>
                <button onClick={handleTopicDelete} className="border border-red-500 px-4 py-2 rounded text-red-400 font-bold">
                  Видалити тему
                </button>
              </div>
            )}
          </>
        )}
      </article>

      <section className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-6 mb-8">
        <h2 className="text-2xl font-black mb-4">Коментарі ({topic.replies.length})</h2>
        {topic.replies.length === 0 ? (
          <p className="text-[#a1a1aa]">Поки що без коментарів.</p>
        ) : (
          <div className="flex flex-col gap-4 max-h-[28rem] overflow-y-auto pr-2">
            {topic.replies.map((reply) => (
              <div key={reply.id} className="bg-[#0a0a0a] border border-[#00ff00]/20 rounded-lg p-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-[#00ff00] font-bold">{reply.author}</span>
                  <span className="text-[#a1a1aa]">{reply.date}</span>
                </div>
                <p className="text-[#e4e4e7] whitespace-pre-wrap">{reply.content}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <form onSubmit={handleReplySubmit} className="bg-[#050505] border border-[#00ff00]/30 rounded-xl p-6">
        <h3 className="text-xl font-black mb-3">Додати коментар</h3>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Напиши свій коментар..."
          className="w-full bg-[#0a0a0a] border border-[#00ff00]/30 p-3 rounded text-white min-h-28 mb-4"
          required
        />
        <button
          type="submit"
          disabled={isSending}
          className="bg-[#00ff00] text-[#050505] font-black px-6 py-3 rounded-lg"
        >
          {isSending ? 'Відправка...' : 'Надіслати коментар'}
        </button>
      </form>
    </main>
  );
}
