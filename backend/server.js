import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pg from 'pg';

dotenv.config();

const { Pool } = pg;
const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || 'postgres',
  password: String(process.env.PGPASSWORD ?? 'postgres'),
  database: process.env.PGDATABASE || 'archipc',
});

const mapBuildRow = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  price: Number(row.price),
  rating: Number(row.rating),
  cpu: row.cpu,
  gpu: row.gpu,
  ram: row.ram,
  storage: row.storage,
  image: row.image,
  parts: row.parts_json || {
    cpu: row.cpu,
    gpu: row.gpu,
    ram: row.ram,
    storage: row.storage,
  },
});

const buildFallbackFpsEstimate = ({ parts, game }) => {
  const text = `${parts?.cpu?.name || parts?.cpu || ''} ${parts?.gpu?.name || parts?.gpu || ''} ${parts?.ram?.name || parts?.ram || ''}`.toLowerCase();
  const gameText = (game || '').toLowerCase();

  let gpuScore = 55;
  if (text.includes('rtx 4090')) gpuScore = 200;
  else if (text.includes('rtx 4080')) gpuScore = 180;
  else if (text.includes('rtx 4070')) gpuScore = 150;
  else if (text.includes('rtx 4060')) gpuScore = 120;
  else if (text.includes('rx 7900')) gpuScore = 175;
  else if (text.includes('rx 7800')) gpuScore = 145;
  else if (text.includes('rx 7700')) gpuScore = 125;
  else if (text.includes('rx 7600')) gpuScore = 105;
  else if (text.includes('gtx 1660')) gpuScore = 72;
  else if (text.includes('gtx 1650')) gpuScore = 58;

  let cpuScore = 45;
  if (text.includes('ryzen 9') || text.includes('i9')) cpuScore = 95;
  else if (text.includes('ryzen 7') || text.includes('i7')) cpuScore = 80;
  else if (text.includes('ryzen 5') || text.includes('i5')) cpuScore = 65;
  else if (text.includes('ryzen 3') || text.includes('i3')) cpuScore = 52;

  let gameWeight = 1;
  if (gameText.includes('cyberpunk') || gameText.includes('alan wake')) gameWeight = 0.58;
  else if (gameText.includes('warzone') || gameText.includes('starfield')) gameWeight = 0.72;
  else if (gameText.includes('hogwarts')) gameWeight = 0.76;
  else if (gameText.includes('gta') || gameText.includes('fortnite')) gameWeight = 0.95;
  else if (gameText.includes('dota') || gameText.includes('cs') || gameText.includes('valorant')) gameWeight = 1.45;

  const base1080 = Math.max(25, Math.round((gpuScore * 0.78 + cpuScore * 0.42) * gameWeight));
  return {
    game,
    fps1080p: base1080,
    fps1440p: Math.max(18, Math.round(base1080 * 0.75)),
    fps4k: Math.max(12, Math.round(base1080 * 0.45)),
    note: 'Оцінка базується на евристичній моделі. Для точності звіряй із бенчмарками.',
    source: 'fallback',
  };
};

const parseJsonFromModelText = (content) => {
  if (!content) return null;
  try {
    return JSON.parse(content);
  } catch {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return JSON.parse(jsonMatch[0]);
  }
};

const getFpsPrompt = ({ parts, game }) => `
Ти експерт по ПК-бенчмарках. Оціни середній FPS для гри "${game}" на налаштуваннях High/Ultra (без RT).
Комплектуючі: ${JSON.stringify(parts)}
Поверни тільки JSON:
{
  "fps1080p": number,
  "fps1440p": number,
  "fps4k": number,
  "note": "короткий коментар до оцінки"
}
`;

const getOpenAiFpsEstimate = async ({ parts, game }) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const prompt = getFpsPrompt({ parts, game });

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      input: prompt,
      max_output_tokens: 250,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI HTTP ${response.status}`);
  }

  const data = await response.json();
  const parsed = parseJsonFromModelText(data.output_text || '');
  if (!parsed) {
    console.error('[AI FPS] OpenAI parse failed');
    return null;
  }

  return {
    game,
    fps1080p: Number(parsed.fps1080p),
    fps1440p: Number(parsed.fps1440p),
    fps4k: Number(parsed.fps4k),
    note: parsed.note || 'AI оцінка на основі типових бенчмарків.',
    source: 'openai',
  };
};

const getGeminiFpsEstimate = async ({ parts, game }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const prompt = getFpsPrompt({ parts, game });
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini HTTP ${response.status}`);
  }

  const data = await response.json();
  const content =
    data?.candidates?.[0]?.content?.parts?.map((part) => part?.text || '')?.join('\n') || '';
  const parsed = parseJsonFromModelText(content);
  if (!parsed) {
    console.error(`[AI FPS] Gemini parse failed: ${content.slice(0, 160)}`);
    return null;
  }

  return {
    game,
    fps1080p: Number(parsed.fps1080p),
    fps1440p: Number(parsed.fps1440p),
    fps4k: Number(parsed.fps4k),
    note: parsed.note || 'AI оцінка на основі типових бенчмарків.',
    source: 'gemini',
  };
};

const getAiFpsEstimate = async ({ parts, game }) => {
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const providers =
    provider === 'openai'
      ? [getOpenAiFpsEstimate, getGeminiFpsEstimate]
      : [getGeminiFpsEstimate, getOpenAiFpsEstimate];

  for (const fn of providers) {
    try {
      const result = await fn({ parts, game });
      if (result) return result;
    } catch (error) {
      console.error(`[AI FPS] Provider failed: ${error.message}`);
    }
  }
  return null;
};

