const app = getApp();
const API_BASE = app.globalData.apiBase;

Page({
  data: {
    secret_id: '',
    secret: {},
    comments: [],
    commentContent: '',
    sending: false,
    publicSeconds: 0,
    remainingSeconds: 0
  },

  onLoad: function (options) {
    if (options.secret_id) {
      this.setData({ secret_id: options.secret_id });
      this.loadDetail();
      this.loadComments();
    }
  },

  loadDetail: async function () {
    try {
      const res = await this.request('/secrets/' + this.data.secret_id);
      const secret = res.data;
      
      // 计算时间
      const now = Date.now() / 1000;
      const publishAt = new Date(secret.publish_at).getTime() / 1000;
      const expiresAt = new Date(secret.expires_at).getTime() / 1000;
      
      this.setData({
        secret: secret,
        publicSeconds: Math.floor(now - publishAt),
        remainingSeconds: Math.floor(expiresAt - now)
      });
    } catch (error) {
      wx.showToast({ title: error.message, icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
    }
  },

  loadComments: async function () {
    try {
      const res = await this.request('/comments/' + this.data.secret_id);
      this.setData({ comments: res.data || [] });
    } catch (error) {
      console.error(error);
    }
  },

  sendComment: async function () {
    if (!this.data.commentContent.trim()) {
      wx.showToast({ title: '请输入评论', icon: 'none' });
      return;
    }

    this.setData({ sending: true });

    try {
      await this.request('/comments', {
        method: 'POST',
        data: {
          secret_id: this.data.secret_id,
          content: this.data.commentContent,
          anonymous_id: app.globalData.anonymousId
        }
      });

      wx.showToast({ title: '评论成功', icon: 'success' });
      this.setData({ commentContent: '' });
      this.loadComments();
      this.loadDetail(); // 刷新评论数
    } catch (error) {
      wx.showToast({ title: error.message, icon: 'none' });
    } finally {
      this.setData({ sending: false });
    }
  },

  onShareTap: function () {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage']
    });
  },

  shareTimeline: function () {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareTimeline']
    });
  },

  onShareAppMessage: function () {
    return {
      title: '秘密胶囊',
      path: '/pages/detail/detail?secret_id=' + this.data.secret_id
    };
  },

  formatTime: function (timeStr) {
    const date = new Date(timeStr);
    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${date.getMinutes() < 10 ? '0' : ''}${date.getMinutes()}`;
  },

  formatSeconds: function (seconds) {
    if (!seconds || seconds <= 0) return '已到期';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    if (days > 0) return `${days}天${hours}时`;
    return `${hours}时`;
  },

  request: function (url, options = {}) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: API_BASE + url,
        method: options.method || 'GET',
        data: options.data,
        success: (res) => {
          if (res.statusCode === 200) resolve(res.data);
          else reject(new Error(res.data.error || '失败'));
        },
        fail: () => reject(new Error('网络错误'))
      });
    });
  }
});
