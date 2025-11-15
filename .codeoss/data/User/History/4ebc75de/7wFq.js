import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Chúng ta sẽ cập nhật URL này sau khi triển khai backend
    // Tạm thời để trống hoặc dùng một placeholder
    fetch('https://my-chat-app-backend-413984873959.us-central1.run.app/api/message') // Sử dụng đường dẫn tương đối cho cùng một domain
      .then(response => response.json())
      .then(data => setMessage(data.message))
      .catch(error => console.error('Error fetching message:', error));
  }, []);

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
