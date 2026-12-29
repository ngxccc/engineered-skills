---
name: dashboard-ui
description: App UI/UX design & build (dashboard, list, table, form, settings, modal). Defaults to designer flow (brief, wireframes, then build); explicit branches for review, redesign, refactor, UI kit, or direct build. Use for building/redesigning/reviewing app screens or CSS, screenshots/links, "làm UI cho đẹp", "dựng màn", "thiết kế", "xem giúp", "nhìn rối", "just build it", "ui-ux", "evon".
category: productivity
status: stable
---

# UI/UX cho hệ thống dashboard

> **Chưa đi hết mục 0 thì KHÔNG viết một dòng code nào trong lượt này.**
> **Mặc định là làm như một designer** (`references/design-process.md`, nhánh `U`): brief,
> việc chính của từng màn, 2–3 wireframe, người dùng chọn rồi mới dựng. Đề viết tiếng Việt
> hay tiếng Anh đều vậy. Hai cổng chờ của nhánh đó (duyệt brief, chọn wireframe) là hai chỗ
> duy nhất được dừng hỏi (lối design system có một cổng riêng, `D9`). Ngoài các cổng đó thì **không hỏi**: chỗ nào đề chưa rõ thì lấy mặc
> định, **báo lúc giao** mình đã chọn gì.
> Các nhánh khác chỉ khi đề nói rõ (câu 1): **soi UI đang có** (`references/review.md`) thì
> soi luôn, **sửa thì hỏi**; dựng lại giữ brand; dựng lại theo gu skill; refactor; dựng luôn
> không wireframe; dựng design system trước; sửa một component nhỏ.

Skill này không dạy "thế nào là đẹp" bằng tính từ. Nó làm ba việc: **đi đúng thứ
tự** trước khi dựng, **cấm** những thói quen làm giao diện lộ ngay ra là AI dựng (`references/anti-slop-rules.md`),
và **ràng buộc bằng con số** để phần còn lại tự sạch.
Phạm vi: **màn hình trong app**. Dashboard, danh sách, bảng, form, cài đặt,
modal. Không lo trang bán hàng, trừ bảng giá (`references/layouts/pricing.md`).

**Đề là loại UI skill chưa được dạy thì báo trước một dòng, rồi vẫn làm.** Gồm: landing
page, trang giới thiệu, trang chủ website; cửa hàng online phía người mua (trang chủ shop,
trang sản phẩm, giỏ hàng, thanh toán); blog (trang chủ blog, trang đọc bài); và loại tương
tự (portfolio, trang sự kiện). Phía quản trị của chúng (quản lý đơn, sản phẩm, bài viết) là
màn trong app, không thuộc nhóm này. Câu báo nằm **đầu câu trả lời đầu tiên**, trước dòng
audit, theo ngôn ngữ của đề:

> Lưu ý: skill chưa được dạy cho landing page / cửa hàng online / blog, nên mình vẫn làm được
> nhưng kết quả có thể chưa đẹp bằng màn trong app. Phần nào trùng màn app (bảng giá, danh
> sách lướt để chọn, form) thì vẫn theo mẫu đã duyệt.

Chỉ báo, **không phải cổng**: không dừng hỏi có làm tiếp không, đi tiếp câu 1 như mọi đề.
Phần trang không có mẫu thì theo luồng "Dựng một thứ chưa có mẫu" (cuối
`references/principles.md`). ⚑

Skill lo **giao diện**: bố cục, style, và **mỗi trạng thái trông ra sao** (đang
chọn, khoá, rỗng, đang tải, lỗi, một trang, không dòng nào). **Không tự viết
logic xử lý**: bấm trang thì gọi gì, đổi số dòng thì nhảy về đâu, lưu vào URL
hay không, gọi API nào. Chỗ đó để prop hoặc handler rỗng (`onPageChange`,
`onConfirm`) cho người dùng tự nối. Cần xem nhiều trạng thái thì dựng **mỗi
trạng thái một ví dụ tĩnh** cạnh nhau, không dựng bản bấm được để xem.

---

## 0. Bốn câu hỏi, đúng thứ tự này

Đọc đầy đủ quy trình 4 câu hỏi và lệnh grep khám phá codebase tại [`references/triage-and-discovery.md`](references/triage-and-discovery.md) trước khi viết bất kỳ dòng code nào:

1. **Câu 1 (Nhánh):** mặc định là làm như một designer (`U`: brief -> wireframe -> dựng); chỉ sang nhánh khác (soi UI, giữ brand, bỏ style cũ, refactor, dựng luôn, design system, sửa nhỏ) khi đề nói rõ.
2. **Câu 2 (Stack & thư viện):** grep stack, component, màu, chart, dark mode và token hiện có trước khi chọn cách dựng.
3. **Câu 3 (Phạm vi & chế độ):** xác định đúng file/màn bị chạm, tránh tự bịa section ngoài đề.
4. **Câu 4 (Chốt hướng & cổng chờ):** báo mặc định đã chọn (không hỏi vặt ngoài các cổng bắt buộc).