const getAuthPayload = (req) => {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;

  try {
    const token = auth.replace('Bearer ', '');
    return jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
  } catch {
    return null;
  }
};

const getUserIdFromAuth = (req) => getAuthPayload(req)?.id ?? null;

const requireAdmin = (req, res) => {
  const payload = getAuthPayload(req);
  if (!payload) {
    res.status(401).json({ error: 'Потрібна авторизація' });
    return null;
  }
  if (payload.role !== 'admin') {
    res.status(403).json({ error: 'Доступ лише для адміністратора' });
    return null;
  }
  return payload;
};

const initDatabase = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      username VARCHAR(100) NOT NULL UNIQUE,
      email VARCHAR(200) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS builds (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      description TEXT,
      price NUMERIC(12, 2) NOT NULL,
      rating NUMERIC(3, 2) NOT NULL DEFAULT 0,
      cpu VARCHAR(200),
      gpu VARCHAR(200),
      ram VARCHAR(100),
      storage VARCHAR(200),
      image TEXT,
      parts_json JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS components (
      id BIGSERIAL PRIMARY KEY,
      category VARCHAR(30) NOT NULL,
      name VARCHAR(200) NOT NULL,
      price NUMERIC(12, 2) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS forum_topics (
      id BIGSERIAL PRIMARY KEY,
      title VARCHAR(300) NOT NULL,
      content TEXT NOT NULL,
      tag VARCHAR(100) DEFAULT 'Обговорення',
      author_name VARCHAR(100) NOT NULL,
      views INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS forum_replies (
      id BIGSERIAL PRIMARY KEY,
      topic_id BIGINT NOT NULL REFERENCES forum_topics(id) ON DELETE CASCADE,
      author_name VARCHAR(100) NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS saved_configs (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
      title VARCHAR(200) NOT NULL,
      parts_json JSONB NOT NULL,
      total_price NUMERIC(12, 2) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS orders (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      items_json JSONB NOT NULL,
      total_amount NUMERIC(12, 2) NOT NULL,
      customer_name VARCHAR(120),
      customer_phone VARCHAR(40),
      customer_city VARCHAR(120),
      customer_address TEXT,
      customer_comment TEXT,
      status VARCHAR(20) NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE builds ADD COLUMN IF NOT EXISTS parts_json JSONB;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_name VARCHAR(120);
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_phone VARCHAR(40);
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_city VARCHAR(120);
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_address TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_comment TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'new';
  `);

  await pool.query(
    `UPDATE builds SET image = $1 WHERE LOWER(name) = LOWER($2)`,
    ['https://images.pexels.com/photos/1714208/pexels-photo-1714208.jpeg?auto=compress&cs=tinysrgb&w=1200', 'Ultra Enthusiast']
  );
  await pool.query(
    `UPDATE builds SET image = $1 WHERE LOWER(name) = LOWER($2)`,
    ['https://images.pexels.com/photos/777001/pexels-photo-777001.jpeg?auto=compress&cs=tinysrgb&w=1200', 'Phantom 1440p']
  );
  await pool.query(
    `UPDATE builds SET image = $1 WHERE LOWER(name) = LOWER($2)`,
    ['https://images.unsplash.com/photo-1587202372583-49330a15584d?auto=format&fit=crop&w=1200&q=80', 'Budget Plus']
  );

  const buildsCount = await pool.query('SELECT COUNT(*)::int AS count FROM builds');
  if (buildsCount.rows[0].count < 10) {
    await pool.query(`
      DELETE FROM builds;
      INSERT INTO builds (name, description, price, rating, cpu, gpu, ram, storage, image, parts_json)
      VALUES
      ('Starter Build', 'Надійний стартовий ПК для повсякденних задач та eSports.', 18500, 4.5, 'AMD Ryzen 5 5600', 'Nvidia GTX 1650', '16GB DDR4', '1TB SATA SSD', 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=800&q=80', '{"motherboard":"MSI B550M PRO-VDH","psu":"Chieftec Proton 600W","case":"Zalman T7","cooler":"ID-Cooling SE-214","cpu":"AMD Ryzen 5 5600","gpu":"Nvidia GTX 1650","ram":"16GB DDR4 3200","storage":"1TB SATA SSD"}'),
      ('Cyber Ninja', 'Оптимальна ігрова збірка середнього класу.', 35000, 4.8, 'Intel Core i5-12400F', 'Nvidia RTX 4060', '16GB DDR5', '1TB M.2 NVMe', 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=800&q=80', '{"motherboard":"ASUS PRIME B760M-A","psu":"be quiet! Pure Power 12 M 750W","case":"NZXT H5 Flow","cooler":"DeepCool AG400","cpu":"Intel Core i5-12400F","gpu":"Nvidia RTX 4060","ram":"16GB DDR5 5600","storage":"1TB M.2 NVMe PCIe 4.0"}'),
      ('Red Matrix', 'Потужний варіант для стрімінгу та важких ігор.', 45000, 4.7, 'AMD Ryzen 7 5800X', 'AMD RX 6700 XT', '32GB DDR4', '2TB M.2 NVMe', 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=800&q=80', '{"motherboard":"MSI MAG B550 TOMAHAWK","psu":"Corsair RM750e","case":"Lian Li Lancool 216","cooler":"DeepCool AK620","cpu":"AMD Ryzen 7 5800X","gpu":"AMD RX 6700 XT","ram":"32GB DDR4 3600","storage":"2TB M.2 NVMe"}'),
      ('Phantom 1440p', 'Збірка для стабільного 1440p на високих налаштуваннях.', 56900, 4.9, 'AMD Ryzen 7 7700', 'Nvidia RTX 4070 SUPER', '32GB DDR5', '1TB M.2 NVMe', 'https://images.unsplash.com/photo-1624705002806-5d72df19c3f0?auto=format&fit=crop&w=800&q=80', '{"motherboard":"Gigabyte B650 AORUS ELITE AX","psu":"Corsair RM850x","case":"Fractal Pop Air","cooler":"Thermalright Peerless Assassin 120","cpu":"AMD Ryzen 7 7700","gpu":"Nvidia RTX 4070 SUPER","ram":"32GB DDR5 6000","storage":"1TB M.2 NVMe Gen4"}'),
      ('Titan Creator', 'Для монтажу, 3D та важких AAA-ігор.', 88900, 4.95, 'Intel Core i7-14700KF', 'Nvidia RTX 4080 SUPER', '64GB DDR5', '2TB M.2 NVMe', 'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=800&q=80', '{"motherboard":"MSI Z790 Tomahawk WiFi","psu":"Seasonic Focus GX-1000","case":"Phanteks Eclipse G500A","cooler":"Arctic Liquid Freezer III 360","cpu":"Intel Core i7-14700KF","gpu":"Nvidia RTX 4080 SUPER","ram":"64GB DDR5 6400","storage":"2TB M.2 NVMe Gen4"}'),
      ('E-Sports Boost', 'Максимальний FPS у кіберспортивних дисциплінах.', 27900, 4.6, 'Intel Core i5-13400F', 'Nvidia RTX 3060', '32GB DDR4', '1TB M.2 NVMe', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80', '{"motherboard":"ASRock B760M Pro RS","psu":"DeepCool PM650D","case":"Montech Air 100","cooler":"DeepCool AG400","cpu":"Intel Core i5-13400F","gpu":"Nvidia RTX 3060","ram":"32GB DDR4 3600","storage":"1TB M.2 NVMe"}'),
      ('Budget Plus', 'Збалансований бюджетний ігровий ПК.', 23900, 4.4, 'AMD Ryzen 5 5500', 'AMD RX 6600', '16GB DDR4', '1TB NVMe', 'https://images.unsplash.com/photo-1616627459625-2177d2fca5cb?auto=format&fit=crop&w=800&q=80', '{"motherboard":"Gigabyte B450M DS3H V2","psu":"Chieftec 650W Bronze","case":"GAMEMAX Spark","cooler":"BOX","cpu":"AMD Ryzen 5 5500","gpu":"AMD RX 6600","ram":"16GB DDR4 3200","storage":"1TB NVMe"}'),
      ('Silent Pro', 'Тиха робота та висока продуктивність.', 49900, 4.75, 'AMD Ryzen 7 7700X', 'Nvidia RTX 4070', '32GB DDR5', '2TB NVMe', 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=800&q=80', '{"motherboard":"ASUS TUF B650-PLUS","psu":"be quiet! Pure Power 12 M 850W","case":"be quiet! Pure Base 500DX","cooler":"be quiet! Dark Rock 5","cpu":"AMD Ryzen 7 7700X","gpu":"Nvidia RTX 4070","ram":"32GB DDR5 6000","storage":"2TB NVMe"}'),
      ('Ray Tracing Master', 'Максимальний комфорт у RTX-іграх.', 67900, 4.9, 'Intel Core i7-13700F', 'Nvidia RTX 4070 Ti SUPER', '32GB DDR5', '2TB NVMe', 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80', '{"motherboard":"ASUS PRIME Z790-P","psu":"MSI MAG A850GL","case":"Lian Li O11 Air Mini","cooler":"DeepCool LS720","cpu":"Intel Core i7-13700F","gpu":"Nvidia RTX 4070 Ti SUPER","ram":"32GB DDR5 6400","storage":"2TB NVMe"}'),
      ('Ultra Enthusiast', 'Флагман для 4K геймінгу та роботи.', 119000, 5.0, 'AMD Ryzen 9 7900X3D', 'Nvidia RTX 4090', '64GB DDR5', '4TB NVMe', 'https://images.unsplash.com/photo-1598550487038-0d6f5ea4a44d?auto=format&fit=crop&w=800&q=80', '{"motherboard":"ASUS ROG STRIX X670E-E","psu":"Corsair HX1200","case":"Corsair 5000D Airflow","cooler":"NZXT Kraken Elite 360","cpu":"AMD Ryzen 9 7900X3D","gpu":"Nvidia RTX 4090","ram":"64GB DDR5 6000","storage":"4TB NVMe"}')
    `);
  }

  const componentsCount = await pool.query('SELECT COUNT(*)::int AS count FROM components');
  if (componentsCount.rows[0].count < 70) {
    await pool.query(`
      DELETE FROM components;
      INSERT INTO components (category, name, price)
      VALUES
      ('cpu', 'AMD Ryzen 5 5600', 5400), ('cpu', 'AMD Ryzen 5 7500F', 7600), ('cpu', 'AMD Ryzen 7 7700', 11500), ('cpu', 'AMD Ryzen 7 7800X3D', 17000), ('cpu', 'AMD Ryzen 9 7900X', 18500),
      ('cpu', 'Intel Core i5-12400F', 6200), ('cpu', 'Intel Core i5-13400F', 8700), ('cpu', 'Intel Core i5-14600KF', 13200), ('cpu', 'Intel Core i7-13700F', 16200), ('cpu', 'Intel Core i7-14700KF', 19400),
      ('motherboard', 'MSI B550 TOMAHAWK', 5800), ('motherboard', 'ASUS PRIME B760M-A', 5600), ('motherboard', 'Gigabyte B650 AORUS ELITE AX', 9800), ('motherboard', 'ASRock B650M Pro RS', 7300), ('motherboard', 'MSI Z790 Tomahawk WiFi', 13200),
      ('motherboard', 'ASUS TUF Gaming B650-PLUS', 9800), ('motherboard', 'Gigabyte B760 Gaming X', 7800), ('motherboard', 'ASUS ROG STRIX X670E-E', 20600), ('motherboard', 'MSI PRO B760M-P', 4600), ('motherboard', 'Gigabyte B550M DS3H', 3900),
      ('ram', '16GB DDR4 3200 Kingston Fury', 1800), ('ram', '32GB DDR4 3600 Kingston Fury', 3400), ('ram', '16GB DDR5 5600 Corsair Vengeance', 2700), ('ram', '32GB DDR5 6000 Kingston Fury Beast', 4700), ('ram', '64GB DDR5 6000 G.Skill Trident Z5', 9800),
      ('ram', '32GB DDR5 6400 Corsair Dominator', 6200), ('ram', '16GB DDR4 3600 Patriot Viper', 2100), ('ram', '32GB DDR5 5600 Crucial Pro', 4200), ('ram', '64GB DDR5 6400 G.Skill Ripjaws', 11200), ('ram', '32GB DDR4 3200 Team Group', 2900),
      ('gpu', 'Nvidia GeForce GTX 1650 4GB', 7400), ('gpu', 'Nvidia GeForce GTX 1660 SUPER 6GB', 9800), ('gpu', 'Nvidia RTX 3060 12GB', 13900), ('gpu', 'Nvidia RTX 4060 8GB', 15500), ('gpu', 'Nvidia RTX 4070 SUPER 12GB', 29900),
      ('gpu', 'Nvidia RTX 4070 Ti SUPER 16GB', 37900), ('gpu', 'Nvidia RTX 4080 SUPER 16GB', 49900), ('gpu', 'Nvidia RTX 4090 24GB', 86900), ('gpu', 'AMD Radeon RX 7600 8GB', 12900), ('gpu', 'AMD Radeon RX 7700 XT 12GB', 19900),
      ('storage', '512GB SATA SSD', 1300), ('storage', '1TB SATA SSD', 1900), ('storage', '500GB M.2 NVMe', 1700), ('storage', '1TB M.2 NVMe', 2900), ('storage', '2TB M.2 NVMe', 5200),
      ('storage', '4TB M.2 NVMe', 10200), ('storage', '1TB NVMe PCIe 4.0', 3300), ('storage', '2TB NVMe PCIe 4.0', 6200), ('storage', '2TB SATA SSD', 4100), ('storage', '1TB M.2 NVMe Gen4 High-End', 4300),
      ('psu', '600W 80+ Bronze', 2100), ('psu', '650W 80+ Bronze', 2500), ('psu', '700W 80+ Bronze', 2900), ('psu', '750W 80+ Gold', 4200), ('psu', '850W 80+ Gold', 5600),
      ('psu', '1000W 80+ Gold', 7800), ('psu', '850W 80+ Platinum', 9100), ('psu', '1200W 80+ Platinum', 12200), ('psu', '750W 80+ Bronze', 3600), ('psu', '650W 80+ Gold', 3900),
      ('case', 'ArchiPC Neon Base', 2700), ('case', 'DeepCool CH370', 2300), ('case', 'NZXT H5 Flow', 4700), ('case', 'Fractal Pop Air', 4900), ('case', 'Lian Li Lancool 216', 5600),
      ('case', 'Corsair 4000D Airflow', 5200), ('case', 'be quiet! Pure Base 500DX', 5400), ('case', 'Montech Air 100', 2600), ('case', 'MSI MAG Forge 120A', 2500), ('case', 'Phanteks Eclipse G360A', 5800)
    `);
  }

  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@archipc.local';
  const adminPassword = process.env.ADMIN_PASSWORD || '123456';
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const existingAdmin = await pool.query(
    'SELECT id FROM users WHERE username = $1 LIMIT 1',
    [adminUsername]
  );
  if (existingAdmin.rowCount === 0) {
    await pool.query(
      `INSERT INTO users (username, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')`,
      [adminUsername, adminEmail, adminHash]
    );
  } else {
    await pool.query(
      `UPDATE users
         SET password_hash = $1,
             role = 'admin'
       WHERE username = $2`,
      [adminHash, adminUsername]
    );
  }

  const topicsCount = await pool.query('SELECT COUNT(*)::int AS count FROM forum_topics');
  if (topicsCount.rows[0].count === 0) {
    await pool.query(`
      INSERT INTO forum_topics (title, content, tag, author_name, views)
      VALUES
      ('Оцініть мою першу збірку за 1200$', 'Зібрав перший ПК, прошу поради по апгрейду.', 'Оцінка збірки', 'CyberNinja', 350),
      ('Яку термопасту вибрати для Ryzen 7 5800X?', 'Потрібна порада по стабільній термопасті.', 'Допомога', 'ThermalGrizzly', 120)
    `);
  }
};

app.get('/api/health', async (_, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'postgres', database: process.env.PGDATABASE || 'archipc' });
  } catch {
    res.status(500).json({ ok: false });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Заповніть усі поля' });
    }

    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2 LIMIT 1',
      [email, username]
    );
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'Користувач з таким email або username вже існує' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3)',
      [username, email, hashedPassword]
    );

    res.status(201).json({ message: 'Користувач успішно зареєстрований!' });
  } catch (error) {
    res.status(500).json({ error: `Помилка реєстрації: ${error.message}` });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const identifier = String(email || '').trim();
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Введи email/логін та пароль' });
    }

    const result = await pool.query(
      `SELECT id, username, role, password_hash
         FROM users
        WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)
        LIMIT 1`,
      [identifier]
    );

    if (result.rowCount === 0) {
      return res.status(400).json({ error: 'Користувача з таким email або логіном не знайдено' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Невірний пароль' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, username: user.username },
      process.env.JWT_SECRET || 'dev_secret',
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Вхід успішний!',
      token,
      username: user.username,
      role: user.role,
    });
  } catch (error) {
    res.status(500).json({ error: `Помилка входу: ${error.message}` });
  }
});

app.get('/api/builds', async (_, res) => {
  try {
    const result = await pool.query('SELECT * FROM builds ORDER BY rating DESC, id DESC');
    const mapped = result.rows.map(mapBuildRow);
    const uniqueBuilds = [];
    const seenNames = new Set();
    for (const build of mapped) {
      const normalizedName = String(build.name || '').trim().toLowerCase();
      if (!normalizedName || seenNames.has(normalizedName)) continue;
      seenNames.add(normalizedName);
      uniqueBuilds.push(build);
    }
    res.json(uniqueBuilds);
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити каталог: ${error.message}` });
  }
});

app.get('/api/builds/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM builds WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Збірку не знайдено' });
    }
    res.json(mapBuildRow(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити збірку: ${error.message}` });
  }
});

app.get('/api/components', async (req, res) => {
  try {
    const { category } = req.query;
    if (!category) return res.status(400).json({ error: 'Потрібен параметр category' });

    const result = await pool.query(
      'SELECT id, category, name, price FROM components WHERE category = $1 ORDER BY price ASC',
      [category]
    );
    res.json(result.rows.map((row) => ({ ...row, price: Number(row.price) })));
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити компоненти: ${error.message}` });
  }
});

app.get('/api/forum/topics', async (req, res) => {
  try {
    const search = `%${(req.query.search || '').trim()}%`;
    const result = await pool.query(
      `
      SELECT
        ft.id,
        ft.title,
        ft.content,
        ft.tag,
        ft.author_name AS author,
        ft.views,
        ft.created_at,
        COUNT(fr.id)::int AS replies_count
      FROM forum_topics ft
      LEFT JOIN forum_replies fr ON fr.topic_id = ft.id
      WHERE $1 = '%%' OR ft.title ILIKE $1
      GROUP BY ft.id
      ORDER BY ft.created_at DESC
    `,
      [search]
    );

    const topics = result.rows.map((row) => ({
      ...row,
      date: new Date(row.created_at).toLocaleDateString('uk-UA'),
    }));

    res.json(topics);
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити форум [v2]: ${error.message}` });
  }
});

