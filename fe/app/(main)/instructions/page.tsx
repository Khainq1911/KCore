'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Flag,
  ListChecks,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';

const featureGuides = [
  {
    icon: Wallet,
    title: 'Quản lý tài chính',
    description: 'Theo dõi thu chi, tài khoản và thẻ trong cùng một nơi.',
    steps: ['Thêm tài khoản hoặc ví đang sử dụng', 'Ghi lại giao dịch ngay khi phát sinh', 'Xem báo cáo để hiểu thói quen chi tiêu'],
    href: '/transaction',
    action: 'Mở giao dịch',
    color: 'emerald',
  },
  {
    icon: ListChecks,
    title: 'Công việc & kế hoạch',
    description: 'Sắp xếp việc cần làm và những lịch quan trọng trong ngày.',
    steps: ['Tạo công việc với hạn hoàn thành', 'Gắn mức độ ưu tiên phù hợp', 'Kiểm tra lịch để không bỏ lỡ kế hoạch'],
    href: '/tasks',
    action: 'Mở công việc',
    color: 'blue',
  },
  {
    icon: Flag,
    title: 'Mục tiêu cá nhân',
    description: 'Biến mục tiêu lớn thành những bước tiến nhỏ, rõ ràng.',
    steps: ['Đặt số tiền hoặc kết quả mong muốn', 'Theo dõi tiến độ theo từng giao dịch', 'Điều chỉnh kế hoạch khi hoàn cảnh thay đổi'],
    href: '/goal',
    action: 'Mở mục tiêu',
    color: 'violet',
  },
];

const faqs = [
  { question: 'Tôi nên bắt đầu từ đâu?', answer: 'Hãy bắt đầu bằng việc thêm tài khoản đang dùng và ghi lại một vài giao dịch gần đây. Sau đó, bạn có thể tạo ngân sách hoặc mục tiêu đầu tiên.' },
  { question: 'Làm thế nào để thêm một giao dịch?', answer: 'Mở mục Tất cả giao dịch ở thanh bên, chọn Thêm giao dịch, sau đó nhập số tiền, loại giao dịch, danh mục và tài khoản liên quan.' },
  { question: 'Tôi có thể quản lý tài chính cùng người khác không?', answer: 'Có. Tạo một nhóm trong mục Tài chính nhóm, mời thành viên và phân quyền để cùng theo dõi các khoản chi chung.' },
  { question: 'Dữ liệu của tôi có được bảo vệ không?', answer: 'KhaiOS sử dụng phân quyền để kiểm soát quyền truy cập. Bạn có thể xem và điều chỉnh các tùy chọn bảo mật trong phần Cài đặt.' },
];

const colorStyles = {
  emerald: { icon: 'bg-emerald-50 text-emerald-600', line: 'bg-emerald-500', number: 'bg-emerald-100 text-emerald-700' },
  blue: { icon: 'bg-blue-50 text-blue-600', line: 'bg-blue-500', number: 'bg-blue-100 text-blue-700' },
  violet: { icon: 'bg-violet-50 text-violet-600', line: 'bg-violet-500', number: 'bg-violet-100 text-violet-700' },
} as const;