---

## 1. Phạm vi, luật S

Đọc đầy đủ bộ luật phạm vi và luật S (`S1`–`S16`) tại [`references/scope-and-locked-rules.md`](references/scope-and-locked-rules.md) trước khi chọn layout hoặc sửa UI.

---

## 2. Mở doc nào khi nào

`SKILL.md` chỉ giữ phần luôn luôn cần. Mở đúng file cần rồi làm, đừng nạp hết.

**Nguyên tắc một nguồn:** mỗi luật sống ở **đúng một file**. `SKILL.md` chỉ được
trỏ số hiệu, không được chép lại nội dung luật. Thấy hai chỗ cùng nói một luật
thì một trong hai chỗ là sai.

| Nhóm  | File                              | Dùng cho                                                                                               |
| ----- | --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **S** | `SKILL.md` mục 1                  | Phạm vi: được làm gì, không được tự thêm gì                                                            |
| **N** | `references/principles.md`        | **Mười hai nguyên tắc đứng sau mọi luật khác**, mỗi cái một phép thử. Chỗ nào không có spec thì bám nó |
| **M** | `references/rules-color.md`       | Màu, viền, bóng, dark mode, token                                                                      |
| **T** | `references/rules-type.md`        | Chữ, font, xuống dòng, cắt chữ, copy, ngôn ngữ trả lời và copy tiếng Anh                               |
| **F** | `references/rules-form.md`        | Khối, lưới, bo góc, khoảng thở, icon, hiệu ứng                                                         |
| **I** | `references/rules-state.md`       | Nút, hover, focus, danh sách, modal                                                                    |
| **R** | `references/responsive.md`        | **Mọi luật về màn hẹp, ngưỡng kiểm 375px**                                                             |
| **D** | `references/system.md`            | Đề nhiều hơn một màn: hợp đồng nguyên tố; dựng design system trước (`D9`)                              |
| **V** | `references/review.md`            | Soi UI đang có: ba hạng lỗi, quét bề rộng, dark mode của dự án, bảng trước/sau                         |
| **L** | `references/refactor.md`          | Refactor codebase đã có                                                                                |
| **U** | `references/design-process.md`    | Thiết kế từ đầu: brief, việc chính của từng màn, wireframe phương án, dựng                             |
| **W** | `references/tailwind-v4-traps.md` | Bẫy Tailwind v4 khi có CSS cũ                                                                          |
| **P** | `references/styles.md`            | Phong cách thị giác: flat, nổi, glass, gradient, tối. Luật nào được đè, bẫy riêng, **tương phản**      |

**Luôn mở, mọi task:**

| Cần                                                                                                                        | Mở                                                     |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Nguyên tắc chung, phép thử cho UI chưa có mẫu                                                                              | `references/principles.md`                             |
| Ngân sách, nhịp, thang cỡ chữ                                                                                              | `references/budgets.md`                                |
| Bảng màu, font, cách đổi thương hiệu                                                                                       | `references/brand-tokens.md` + `references/tokens.css` |
| Kiểm trước khi báo xong                                                                                                    | `references/checklist.md`                              |
| Luật chủ dự án đã chốt và lý lẽ đã bị bác: mở trước khi chọn màu, mức nặng của nút (đỏ hay trung tính, `primary` hay viền) | `references/locked-rules.md`                           |

**Mở khi dựng đúng khối đó:**

| Cần dựng                                                                                              | Mở                                          |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Card, widget, panel                                                                                   | `references/components/card.md`             |
| Khối nhãn và giá trị của trang chi tiết                                                               | `references/components/description-list.md` |
| Nút                                                                                                   | `references/components/button.md`           |
| Ô nhập, form field                                                                                    | `references/components/input.md`            |
| Ô nhập mã OTP                                                                                         | `references/components/otp-input.md`        |
| Ô nhập số lượng có nút − +                                                                            | `references/components/quantity-input.md`   |
| Tên sửa tại chỗ ở đầu trang (tên dự án, tài liệu)                                                     | `references/components/inline-edit.md`      |
| Đường dẫn (breadcrumb) trên thanh header hoặc trên tên trang                                          | `references/components/breadcrumb.md`       |
| Tiêu đề cột bảng bấm để sắp xếp                                                                       | `references/components/sortable-header.md`  |
| Checkbox, radio, công tắc, select, ô chọn giờ, ô chọn ngày, khoảng ngày, ngày giờ, lựa chọn dạng card | `references/components/choice-controls.md`  |
| Dòng trong danh sách                                                                                  | `references/components/list-row.md`         |
| Dòng thời gian, lịch sử hoạt động                                                                     | `references/components/timeline.md`         |
| Cây thư mục, cây lồng nhau mở đóng được                                                               | `references/components/tree.md`             |
| Accordion, FAQ, mục mở/đóng tại chỗ                                                                   | `references/components/accordion.md`        |
| Khu bình luận, trả lời lồng nhau                                                                      | `references/components/comment-thread.md`   |
| Khung chat với trợ lý AI: tin nhắn hai phía, bước dùng công cụ, gợi ý hỏi tiếp, ô soạn tin            | `references/components/chat.md`             |
| Thanh trượt chọn khoảng số, khoảng giá                                                                | `references/components/range-slider.md`     |
| Ô nhập nhiều tag (email người nhận, nhãn)                                                             | `references/components/tag-input.md`        |
| Danh sách rỗng, đang tải (chữ hoặc khung chờ), lỗi tải                                                | `references/components/empty-state.md`      |
| Thanh thông báo trong trang (thông tin, cần chú ý, lỗi)                                               | `references/components/banner.md`           |
| Chip lọc, chip lọc đang áp dụng (có ×), nút chỉ có icon, thanh tab (4 variant), phân trang            | `references/components/small-controls.md`   |
| Avatar, nhóm avatar chồng nhau                                                                        | `references/components/avatar.md`           |
| Biểu đồ cột, biểu đồ đường, số liệu, thanh tiến độ                                                    | `references/components/charts.md`           |
| Khung kéo thả tệp, danh sách tệp đang tải lên                                                         | `references/components/file-upload.md`      |

