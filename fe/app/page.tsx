"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "motion/react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ArrowRightOutlined, CalendarOutlined, CheckCircleFilled, CheckOutlined, ClockCircleOutlined, LockOutlined, PlayCircleFilled, RiseOutlined, SafetyCertificateOutlined, WalletOutlined } from "@ant-design/icons";
import { Button, Card, Col, Divider, Form, Input, Modal, Progress, Row, Space, Tag, Typography, message } from "antd";
import { useAuth } from "@/components/provider/AuthProvider";
import { apiService } from "@/lib/api";
import { AuthResult } from '@/lib/auth-api';
import { MFALoginModal } from '@/components/auth/MFALoginModal';
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

const tasks = [
  { title: "Cập nhật các khoản chi trong ngày", meta: "Xong", done: true },
  { title: "Họp đồng bộ nhóm", meta: "11:30", done: false },
  { title: "Hoàn thành báo cáo tuần", meta: "Tiếp theo", done: false },
];
const news = [
  { eyebrow: "AI / 4 PHÚT", title: "AI đang thay đổi cách mỗi người tổ chức công việc hằng ngày.", color: "#dff3e7" },
  { eyebrow: "CÔNG NGHỆ / MỚI NHẤT", title: "Những xu hướng công nghệ đáng chú ý trong tuần này.", color: "#e5edff" },
  { eyebrow: "LỐI SỐNG SỐ", title: "Công cụ số giúp quản lý cuộc sống gọn gàng hơn.", color: "#fff0df" },
];
const ease = [0.22, 1, 0.36, 1] as const;

