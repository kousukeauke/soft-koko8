const socket = io();

const loginDiv = document.getElementById("login");
const chatDiv = document.getElementById("chat");
const nameInput = document.getElementById("nameInput");
const roomInput = document.getElementById("roomInput");
const joinBtn = document.getElementById("joinBtn");
const usersDiv = document.getElementById("users");
const chatBox = document.getElementById("chatBox");
const msgInput = document.getElementById("msgInput");
const sendBtn = document.getElementById("sendBtn");
const imageInput = document.getElementById("imageInput");
const sendImageBtn = document.getElementById("sendImage");

let currentRoom = "";
let userName = "";

// 参加ボタン
joinBtn.addEventListener("click", () => {
  userName = nameInput.value.trim();
  currentRoom = roomInput.value.trim();
  if (!userName || !currentRoom) return;

  socket.emit("joinRoom", { room: currentRoom, name: userName });

  loginDiv.style.display = "none";
  chatDiv.style.display = "flex";
});

// メッセージ送信
sendBtn.addEventListener("click", () => {
  const text = msgInput.value.trim();
  if (text) {
    socket.emit("chatMessage", { room: currentRoom, text });
    msgInput.value = "";
  }
});

// 画像送信
sendImageBtn.addEventListener("click", () => {
  const file = imageInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    // reader.result は base64文字列
    socket.emit("imageMessage", { room: currentRoom, imageData: reader.result });
  };
  reader.readAsDataURL(file);
});

// メッセージ受信
socket.on("chatMessage", ({ room, message }) => {
  if (room !== currentRoom) return;
  if (message.type === "image") {
    appendImage(message.name, message.imageData);
  } else {
    appendMessage(message.name, message.text);
  }
});

// 過去履歴受信
socket.on("chatHistory", ({ room, messages }) => {
  if (room !== currentRoom) return;
  chatBox.innerHTML = "";
  messages.forEach((msg) => {
    if (msg.type === "image") appendImage(msg.name, msg.imageData);
    else appendMessage(msg.name, msg.text);
  });
});

// 参加者更新
socket.on("updateUsers", (users) => {
  usersDiv.textContent = "参加者: " + users.join(", ");
});

function appendMessage(name, text) {
  const div = document.createElement("div");
  div.classList.add("message");
  div.innerHTML = `<strong>${name}:</strong> ${text}`;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function appendImage(name, imageData) {
  const div = document.createElement("div");
  div.classList.add("message");
  const strong = document.createElement("strong");
  strong.textContent = name + ": ";
  div.appendChild(strong);

  const img = document.createElement("img");
  img.src = imageData;
  img.classList.add("chat-image");
  div.appendChild(img);

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}
