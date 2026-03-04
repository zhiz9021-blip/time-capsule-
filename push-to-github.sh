#!/bin/bash
# 时光胶囊小程序 - 推送到 GitHub 脚本

echo "🚀 推送到 GitHub..."
echo ""

cd /home/admin/.openclaw/workspace/time-capsule

# 检查远程仓库
echo "📍 远程仓库地址："
git remote -v
echo ""

# 推送到 GitHub
echo "⬆️  开始推送..."
git push -u origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ 推送成功！"
    echo ""
    echo "📦 你的项目已上传到："
    echo "   https://github.com/zhiz9021-blip/time-capsule"
    echo ""
    echo "🎉 接下来可以："
    echo "   1. 访问上面的链接查看代码"
    echo "   2. 在 README 中添加项目说明"
    echo "   3. 分享给朋友"
else
    echo ""
    echo "❌ 推送失败"
    echo ""
    echo "可能的原因："
    echo "   1. 仓库未创建 - 请先在 GitHub 创建 time-capsule 仓库"
    echo "   2. 权限问题 - 请检查 SSH 密钥或 GitHub Token"
    echo ""
    echo "手动推送命令："
    echo "   cd /home/admin/.openclaw/workspace/time-capsule"
    echo "   git push -u origin main"
fi