app.post('/api/forum/topics', async (req, res) => {
  try {
    const { title, content, tag } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Потрібні title і content' });

    const username = req.body.author || 'Гість';
    const result = await pool.query(
      `INSERT INTO forum_topics (title, content, tag, author_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, content, tag, author_name AS author, views, created_at`,
      [title, content, tag || 'Обговорення', username]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: `Не вдалося створити тему: ${error.message}` });
  }
});

app.put('/api/forum/topic', async (req, res) => {
  try {
    const { topicId, title, content, tag, author } = req.body;
    if (!topicId || !title || !content) {
      return res.status(400).json({ error: 'Потрібні topicId, title та content' });
    }

    const topicResult = await pool.query(
      'SELECT id, author_name FROM forum_topics WHERE id = $1 LIMIT 1',
      [topicId]
    );
    if (topicResult.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });
    if (topicResult.rows[0].author_name !== author) {
      return res.status(403).json({ error: 'Редагувати тему може лише її автор' });
    }

    const updated = await pool.query(
      `UPDATE forum_topics
       SET title = $1, content = $2, tag = $3
       WHERE id = $4
       RETURNING id, title, content, tag, author_name AS author, views, created_at`,
      [title.trim(), content.trim(), tag || 'Обговорення', topicId]
    );

    res.json(updated.rows[0]);
  } catch (error) {
    res.status(500).json({ error: `Не вдалося оновити тему: ${error.message}` });
  }
});

