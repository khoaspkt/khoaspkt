const express = require('express');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 8080;

// Đây là URL của Frontend Cloud Run 
const frontendUrl = 'https://my-chat-app-frontend-413984873959.asia-east1.run.app';

// Chỉ cho phép frontend của bạn gọi API này
app.use(cors({ origin: frontendUrl }));
// ---------------------------------

// Thêm middleware này để Express có thể đọc JSON từ body của request
app.use(express.json());


// TẠO ENDPOINT MỚI ĐỂ NHẬN PROMPT
app.post('/api/ask', (req, res) => {
  // Lấy prompt từ body của request
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Không nhận được prompt.' });
  }

  console.log(`Nhận được prompt: ${prompt}`);

  // --- TẠM THỜI TRẢ LỜI GIẢ LẬP (Mock) ---
  // Sau này, chúng ta sẽ thay thế chỗ này bằng logic gọi Gemini
  const aiReply = `Backend đã nhận được câu hỏi của bạn: "${prompt}". \n\nHiện tại tôi chỉ là một con bot giả lập. Bước tiếp theo chúng ta sẽ kết nối với AI thật.`;
  
  res.json({ reply: aiReply });
});


// (Bạn có thể xóa endpoint /api/message cũ đi nếu muốn)
app.get('/api/message', (req, res) => {
  res.json({ message: 'Hello from Node.js Backend on Cloud Run!' });
});


app.listen(port, () => {
  console.log(`Backend server đang lắng nghe tại cổng ${port}`);
});