export default function InstructionsPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <main className="min-h-full pb-12">
      <section className="relative overflow-hidden rounded-3xl bg-[#10221a] px-6 py-10 text-white shadow-sm sm:px-10 lg:px-14 lg:py-14">
        <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <div className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
            <BookOpen className="h-4 w-4" /> Trung tâm hướng dẫn
          </div>
          <h1 className="max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">Làm chủ cuộc sống của bạn, từng bước một.</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">KhaiOS giúp bạn nhìn rõ tiền bạc, công việc và mục tiêu trong một không gian gọn gàng. Hãy bắt đầu với ba bước đơn giản dưới đây.</p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
            <a href="#bat-dau" className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-white transition hover:bg-emerald-400">Bắt đầu ngay <ArrowRight className="h-4 w-4" /></a>
            <a href="#tinh-nang" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-slate-200 transition hover:bg-white/10">Khám phá tính năng</a>
          </div>
        </div>
      </section>

      <section id="bat-dau" className="mt-10 scroll-mt-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600">Khởi động nhanh</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Ba bước để bắt đầu</h2></div>
          <span className="hidden text-sm text-slate-400 sm:block">Chỉ mất khoảng 5 phút</span>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['01', 'Thiết lập không gian', 'Thêm tài khoản, thẻ và các danh mục bạn thường dùng.'],
            ['02', 'Ghi nhận hoạt động', 'Bắt đầu nhập giao dịch và công việc để có dữ liệu thực tế.'],
            ['03', 'Theo dõi tiến bộ', 'Xem tổng quan, đặt mục tiêu và điều chỉnh kế hoạch mỗi tuần.'],
          ].map(([number, title, text]) => <div key={number} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><span className="text-3xl font-black text-emerald-500/30">{number}</span><h3 className="mt-3 font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{text}</p></div>)}
        </div>
      </section>

      <section id="tinh-nang" className="mt-12 scroll-mt-6">
        <div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600">Các khu vực chính</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Mọi thứ bạn cần để sống chủ động hơn</h2></div>
        <div className="grid gap-5 lg:grid-cols-3">
          {featureGuides.map((guide) => { const styles = colorStyles[guide.color as keyof typeof colorStyles]; const Icon = guide.icon; return <article key={guide.title} className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${styles.icon}`}><Icon className="h-5 w-5" /></div><h3 className="text-lg font-bold text-slate-900">{guide.title}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{guide.description}</p><div className="my-5 space-y-3">{guide.steps.map((step, index) => <div key={step} className="flex items-start gap-3 text-sm text-slate-600"><span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${styles.number}`}>{index + 1}</span><span>{step}</span></div>)}</div><Link href={guide.href} className="mt-auto inline-flex items-center gap-2 text-sm font-bold text-emerald-600 transition hover:text-emerald-700">{guide.action}<ArrowRight className="h-4 w-4" /></Link></article>; })}
        </div>
      </section>

      <section className="mt-12 grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-6 sm:p-8"><div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-emerald-700"><Sparkles className="h-5 w-5" /><span className="text-xs font-bold uppercase tracking-[0.14em]">Mẹo nhỏ</span></div><h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">Một thói quen tốt mỗi ngày</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">Dành hai phút cuối ngày để cập nhật giao dịch và đánh dấu công việc đã hoàn thành. Dữ liệu đều đặn sẽ giúp bảng tổng quan phản ánh đúng cuộc sống của bạn.</p></div><BarChart3 className="hidden h-14 w-14 text-emerald-200 sm:block" /></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{['Cập nhật giao dịch', 'Kiểm tra công việc', 'Xem lại mục tiêu'].map((item) => <div key={item} className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-3 text-xs font-semibold text-slate-700"><Check className="h-4 w-4 text-emerald-500" />{item}</div>)}</div></div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80"><div className="flex items-center gap-2 text-slate-900"><CircleHelp className="h-5 w-5 text-emerald-600" /><h2 className="text-lg font-bold">Cần hỗ trợ nhanh?</h2></div><p className="mt-3 text-sm leading-6 text-slate-500">Dùng thanh tìm kiếm ở đầu trang hoặc xem các câu trả lời thường gặp bên dưới.</p><div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-400"><Search className="h-4 w-4" />Tìm trong hướng dẫn</div></div>
      </section>

      <section className="mt-12 max-w-3xl"><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600">Giải đáp</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Câu hỏi thường gặp</h2></div><div className="divide-y divide-slate-200 rounded-2xl border border-slate-200/80 bg-white px-5 shadow-sm">{faqs.map((faq, index) => <div key={faq.question}><button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)} className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-semibold text-slate-800"><span>{faq.question}</span><ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${openFaq === index ? 'rotate-180' : ''}`} /></button>{openFaq === index && <p className="-mt-2 pb-5 pr-8 text-sm leading-6 text-slate-500">{faq.answer}</p>}</div>)}</div></section>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl bg-slate-900 px-6 py-6 text-white sm:flex-row sm:items-center sm:px-8"><div><p className="text-lg font-bold">Sẵn sàng bắt đầu chưa?</p><p className="mt-1 text-sm text-slate-400">Quay lại bảng tổng quan để xem toàn cảnh cuộc sống của bạn.</p></div><Link href="/dashboard" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-emerald-50">Về tổng quan <ArrowRight className="h-4 w-4" /></Link></div>
    </main>
  );
}
