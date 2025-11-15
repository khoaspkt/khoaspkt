import React, { useState, useRef, useEffect } from 'react';
import './App.css';

// --- QUAN TRỌNG: THAY THẾ URL NÀY ---
// Đây PHẢI là URL của dịch vụ BACKEND Cloud Run của bạn
const BACKEND_URL = 'https://my-chat-app-backend-413984873959.us-central1.run.app'; 
// ---------------------------------

function App() {
  const [prompt, setPrompt] = useState(''); // Lưu nội dung ô nhập liệu
  const [chatHistory, setChatHistory] = useState([]); // Lưu lịch sử chat (user và AI)
  const [queryHistory, setQueryHistory] = useState([]); // Lưu lịch sử cho sidebar
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Ref để tự động cuộn xuống tin nhắn mới nhất
  const chatWindowRef = useRef(null);
  useEffect(() => {
    if (chatWindowRef.current) {
      chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
    }
  }, [chatHistory]);

  const handleSubmit = async (e) => {
    e.preventDefault(); // Ngăn form tải lại trang
    const userMessage = prompt.trim();

    if (!userMessage || loading) return; // Không gửi nếu đang tải hoặc ô trống

    // Cập nhật giao diện ngay lập tức
    setChatHistory(prev => [...prev, { sender: 'user', text: userMessage }]);
    setQueryHistory(prev => [userMessage, ...prev]); // Thêm vào sidebar
    setPrompt(''); // Xóa nội dung ô nhập
    setLoading(true);
    setError(null);

    try {
      // Gọi API backend
      const response = await fetch(`${BACKEND_URL}/api/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: userMessage }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Thêm câu trả lời của AI vào lịch sử chat
      setChatHistory(prev => [...prev, { sender: 'ai', text: data.reply }]);

    } catch (err) {
      setError(err.message);
      setChatHistory(prev => [...prev, { sender: 'ai', text: `Lỗi: ${err.message}` }]);
      console.error('Error fetching reply:', err);
    } finally {
      setLoading(false); // Dù thành công hay lỗi cũng tắt loading
    }
  };

  return (
    <div className="App">
      
      {/* ===== 1. SIDEBAR (Lịch sử truy vấn) ===== */}
      <div className="sidebar">
        <h2>Lịch sử Truy vấn</h2>
        <ul>
          {queryHistory.map((query, index) => (
            <li key={index}>{query}</li>
          ))}
        </ul>
      </div>

      {/* ===== 2. KHU VỰC CHÍNH (Chat) ===== */}
      <div className="main-content">
        
        {/* --- Khu vực hiển thị kết quả --- */}
        <div className="chat-window" ref={chatWindowRef}>
          {chatHistory.length === 0 ? (
            <p className="empty-chat">Hãy bắt đầu bằng cách đặt một câu hỏi.</p>
          ) : (
            chatHistory.map((msg, index) => (
              <div key={index} className={`message ${msg.sender}`}>
                <pre>{msg.text}</pre> 
              </div>
            ))
          )}
          {loading && (
            <div className="message ai">
              <p>Đang phân tích...</p> 
            </div>
          )}
        </div>

        {/* --- Ô nhập Prompt --- */}
        <form className="prompt-form" onSubmit={handleSubmit}>
          {error && <p style={{ color: 'red' }}>{error}</p>}
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ví dụ: Phân loại điện kế phải thực hiện thế nào?"
            rows="3"
            disabled={loading}
          />
          <button type="submit" disabled={loading}>
            {loading ? '...' : 'Gửi'}
          </button>
        </form>
      </div>

    </div>
  );
}

export default App;