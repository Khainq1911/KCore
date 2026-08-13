"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { apiService } from "@/lib/api";
import { useRouter } from "next/navigation";

const tasks = ["Cập nhật các khoản chi trong ngày", "Họp nhóm — 11:30", "Tập trung hoàn thành báo cáo tuần"];
const news = ["AI đang thay đổi cách mỗi người tổ chức công việc hằng ngày.", "Những xu hướng công nghệ đáng chú ý trong tuần này.", "Công cụ số giúp quản lý cuộc sống gọn gàng hơn."];

export default function Home() {
  const [active, setActive] = useState(0);
  const [notice, setNotice] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === "login") {
      setError("");
      setLoading(true);
      try {
        const res = await apiService.login(email, password);
        login(res.data.token);
        router.push("/dashboard");
      } catch (err: any) {
        setError(err.message || "Có lỗi xảy ra trong quá trình đăng nhập");
      } finally {
        setLoading(false);
      }
    } else {
      setAuthMode(null);
      setNotice(true);
    }
  };

  useEffect(() => {
    const cycle = window.setInterval(() => setActive((n) => (n + 1) % news.length), 4400);
    return () => window.clearInterval(cycle);
  }, []);

  const track = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  return (
    <main className="khaios" onMouseMove={track}>
      <div className="aurora aurora-one" /><div className="aurora aurora-two" /><div className="grain" />
      <div className="particles" aria-hidden="true">{Array.from({ length: 25 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</div>
      <nav>
        <div className="brand"><span className="brand-mark">K</span>Digital Life<span className="dot">.</span></div>
        <div className="auth-actions"><button type="button" className="login-link" aria-haspopup="dialog" onClick={() => setAuthMode("login")}>Đăng nhập</button><button type="button" className="signup-link" aria-haspopup="dialog" onClick={() => setAuthMode("signup")}>Dùng miễn phí <span>↗</span></button></div>
      </nav>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> TRỢ LÝ CUỘC SỐNG CÁ NHÂN</div>
          <h1>Làm chủ<br /><em>mỗi ngày của bạn.</em></h1>
          <p>Quản lý tài chính, thời gian, công việc và lịch cá nhân trong một không gian đồng bộ, dễ theo dõi.</p>
          <div className="hero-actions"><button className="primary" onClick={() => setNotice(true)}>Bắt đầu quản lý <span>↗</span></button><button className="play" onClick={() => setNotice(true)}><span>▶</span> Khám phá cách hoạt động</button></div>
        </div>

        <div className="scene" id="orbit">
          <div className="scene-glow" /><div className="orb orb-a" /><div className="orb orb-b" />
          <article className="float-card finance-card"><div className="card-top"><span className="muted">SỐ DƯ HIỆN TẠI</span><span className="trend">↗ 4,2%</span></div><strong>24.892<span>.000đ</span></strong><div className="chart"><svg viewBox="0 0 260 72" preserveAspectRatio="none"><path className="chart-fill" d="M0,63 C18,52 28,58 43,42 S70,51 86,36 S107,42 125,27 S145,38 161,21 S191,32 207,15 S237,19 260,4 L260,72 L0,72Z"/><path d="M0,63 C18,52 28,58 43,42 S70,51 86,36 S107,42 125,27 S145,38 161,21 S191,32 207,15 S237,19 260,4" /></svg></div><small>↑ 3.112.000đ trong tháng này</small></article>
          <article className="float-card focus-card"><div className="focus-ring"><span>78<small>%</small></span></div><div><span className="muted">TẬP TRUNG HÔM NAY</span><b>6g 14p</b><small>Khung giờ làm việc sâu</small></div></article>
          <article className="float-card calendar-card"><div className="calendar-head"><span>THỨ SÁU</span><b>08</b><i>THG 9</i></div><div><strong>Họp đồng bộ nhóm</strong><small>10:30 — Phòng họp 2</small><div className="attendees"><span>J</span><span>A</span><span>M</span><span>+2</span></div></div></article>
          <article className="float-card pulse-card"><span className="pulse-icon">✦</span><div><span className="muted">TỔNG QUAN HÔM NAY</span><b>Mọi việc đang đúng tiến độ</b></div><i className="status" /></article>
          <article className="life-hub"><div className="hub-header"><span className="hub-pulse" /> TRUNG TÂM HÔM NAY <b>⋮</b></div><div className="hub-grid"><div><span>NGÂN SÁCH THÁNG</span><strong>3.840.000đ <i>còn lại</i></strong><em><b style={{ width: "72%" }} /></em></div><div><span>THỜI GIAN TẬP TRUNG</span><strong>4g 18p <i>hôm nay</i></strong><em className="blue"><b style={{ width: "61%" }} /></em></div><div><span>CÔNG VIỆC</span><strong>8 <i>việc cần làm</i></strong><em className="peach"><b style={{ width: "48%" }} /></em></div><div><span>LỊCH TIẾP THEO</span><strong>10:30 <i>Họp nhóm</i></strong><em className="mint"><b style={{ width: "84%" }} /></em></div></div><div className="hub-footer"><span>Cân bằng ngày của bạn</span><b>78% đúng kế hoạch <i>↗</i></b></div></article>
        </div>
      </section>

      <section className="lower-grid" id="flow">
        <article className="glass task-panel"><div className="section-heading"><div><span className="eyebrow"><i /> HÔM NAY / CÔNG VIỆC</span><h2>Giữ vững nhịp độ</h2></div><button>Xem tất cả <span>→</span></button></div><div className="task-list">{tasks.map((task, i) => <button className="task" key={task} onClick={() => setNotice(true)}><span className={`check c${i}`}>{i === 0 ? "✓" : ""}</span><span>{task}</span><i>{i === 0 ? "XONG" : i === 1 ? "11:30" : "TIẾP THEO"}</i></button>)}</div><div className="progress-row"><div><span>Mục tiêu trong ngày</span><b>3 trên 5 đã hoàn thành</b></div><div className="progress"><i /></div></div></article>
        <article className="glass timeline-panel"><div className="section-heading"><div><span className="eyebrow"><i /> LỊCH TRONG NGÀY</span><h2>Ngày của bạn đang diễn ra</h2></div><span className="now">HIỆN TẠI</span></div><div className="timeline"><div className="time-line" /><div className="timeline-event t1"><small>09:30</small><span>Rà soát buổi sáng</span></div><div className="timeline-event t2"><small>10:30</small><span>Họp đồng bộ nhóm</span></div><div className="timeline-event t3"><small>13:00</small><span>Làm việc tập trung</span></div></div></article>
      </section>

      <section className="signals" id="signals"><div className="signal-title"><span className="eyebrow"><i /> CẬP NHẬT CÔNG NGHỆ</span><h2>Đáng để bạn theo dõi.</h2></div><div className="news-window"><div className="news-track" style={{ transform: `translateX(-${active * 33.333}%)` }}>{news.map((item, i) => <article key={item} className="news-card"><span className="news-number">0{i + 1}</span><div className={`news-art art-${i}`}><span>{i === 0 ? "✦" : i === 1 ? "◒" : "○"}</span></div><div><small>{i === 0 ? "AI / 4 PHÚT" : i === 1 ? "CÔNG NGHỆ / MỚI NHẤT" : "LỐI SỐNG SỐ"}</small><h3>{item}</h3><a href="#top">Đọc thêm <b>→</b></a></div></article>)}</div></div><div className="signal-footer"><div className="ticker"><span>● MỚI</span> AI <b>Cập nhật hằng ngày</b> <i>Xu hướng</i> <em>—</em> CÔNG NGHỆ <b>Được chọn lọc</b> <i>Hữu ích</i></div><div className="pager"><button onClick={() => setActive((active + 2) % 3)}>←</button><span>0{active + 1} / 03</span><button onClick={() => setActive((active + 1) % 3)}>→</button></div></div></section>
      {notice && <button className="toast" onClick={() => setNotice(false)}><span>✦</span><div><b>Sẵn sàng bắt đầu</b><small>Không gian quản lý cá nhân của bạn đã sẵn sàng.</small></div><i>×</i></button>}
      {authMode && <div className="modal-backdrop" role="presentation" onMouseDown={() => setAuthMode(null)}><section className="auth-modal" role="dialog" aria-modal="true" aria-label={authMode === "login" ? "Đăng nhập KhaiOS" : "Tạo tài khoản KhaiOS"} onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={() => setAuthMode(null)} aria-label="Đóng">×</button><div className="modal-orb" /><div className="modal-brand"><span className="brand-mark">K</span> KhaiOS<span className="dot">.</span></div>
        <div className="modal-heading"><span className="eyebrow"><i /> {authMode === "login" ? "CHÀO MỪNG TRỞ LẠI" : "BẮT ĐẦU HÀNH TRÌNH"}</span><h2>{authMode === "login" ? <>Cuộc sống của bạn,<br /><em>đúng nhịp.</em></> : <>Quản lý cuộc sống<br /><em>nhẹ nhàng hơn.</em></>}</h2><p>{authMode === "login" ? "Đăng nhập để tiếp tục những gì bạn đang thực hiện." : "Bắt đầu với góc nhìn rõ ràng hơn về thời gian, tài chính và công việc."}</p></div>
        <form onSubmit={handleAuthSubmit}><button className="google-button" type="button"><b>G</b> Tiếp tục với Google</button><div className="form-divider"><span>hoặc tiếp tục bằng email</span></div>{error && <div className="auth-error" style={{color: '#ef4444', fontSize: '0.875rem', marginBottom: '1rem', textAlign: 'center'}}>{error}</div>}{authMode === "signup" && <label>Họ và tên<input required placeholder="Nguyễn Minh Anh" autoComplete="name" /></label>}<label>Địa chỉ email<input required type="email" placeholder="ban@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><label>Mật khẩu<div className="password-field"><input required type={showPassword ? "text" : "password"} placeholder="••••••••" autoComplete={authMode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Ẩn" : "Hiện"}</button></div></label>{authMode === "login" ? <a className="forgot" href="#top">Quên mật khẩu?</a> : <p className="terms">Khi tạo tài khoản, bạn đồng ý với <a href="#top">Điều khoản</a> và <a href="#top">Chính sách bảo mật</a>.</p>}<button className="auth-submit" type="submit" disabled={loading}>{authMode === "login" ? (loading ? "Đang xử lý..." : "Vào KhaiOS") : "Tạo không gian của bạn"}<span>→</span></button></form><p className="switch-auth">{authMode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}<button onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setError(""); }}>{authMode === "login" ? " Dùng miễn phí" : " Đăng nhập"}</button></p>
      </section></div>}
    </main>
  );
}