**Dựng một trang là RÁP, không phải vẽ lại.** Trên trang có phần tử nào nằm
trong bảng trên thì mở đúng file đó và chép công thức, kể cả khi nó chỉ là một
nút nhỏ ở góc. Không tự nặn biến thể "cho hợp trang này": cùng một badge mà bảng
một kiểu, drawer một kiểu là hai app ghép lại (`D1`, `D2`). Trang cần một phần
tử chưa có file thì theo luồng **"Dựng một thứ chưa có mẫu"** ở cuối
`references/principles.md`: mượn khuôn gần nhất, dựng cả ca biên, probe tự sửa, soi
năm câu bằng mắt, lúc giao nói một dòng _"X chưa có mẫu đã duyệt, mình mượn khuôn của Y"_.

**Code mẫu đã duyệt** (chỉ mở sau khi chốt loại màn hình, luật `S11`):
`references/layouts/app-kanban.html`

---

## 3. Sáu thứ không được quên

Rút gọn từ `references/checklist.md`. Chạy hết checklist đầy đủ trước khi báo xong.

- [ ] Câu 1 của mục 0 đã trả lời chưa, **như một designer** (mặc định), **soi UI**, **dựng lại giữ brand**, **dựng lại theo gu skill**, **refactor**, **dựng luôn** hay **dựng design system trước**. Đề không nói rõ lối khác mà đã dựng thẳng, bỏ qua brief và wireframe, là sai câu 1.
- [ ] Đã grep codebase xem họ dùng Tailwind / shadcn / gì chưa, hay đang tự áp bộ của mình lên.
- [ ] Đã dựng đúng **phương án wireframe đã chọn** chưa (nhánh `U`), hay tự bịa. Việc nhỏ hoặc lối dựng luôn thì đúng bố cục mặc định trong file layout, lúc giao báo một dòng "muốn kiểu khác thì nói".
- [ ] Có section nào tự thêm ngoài đề bài không.
- [ ] **Đã mở trang thật bằng `scripts/probe.mjs` và xem ảnh chụp chưa** (cổng 3), hay trả lời checklist bằng đọc lại code. Trang cuộn ngang ở 375px là hỏng.
- [ ] Đã chạy **mười hai phép thử** trong `references/principles.md` chưa, nhất là với thứ chưa có mẫu.

---

## 4. Thêm luật mới thì theo quy tắc này

Skill này đã có lần **tệ đi vì thêm luật**. Luật viết để chữa một triệu chứng
thường đẻ ra triệu chứng khác ở lần dựng sau.

- Mỗi đợt tối đa **5 luật mới**.
- Mỗi luật mới phải nói rõ nó **thay thế** hay **mâu thuẫn** với luật nào đang có. Đảo một luật cũ thì để lại một khối ⚠️ ghi rõ "luật cũ đã bỏ, đừng hồi sinh", kèm ngày.
- Luật phải kèm **điều kiện áp dụng**. "Trong app thì X, khi refactor thì Y" chứ không phải "luôn luôn X".
- Luật nào chưa từng bắt được lỗi thật sau 3 vòng test thì bỏ.
- **Một luật một chỗ.** Thêm luật vào đúng file của nhóm nó. `SKILL.md` chỉ được trỏ số hiệu.
- **Thêm luật xong thì rà lại file mẫu trong `layouts/` và `components/`** xem chúng có vi phạm luật vừa thêm không. Code mẫu được chép nguyên, nên một lỗi nằm trong đó sẽ đi khắp nơi. Đã xảy ra thật hai lần.
- **Đánh số liền mạch trong nhóm.** Đừng đẻ `15b`, `15c`, `17d` chen vào giữa.
- **Luật chưa qua vòng test nào thì gắn dấu ⚑**, để người dùng biết đang dùng thứ chưa ai thử.
