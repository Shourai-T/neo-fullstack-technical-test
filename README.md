# NEO Full-Stack Technical Test — Submission

**Author:** Nguyễn Anh Tuấn  
**Role:** Full-Stack Developer (candidate)  
**Date:** 2025-08-14 (+07:00)

This repository contains my deliverables for all parts of the NEO technical test: system design, debugging analysis, API integration, production hardening, and ethical considerations.

---

## Part 1 — System Design

Hệ thống gồm: Scheduler/Calendar Sync → Joiner Bot (headless browser/WebRTC) → Capture & Diarization (lọc người cần thu) → Streaming (Kafka/NATS) → Transcription + AI Detection → Storage (object store + DB) → API & Portal, kèm Observability và Security/Vault.

Top 8 điểm lỗi: lệch múi giờ, chặn auth/captcha, lỗi thiết bị audio/WebRTC, diarization gán nhầm người nói, nghẽn/broker outage, rate limit/timeouts, lưu trữ eventual consistency/ghi đè, secrets/permission thay đổi.

3 quan ngại lớn: pháp lý & consent khi thu âm, độ tin cậy dưới rate limit/sự cố, độ chính xác xác định người cần thu.

## Part 2 — Debug the Integration

Xem file: `src/part2_audio_processor.ts` và `tests/part2_audio_processor.test.ts`

## Part 3 — API Integration Challenge

Xem file: `src/part3_pipeline.ts` và `src/utils/rateLimiter.ts`

## Part 4 — Production Readiness

Xem file: `src/part4_interview_recorder.ts`

## Part 5 — Ethical Considerations

Quan ngại: consent & quyền riêng tư, thiên lệch/bias khi gắn nhãn cảm xúc “tiêu cực”, rủi ro false positive ở “suspicious behaviour”, mục đích sử dụng & minh bạch, lưu trữ & truy cập.

Biện pháp: opt-in rõ ràng, chỉ báo đang thu âm, data minimization, xóa/ẩn thông tin nhạy cảm, RBAC, SLA review (human-in-the-loop) trước khi hành động, DPA & chính sách retention, kiểm toán & ghi vết.
