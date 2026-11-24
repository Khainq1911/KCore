package service

import (
	"context"
	"log"
	"time"
	_ "time/tzdata"

	jobDomain "personal-life/internal/modules/job/domain"
	"personal-life/internal/shared/mail"
)

const alertInterval = 10 * time.Minute

var alertLocation = func() *time.Location {
	location, err := time.LoadLocation("Asia/Ho_Chi_Minh")
	if err != nil {
		panic(err)
	}
	return location
}()

type emailSender interface {
	Send(context.Context, mail.Email) error
}

type AlertScheduler struct {
	repo        jobDomain.Repository
	mailService emailSender
}

func NewAlertScheduler(repo jobDomain.Repository, mailService *mail.Service) *AlertScheduler {
	if mailService == nil {
		return &AlertScheduler{repo: repo}
	}
	return &AlertScheduler{repo: repo, mailService: mailService}
}

// Start checks immediately and every 10 minutes until ctx is cancelled.
func (s *AlertScheduler) Start(ctx context.Context) {
	if s.mailService == nil {
		log.Println("[job-alert] scheduler disabled: email service is not configured")
		return
	}

	log.Println("[job-alert] scheduler started; checking every 10 minutes")
	ticker := time.NewTicker(alertInterval)
	defer ticker.Stop()
	s.RunOnce(ctx, time.Now())

	for {
		select {
		case <-ctx.Done():
			log.Println("[job-alert] scheduler stopped")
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

	jobs, err := s.repo.GetDueAlerts(ctx, now)
	if err != nil {
		log.Printf("[job-alert] failed to load due jobs: %v", err)
		return
	}
	log.Printf("[job-alert] checked at %s; due jobs: %d", now.Format(time.RFC3339), len(jobs))

	for _, job := range jobs {
		if job.Creator.Email == "" {
			log.Printf("[job-alert] skipped job %s: creator email is empty", job.ID)
			continue
		}

		err := s.mailService.Send(ctx, mail.Email{
			To:       []string{job.Creator.Email},
			Subject:  "Job starting soon: " + job.Name,
			Template: "job_starting_soon.html",
			Data: map[string]any{
				"UserName":    job.Creator.Name,
				"JobName":     job.Name,
				"JobCode":     job.Code,
				"StartTime":   job.StartTime.In(alertLocation).Format("2006-01-02 15:04 (UTC-07:00)"),
				"Priority":    job.Priority,
				"Status":      job.Status,
				"MinutesLeft": max(0, int(job.StartTime.Sub(now).Minutes())),
			},
		})
		if err != nil {
			log.Printf("[job-alert] failed to send job %s to %s: %v", job.ID, job.Creator.Email, err)
			continue
		}
		log.Printf("[job-alert] email sent for job %s to %s", job.ID, job.Creator.Email)

		if err := s.repo.MarkAlertSent(ctx, job.ID, now); err != nil {
			log.Printf("[job-alert] failed to mark job %s as sent: %v", job.ID, err)
		}
	}
}
