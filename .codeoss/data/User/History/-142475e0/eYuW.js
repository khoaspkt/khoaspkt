const express = require('express');
const cors = require('cors');
const { VertexAI, HarmCategory, HarmBlockThreshold } = require('@google-cloud/vertexai');
// 1. IMPORT CÁC THƯ VIỆN MỚI
const fs = require('fs');
//const pdf = require('pdf-parse');
// 1. IMPORT THƯ VIỆN MỚI (V4)
const pdfjsLib = require('pdfjs-dist');
// 2. CHỈ ĐỊNH "WORKER" CHO MÔI TRƯỜNG NODE.JS (Rất quan trọng cho v4)
pdfjsLib.GlobalWorkerOptions.workerSrc = require.resolve('pdfjs-dist/build/pdf.worker.js');

const app = express();
const port = process.env.PORT || 8080;

// ----- CẤU HÌNH CỦA BẠN (Đã đúng) -----
const PROJECT_ID = 'labweb-18a0d'; 
const LOCATION = 'us-central1';
const MODEL_NAME = 'gemini-2.0-flash-001'; 
const PDF_FILE_PATH = './vanban_5568.pdf'; // Tên file PDF bạn đã chép vào
// ------------------------------------

// ----- CẤU HÌNH CORS -----
const frontendUrl = 'https://my-chat-app-frontend-413984873959.asia-east1.run.app';
app.use(cors({ origin: frontendUrl }));
app.use(express.json());

// ----- KHỞI TẠO VERTEX AI -----
const vertex_ai = new VertexAI({ project: PROJECT_ID, location: LOCATION });
const generativeModel = vertex_ai.getGenerativeModel({
  model: MODEL_NAME,
  safetySettings: [
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  ],
});

// 2. BIẾN TOÀN CỤC ĐỂ LƯU NỘI DUNG VĂN BẢN
let documentContext = '';

// 3. HÀM ĐỂ ĐỌC FILE PDF KHI SERVER KHỞI ĐỘNG
async function loadDocumentContext() {
  try {
    if (fs.existsSync(PDF_FILE_PATH)) {
      const dataBuffer = fs.readFileSync(PDF_FILE_PATH);
      // pdfjs-dist cần Uint8Array, không phải Buffer
      const uint8array = new Uint8Array(dataBuffer);

      // Tải tài liệu
      const doc = await pdfjsLib.getDocument({ data: uint8array }).promise;
      console.log(`File PDF có ${doc.numPages} trang.`);

      let fullText = '';
      
      // Lặp qua từng trang để lấy text
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const textContent = await page.getTextContent();
        
        // Nối các đoạn text trong trang lại
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += pageText + '\n\n'; // Thêm 2 dấu xuống dòng để ngăn cách các trang
      }
      
      documentContext = fullText;
      console.log(`ĐÃ TẢI VÀ PHÂN TÍCH THÀNH CÔNG: ${PDF_FILE_PATH}`);
      console.log(`Tổng số ký tự: ${documentContext.length}`);

    } else {
      console.error(`Lỗi: Không tìm thấy file ${PDF_FILE_PATH}.`);
      documentContext = 'LỖI: KHÔNG TÌM THẤY FILE VĂN BẢN GỐC.';
    }
  } catch (error) {
    console.error(`Lỗi nghiêm trọng khi đọc file PDF bằng pdfjs-dist: ${error.message}`);
    documentContext = `LỖI KHI ĐỌC PDF: ${error.message}`;
  }
}

// 4. NÂNG CẤP API /api/ask ĐỂ DÙNG "BỐI CẢNH"
app.post('/api/ask', async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Không nhận được prompt.' });
  }

  console.log(`Nhận được prompt: ${prompt}`);

  if (documentContext.startsWith('LỖI')) {
    return res.status(500).json({ error: documentContext });
  }

  // 5. TẠO PROMPT MỚI, "KẸP" BỐI CẢNH VÀO
  const systemInstruction = `
    Bạn là một trợ lý AI chuyên nghiệp, trả lời câu hỏi dựa *CHỈ* vào bối cảnh văn bản được cung cấp.
    Nhiệm vụ của bạn là đọc văn bản sau, hiểu câu hỏi, và đưa ra câu trả lời chính xác KÈM THEO TRÍCH DẪN (nếu có thể).
    Không sử dụng kiến thức bên ngoài. Nếu câu hỏi không thể trả lời bằng văn bản, hãy nói "Thông tin này không có trong văn bản được cung cấp."
  `;

  // Kết hợp bối cảnh, chỉ dẫn, và câu hỏi
  const fullPrompt = `
    ${systemInstruction}

    --- BẮT ĐẦU VĂN BẢN BỐI CẢNH ---
    ${documentContext}
    --- KẾT THÚC VĂN BẢN BỐI CẢNH ---

    CÂU HỎI CỦA NGƯỜI DÙNG: "${prompt}"

    CÂU TRẢ LỜI CỦA BẠN (kèm trích dẫn nếu có):
  `;

  try {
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
    
    console.log(`AI trả lời: ${aiReply.substring(0, 50)}...`);
    res.json({ reply: aiReply });

  } catch (error) {
    console.error('Lỗi khi gọi Vertex AI:', error);
    res.status(500).json({ error: 'Không thể kết nối với dịch vụ AI. ' + error.message });
  }
});

// 6. CHẠY HÀM TẢI VĂN BẢN TRƯỚC KHI KHỞI ĐỘNG SERVER
// 1. KHỞI ĐỘNG SERVER NGAY LẬP TỨC
app.listen(port, () => {
  console.log(`Backend server đang lắng nghe tại cổng ${port}`);  
  // 2. SAU KHI SERVER CHẠY, BẮT ĐẦU TẢI FILE PDF TRONG NỀN
  // Thêm .catch() để bắt lỗi và ngăn server sập
  loadDocumentContext().catch(err => {
    console.error("LỖI NGHIÊM TRỌNG KHI TẢI PDF (Server sẽ không sập):", err);
    // Vẫn cập nhật trạng thái lỗi để API biết
    documentContext = `LỖI NGHIÊM TRỌNG KHI TẢI PDF: ${err.message}`;
  });
});