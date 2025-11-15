const express = require('express');
const cors = require('cors');
// 1. IMPORT THƯ VIỆN VERTEX AI
const { VertexAI, HarmCategory, HarmBlockThreshold } = require('@google-cloud/vertexai');

const app = express();
const port = process.env.PORT || 8080;

// ----- THAY THẾ CÁC GIÁ TRỊ NÀY -----
const PROJECT_ID = 'labweb-18a0d'; // Project ID 
const LOCATION = 'asia-east1'; // Vị trí của bạn (ví dụ: 'us-central1', 'asia-southeast1')
const MODEL_NAME = 'gemini-2.Lỗi khi gọi Vertex AI: ClientError: [VertexAI.ClientError]: got status: 404 Not Found. {"error":{"code":404,"message":"Publisher Model `projects/labweb-18a0d/locations/asia-east1/publishers/google/models/gemini-2.5-flash-lite` not found.","status":"NOT_FOUND"}}-flash-lite'; // Model AI để sử dụng
// ------------------------------------

// ----- CẤU HÌNH CORS -----
// Đây là URL của Frontend Cloud Run MÀ BẠN ĐÃ CUNG CẤP
const frontendUrl = 'https://my-chat-app-frontend-413984873959.asia-east1.run.app';
app.use(cors({ origin: frontendUrl }));
app.use(express.json());

// 2. KHỞI TẠO VERTEX AI CLIENT
const vertex_ai = new VertexAI({ project: PROJECT_ID, location: LOCATION });
const generativeModel = vertex_ai.getGenerativeModel({
  model: MODEL_NAME,
  // Cài đặt an toàn (tùy chọn, nhưng nên có)
  safetySettings: [
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
  ],
});


// 3. NÂNG CẤP ENDPOINT /api/ask ĐỂ GỌI GEMINI
app.post('/api/ask', async (req, res) => { // Chuyển thành hàm async
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Không nhận được prompt.' });
  }

  console.log(`Nhận được prompt: ${prompt}`);

  try {
    // 4. GỬI YÊU CẦU ĐẾN GEMINI
    const reqContent = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ]
    };

    const result = await generativeModel.generateContent(reqContent);
    
    // 5. XỬ LÝ VÀ GỬI KẾT QUẢ
    if (!result.response || !result.response.candidates || result.response.candidates.length === 0) {
      throw new Error('Không nhận được phản hồi hợp lệ từ AI.');
    }

    const aiReply = result.response.candidates[0].content.parts[0].text;
    
    console.log(`AI trả lời: ${aiReply.substring(0, 50)}...`);
    res.json({ reply: aiReply });

  } catch (error) {
    console.error('Lỗi khi gọi Vertex AI:', error);
    res.status(500).json({ error: 'Không thể kết nối với dịch vụ AI. ' + error.message });
  }
});

// Endpoint cũ để kiểm tra
app.get('/api/message', (req, res) => {
  res.json({ message: 'Hello from Node.js Backend on Cloud Run!' });
});

app.listen(port, () => {
  console.log(`Backend server đang lắng nghe tại cổng ${port}`);
});