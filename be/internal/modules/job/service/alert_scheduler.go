package service

import (
	"context"
	"log"
	"time"

	jobDomain "personal-life/internal/modules/job/domain"
	"personal-life/internal/shared/mail"
)

const (
	alertInterval = 5 * time.Minute
	alertWindow   = 15 * time.Minute
)

type AlertScheduler struct {
	repo        jobDomain.Repository
	mailService *mail.Service
}

func NewAlertScheduler(repo jobDomain.Repository, mailService *mail.Service) *AlertScheduler {
	return &AlertScheduler{repo: repo, mailService: mailService}
}

// Start runs the job alert check every five minutes until ctx is cancelled.
func (s *AlertScheduler) Start(ctx context.Context) {
	if s.mailService == nil {
		log.Println("Job alert scheduler disabled: email service is not configured")
		return
	}

	ticker := time.NewTicker(alertInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case now := <-ticker.C:
			s.RunOnce(ctx, now)
		}
	}
}

func (s *AlertScheduler) RunOnce(ctx context.Context, now time.Time) {
	if s.mailService == nil {
		return
	}

	jobs, err := s.repo.GetDueAlerts(ctx, now, now.Add(alertWindow))
	if err != nil {
		log.Printf("failed to load due job alerts: %v", err)
		return
	}

	for _, job := range jobs {
		if job.Creator.Email == "" {
			log.Printf("job alert skipped for job %s: creator email is empty", job.ID)
			continue
		}

		err := s.mailService.Send(ctx, mail.Email{
			To:       []string{job.Creator.Email},
			Subject:  "Job ending soon: " + job.Name,
			Template: "job_ending_soon.html",
			Data: map[string]any{
				"UserName":    job.Creator.Name,
				"JobName":     job.Name,
				"JobCode":     job.Code,
				"EndTime":     job.EndTime.Format("2006-01-02 15:04"),
				"Priority":    job.Priority,
				"Status":      job.Status,
				"MinutesLeft": max(0, int(job.EndTime.Sub(now).Minutes())),
			},
		})
		if err != nil {
			log.Printf("failed to send job alert for %s to %s: %v", job.ID, job.Creator.Email, err)
			continue
		}

		if err := s.repo.MarkAlertSent(ctx, job.ID, now); err != nil {
			log.Printf("failed to mark job alert as sent for %s: %v", job.ID, err)
		}
	}
}
