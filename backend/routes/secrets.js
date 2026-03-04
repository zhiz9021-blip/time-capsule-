const express = require('express');
const router = express.Router();
const db = require('../config/database');
const crypto = require('crypto');

// 工具函数
const generateId = () => crypto.randomBytes(16).toString('hex');
const generateHash = (content) => crypto.createHash('sha256').update(content).digest('hex');

// 敏感词过滤（简化版）
const sensitiveWords = ['违法', '色情', '暴力', '赌博'];
function filterContent(content) {
  let filtered = content;
  let hasSensitive = false;
  sensitiveWords.forEach(word => {
    if (filtered.includes(word)) {
      hasSensitive = true;
      filtered = filtered.replace(new RegExp(word, 'g'), '*'.repeat(word.length));
    }
  });
  return { filtered, hasSensitive };
}

// POST /api/secrets - 发布秘密
router.post('/', async (req, res) => {
  try {
    const { content, publish_at, display_duration, anonymous_id } = req.body;
    
    if (!content || content.length > 500) {
      return res.status(400).json({ error: '内容 1-500 字' });
    }
    
    if (!display_duration || ![1, 7].includes(display_duration)) {
      return res.status(400).json({ error: '展示时长只能 1 或 7 天' });
    }
    
    const { filtered, hasSensitive } = filterContent(content);
    if (hasSensitive) {
      return res.status(400).json({ error: '内容包含敏感词' });
    }
    
    const secret_id = generateId();
    const user_anonymous_id = anonymous_id || 'user_' + generateId().substr(0, 8);
    
    const publishDate = new Date(publish_at || Date.now());
    const expireDate = new Date(publishDate);
    expireDate.setDate(expireDate.getDate() + display_duration);
    
    await db.execute(
      `INSERT INTO secrets (secret_id, anonymous_id, content, content_hash, 
        publish_at, expires_at, display_duration, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [secret_id, user_anonymous_id, filtered, generateHash(filtered),
       publishDate.toISOString().slice(0, 19).replace('T', ' '),
       expireDate.toISOString().slice(0, 19).replace('T', ' '),
       display_duration]
    );
    
    res.json({
      message: '发布成功',
      data: { secret_id, anonymous_id: user_anonymous_id, is_new: !anonymous_id }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: '发布失败' });
  }
});

// GET /api/secrets/my/:anonymous_id - 我的秘密
router.get('/my/:anonymous_id', async (req, res) => {
  try {
    const { anonymous_id } = req.params;
    const [secrets] = await db.execute(
      `SELECT secret_id, content, created_at, publish_at, expires_at, 
        status, display_duration, view_count, comment_count,
        CASE 
          WHEN NOW() < publish_at THEN 0
          WHEN NOW() >= publish_at AND NOW() < expires_at AND status = 1 THEN 1
          WHEN status = 2 THEN 2
          WHEN status = 3 THEN 3
          ELSE 4
        END as status_code,
        CASE 
          WHEN NOW() < publish_at THEN TIMESTAMPDIFF(SECOND, NOW(), publish_at)
          WHEN NOW() >= publish_at AND NOW() < expires_at THEN TIMESTAMPDIFF(SECOND, NOW(), expires_at)
          ELSE 0
        END as remaining_seconds
      FROM secrets WHERE anonymous_id = ? ORDER BY created_at DESC`,
      [anonymous_id]
    );
    res.json({ data: secrets });
  } catch (error) {
    res.status(500).json({ error: '获取失败' });
  }
});

// GET /api/secrets/plaza - 秘密广场
router.get('/plaza', async (req, res) => {
  try {
    const [secrets] = await db.execute(
      `SELECT secret_id, content, created_at, publish_at, expires_at, 
        display_duration, view_count, comment_count, share_count,
        TIMESTAMPDIFF(SECOND, NOW(), expires_at) as remaining_seconds,
        TIMESTAMPDIFF(SECOND, publish_at, NOW()) as public_seconds
      FROM secrets 
      WHERE status = 1 AND NOW() >= publish_at AND NOW() < expires_at 
      ORDER BY publish_at DESC LIMIT 50`
    );
    res.json({ data: secrets });
  } catch (error) {
    res.status(500).json({ error: '获取失败' });
  }
});

// GET /api/secrets/:secret_id - 秘密详情
router.get('/:secret_id', async (req, res) => {
  try {
    const [secrets] = await db.execute(
      `SELECT * FROM secrets WHERE secret_id = ?`,
      [req.params.secret_id]
    );
    if (secrets.length === 0) {
      return res.status(404).json({ error: '不存在' });
    }
    if (secrets[0].status === 2 || secrets[0].status === 3) {
      return res.status(404).json({ error: '已删除' });
    }
    await db.execute('UPDATE secrets SET view_count = view_count + 1 WHERE secret_id = ?', 
      [req.params.secret_id]);
    res.json({ data: secrets[0] });
  } catch (error) {
    res.status(500).json({ error: '获取失败' });
  }
});

// PUT /api/secrets/:secret_id/publish-time - 修改公开时间
router.put('/:secret_id/publish-time', async (req, res) => {
  try {
    const { secret_id } = req.params;
    const { publish_at, anonymous_id } = req.body;
    
    const [secrets] = await db.execute(
      'SELECT * FROM secrets WHERE secret_id = ? AND anonymous_id = ?',
      [secret_id, anonymous_id]
    );
    
    if (secrets.length === 0) {
      return res.status(404).json({ error: '不存在或无权限' });
    }
    if (secrets[0].status !== 0) {
      return res.status(400).json({ error: '只能修改待公开状态' });
    }
    
    const publishDate = new Date(publish_at);
    const expireDate = new Date(publishDate);
    expireDate.setDate(expireDate.getDate() + secrets[0].display_duration);
    
    await db.execute(
      'UPDATE secrets SET publish_at = ?, expires_at = ? WHERE secret_id = ?',
      [publishDate.toISOString().slice(0, 19).replace('T', ' '),
       expireDate.toISOString().slice(0, 19).replace('T', ' '),
       secret_id]
    );
    
    res.json({ message: '修改成功' });
  } catch (error) {
    res.status(500).json({ error: '修改失败' });
  }
});

module.exports = router;
