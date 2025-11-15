import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true); // Thêm state để theo dõi trạng thái tải
  const [error, setError] = useState(null);     // Thêm state để theo dõi lỗi

  useEffect(() => {
    // --- THAY THẾ URL NÀY BẰNG URL CHÍNH XÁC CỦA DỊCH VỤ BACKEND CLOUD RUN CỦA BẠN ---
    const backendUrl = 'https://my-chat-app-backend-413984873959.us-central1.run.app/api/message'; // Đảm bảo đây là URL đúng

    fetch(backendUrl)
      .then(response => {
        if (!response.ok) {
          // Nếu phản hồi không thành công (ví dụ: 404, 500), ném một lỗi
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        setMessage(data.message);
        setLoading(false); // Đặt loading thành false khi dữ liệu đã được tải
      })
      .catch(err => {
        setError(err.message); // Lưu thông báo lỗi vào state
        setLoading(false);     // Đặt loading thành false ngay cả khi có lỗi
        console.error('Error fetching message:', err); // Vẫn log lỗi ra console để debug
      });
  }, []);

  if (loading) {
    return (
      <div className="App">
        <header className="App-header">
          <h1>My Chat App Frontend</h1>
          <p>Loading message from Backend...</p>
        </header>
      </div>
    );
  }

  if (error) {
    return (
      <div className="App">
        <header className="App-header">
          <h1>My Chat App Frontend</h1>
          <p style={{ color: 'red' }}>Error: {error}</p>
          <p>Please check if the backend is running and the URL is correct.</p>
        </header>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1>My Chat App Frontend</h1>
        <p>Message from Backend: {message}</p>
      </header>
    </div>
  );
}

export default App;