export default function Home() {
  const [activeNews, setActiveNews] = useState(0);
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [pointerPosition, setPointerPosition] = useState({ x: 50, y: 50 });
  const [pointerActive, setPointerActive] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  const [form] = Form.useForm();
  const { login } = useAuth();
  const router = useRouter();
  const pointerX = useSpring(useMotionValue(0), { stiffness: 110, damping: 20, mass: 0.55 });
  const pointerY = useSpring(useMotionValue(0), { stiffness: 110, damping: 20, mass: 0.55 });
  const [mfaChallenge, setMfaChallenge] = useState<{ token: string; expiresIn: number } | null>(null);
  const completeAuth = (data: AuthResult) => {
    loginMutation.reset(); googleLoginMutation.reset();
    form.resetFields();
    if (data.mfa_required) { setMfaChallenge({ token: data.challenge_token, expiresIn: data.expires_in }); setAuthMode(null); return; }
    setMfaChallenge(null); login(data.token); router.push('/dashboard');
  };
  const loginMutation = useMutation({
    mutationFn: (values: { email: string; password: string }) => apiService.login(values.email, values.password),
    onSuccess: (res) => completeAuth(res.data),
    onError: (error: Error) => {
      messageApi.error(error.message || "Có lỗi xảy ra trong quá trình đăng nhập");
    },
  });
  const registerMutation = useMutation({
    mutationFn: (values: { name: string; email: string; password: string }) => apiService.register(values.name, values.email, values.password),
    onSuccess: () => { setAuthMode("login"); form.resetFields(); messageApi.success("Đăng ký thành công. Hãy đăng nhập để bắt đầu."); },
    onError: (error: Error) => { messageApi.error(error.message || "Có lỗi xảy ra trong quá trình đăng ký"); },
  });
  const googleLoginMutation = useMutation({
    mutationFn: (credential: string) => apiService.googleLogin(credential),
    onSuccess: (res) => completeAuth(res.data),
    onError: (error: Error) => { messageApi.error(error.message || "Đăng nhập Google thất bại"); },
  });

  useEffect(() => {
    const timer = window.setInterval(() => setActiveNews((current) => (current + 1) % news.length), 5000);
    return () => window.clearInterval(timer);
  }, []);

  const openAuth = (mode: "login" | "signup") => { form.resetFields(); loginMutation.reset(); registerMutation.reset(); googleLoginMutation.reset(); setAuthMode(mode); };
  const submitAuth = (values: { email: string; password: string; name?: string }) => {
    if (authMode === "login") { loginMutation.mutate(values); return; }
    registerMutation.mutate({ name: values.name || "", email: values.email, password: values.password });
  };
  const handleGoogleCredential = useCallback((credential: string) => googleLoginMutation.mutate(credential), [googleLoginMutation]);
  const updatePointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    pointerX.set(x * 2 - 1);
    pointerY.set(y * 2 - 1);
    setPointerPosition({ x: x * 100, y: y * 100 });
    setPointerActive(true);
  };
  const resetPointer = () => { pointerX.set(0); pointerY.set(0); setPointerPosition({ x: 50, y: 50 }); setPointerActive(false); };

  return (
    <main className="home-page">
      {contextHolder}<div className="home-glow home-glow-one" /><div className="home-glow home-glow-two" />
      <motion.nav className="home-nav" initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease }}>
        <a className="home-brand" href="#top"><span>K</span> Digital Life<i>.</i></a>
        <div className="home-nav-actions"><Button className="home-nav-login" type="text" onClick={() => openAuth("login")}>Đăng nhập</Button><Button className="home-nav-signup" type="primary" onClick={() => openAuth("signup")}>Dùng miễn phí <ArrowRightOutlined /></Button></div>
      </motion.nav>

      <section className="home-hero" id="top">
        <motion.div className="hero-copy-new" initial={{ opacity: 0, x: -28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.1, ease }}>
          <Tag color="green" icon={<SafetyCertificateOutlined />}>TRỢ LÝ CUỘC SỐNG CÁ NHÂN</Tag>
          <Typography.Title>Chạm vào nhịp sống<br /><span>cân bằng hơn.</span></Typography.Title>
          <Typography.Paragraph>Quản lý tài chính, thời gian, công việc và lịch cá nhân trong một không gian đồng bộ, dễ theo dõi.</Typography.Paragraph>
          <Space size="middle" wrap><Button type="primary" size="large" onClick={() => openAuth("signup")}>Bắt đầu quản lý <ArrowRightOutlined /></Button><Button type="text" size="large" icon={<PlayCircleFilled />} href="#overview">Khám phá cách hoạt động</Button></Space>
          <div className="trust-row"><CheckCircleFilled /> Thiết kế cho những ngày bận rộn <span>•</span> Không cần thẻ tín dụng</div>
        </motion.div>

        <motion.div className="home-dashboard-preview" onPointerMove={updatePointer} onPointerLeave={resetPointer} initial={{ opacity: 0, scale: 0.92, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.25, ease }}>
          <motion.div className="preview-sheen" animate={{ left: `${pointerPosition.x}%`, top: `${pointerPosition.y}%`, opacity: pointerActive ? 1 : 0 }} transition={{ type: "spring", stiffness: 85, damping: 22 }} />
          <motion.div className="pointer-aura" animate={{ left: `${pointerPosition.x}%`, top: `${pointerPosition.y}%`, opacity: pointerActive ? 1 : 0 }} transition={{ type: "spring", stiffness: 120, damping: 24 }}><i /><i /></motion.div>
          <motion.div className="preview-orbit" animate={{ rotate: 360 }} transition={{ duration: 32, repeat: Infinity, ease: "linear" }} />
          <Card className="preview-main-card" variant="borderless">
            <div className="preview-header"><span><i /> TRUNG TÂM HÔM NAY</span><span>09 THG 9 <ArrowRightOutlined /></span></div>
            <Typography.Title level={3}>Một ngày rõ ràng<br /><span>bắt đầu từ đây.</span></Typography.Title>
            <Row gutter={[12, 12]}>
              <Col span={12}><div className="metric-box"><WalletOutlined /><small>NGÂN SÁCH THÁNG</small><strong>3.840.000đ</strong><Progress percent={72} showInfo={false} strokeColor="#16a34a" /></div></Col>
              <Col span={12}><div className="metric-box"><ClockCircleOutlined /><small>TẬP TRUNG HÔM NAY</small><strong>4g 18p</strong><Progress percent={61} showInfo={false} strokeColor="#4f7cff" /></div></Col>
              <Col span={12}><div className="metric-box"><CheckOutlined /><small>CÔNG VIỆC</small><strong>8 việc cần làm</strong><Progress percent={48} showInfo={false} strokeColor="#f59e0b" /></div></Col>
              <Col span={12}><div className="metric-box"><CalendarOutlined /><small>LỊCH TIẾP THEO</small><strong>10:30</strong><Progress percent={84} showInfo={false} strokeColor="#0ea5a4" /></div></Col>
            </Row>
          </Card>
          <motion.div className="floating-preview-card floating-balance" animate={{ y: [0, -7, 0] }} transition={{ duration: 5.6, repeat: Infinity, ease: [0.45, 0, 0.55, 1] }}><RiseOutlined /><span>SỐ DƯ HIỆN TẠI<strong>24.892.000đ</strong></span><b>+4,2%</b></motion.div>
          <motion.div className="floating-preview-card floating-focus" animate={{ y: [0, 8, 0] }} transition={{ duration: 6.4, repeat: Infinity, ease: [0.45, 0, 0.55, 1], delay: 0.4 }}><span className="focus-number">78%</span><span>TẬP TRUNG HÔM NAY<strong>6g 14p</strong></span></motion.div>
        </motion.div>
      </section>

      <section className="home-overview" id="overview"><div className="section-kicker">HÔM NAY / TỔNG QUAN</div><Typography.Title level={2}>Mọi thứ quan trọng,<br /><span>ở đúng nơi bạn cần.</span></Typography.Title>
        <Row gutter={[18, 18]} className="overview-grid">
          <Col xs={24} md={12}><Card className="overview-card" variant="borderless" title={<><CheckCircleFilled /> Giữ vững nhịp độ</>} extra={<Button type="link" href="#tasks">Xem tất cả →</Button>}><div className="overview-task-list">{tasks.map((task) => <div className="overview-task-item" key={task.title}><span className={`task-dot ${task.done ? "done" : ""}`}>{task.done && <CheckOutlined />}</span><span className={task.done ? "task-complete" : ""}>{task.title}</span><Tag>{task.meta}</Tag></div>)}</div><Progress percent={60} strokeColor="#16a34a" format={() => "3 trên 5 đã hoàn thành"} /></Card></Col>
          <Col xs={24} md={12}><Card className="overview-card timeline-card" variant="borderless" title={<><CalendarOutlined /> Ngày của bạn đang diễn ra</>} extra={<Tag color="green">HIỆN TẠI</Tag>}><div className="timeline-new"><div><small>09:30</small><span>Rà soát buổi sáng</span></div><div className="active"><small>10:30</small><span>Họp đồng bộ nhóm</span></div><div><small>13:00</small><span>Làm việc tập trung</span></div></div></Card></Col>
        </Row>
      </section>

      <section className="home-news"><div><div className="section-kicker">CẬP NHẬT CÔNG NGHỆ</div><Typography.Title level={2}>Đáng để bạn<br /><span>theo dõi.</span></Typography.Title></div><div className="news-slider"><AnimatePresence mode="wait"><motion.div key={activeNews} className="news-slide" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.35 }}><div className="news-art" style={{ background: news[activeNews].color }}><span>{activeNews === 0 ? "✦" : activeNews === 1 ? "◒" : "○"}</span></div><div><div className="section-kicker">{news[activeNews].eyebrow}</div><Typography.Title level={3}>{news[activeNews].title}</Typography.Title><Button type="link" href="#top">Đọc thêm <ArrowRightOutlined /></Button></div></motion.div></AnimatePresence><div className="news-controls"><Button type="text" onClick={() => setActiveNews((activeNews + news.length - 1) % news.length)}>←</Button><span>0{activeNews + 1} / 03</span><Button type="text" onClick={() => setActiveNews((activeNews + 1) % news.length)}>→</Button></div></div></section>
      <footer className="home-footer"><a className="home-brand" href="#top"><span>K</span> Digital Life<i>.</i></a><span>Không gian rõ ràng hơn cho một ngày tốt hơn.</span></footer>

      {mfaChallenge && <MFALoginModal key={mfaChallenge.token} challenge={mfaChallenge} onCancel={() => setMfaChallenge(null)} onSuccess={completeAuth} />}
      <Modal open={authMode !== null} onCancel={() => { form.resetFields(); setAuthMode(null); }} closable={!loginMutation.isPending && !googleLoginMutation.isPending} maskClosable={!loginMutation.isPending && !googleLoginMutation.isPending} keyboard={!loginMutation.isPending && !googleLoginMutation.isPending} footer={null} centered destroyOnHidden width={440} className="auth-modal-new" title={authMode === "login" ? "Đăng nhập" : "Tạo tài khoản"}>
        <Form form={form} layout="vertical" onFinish={submitAuth} requiredMark={false}>
          {authMode === "signup" && <Form.Item name="name" label="Họ và tên" rules={[{ required: true, message: "Vui lòng nhập họ và tên" }]}><Input size="middle" autoComplete="name" /></Form.Item>}
          <Form.Item name="email" label="Địa chỉ email" rules={[{ required: true, type: "email", message: "Vui lòng nhập email hợp lệ" }]}><Input size="middle" type="email" autoComplete="email" prefix={<SafetyCertificateOutlined />} /></Form.Item>
          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, min: 6, message: "Mật khẩu tối thiểu 6 ký tự" }]}><Input.Password size="middle" autoComplete={authMode === "login" ? "current-password" : "new-password"} prefix={<LockOutlined />} /></Form.Item>
          <Button type="primary" htmlType="submit" size="middle" block loading={loginMutation.isPending || registerMutation.isPending}>{authMode === "login" ? "Đăng nhập" : "Tạo tài khoản"} <ArrowRightOutlined /></Button>
        </Form>
        {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && <><Divider plain>hoặc tiếp tục với</Divider><GoogleSignInButton onCredential={handleGoogleCredential} /></>}
        <div className="auth-modal-switch"><span>{authMode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}</span><Button type="link" onClick={() => openAuth(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "Đăng ký miễn phí" : "Đăng nhập"}</Button></div>
      </Modal>
    </main>
  );
}
