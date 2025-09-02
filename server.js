const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

const rooms = {}; // { roomName: { users: {}, messages: [] } }
const TIMEOUT = 60 * 60 * 1000; // 1時間

io.on("connection", (socket) => {
  socket.on("joinRoom", ({ room, name }) => {
    if (!rooms[room]) rooms[room] = { users: {}, messages: [] };
    rooms[room].users[socket.id] = name;
    socket.join(room);

    // 参加者更新
    io.to(room).emit("updateUsers", Object.values(rooms[room].users));

    // 最新20件の履歴を送る
    const messages = rooms[room].messages.slice(-20);
    socket.emit("chatHistory", { room, messages });

    // 退出タイマー
    socket.leaveTimeout = setTimeout(() => {
      if (rooms[room]) {
        delete rooms[room].users[socket.id];
        io.to(room).emit("updateUsers", Object.values(rooms[room].users));
      }
    }, TIMEOUT);
  });

  socket.on("chatMessage", ({ room, text }) => {
    if (!room || !text || !rooms[room]) return;
    const name = rooms[room].users[socket.id] || "名無しさん";
    const message = { name, text, senderId: socket.id, type: "text" };
    rooms[room].messages.push(message);
    io.to(room).emit("chatMessage", { room, message });
  });

  socket.on("imageMessage", ({ room, imageData }) => {
    if (!room || !imageData || !rooms[room]) return;
    const name = rooms[room].users[socket.id] || "名無しさん";
    const message = { name, imageData, senderId: socket.id, type: "image" };
    rooms[room].messages.push(message);
    io.to(room).emit("chatMessage", { room, message });
  });

  socket.on("disconnect", () => {
    for (const room of Object.keys(rooms)) {
      if (rooms[room].users[socket.id]) {
        delete rooms[room].users[socket.id];
        io.to(room).emit("updateUsers", Object.values(rooms[room].users));
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
