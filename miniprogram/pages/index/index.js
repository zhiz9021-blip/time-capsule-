const app = getApp();
const API_BASE = app.globalData.apiBase;

Page({
  data: {
    anonymousId: '',
    content: '',
    contentLength: 0,
    publishTypes: ['立即公开', '定时公开'],
    publishTypeIndex: 0,
    selectedDate: '',
    selectedDateTime: null,
    durationTypes: ['展示 1 天', '展示 7 天'],
    durationIndex: 0,
    submitting: false,
    dateArray: []
  },

  onLoad: function () {
    this.setData({ anonymousId: app.globalData.anonymousId });
    this.initDateArray();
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

  onInput: function (e) {
    this.setData({ 
      content: e.detail.value,
      contentLength: e.detail.value.length
    });
  },

  onPublishTypeChange: function (e) {
    this.setData({ publishTypeIndex: e.detail.value });
  },

  onDateChange: function (e) {
    const val = e.detail.value;
    const now = new Date();
    const year = now.getFullYear() + val[0];
    const month = val[1] + 1;
    const day = val[2] + 1;
    const hour = val[3];
    const minute = val[4] * 5;
    
    const date = new Date(year, month - 1, day, hour, minute);
    this.setData({
      selectedDateTime: date.toISOString(),
      selectedDate: `${year}-${month}-${day} ${hour}:${minute < 10 ? '0' : ''}${minute}`
    });
  },

  onDurationChange: function (e) {
    this.setData({ durationIndex: e.detail.value });
  },

  submitSecret: async function () {
    if (!this.data.content.trim()) {
      wx.showToast({ title: '请输入内容', icon: 'none' });
      return;
    }
    
    if (this.data.publishTypeIndex === 1 && !this.data.selectedDateTime) {
      wx.showToast({ title: '请选择时间', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });

    try {
      const publishAt = this.data.publishTypeIndex === 0 
        ? new Date().toISOString() 
        : this.data.selectedDateTime;
      
      const displayDuration = [1, 7][this.data.durationIndex];

      await this.request('/secrets', {
        method: 'POST',
        data: {
          content: this.data.content,
          publish_at: publishAt,
          display_duration: displayDuration,
          anonymous_id: this.data.anonymousId
        }
      });

      wx.showToast({ 
        title: this.data.publishTypeIndex === 0 ? '发布成功' : '已设置定时',
        icon: 'success'
      });

      this.setData({ 
        content: '', 
        contentLength: 0, 
        publishTypeIndex: 0,
        selectedDate: ''
      });

      setTimeout(() => {
        wx.switchTab({ url: '/pages/my-secrets/my-secrets' });
      }, 1500);

    } catch (error) {
      wx.showToast({ title: error.message || '发布失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  },

  request: function (url, options = {}) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: API_BASE + url,
        method: options.method || 'GET',
        data: options.data,
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data);
          } else {
            reject(new Error(res.data.error || '请求失败'));
          }
        },
        fail: () => reject(new Error('网络错误'))
      });
    });
  }
});
