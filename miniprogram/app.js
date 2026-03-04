App({
  onLaunch: function () {
    // 初始化匿名 ID
    let anonymousId = wx.getStorageSync('anonymous_id');
    if (!anonymousId) {
      anonymousId = 'user_' + Math.random().toString(36).substr(2, 8) + Date.now().toString(36);
      wx.setStorageSync('anonymous_id', anonymousId);
    }
    this.globalData.anonymousId = anonymousId;
  },
  
  globalData: {
    anonymousId: '',
    apiBase: 'https://your-domain.com/api'  // 部署时替换
  }
});
