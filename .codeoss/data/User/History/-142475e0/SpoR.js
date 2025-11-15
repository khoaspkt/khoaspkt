const express = require('express');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 8080; // Cloud Run sử dụng biến môi trường PORT

// Cấu hình CORS để cho phép frontend từ Cloud Run truy cập
// Trong môi trường production, bạn nên thay '*' bằng URL chính xác của frontend của bạn
app.use(cors({
  origin: 'https://my-chat-app-backend-413984873959.us-central1.run.app/' // Tạm thời cho phép tất cả, sẽ chỉnh sửa sau
}));

app.get('/api/message', (req, res) => {
  res.json({ message: 'Hello from Node.js Backend on Cloud Run!' });
});

app.listen(port, () => {
  console.log(`Backend server listening on port ${port}`);
});