app.post('/api/forum/topic/update', async (req, res) => {
  try {
    const { topicId, title, content, tag, author } = req.body;
    if (!topicId || !title || !content) {
      return res.status(400).json({ error: 'Потрібні topicId, title та content' });
    }

    const topicResult = await pool.query(
      'SELECT id, author_name FROM forum_topics WHERE id = $1 LIMIT 1',
      [topicId]
    );
    if (topicResult.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });
    if (topicResult.rows[0].author_name !== author) {
      return res.status(403).json({ error: 'Редагувати тему може лише її автор' });
    }

    const updated = await pool.query(
      `UPDATE forum_topics
       SET title = $1, content = $2, tag = $3
       WHERE id = $4
       RETURNING id, title, content, tag, author_name AS author, views, created_at`,
      [title.trim(), content.trim(), tag || 'Обговорення', topicId]
    );

    res.json(updated.rows[0]);
  } catch (error) {
    res.status(500).json({ error: `Не вдалося оновити тему: ${error.message}` });
  }
});

app.delete('/api/forum/topic', async (req, res) => {
  try {
    const { topicId, author } = req.body;
    if (!topicId) return res.status(400).json({ error: 'Потрібен topicId' });

    const topicResult = await pool.query(
      'SELECT id, author_name FROM forum_topics WHERE id = $1 LIMIT 1',
      [topicId]
    );
    if (topicResult.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });
    if (topicResult.rows[0].author_name !== author) {
      return res.status(403).json({ error: 'Видаляти тему може лише її автор' });
    }

    await pool.query('DELETE FROM forum_topics WHERE id = $1', [topicId]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося видалити тему: ${error.message}` });
  }
});

app.post('/api/forum/topic/delete', async (req, res) => {
  try {
    const { topicId, author } = req.body;
    if (!topicId) return res.status(400).json({ error: 'Потрібен topicId' });

    const topicResult = await pool.query(
      'SELECT id, author_name FROM forum_topics WHERE id = $1 LIMIT 1',
      [topicId]
    );
    if (topicResult.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });
    if (topicResult.rows[0].author_name !== author) {
      return res.status(403).json({ error: 'Видаляти тему може лише її автор' });
    }

    await pool.query('DELETE FROM forum_topics WHERE id = $1', [topicId]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося видалити тему: ${error.message}` });
  }
});

