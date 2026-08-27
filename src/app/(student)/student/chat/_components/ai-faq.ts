// app/(student)/chat/_components/ai-faq.ts

export interface FaqItem {
  questionEn: string;
  questionVi: string;
  answerEn: string;
  answerVi: string;
  category: 'transfer' | 'maintenance' | 'documents' | 'policy' | 'event';
}

export const faqDatabase: FaqItem[] = [
  {
    questionEn: "How do I request a room transfer?",
    questionVi: "Làm thế nào để xin đổi phòng?",
    answerEn: "Go to Requests → New Request → Room Transfer (or click Request Transfer in My Room). Fill in your reason and management will review within 3-5 business days.",
    answerVi: "Bạn truy cập mục Phiếu yêu cầu → Tạo yêu cầu mới → Đổi phòng (hoặc bấm Yêu cầu đổi phòng ở trang Phòng của tôi). Điền lý do và Ban quản lý sẽ duyệt trong 3-5 ngày làm việc.",
    category: "transfer",
  },
  {
    questionEn: "How do I report an internet issue?",
    questionVi: "Làm thế nào để báo sự cố Internet/Wifi?",
    answerEn: "Go to Requests → New Request → Maintenance. Select Equipment/Internet, describe the issue, and IT staff will respond within 24 hours.",
    answerVi: "Bạn vào mục Phiếu yêu cầu → Tạo yêu cầu mới → Bảo trì. Chọn sự cố Wifi/Internet, mô tả chi tiết và kỹ thuật viên sẽ kiểm tra trong 24h.",
    category: "maintenance",
  },
  {
    questionEn: "What documents are required for residence?",
    questionVi: "Hồ sơ cư trú cần những giấy tờ gì?",
    answerEn: "Required documents include: Citizen ID (CCCD), Temporary Residence Form, and Student Card. Upload clear files under My Room → Residence Agreement.",
    answerVi: "Hồ sơ bắt buộc bao gồm: Căn cước công dân (CCCD), Thẻ sinh viên và Giấy đăng ký tạm trú. Bạn tải lên tại trang Phòng của tôi → Hợp đồng cư trú.",
    category: "documents",
  },
  {
    questionEn: "When are the dormitory quiet hours?",
    questionVi: "Khung giờ giữ yên tĩnh ký túc xá là khi nào?",
    answerEn: "Quiet hours are from 10:00 PM to 6:00 AM daily. During exam period, quiet hours start earlier at 9:00 PM.",
    answerVi: "Giờ yên tĩnh chung áp dụng từ 22:00 đến 06:00 sáng hôm sau. Trong mùa thi, giờ yên tĩnh áp dụng từ 21:00.",
    category: "policy",
  },
  {
    questionEn: "How do I report a maintenance issue or broken facility?",
    questionVi: "Làm sao để báo hư hỏng điện, nước, nội thất?",
    answerEn: "Go to Requests → New Request → Maintenance. Pick the category (Electrical, Plumbing, Furniture) and describe the defect.",
    answerVi: "Bạn vào Phiếu yêu cầu → Tạo yêu cầu mới → Chọn Bảo trì (Điện, Nước, Thiết bị), ghi chi tiết vị trí hỏng hóc để ban quản lý sửa chữa.",
    category: "maintenance",
  },
  {
    questionEn: "My Air Conditioner is not working",
    questionVi: "Máy lạnh trong phòng không hoạt động / bị chảy nước",
    answerEn: "Create a maintenance request under Maintenance → Equipment. Our technician team will inspect and service within 24 hours.",
    answerVi: "Hãy tạo phiếu yêu cầu bảo trì chọn mục Thiết bị. Đội bảo trì ký túc xá sẽ tiếp nhận và xử lý trong vòng 24 giờ.",
    category: "maintenance",
  },
  {
    questionEn: "How do I pay monthly room and utility bills?",
    questionVi: "Làm thế nào để thanh toán hóa đơn tiền phòng & điện nước?",
    answerEn: "Go to My Room → Payment History to view your monthly invoice details and pay online or via bank transfer.",
    answerVi: "Bạn truy cập trang Phòng của tôi → Lịch sử thanh toán để xem chi tiết hóa đơn hàng tháng và thực hiện thanh toán online.",
    category: "policy",
  },
];

export const getLocalizedFaqs = (lang: string) => {
  const isVi = lang === 'vi';
  return faqDatabase.map(item => ({
    question: isVi ? item.questionVi : item.questionEn,
    answer: isVi ? item.answerVi : item.answerEn,
    category: item.category,
  }));
};

export const findAnswer = (question: string, lang: string = 'vi'): string | null => {
  const lowerQuestion = question.toLowerCase();
  const isVi = lang === 'vi';

  const matched = faqDatabase.find(item => {
    const qEn = item.questionEn.toLowerCase();
    const qVi = item.questionVi.toLowerCase();
    return lowerQuestion.includes(qEn) || qEn.includes(lowerQuestion) ||
           lowerQuestion.includes(qVi) || qVi.includes(lowerQuestion);
  });

  if (!matched) return null;
  return isVi ? matched.answerVi : matched.answerEn;
};

export const getAiResponse = async (question: string, lang: string = 'vi'): Promise<string> => {
  await new Promise(resolve => setTimeout(resolve, 600));

  const faqAnswer = findAnswer(question, lang);
  if (faqAnswer) return faqAnswer;

  return lang === 'vi'
    ? `Cảm ơn câu hỏi của bạn. Hệ thống đã ghi nhận thắc mắc: "${question}". Ban quản lý cư xá sẽ xem xét và phản hồi cho bạn trong vòng 24 giờ. Bạn cũng có thể gửi yêu cầu chính thức ở mục Phiếu yêu cầu.`
    : `Thank you for your question. I've noted your inquiry: "${question}". Residence staff will review and get back to you within 24 hours. You can also submit a formal ticket in the Requests section.`;
};