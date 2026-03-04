const express = require('express');
const router = express.Router();
const db = require('../config/database');
const crypto = require('crypto');

const generateId = () => crypto.randomBytes(16).toString('hex');
const generateHash = (content) => crypto.createHash('sha256').update(content).digest('hex');

const sensitiveWords = ['违法', '色情', '暴力'];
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

// POST /api/comments - 发布评论
router.post('/', async (req, res) => {
  try {
    const { secret_id, content, anonymous_id } = req.body;
    
    if (!content || content.length > 300) {
      return res.status(400).json({ error: '评论 1-300 字' });
    }
    
    const [secrets] = await db.execute(
      'SELECT status, publish_at, expires_at FROM secrets WHERE secret_id = ?',
      [secret_id]
    );
    
    if (secrets.length === 0) {
      return res.status(404).json({ error: '秘密不存在' });
    }
    if (secrets[0].status !== 1) {
      return res.status(400).json({ error: '该秘密不可评论' });
    }
    
    const { filtered, hasSensitive } = filterContent(content);
    if (hasSensitive) {
      return res.status(400).json({ error: '内容包含敏感词' });
    }
    
    const comment_id = generateId();
    const user_anonymous_id = anonymous_id || 'user_' + generateId().substr(0, 8);
    
    await db.execute(
      `INSERT INTO comments (comment_id, secret_id, anonymous_id, content, content_hash, status) 
       VALUES (?, ?, ?, ?, ?, 0)`,
      [comment_id, secret_id, user_anonymous_id, filtered, generateHash(filtered)]
    );
    
    await db.execute(
      'UPDATE secrets SET comment_count = comment_count + 1 WHERE secret_id = ?',
      [secret_id]
    );
    
    res.json({
      message: '评论成功',
      data: { comment_id, anonymous_id: user_anonymous_id }
    });
  } catch (error) {
    res.status(500).json({ error: '评论失败' });
  }
});

// GET /api/comments/:secret_id - 获取评论列表
router.get('/:secret_id', async (req, res) => {
  try {
    const [comments] = await db.execute(
      `SELECT comment_id, anonymous_id, content, created_at 
       FROM comments 
       WHERE secret_id = ? AND status = 0 
       ORDER BY created_at ASC LIMIT 100`,
      [req.params.secret_id]
    );
    res.json({ data: comments });
  } catch (error) {
    res.status(500).json({ error: '获取失败' });
  }
});

module.exports = router;
