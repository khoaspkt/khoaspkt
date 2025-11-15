const express = require('express');
const cors = require('cors');
const { VertexAI, HarmCategory, HarmBlockThreshold } = require('@google-cloud/vertexai');
const fs = require('fs');
const pdf = require('pdf-parse');

const app = express();
const port = process.env.PORT || 8080;

// ----- CẤU HÌNH CỦA BẠN (Đã đúng) -----
const PROJECT_ID = 'labweb-18a0d';
const LOCATION = 'us-central1';
const MODEL_NAME = 'gemini-2.0-flash-001';
const PDF_FILE_PATH = './vanban_5568.pdf'; // Tên file PDF
// ------------------------------------

const frontendUrl = 'https://my-chat-app-frontend-413984873959.asia-east1.run.app';
app.use(cors({ origin: frontendUrl }));
app.use(express.json());

const vertex_ai = new VertexAI({ project: PROJECT_ID, location: LOCATION });
const generativeModel = vertex_ai.getGenerativeModel({
  model: MODEL_NAME,
  safetySettings: [
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  ],
});

// BIẾN TOÀN CỤC ĐỂ LƯU NỘI DUNG VĂN BẢN
// Bắt đầu với trạng thái "Đang tải"
let documentContext = 'LOADING';

// HÀM ĐỂ ĐỌC FILE PDF (Bất đồng bộ)
async function loadDocumentContext() {
  try {
    if (fs.existsSync(PDF_FILE_PATH)) {
      const dataBuffer = fs.readFileSync(PDF_FILE_PATH);
      const data = await pdf(dataBuffer);
      documentContext = data.text; // Cập nhật nội dung text
      console.log(`Đã tải và phân tích thành công file: ${PDF_FILE_PATH}`);
      console.log(`Tổng số ký tự: ${documentContext.length}`);
    } else {
      console.error(`Lỗi: Không tìm thấy file ${PDF_FILE_PATH}.`);
      documentContext = 'LỖI: KHÔNG TÌM THẤY FILE VĂN BẢN GỐC.';
    }
  } catch (error) {
    console.error(`Lỗi khi đọc file PDF: ${error.message}`);
    documentContext = `LỖI KHI ĐỌC PDF: ${error.message}`;
  }
}

// NÂNG CẤP API /api/ask
app.post('/api/ask', async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Không nhận được prompt.' });
  }

  // ===== THÊM KIỂM TRA QUAN TRỌNG NÀY =====
  // Nếu server vẫn đang tải file, báo cho người dùng
  if (documentContext === 'LOADING') {
    return res.status(503).json({ error: 'Server đang khởi tạo, vui lòng thử lại sau 10 giây.' });
  }
  // Nếu file bị lỗi
  if (documentContext.startsWith('LỖI')) {
    return res.status(500).json({ error: documentContext });
  }
  // ==========================================

  console.log(`Nhận được prompt: ${prompt}`);

  const systemInstruction = `
    Bạn là một trợ lý AI chuyên nghiệp... (Nội dung prompt của bạn giữ nguyên)
  `;

  const fullPrompt = `
    ${systemInstruction}

    --- BẮT ĐẦU VĂN BẢN BỐI CẢNH ---
    ${documentContext}
    --- KẾT THÚC VĂN BẢN BỐI CẢNH ---

    CÂU HỎI CỦA NGƯỜI DÙNG: "${prompt}"

    CÂU TRẢ LỜI CỦA BẠN (kèm trích dẫn nếu có):
  `;

  try {
    // ... (Phần gọi Gemini giữ nguyên) ...
    const reqContent = {
      contents: [
        {
          role: 'user',
          parts: [{ text: fullPrompt }]
        }
      ]
    };
    const result = await generativeModel.generateContent(reqContent);
    if (!result.response || !result.response.candidates || result.response.candidates.length === 0) {
      throw new Error('Không nhận được phản hồi hợp lệ từ AI.');
    }
    const aiReply = result.response.candidates[0].content.parts[0].text;
    res.json({ reply: aiReply });

  } catch (error) {
    console.error('Lỗi khi gọi Vertex AI:', error);
    res.status(500).json({ error: 'Không thể kết nối với dịch vụ AI. ' + error.message });
  }
});

// ===== THAY ĐỔI QUAN TRỌNG NHẤT =====
// 1. KHỞI ĐỘNG SERVER NGAY LẬP TỨC
app.listen(port, () => {
  console.log(`Backend server đang lắng nghe tại cổng ${port}`);
  
  // 2. SAU KHI SERVER CHẠY, BẮT ĐẦU TẢI FILE PDF TRONG NỀN
  // Không dùng 'await' ở đây
  loadDocumentContext();
});