// Package mail provides SMTP email delivery and HTML template rendering.
package mail

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"html/template"
	"os"
	"strconv"
	"strings"
	"time"

	gomail "github.com/wneessen/go-mail"
)

// The HTML email templates are kept together in the templates folder and are
// embedded into the binary, so sending mail does not depend on the process cwd.
//
//go:embed templates/*.html
var templateFiles embed.FS

var templates = template.Must(template.ParseFS(templateFiles, "templates/*.html"))

type Config struct {
	Host     string
	Port     int
	Username string
	Password string
	From     string
	FromName string
	Timeout  time.Duration
}

type Email struct {
	To       []string
	Subject  string
	Template string
	Data     any
}

type Service struct {
	client *gomail.Client
	config Config
}

func New(config Config) (*Service, error) {
	if config.Host == "" || config.From == "" {
		return nil, errors.New("SMTP host and from address are required")
	}
	if config.Port == 0 {
		config.Port = 587
	}
	if config.Timeout == 0 {
		config.Timeout = 30 * time.Second
	}

	client, err := gomail.NewClient(config.Host,
		gomail.WithPort(config.Port),
		gomail.WithTimeout(config.Timeout),
		gomail.WithTLSPortPolicy(gomail.TLSMandatory),
	)
	if err != nil {
		return nil, fmt.Errorf("create SMTP client: %w", err)
	}
	if config.Username != "" {
		client.SetUsername(config.Username)
		client.SetPassword(config.Password)
		client.SetSMTPAuth(gomail.SMTPAuthAutoDiscover)
	}

	return &Service{client: client, config: config}, nil
}

func NewFromEnv() (*Service, error) {
	port := 587
	if value := os.Getenv("SMTP_PORT"); value != "" {
		parsed, err := strconv.Atoi(value)
		if err != nil {
			return nil, fmt.Errorf("invalid SMTP_PORT: %w", err)
		}
		port = parsed
	}

	return New(Config{
		Host:     os.Getenv("SMTP_HOST"),
		Port:     port,
		Username: os.Getenv("SMTP_USERNAME"),
		Password: os.Getenv("SMTP_PASSWORD"),
		From:     os.Getenv("SMTP_FROM"),
		FromName: os.Getenv("SMTP_FROM_NAME"),
	})
}

func (s *Service) Send(ctx context.Context, email Email) error {
	if len(email.To) == 0 || strings.TrimSpace(email.Subject) == "" || email.Template == "" {
		return errors.New("email recipients, subject, and template are required")
	}

	var body strings.Builder
	if err := templates.ExecuteTemplate(&body, email.Template, email.Data); err != nil {
		return fmt.Errorf("render email template %q: %w", email.Template, err)
	}

	message := gomail.NewMsg()
	var err error
	if s.config.FromName != "" {
		err = message.FromFormat(s.config.FromName, s.config.From)
	} else {
		err = message.From(s.config.From)
	}
	if err != nil {
		return fmt.Errorf("set email sender: %w", err)
	}
	if err := message.To(email.To...); err != nil {
		return fmt.Errorf("set email recipients: %w", err)
	}
	message.Subject(email.Subject)
	message.SetBodyString(gomail.TypeTextHTML, body.String())

	if err := s.client.DialAndSendWithContext(ctx, message); err != nil {
		return fmt.Errorf("send email: %w", err)
	}
	return nil
}
