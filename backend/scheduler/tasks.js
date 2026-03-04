const cron = require('node-cron');
const db = require('../config/database');

// 每分钟检查：自动公开
cron.schedule('* * * * *', async () => {
  try {
    const [result] = await db.execute(
      `UPDATE secrets SET status = 1 WHERE status = 0 AND publish_at <= NOW()`
    );
    if (result.affectedRows > 0) {
      console.log(`⏰ 自动公开 ${result.affectedRows} 个秘密`);
    }
  } catch (error) {
    console.error('自动公开失败:', error);
  }
});

// 每分钟检查：自动删除
cron.schedule('* * * * *', async () => {
  try {
    const [expired] = await db.execute(
      `SELECT secret_id FROM secrets WHERE status IN (1) AND expires_at <= NOW()`
    );
    
    if (expired.length > 0) {
      const ids = expired.map(s => s.secret_id);
      await db.execute(`DELETE FROM comments WHERE secret_id IN (?)`, [ids]);
      await db.execute(`UPDATE secrets SET status = 2 WHERE secret_id IN (?)`, [ids]);
      console.log(`🗑️  删除 ${expired.length} 个过期秘密`);
    }
  } catch (error) {
    console.error('自动删除失败:', error);
  }
});

// 每天 3 点清理
cron.schedule('0 3 * * *', async () => {
  try {
    const [result] = await db.execute(
      `DELETE FROM secrets WHERE status = 2 AND expires_at < DATE_SUB(NOW(), INTERVAL 30 DAY)`
    );
    if (result.affectedRows > 0) {
      console.log(`🧹 清理 ${result.affectedRows} 个旧数据`);
    }
  } catch (error) {
    console.error('清理失败:', error);
  }
});

console.log('✅ 定时任务已启动');
