import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  useEffect(() => {
    // Chúng ta sẽ cập nhật URL này sau khi triển khai backend
    // Tạm thời để trống hoặc dùng một placeholder
    fetch('https://my-chat-app-backend-413984873959.us-central1.run.app/api/message') // Sử dụng đường dẫn tương đối cho cùng một domain
      .then(response => response.json())
      .then(data => setMessage(data.message))
      .then(setMessages)
      .catch(error => console.error('Error fetching message:', error));
  }, []);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: input, sender: "user" }),
    });
    const msg = await res.json();
    setMessages(prev => [...prev, msg]);
    setInput("");
  };
  return (
    <div className="app">
      <aside className="sidebar">ChatGPT Clone</aside>
      <main className="chat">
        <h1>Simple Chat</h1>
        <div className="messages">
          {messages.map((m, i) => (
            <div key={i} className="message">
              <b>{m.sender}:</b> {m.text}
            </div>
          ))}
        </div>
        <div className="input-area">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            placeholder="Nhập tin nhắn..."
          />
          <button onClick={sendMessage}>Gửi</button>
        </div>
      </main>
    </div>
  );
}

export default App;
