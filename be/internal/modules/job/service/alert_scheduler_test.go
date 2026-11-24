package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
	"personal-life/internal/models"
	jobDomain "personal-life/internal/modules/job/domain"
	"personal-life/internal/shared/mail"
)

type alertRepo struct {
	jobDomain.Repository
	job    models.Job
	marks  int
	checks int
	cancel context.CancelFunc
}

func (r *alertRepo) GetDueAlerts(ctx context.Context, now time.Time) ([]models.Job, error) {
	r.checks++
	if r.cancel != nil {
		r.cancel()
	}
	if r.job.AlertSentAt != nil {
		return nil, nil
	}
	return []models.Job{r.job}, nil
}

func (r *alertRepo) MarkAlertSent(ctx context.Context, id uuid.UUID, now time.Time) error {
	r.marks++
	r.job.AlertSentAt = &now
	return nil
}

type alertSender struct {
	emails []mail.Email
	err    error
}

func (s *alertSender) Send(ctx context.Context, email mail.Email) error {
	s.emails = append(s.emails, email)
	return s.err
}

func TestReminderTimeAndRetry(t *testing.T) {
	for _, offset := range []int{0, 7 * 3600} {
		t.Run(time.FixedZone("test", offset).String(), func(t *testing.T) {
			start := time.Date(2026, 11, 24, 2, 0, 0, 0, time.UTC).In(time.FixedZone("test", offset))
			now := start.Add(-15 * time.Minute)
			repo := &alertRepo{job: models.Job{ID: uuid.New(), Name: "Meeting", StartTime: start, EndTime: start.Add(time.Hour), Creator: models.User{Email: "test@example.com"}}}
			sender := &alertSender{err: errors.New("SMTP unavailable")}
			scheduler := &AlertScheduler{repo: repo, mailService: sender}
			scheduler.RunOnce(context.Background(), now)
			if repo.marks != 0 {
				t.Fatal("failed delivery was marked sent")
			}
			sender.err = nil
			scheduler.RunOnce(context.Background(), now)
			scheduler.RunOnce(context.Background(), now)
			if repo.marks != 1 || len(sender.emails) != 2 {
				t.Fatal("retry or duplicate suppression failed")
			}
			email := sender.emails[1]
			data := email.Data.(map[string]any)
			if data["StartTime"] != "2026-11-24 09:00 (UTC+07:00)" || data["MinutesLeft"] != 15 {
				t.Fatalf("unexpected reminder data: %#v", data)
			}
			if email.Subject != "Job starting soon: Meeting" || email.Template != "job_starting_soon.html" {
				t.Fatalf("unexpected email: %#v", email)
			}
		})
	}
}

func TestStartChecksImmediately(t *testing.T) {
	if alertInterval != 10*time.Minute {
		t.Fatal("incorrect interval")
	}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	repo := &alertRepo{cancel: cancel}
	scheduler := &AlertScheduler{repo: repo, mailService: &alertSender{}}
	done := make(chan struct{})
	go func() { scheduler.Start(ctx); close(done) }()
	select {
	case <-done:
	case <-time.After(time.Second):
		t.Fatal("scheduler did not check immediately")
	}
	if repo.checks != 1 {
		t.Fatalf("got %d checks", repo.checks)
	}
}

func TestNilMailDisablesScheduler(t *testing.T) {
	scheduler := NewAlertScheduler(nil, nil)
	scheduler.Start(context.Background())
	scheduler.RunOnce(context.Background(), time.Now())
}
