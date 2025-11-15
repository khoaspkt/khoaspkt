const functions = require('@google-cloud/functions-framework');
const { Storage } = require('@google-cloud/storage');
const { Firestore, Timestamp } = require('@google-cloud/firestore');
const JSZip = require('jszip');
const { PdfReader } = require('pdfreader');
const mammoth = require('mammoth');

// Khởi tạo các client
const storage = new Storage();
const firestore = new Firestore({
    // Nếu DB của bạn không phải là '(default)', hãy thêm tên nó ở đây.
    // Nếu là 'ai-db' và nó là default DB, bạn không cần dòng này.
    databaseId: 'ai-db'
});

// Tên collection trong Firestore (trong 'ai-db' của bạn)
const DB_COLLECTION = 'documents';

/**
 * Hàm chính được GCS Trigger
 */
functions.cloudEvent('processZip', async (cloudEvent) => {
    // Lấy thông tin file từ sự kiện
    const fileData = cloudEvent.data;
    const bucketName = fileData.bucket;
    const fileName = fileData.name;

    console.log(`Bắt đầu xử lý file: ${fileName} từ bucket: ${bucketName}`);

    // 1. Chỉ xử lý file .zip
    if (!fileName.toLowerCase().endsWith('.zip')) {
        console.log(`File ${fileName} không phải là file .zip. Bỏ qua.`);
        return;
    }

    // 2. Tải file ZIP từ GCS vào bộ nhớ
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(fileName);
    const [zipBuffer] = await file.download();

    // 3. Giải nén file ZIP
    const zip = await JSZip.loadAsync(zipBuffer);
    const allFiles = Object.values(zip.files);
    console.log(`Tìm thấy ${allFiles.length} file trong file zip.`);

    let filesProcessed = 0;

    // 4. Lặp qua từng file trong ZIP và xử lý
    for (const zipEntry of allFiles) {
        // Bỏ qua các thư mục
        if (zipEntry.dir) {
            continue;
        }

        const internalFileName = zipEntry.name;
        let textContent = '';
        let fileType = 'unknown';

        try {
            // Lấy nội dung file (dạng buffer)
            const contentBuffer = await zipEntry.async('nodebuffer');

            // 5. PHÂN LOẠI VÀ ĐỌC FILE
            if (internalFileName.toLowerCase().endsWith('.pdf')) {
                fileType = 'pdf';
                textContent = await parsePdf(contentBuffer);
            } else if (internalFileName.toLowerCase().endsWith('.docx') || internalFileName.toLowerCase().endsWith('.doc')) {
                fileType = 'doc';
                textContent = (await mammoth.extractRawText({ buffer: contentBuffer })).value;
            } else {
                console.log(`Bỏ qua file ${internalFileName}: không phải PDF hoặc DOCX.`);
                continue;
            }

            // 6. LƯU VÀO FIRESTORE (ai-db)
            if (textContent.trim().length > 0) {
                await firestore.collection(DB_COLLECTION).add({
                    sourceZip: fileName,         // Tên file zip gốc
                    internalFile: internalFileName,  // Tên file bên trong zip
                    fileType: fileType,          // Loại file
                    content: textContent,        // Nội dung text
                    processedAt: Timestamp.now() // Ngày giờ xử lý
                });
                console.log(`Đã xử lý và lưu: ${internalFileName}`);
                filesProcessed++;
            }
        } catch (err) {
            console.error(`Lỗi khi xử lý file ${internalFileName}:`, err.message);
        }
    }

    console.log(`Hoàn tất. Đã xử lý thành công ${filesProcessed} file.`);
});

/**
 * Hàm phụ trợ để đọc PDF (dùng pdfreader)
 */
async function parsePdf(pdfBuffer) {
    let fullText = '';
    return new Promise((resolve, reject) => {
        new PdfReader(null).parseBuffer(pdfBuffer, (err, item) => {
            if (err) {
                reject(err);
            } else if (!item) {
                // Hết file
                resolve(fullText.replace(/\s+/g, ' ').trim());
            } else if (item.text) {
                fullText += item.text + ' ';
            }
        });
    });
}
