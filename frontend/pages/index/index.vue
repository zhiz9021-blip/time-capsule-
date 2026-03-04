<template>
  <view class="container">
    <!-- 匿名 ID 显示 -->
    <view class="anonymous-info">
      <text class="label">你的匿名 ID：</text>
      <text class="id">{{ anonymousId || '未生成' }}</text>
      <text class="tip" v-if="anonymousId">（请妥善保存，用于查看你的秘密）</text>
    </view>

    <!-- 秘密内容 -->
    <view class="form-item">
      <textarea 
        v-model="content" 
        placeholder="写下你的秘密...（最多 500 字）" 
        maxlength="500"
        class="textarea"
      />
      <text class="char-count">{{ content.length }}/500</text>
    </view>

    <!-- 公开时间 -->
    <view class="form-item">
      <text class="label">选择公开时间：</text>
      <picker mode="selector" :range="publishOptions" @change="onPublishChange">
        <view class="picker">{{ publishOptions[publishIndex] }}</view>
      </picker>
      
      <view v-if="publishIndex === 1" class="datetime-picker">
        <picker mode="multiSelector" :range="dateRange" @change="onDateChange">
          <view class="picker">{{ selectedDate || '选择日期时间' }}</view>
        </picker>
      </view>
    </view>

    <!-- 展示时长 -->
    <view class="form-item">
      <text class="label">展示时长：</text>
      <picker mode="selector" :range="durationOptions" @change="onDurationChange">
        <view class="picker">{{ durationOptions[durationIndex] }}</view>
      </picker>
    </view>

    <!-- 发布按钮 -->
    <button class="submit-btn" @click="submitSecret" :disabled="submitting">
      {{ submitting ? '发布中...' : '发布秘密' }}
    </button>

    <!-- 提示信息 -->
    <view class="tips">
      <text class="tip-title">⚠️ 发布须知：</text>
      <text class="tip-text">• 秘密一旦发布，不可修改、不可删除</text>
      <text class="tip-text">• 到达设定时间自动公开</text>
      <text class="tip-text">• 展示到期后永久删除，不可恢复</text>
      <text class="tip-text">• 全程匿名，无需注册</text>
    </view>
  </view>
</template>

<script>
const API_BASE = 'http://localhost:3000/api';

