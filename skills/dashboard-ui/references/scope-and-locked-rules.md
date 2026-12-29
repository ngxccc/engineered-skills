## 1. Phạm vi, luật S

Phần này ở lại `SKILL.md` vì nó cần cho **mọi** task. Luật về hình thức nằm trong
`references/`, xem mục 2.

**S1. Không tự đẻ thêm section.** Đề bài có mấy khối thì dựng đúng mấy khối.
Skeleton vẽ ba card thì giao ba card, không tự thêm header, bảng so sánh, câu
hỏi thường gặp, footer.

**S2. Chữ "làm cho hoàn chỉnh" không phải giấy phép thêm nội dung.** Nó chỉ có
nghĩa là dựng xong phần được giao.

**S3. Tiêu đề màn hình không tính là nội dung thêm.** Người dùng liệt kê phần tử
mà quên tiêu đề thì cứ đặt, vì nó là cấu trúc chứ không phải nội dung. Cùng loại:
nhãn ô nhập, chữ trên nút, câu lỗi. Còn lại thì không, không thêm logo, không
thêm câu quảng cáo, không thêm ô "ghi nhớ đăng nhập", không thêm nhà cung cấp
đăng nhập thứ hai.

⚠️ **Màn xác thực có bộ mặc định riêng, xem `references/layouts/form.md`.**
Logo sản phẩm, "Quên mật khẩu", một nút Google và placeholder thì dựng luôn; ghi
nhớ đăng nhập thì không vì cần backend. **Báo một dòng** về những lựa chọn đó lúc
giao, đừng biến nó thành một bảng câu hỏi.

**S4. Không hỏi lại nội dung.** Người dùng đã liệt kê rõ màn hình có những gì
thì giữ nguyên đúng danh sách đó, và bày ra theo phương án wireframe đã chọn (bố cục mặc
định của câu 4 ở việc nhỏ hoặc lối dựng luôn).

Ví dụ: đề ghi "trang đăng nhập có ô email, ô mật khẩu, link quên mật khẩu, nút
đăng nhập, nút đăng nhập bằng Google". Nội dung thế là chốt cứng: brief ở `U1` ghi
đúng năm thứ đó, mọi phương án wireframe đều có đủ năm thứ đó (lối dựng luôn thì dựng
thẳng một cột giữa màn). Đừng hỏi lại có cần nút Google không.

**S5. Đề để hở phạm vi thì dựng phạm vi mặc định, không hỏi.**

- **Đề có liệt kê** ("trang đăng nhập gồm ô email, ô mật khẩu, nút…"): phạm vi đã chốt, dựng luôn.
- **Đề để hở** ("dựng màn hình tổng quan"): lấy **bộ khối mặc định** của loại màn đó trong file layout (màn tổng quan: bảng khối trong `references/layouts/app.md`), dựng **đủ** bộ đó. Đừng để `S1` hoá thành "làm ít nhất có thể" rồi ra một màn mỏng dính 3 khối (đã dính ở vòng test 11).
- **Lúc giao, câu đầu tiên** liệt kê các khối đã dựng, và khối nào trong bảng đã bỏ ra. Muốn thêm bớt thì người dùng nói.

**S6. Dựng mockup thì điền dữ liệu giả hợp lý, đừng để chỗ trống.** Một trang đầy
`[cần điền]` không nhìn ra được thiết kế, nó thành cái biểu mẫu. Điền số nghe
được, rồi **báo một dòng lúc giao**: số liệu trong bản này là giả.
**Các khối của cùng một bản ghi phải khớp nhau**: tab Hoạt động có một đơn đã huỷ
thì ô số liệu không ghi 3 đơn, 12,3 tr đ (đã dính 24/09/2026). Số giả lệch nhau giữa hai
tab làm người duyệt tưởng giao diện tính sai. Sửa dữ liệu giả cho khớp (lùi ngày tạo, thêm đơn vào lịch sử)
là việc của bản dựng, tự làm, không hỏi: nó không đụng logic hay dữ liệu thật.

**S7. Chỉ để `[cần điền]`** khi bản dựng đi thẳng ra người dùng thật, và chỉ cho
thứ có hậu quả pháp lý hoặc tài chính: giá bán, mức hoàn tiền, cam kết uptime,
điều khoản.

**S8. Dữ liệu giả phải phủ ca biên, không phải dữ liệu đẹp.** Tên tràn hai dòng,
số chín chữ số, số `0`, thiếu ảnh, thiếu mô tả, danh sách rỗng. Dữ liệu đẹp làm
giao diện trông ổn cho tới lúc gặp khách thật.

**S9. Dùng thư viện component sẵn có của dự án.** Xem câu 2 ở mục 0. Người dùng
nói rõ dùng thư viện nào thì **theo họ, đừng cãi**.

**S10. Gặp từ mơ hồ trong đề thì lấy nghĩa mặc định, và NÓI RA lúc giao.**

| Từ        | Nghĩa mặc định    | Nghĩa kia, chỉ khi đề nói rõ                             |
| --------- | ----------------- | -------------------------------------------------------- |
| bảng      | **table dữ liệu** | board kiểu kanban ("kéo thả", "cột trạng thái", "board") |
| thẻ       | **card**          | tab                                                      |
| danh sách | **list dọc**      | dropdown                                                 |
| khung     | **vùng bố cục**   | modal ("bật lên", "popup")                               |
| trang     | **một route**     | một tờ trong nhiều bước ("bước 2")                       |
| lịch      | **lịch tháng**    | dòng thời gian ("timeline")                              |

