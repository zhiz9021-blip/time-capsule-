const app = getApp();
const API_BASE = app.globalData.apiBase;

Page({
  data: {
    secrets: [],
    loading: false
  },

  onShow: function () {
    this.loadSecrets();
  },

  onPullDownRefresh: function () {
    this.loadSecrets().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  loadSecrets: async function () {
    this.setData({ loading: true });
    
    try {
      const res = await this.request('/secrets/plaza');
      this.setData({ secrets: res.data || [] });
    } catch (error) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  viewDetail: function (e) {
    const secretId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: '/pages/detail/detail?secret_id=' + secretId
    });
  },

  onShareTap: function (e) {
    const secretId = e.currentTarget.dataset.id;
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  onShareAppMessage: function (res) {
    if (res.from === 'button') {
      return {
        title: '秘密胶囊',
        path: '/pages/detail/detail?secret_id=' + res.target.dataset.id
      };
    }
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
