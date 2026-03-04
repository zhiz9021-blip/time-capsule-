const express = require('express');
const router = express.Router();
const db = require('../config/database');

// 简单的管理员验证（实际应该用 JWT）
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'admin_secret_token';

function verifyAdmin(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: '未授权' });
  }
  next();
}

// ============================================
// 1. 封禁秘密
// POST /api/admin/secrets/:secret_id/ban
// ============================================
router.post('/secrets/:secret_id/ban', verifyAdmin, async (req, res) => {
  try {
    const { secret_id } = req.params;
    const { reason } = req.body;
    
    await db.execute(
      'UPDATE secrets SET status = 3 WHERE secret_id = ?',
      [secret_id]
    );
    
    // 记录日志
    await db.execute(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, reason) 
       VALUES ('admin', 'ban', 'secret', ?, ?)`,
      [secret_id, reason || '违规内容']
    );
    
    res.json({ message: '已封禁' });
    
  } catch (error) {
    console.error('封禁秘密失败:', error);
    res.status(500).json({ error: '操作失败' });
  }
});

// ============================================
// 2. 封禁评论
// POST /api/admin/comments/:comment_id/ban
// ============================================
router.post('/comments/:comment_id/ban', verifyAdmin, async (req, res) => {
  try {
    const { comment_id } = req.params;
    const { reason } = req.body;
    
    await db.execute(
      'UPDATE comments SET status = 2 WHERE comment_id = ?',
      [comment_id]
    );
    
    // 记录日志
    await db.execute(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, reason) 
       VALUES ('admin', 'ban', 'comment', ?, ?)`,
      [comment_id, reason || '违规内容']
    );
    
    res.json({ message: '已封禁' });
    
  } catch (error) {
    console.error('封禁评论失败:', error);
    res.status(500).json({ error: '操作失败' });
  }
});

// ============================================
// 3. 获取操作日志
// GET /api/admin/logs
// ============================================
router.get('/logs', verifyAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    
    const [logs] = await db.execute(
      `SELECT * FROM admin_logs ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [parseInt(limit), parseInt(offset)]
    );
    
    res.json({ data: logs });
    
  } catch (error) {
    console.error('获取日志失败:', error);
    res.status(500).json({ error: '获取失败' });
  }
});

module.exports = router;