app.get('/api/forum/topics/:id', async (req, res) => {
  try {
    const topicId = req.params.id;
    const shouldIncrementViews = req.query.incrementView !== 'false';

    if (shouldIncrementViews) {
      await pool.query('UPDATE forum_topics SET views = views + 1 WHERE id = $1', [topicId]);
    }

    const topicResult = await pool.query(
      `SELECT id, title, content, tag, author_name AS author, views, created_at
       FROM forum_topics
       WHERE id = $1
       LIMIT 1`,
      [topicId]
    );
    if (topicResult.rowCount === 0) {
      return res.status(404).json({ error: 'Тему не знайдено' });
    }

    const repliesResult = await pool.query(
      `SELECT id, author_name AS author, content, created_at
       FROM forum_replies
       WHERE topic_id = $1
       ORDER BY created_at DESC`,
      [topicId]
    );

    res.json({
      ...topicResult.rows[0],
      replies: repliesResult.rows.map((reply) => ({
        ...reply,
        date: new Date(reply.created_at).toLocaleString('uk-UA'),
      })),
    });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити тему: ${error.message}` });
  }
});

app.post('/api/forum/topics/:id/replies', async (req, res) => {
  try {
    const topicId = req.params.id;
    const { content, author } = req.body;

    if (!content?.trim()) return res.status(400).json({ error: 'Коментар не може бути порожнім' });

    const topicCheck = await pool.query('SELECT id FROM forum_topics WHERE id = $1 LIMIT 1', [topicId]);
    if (topicCheck.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });

    const result = await pool.query(
      `INSERT INTO forum_replies (topic_id, author_name, content)
       VALUES ($1, $2, $3)
       RETURNING id, author_name AS author, content, created_at`,
      [topicId, author || 'Гість', content.trim()]
    );

    res.status(201).json({
      ...result.rows[0],
      date: new Date(result.rows[0].created_at).toLocaleString('uk-UA'),
    });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося додати коментар: ${error.message}` });
  }
});

