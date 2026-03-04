const app = getApp();
const API_BASE = app.globalData.apiBase;

Page({
  data: {
    anonymousId: '',
    secrets: [],
    showEditModal: false,
    editingSecretId: '',
    editSelectedDate: '',
    editSelectedDateTime: null,
    dateArray: []
  },

  onLoad: function () {
    this.setData({ anonymousId: app.globalData.anonymousId });
    this.initDateArray();
  },

  onShow: function () {
    this.loadSecrets();
  },

  initDateArray: function () {
    const now = new Date();
    const years = [], months = [], days = [], hours = [], minutes = [];
    for (let i = 0; i <= 1; i++) years.push((now.getFullYear() + i) + '年');
    for (let i = 1; i <= 12; i++) months.push(i + '月');
    for (let i = 1; i <= 31; i++) days.push(i + '日');
    for (let i = 0; i < 24; i++) hours.push(i + '时');
    for (let i = 0; i < 60; i += 5) minutes.push(i + '分');
    this.setData({ dateArray: [years, months, days, hours, minutes] });
  },

  loadSecrets: async function () {
    try {
      const res = await this.request('/secrets/my/' + this.data.anonymousId);
      this.setData({ secrets: res.data || [] });
    } catch (error) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  editPublishTime: function (e) {
    const secretId = e.currentTarget.dataset.id;
    this.setData({
      showEditModal: true,
      editingSecretId: secretId,
      editSelectedDate: '',
      editSelectedDateTime: null
    });
  },

  onEditDateChange: function (e) {
    const val = e.detail.value;
    const now = new Date();
    const year = now.getFullYear() + val[0];
    const month = val[1] + 1;
    const day = val[2] + 1;
    const hour = val[3];
    const minute = val[4] * 5;
    
    const date = new Date(year, month - 1, day, hour, minute);
    this.setData({
      editSelectedDateTime: date.toISOString(),
      editSelectedDate: `${year}-${month}-${day} ${hour}:${minute < 10 ? '0' : ''}${minute}`
    });
  },

  closeEditModal: function () {
    this.setData({ showEditModal: false });
  },

  confirmEditTime: async function () {
    if (!this.data.editSelectedDateTime) {
      wx.showToast({ title: '请选择时间', icon: 'none' });
      return;
    }

    try {
      await this.request('/secrets/' + this.data.editingSecretId + '/publish-time', {
        method: 'PUT',
        data: {
          publish_at: this.data.editSelectedDateTime,
          anonymous_id: this.data.anonymousId
        }
      });

      wx.showToast({ title: '修改成功', icon: 'success' });
      this.closeEditModal();
      this.loadSecrets();
    } catch (error) {
      wx.showToast({ title: error.message || '修改失败', icon: 'none' });
    }
  },

  goPublish: function () {
    wx.switchTab({ url: '/pages/index/index' });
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
