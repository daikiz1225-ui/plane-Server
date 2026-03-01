const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

// CORS設定: Vercelなどの外部サイトからの接続を許可
const io = new Server(server, {
    cors: {
        origin: "*", 
        methods: ["GET", "POST"]
    }
});

// --- ゲーム設定データ ---
const PLANE_TYPES = {
    NORMAL: { hp: 3, speed: 3, bSpeed: 3, ct: 3, special: 'homing' },
    POWER:  { hp: 4, speed: 3, bSpeed: 3, ct: 2, special: 'triple' },
    SPEED:  { hp: 2, speed: 5, bSpeed: 2, ct: 4, special: 'boost' },
    MOTHER: { hp: 5, speed: 2, bSpeed: 1, ct: 2, special: 'reflect' },
    HELI:   { hp: 1, speed: 4, bSpeed: 5, ct: 5, special: 'twin' }
};

let players = {};
let bullets = [];
let boss = { hp: 25, x: 1000, y: 1000, active: true };

// --- サーバーメインループ (30fps) ---
setInterval(() => {
    // 1. プレイヤーの移動計算
    Object.keys(players).forEach(id => {
        const p = players[id];
        // 簡易的な移動ロジック（後で加速システムを詳細化）
        p.x += Math.cos(p.angle) * p.currentSpeed;
        p.y += Math.sin(p.angle) * p.currentSpeed;
    });

    // 2. 弾の移動と当たり判定（ここは次回のフェーズで詳細実装）

    // 3. 全員に状態を送信
    io.emit('gameUpdate', { players, bullets, boss });
}, 1000 / 30);

// --- 通信イベント ---
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('login', (data) => {
        const config = PLANE_TYPES[data.type] || PLANE_TYPES.NORMAL;
        players[socket.id] = {
            id: socket.id,
            name: data.name,
            type: data.type,
            x: Math.random() * 2000,
            y: Math.random() * 2000,
            angle: 0,
            currentSpeed: config.speed,
            hp: config.hp,
            score: 0,
            isAwakened: false
        };
        console.log(`${data.name} joined as ${data.type}`);
    });

    socket.on('input', (inputData) => {
        if (players[socket.id]) {
            players[socket.id].angle = inputData.angle;
            // 加速ボタンなどの処理をここに追加予定
        }
    });

    socket.on('disconnect', () => {
        delete players[socket.id];
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