app.get('/api/forum/topic', async (req, res) => {
  try {
    const topicId = req.query.id;
    if (!topicId) return res.status(400).json({ error: 'Потрібен параметр id' });

    const shouldIncrementViews = req.query.incrementView !== 'false';
    if (shouldIncrementViews) {
      await pool.query('UPDATE forum_topics SET views = views + 1 WHERE id = $1', [topicId]);
    }

    const topicResult = await pool.query(
      `SELECT id, title, content, tag, author_name AS author, views, created_at
       FROM forum_topics
       WHERE id = $1
       LIMIT 1`,
      [topicId]
    );
    if (topicResult.rowCount === 0) {
      return res.status(404).json({ error: 'Тему не знайдено' });
    }

    const repliesResult = await pool.query(
      `SELECT id, author_name AS author, content, created_at
       FROM forum_replies
       WHERE topic_id = $1
       ORDER BY created_at DESC`,
      [topicId]
    );

    res.json({
      ...topicResult.rows[0],
      replies: repliesResult.rows.map((reply) => ({
        ...reply,
        date: new Date(reply.created_at).toLocaleString('uk-UA'),
      })),
    });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити тему: ${error.message}` });
  }
});

app.post('/api/forum/replies', async (req, res) => {
  try {
    const { topicId, content, author } = req.body;
    if (!topicId) return res.status(400).json({ error: 'Потрібен topicId' });
    if (!content?.trim()) return res.status(400).json({ error: 'Коментар не може бути порожнім' });

    const topicCheck = await pool.query('SELECT id FROM forum_topics WHERE id = $1 LIMIT 1', [topicId]);
    if (topicCheck.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });

    const result = await pool.query(
      `INSERT INTO forum_replies (topic_id, author_name, content)
       VALUES ($1, $2, $3)
       RETURNING id, author_name AS author, content, created_at`,
      [topicId, author || 'Гість', content.trim()]
    );

    res.status(201).json({
      ...result.rows[0],
      date: new Date(result.rows[0].created_at).toLocaleString('uk-UA'),
    });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося додати коментар: ${error.message}` });
  }
});

