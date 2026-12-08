# EnglishQuiz B1 (riêng với CodeQuiz C)

- Chạy `npm start`, mở http://localhost:3000/b1.html hoặc bấm English B1 ở trang chủ.
- Mặc định là một số bài mẫu. Nhập ngân hàng JSON được cung cấp riêng để dùng các ảnh đề và bài mẫu từ 3 nguồn; không đưa giáo trình vào repo công khai.
- Reading chọn phương án: hiện đáp án đúng xanh, lựa chọn sai đỏ. Writing 1: phản hồi mỗi lần gõ, không phân biệt hoa/thường và khoảng trắng; đáp án thiếu không chấm.
- Writing 2/3: so sánh thứ tự từ bằng edit distance, bỏ qua tên riêng được khai báo trong `names`, bỏ qua dấu câu và hoa/thường. Đạt khi **lớn hơn 80%**; đúng 80% chưa đạt. Đây là mức độ khớp mẫu, không phải điểm tiếng Anh chính thức.
- Listening: hỗ trợ tệp audio cục bộ nếu có; không có audio gốc đi kèm.
- Ngân hàng ảnh lưu ở IndexedDB, bản nháp và tiến độ ở localStorage trên trình duyệt. Không dùng API AI.
- JSON: `{ "groups": [{ "id":"R1-A", "part":"R1", "title":"...", "kind":"choice", "source":"...", "scans":[{"page":11,"image":"data:image/jpeg;base64,..."}], "qs":[{"n":1,"a":"C","optionCount":3}] }] }`. Kind: choice, matching, fill, recall, essay (mỗi nhóm 1 đề), reference. Fill có thể thêm alts, maxWords ở nhóm. Essay có model, names, prompt. Dùng a:null hoặc conflict:true khi chưa xác minh.
- `npm test` gồm kiểm thử bộ chấm B1.