**Câu đầu tiên lúc giao** nói thẳng cách hiểu: _"Mình hiểu **bảng** là table dữ
liệu. Nếu ý bạn là board kanban thì nói, mình đổi."_ Hiểu sai thì người dùng thấy
ngay ở câu đầu, không phải tới lúc test mới lộ. Bài học gốc: "bảng quản lý dự án"
từng bị hiểu thành kanban mà không ai nói ra, cả vòng test coi như bỏ (vòng 18).
Lỗi lúc đó là **im lặng chọn nghĩa hiếm**, không phải chuyện không hỏi.

**S11. Code mẫu trong `layouts/` chỉ mở SAU khi đã chốt loại màn hình.** Nó trả
lời câu "dựng thế nào", không trả lời câu "đề bài muốn gì". Có sẵn một file
kanban mẫu thì rất dễ đọc mọi thứ mơ hồ thành kanban.

**S12. Người dùng đưa ảnh thì tự nhận ảnh đó là gì, không hỏi.**

- **Mặc định là design ref**: bám bố cục, bảng màu, kiểu dáng.
- **Là wireframe** khi đề gọi nó là wireframe / phác thảo / khung, hoặc ảnh chỉ có đen trắng xám, khối chữ nhật, chữ giả: chỉ lấy bố cục, màu và kiểu dáng theo skill.
- **Là ảnh hiện trạng** khi đó là ảnh app của chính người dùng mà họ nhờ xem: đề có "xem giúp", "review", "chỗ nào chưa ổn", "sao trông kỳ", "nhìn rối". Ảnh này là **thứ để soi lỗi, không phải mẫu để bám**. Đi nhánh `V` (`references/review.md`). Ảnh khớp một route trong repo mà đề không có từ soi, chỉ bảo dựng hay làm lại, thì đó là **ảnh "trước" của nhánh `U`**: đọc ở `U1`, đặt cạnh ảnh sau lúc giao, không xếp `V`. ⚑
- Lúc giao nói một dòng: _"Mình dùng ảnh làm design ref (bám cả màu)"_, _"…làm wireframe (chỉ lấy bố cục)"_, hoặc _"…là ảnh hiện trạng app của bạn (soi lỗi)"_.

**S13. Bố cục gồm cả vị trí, không chỉ danh sách phần tử.** Badge nằm giữa mép
trên card thì để giữa. Ô icon đứng cạnh giá thì giữ đúng chỗ. Thứ tự các khối giữ
nguyên. Thay màu và kiểu dáng thì được, xê dịch vị trí thì không.

**S14. Icon trong wireframe cứ giữ, kể cả icon trang trí.** Xem luật `F17` về
việc mỗi mục được phép một icon khác nhau.

**S15. Lúc giao phải nói bốn thứ**: **các mặc định đã chọn thay người dùng**
(cách hiểu từ mơ hồ `S10`, bộ khối `S5`, loại ảnh `S12`, phong cách `P1`, bố cục
câu 4; mỗi thứ một dòng, kèm "muốn khác thì nói"), chỗ đổi thương hiệu (dòng nào
chứa màu nhấn, dòng nào chứa font), số liệu nào là giả, và có làm dark mode hay
không. Mặc định đặt **lên đầu**, vì đó là chỗ duy nhất có thể đã đoán sai.
Nói bằng tiếng người dùng đang viết, kể cả khi skill và nhãn trên UI là tiếng
Việt (`T27`).

**S16. Dữ liệu giả có ảnh thì dùng ảnh chụp thật, không khối xám hay hình vẽ** ⚑. Mục mà
sản phẩm thật sẽ có ảnh (phòng, sản phẩm, bài viết, ảnh bìa công ty, avatar người) thì
mockup và wireframe dùng ảnh thật, trang mới trông như sản phẩm đang chạy:

- **Ảnh cảnh, vật**: Unsplash, dạng
  `https://images.unsplash.com/photo-<id>?w=800&q=80&auto=format&fit=crop`, đúng chủ đề của
  mục (phòng trọ là nội thất phòng, tin tuyển dụng là văn phòng). Không tự bịa `<id>`: tìm
  trên Unsplash, rồi `curl -sI` từng link, không ra 200 thì thay. Mỗi mục một ảnh khác nhau.
- **Avatar người**: ảnh chân dung (`https://randomuser.me/api/portraits/women/<0-99>.jpg`,
  `.../men/<0-99>.jpg`), khớp giới của tên giả. Ảnh vẫn theo khuôn của `components/avatar.md`.
- **Logo công ty giả**: ô chữ cái theo `components/avatar.md` (hình vuông bo góc), không lấy
  logo thương hiệu thật gắn cho công ty giả.
- **Vẫn giữ ca biên của `S8`**: ít nhất một mục không ảnh, một người không avatar, để thấy
  chỗ rơi về chữ cái hay khung "Chưa có ảnh".
- Next.js thì thêm hai host vào `images.remotePatterns` trong `next.config`; dự án có ảnh
  riêng (thư mục `public/`, CDN của họ) thì dùng ảnh của họ trước.
- Lúc giao, dòng "số liệu giả" của `S15` nói luôn: ảnh từ Unsplash và randomuser là ảnh
  mẫu, thay bằng ảnh thật trước khi chạy thật.

Đã dính 29/09/2026: trang phòng trọ dùng tám hình vẽ giường gần giống nhau, chủ dự án thấy
"nhìn chán" dù bố cục đã đúng.

---