app.post('/api/forum/topic/view', async (req, res) => {
  try {
    const { topicId } = req.body;
    if (!topicId) return res.status(400).json({ error: 'Потрібен topicId' });

    const result = await pool.query(
      `UPDATE forum_topics
       SET views = views + 1
       WHERE id = $1
       RETURNING id, views`,
      [topicId]
    );

    if (result.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });
    res.json({ id: result.rows[0].id, views: result.rows[0].views });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося оновити перегляди: ${error.message}` });
  }
});

app.post('/api/configs', async (req, res) => {
  try {
    const userId = getUserIdFromAuth(req);
    if (!userId) return res.status(401).json({ error: 'Потрібна авторизація' });
    const { title, parts, totalPrice } = req.body;

    if (!title || !parts || typeof totalPrice !== 'number') {
      return res.status(400).json({ error: 'Потрібні title, parts і totalPrice' });
    }

    const result = await pool.query(
      `INSERT INTO saved_configs (user_id, title, parts_json, total_price)
       VALUES ($1, $2, $3::jsonb, $4)
       RETURNING id, title, total_price, created_at`,
      [userId, title, JSON.stringify(parts), totalPrice]
    );

    res.status(201).json({
      id: result.rows[0].id,
      title: result.rows[0].title,
      totalPrice: Number(result.rows[0].total_price),
      createdAt: result.rows[0].created_at,
    });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося зберегти конфігурацію: ${error.message}` });
  }
});

app.get('/api/configs/my', async (req, res) => {
  try {
    const userId = getUserIdFromAuth(req);
    if (!userId) return res.status(401).json({ error: 'Потрібна авторизація' });

    const result = await pool.query(
      `SELECT id, title, parts_json, total_price, created_at
       FROM saved_configs
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json(
      result.rows.map((row) => ({
        id: row.id,
        title: row.title,
        parts: row.parts_json,
        totalPrice: Number(row.total_price),
        createdAt: row.created_at,
      }))
    );
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити збережені конфігурації: ${error.message}` });
  }
});

app.post('/api/configs/analyze-fps', async (req, res) => {
  try {
    const { game, parts } = req.body;
    if (!game || !parts) {
      return res.status(400).json({ error: 'Потрібні game і parts' });
    }

    let estimate = null;
    try {
      estimate = await getAiFpsEstimate({ parts, game });
    } catch {
      estimate = null;
    }

    if (!estimate) {
      return res.status(503).json({
        error: 'AI аналіз тимчасово недоступний. Спробуй ще раз трохи пізніше.',
      });
    }

    res.json(estimate);
  } catch (error) {
    res.status(500).json({ error: `Не вдалося оцінити FPS: ${error.message}` });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const userId = getUserIdFromAuth(req);
    if (!userId) return res.status(401).json({ error: 'Потрібна авторизація' });

    const { items, totalAmount, customerName, customerPhone, customerCity, customerAddress, customerComment } = req.body;
    if (!Array.isArray(items) || items.length === 0 || typeof totalAmount !== 'number') {
      return res.status(400).json({ error: 'Потрібні items і totalAmount' });
    }
    if (!customerName || !customerPhone || !customerCity || !customerAddress) {
      return res.status(400).json({ error: 'Заповни дані для доставки: імʼя, телефон, місто, адреса' });
    }

    const result = await pool.query(
      `INSERT INTO orders (
        user_id, items_json, total_amount, customer_name, customer_phone, customer_city, customer_address, customer_comment, status
      )
       VALUES ($1, $2::jsonb, $3, $4, $5, $6, $7, $8, 'new')
       RETURNING id, total_amount, customer_name, customer_phone, customer_city, customer_address, customer_comment, status, created_at`,
      [
        userId,
        JSON.stringify(items),
        totalAmount,
        customerName,
        customerPhone,
        customerCity,
        customerAddress,
        customerComment || '',
      ]
    );

    res.status(201).json({
      id: result.rows[0].id,
      totalAmount: Number(result.rows[0].total_amount),
      customerName: result.rows[0].customer_name,
      customerPhone: result.rows[0].customer_phone,
      customerCity: result.rows[0].customer_city,
      customerAddress: result.rows[0].customer_address,
      customerComment: result.rows[0].customer_comment,
      status: result.rows[0].status,
      createdAt: result.rows[0].created_at,
      message: 'Замовлення оформлено успішно',
    });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося оформити замовлення: ${error.message}` });
  }
});

app.get('/api/orders/my', async (req, res) => {
  try {
    const userId = getUserIdFromAuth(req);
    if (!userId) return res.status(401).json({ error: 'Потрібна авторизація' });

    const result = await pool.query(
      `SELECT
        id,
        items_json,
        total_amount,
        customer_name,
        customer_phone,
        customer_city,
        customer_address,
        customer_comment,
        status,
        created_at,
        ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at ASC, id ASC) AS order_number
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json(
      result.rows.map((row) => ({
        id: row.id,
        orderNumber: Number(row.order_number),
        items: row.items_json,
        totalAmount: Number(row.total_amount),
        customerName: row.customer_name,
        customerPhone: row.customer_phone,
        customerCity: row.customer_city,
        customerAddress: row.customer_address,
        customerComment: row.customer_comment,
        status: row.status,
        createdAt: row.created_at,
      }))
    );
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити замовлення: ${error.message}` });
  }
});

const sanitizeBuildPayload = (body) => {
  const parts = body.parts && typeof body.parts === 'object' ? body.parts : null;
  return {
    name: String(body.name || '').trim(),
    description: String(body.description || '').trim(),
    price: Number(body.price),
    rating: body.rating == null ? 0 : Number(body.rating),
    cpu: body.cpu ? String(body.cpu).trim() : null,
    gpu: body.gpu ? String(body.gpu).trim() : null,
    ram: body.ram ? String(body.ram).trim() : null,
    storage: body.storage ? String(body.storage).trim() : null,
    image: body.image ? String(body.image).trim() : null,
    parts,
  };
};

app.post('/api/admin/builds', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const payload = sanitizeBuildPayload(req.body);
    if (!payload.name || !Number.isFinite(payload.price) || payload.price < 0) {
      return res.status(400).json({ error: 'Потрібні name і коректна price' });
    }
    const result = await pool.query(
      `INSERT INTO builds (name, description, price, rating, cpu, gpu, ram, storage, image, parts_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
       RETURNING *`,
      [
        payload.name,
        payload.description,
        payload.price,
        payload.rating,
        payload.cpu,
        payload.gpu,
        payload.ram,
        payload.storage,
        payload.image,
        payload.parts ? JSON.stringify(payload.parts) : null,
      ]
    );
    res.status(201).json(mapBuildRow(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: `Не вдалося створити збірку: ${error.message}` });
  }
});

app.put('/api/admin/builds/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const payload = sanitizeBuildPayload(req.body);
    if (!payload.name || !Number.isFinite(payload.price) || payload.price < 0) {
      return res.status(400).json({ error: 'Потрібні name і коректна price' });
    }
    const result = await pool.query(
      `UPDATE builds
         SET name = $1,
             description = $2,
             price = $3,
             rating = $4,
             cpu = $5,
             gpu = $6,
             ram = $7,
             storage = $8,
             image = $9,
             parts_json = $10::jsonb
       WHERE id = $11
       RETURNING *`,
      [
        payload.name,
        payload.description,
        payload.price,
        payload.rating,
        payload.cpu,
        payload.gpu,
        payload.ram,
        payload.storage,
        payload.image,
        payload.parts ? JSON.stringify(payload.parts) : null,
        req.params.id,
      ]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Збірку не знайдено' });
    res.json(mapBuildRow(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: `Не вдалося оновити збірку: ${error.message}` });
  }
});

app.delete('/api/admin/builds/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const result = await pool.query('DELETE FROM builds WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Збірку не знайдено' });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося видалити збірку: ${error.message}` });
  }
});