export default {
  data() {
    return {
      anonymousId: '',
      content: '',
      publishOptions: ['立即公开', '定时公开'],
      publishIndex: 0,
      selectedDate: '',
      selectedDateTime: null,
      durationOptions: ['展示 1 天', '展示 7 天', '展示 15 天'],
      durationIndex: 0,
      submitting: false,
      dateRange: []
    };
  },
  
  onLoad() {
    // 加载或生成匿名 ID
    this.loadAnonymousId();
    // 初始化日期选择器
    this.initDateRange();
  },
  
  methods: {
    // 加载匿名 ID
    loadAnonymousId() {
      const savedId = uni.getStorageSync('anonymous_id');
      if (savedId) {
        this.anonymousId = savedId;
      }
    },
    
    // 初始化日期范围
    initDateRange() {
      const now = new Date();
      const years = [];
      const months = [];
      const days = [];
      const hours = [];
      const minutes = [];
      
      // 年（今年 + 未来 5 年）
      for (let i = 0; i <= 5; i++) {
        years.push(now.getFullYear() + i + '年');
      }
      
      // 月
      for (let i = 1; i <= 12; i++) {
        months.push(i + '月');
      }
      
      // 日
      for (let i = 1; i <= 31; i++) {
        days.push(i + '日');
      }
      
      // 时
      for (let i = 0; i < 24; i++) {
        hours.push(i + '时');
      }
      
      // 分
      for (let i = 0; i < 60; i += 5) {
        minutes.push(i + '分');
      }
      
      this.dateRange = [years, months, days, hours, minutes];
    },
    
    // 公开时间选择
    onPublishChange(e) {
      this.publishIndex = e.detail.value;
    },
    
    // 日期选择
    onDateChange(e) {
      const val = e.detail.value;
      const now = new Date();
      const year = now.getFullYear() + val[0];
      const month = val[1] + 1;
      const day = val[2] + 1;
      const hour = val[3];
      const minute = val[4] * 5;
      
      const date = new Date(year, month - 1, day, hour, minute);
      this.selectedDateTime = date.toISOString();
      this.selectedDate = `${year}-${month}-${day} ${hour}:${minute < 10 ? '0' : ''}${minute}`;
    },
    
    // 展示时长选择
    onDurationChange(e) {
      this.durationIndex = e.detail.value;
    },
    
    // 提交秘密
    async submitSecret() {
      // 验证
      if (!this.content.trim()) {
        uni.showToast({ title: '请输入秘密内容', icon: 'none' });
        return;
      }
      
      if (this.publishIndex === 1 && !this.selectedDateTime) {
        uni.showToast({ title: '请选择公开时间', icon: 'none' });
        return;
      }
      
      this.submitting = true;
      
      try {
        const publishAt = this.publishIndex === 0 
          ? new Date().toISOString() 
          : this.selectedDateTime;
        
        const displayDuration = [1, 7, 15][this.durationIndex];
        
        const res = await this.request('/secrets', {
          method: 'POST',
          data: {
            content: this.content,
            publish_at: publishAt,
            display_duration: displayDuration,
            anonymous_id: this.anonymousId || undefined
          }
        });
        
        // 保存新的匿名 ID
        if (res.data.anonymous_id) {
          this.anonymousId = res.data.anonymous_id;
          uni.setStorageSync('anonymous_id', res.data.anonymous_id);
        }
        
        uni.showToast({ 
          title: this.publishIndex === 0 ? '发布成功' : '已设置定时公开', 
          icon: 'success' 
        });
        
        // 清空表单
        this.content = '';
        this.publishIndex = 0;
        this.selectedDate = '';
        this.selectedDateTime = null;
        
        // 跳转到我的秘密
        setTimeout(() => {
          uni.switchTab({ url: '/pages/my-secrets/my-secrets' });
        }, 1500);
        
      } catch (error) {
        uni.showToast({ 
          title: error.message || '发布失败', 
          icon: 'none' 
        });
      } finally {
        this.submitting = false;
      }
    },
    
    // 请求封装
    async request(url, options = {}) {
      return new Promise((resolve, reject) => {
        uni.request({
          url: API_BASE + url,
          method: options.method || 'GET',
          data: options.data,
          header: options.header,
          success: (res) => {
            if (res.statusCode === 200) {
              resolve(res.data);
            } else {
              reject(new Error(res.data.error || '请求失败'));
            }
          },
          fail: (err) => {
            reject(new Error('网络错误'));
          }
        });
      });
    }
  }
};
</script>

<style>
.container {
  padding: 30rpx;
}

.anonymous-info {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  padding: 30rpx;
  border-radius: 20rpx;
  margin-bottom: 30rpx;
}

.anonymous-info .label {
  font-size: 28rpx;
  opacity: 0.9;
}

.anonymous-info .id {
  font-size: 32rpx;
  font-weight: bold;
  display: block;
  margin: 10rpx 0;
  word-break: break-all;
}

.anonymous-info .tip {
  font-size: 24rpx;
  opacity: 0.8;
}

.form-item {
  margin-bottom: 30rpx;
}

.form-item .label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 15rpx;
}

.textarea {
  width: 100%;
  min-height: 300rpx;
  background: #f5f5f5;
  border-radius: 15rpx;
  padding: 20rpx;
  font-size: 30rpx;
  box-sizing: border-box;
}

.char-count {
  display: block;
  text-align: right;
  font-size: 24rpx;
  color: #999;
  margin-top: 10rpx;
}

.picker {
  background: #f5f5f5;
  padding: 25rpx;
  border-radius: 15rpx;
  font-size: 30rpx;
  color: #333;
}

.datetime-picker {
  margin-top: 15rpx;
}

.submit-btn {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 50rpx;
  padding: 30rpx;
  font-size: 32rpx;
  margin: 40rpx 0;
}

.submit-btn[disabled] {
  opacity: 0.6;
}

.tips {
  background: #fff3cd;
  padding: 30rpx;
  border-radius: 15rpx;
  margin-top: 30rpx;
}

.tip-title {
  display: block;
  font-size: 28rpx;
  color: #856404;
  font-weight: bold;
  margin-bottom: 15rpx;
}

.tip-text {
  display: block;
  font-size: 26rpx;
  color: #856404;
  line-height: 1.8;
}
</style>
