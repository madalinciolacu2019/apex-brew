#!/bin/bash
# ==============================================================================
# APEX F1 EXPERIENCE - 1-Click Deployment Script for Oracle Cloud Always Free
# OS: Ubuntu 22.04 / 24.04 LTS or Oracle Linux 8/9
# ==============================================================================

set -e

echo "🏁 [1/5] Updating system packages..."
sudo apt-get update -y && sudo apt-get upgrade -y

echo "☕ [2/5] Installing Node.js 20 LTS & Build Tools..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git nginx ufw

echo "⚡ [3/5] Installing PM2 Process Manager globally..."
sudo npm install -g pm2

echo "📦 [4/5] Installing project dependencies & building Next.js application..."
npm ci
npm run build

echo "🚀 [5/5] Starting application with PM2 Cluster Mode..."
pm2 start ecosystem.config.js || pm2 restart ecosystem.config.js
pm2 save
sudo pm2 startup systemd -u $USER --hp $HOME || true

echo "🛡️ Configuring Firewall (Opening Ports 80, 443, 3000)..."
sudo ufw allow 80/tcp || true
sudo ufw allow 443/tcp || true
sudo ufw allow 3000/tcp || true
sudo ufw allow 22/tcp || true
sudo ufw --force enable || true

# Fix Oracle Cloud iptables default drops
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 3000 -j ACCEPT || true
sudo netfilter-persistent save || true

echo "======================================================================"
echo "✅ DEPLOYMENT COMPLETE! Your APEX F1 Experience is running on port 3000"
echo "👉 Check status with: pm2 status"
echo "👉 View live logs:    pm2 logs"
echo "======================================================================"