app.get('/api/admin/forum/topics', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const result = await pool.query(
      `SELECT
         ft.id,
         ft.title,
         ft.content,
         ft.tag,
         ft.author_name AS author,
         ft.views,
         ft.created_at,
         COUNT(fr.id)::int AS replies_count
       FROM forum_topics ft
       LEFT JOIN forum_replies fr ON fr.topic_id = ft.id
       GROUP BY ft.id
       ORDER BY ft.created_at DESC`
    );
    res.json(
      result.rows.map((row) => ({
        ...row,
        date: new Date(row.created_at).toLocaleDateString('uk-UA'),
      }))
    );
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити теми: ${error.message}` });
  }
});

app.delete('/api/admin/forum/topics/:id', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const result = await pool.query('DELETE FROM forum_topics WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Тему не знайдено' });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося видалити тему: ${error.message}` });
  }
});

app.get('/api/admin/orders', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const result = await pool.query(
      `SELECT
         o.id,
         o.items_json,
         o.total_amount,
         o.customer_name,
         o.customer_phone,
         o.customer_city,
         o.customer_address,
         o.customer_comment,
         o.status,
         o.created_at,
         u.username AS user_username,
         u.email AS user_email
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC`
    );
    res.json(
      result.rows.map((row) => ({
        id: row.id,
        items: row.items_json,
        totalAmount: Number(row.total_amount),
        customerName: row.customer_name,
        customerPhone: row.customer_phone,
        customerCity: row.customer_city,
        customerAddress: row.customer_address,
        customerComment: row.customer_comment,
        status: row.status,
        createdAt: row.created_at,
        userUsername: row.user_username,
        userEmail: row.user_email,
      }))
    );
  } catch (error) {
    res.status(500).json({ error: `Не вдалося завантажити замовлення: ${error.message}` });
  }
});

const ALLOWED_ORDER_STATUSES = ['new', 'paid', 'shipped', 'done', 'cancelled'];

app.patch('/api/admin/orders/:id/status', async (req, res) => {
  if (!requireAdmin(req, res)) return;
  try {
    const status = String(req.body.status || '').trim();
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Невідомий статус. Допустимі: ${ALLOWED_ORDER_STATUSES.join(', ')}`,
      });
    }
    const result = await pool.query(
      `UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, status`,
      [status, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Замовлення не знайдено' });
    res.json({ id: result.rows[0].id, status: result.rows[0].status });
  } catch (error) {
    res.status(500).json({ error: `Не вдалося оновити статус: ${error.message}` });
  }
});

const PORT = process.env.PORT || 5000;
initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Сервер працює на порту ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('❌ Помилка ініціалізації БД:', error.message);
    process.exit(1);
  });